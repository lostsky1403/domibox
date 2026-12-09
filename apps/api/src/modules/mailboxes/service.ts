/**
 * Mailbox service — MBX-001 (create) + detail read.
 *
 * Creation order (compensating actions, no orphans):
 *  1. Validate input; resolve the requested domain row (must be ACTIVE in
 *     DB; the request may name a domainId, otherwise the pilot default).
 *  2. Check the address does not already exist (409 ERR_MAILBOX_CONFLICT).
 *  3. Create the dedicated Stalwart account (x:Account/set, readback-verified).
 *  4. Insert the DB row. If the insert fails (e.g. a concurrent create won
 *     the UNIQUE(address) race), destroy the Stalwart account just created
 *     and surface the conflict — never leave a Stalwart account without a row.
 *
 * The mailbox token is generated here, hashed (SHA-256) for storage, and
 * returned in plaintext exactly once in the 201 response. It is never
 * stored, logged, or returned again.
 *
 * Status is stored UPPERCASE per the functional-spec state machine
 * (ACTIVE/EXPIRED/DELETED/PURGED/PERMANENT) and serialised lowercase for the
 * OpenAPI response. On read, an ACTIVE mailbox past `expires_at` is
 * reported as `expired` (derived); the purge worker persists the transition.
 */
import { eq } from "drizzle-orm";
import {
  ApiError,
  conflictError,
  expiredError,
  notFoundError,
  stalwartError,
} from "../../errors.js";
import type { Database } from "../../db/client.js";
import { domains, mailboxes, type MailboxRow } from "../../db/schema/index.js";
import { JmapClient, JmapError } from "../../stalwart/jmap-client.js";
import {
  createMailboxAccount,
  destroyMailboxAccount,
  generateStalwartPassword,
  resolveDomainId,
  StalwartError,
} from "../../stalwart/stalwart-accounts.js";
import {
  computeExpiresAt,
  generateMailboxToken,
  hashToken,
  isUuid,
  randomLocalPart,
  resolveTtl,
  TTL_MINUTES,
  uuidv7,
  validateLocalPart,
  verifyToken,
} from "./validation.js";

export type MailboxStatus = "ACTIVE" | "EXPIRED" | "DELETED" | "PURGED" | "PERMANENT";
export type MailboxType = "temporary" | "permanent";

export interface CreateMailboxInput {
  domainId?: unknown;
  localPart?: unknown;
  type?: unknown;
  ttl?: unknown;
  durationMinutes?: unknown;
  label?: unknown;
}

export interface MailboxDetail {
  id: string;
  address: string;
  domainId: string;
  type: MailboxType;
  status: string;
  expiresAt: string | null;
  messageCount: number;
  createdAt: string;
}

export interface CreatedMailbox {
  detail: MailboxDetail;
  /** Plaintext token — returned ONCE. The caller must deliver it to the client and forget it. */
  token: string;
}

export interface MailboxServiceDeps {
  db: Database;
  jmap: JmapClient;
  /** Default (pilot) domain name, e.g. sintaksis.biz.id — used when the
   *  request names no domain. NOT the only domain served (DOM slice). */
  domainName: string;
  /** Optional pre-resolved Stalwart domain id for the DEFAULT domain;
   *  resolved via x:Domain/query otherwise. Other domains resolve lazily. */
  stalwartDomainId?: string | null;
}

export type DomainRow = typeof domains.$inferSelect;

export function serializeMailbox(row: MailboxRow, now: Date = new Date()): MailboxDetail {
  const expired =
    row.status === "ACTIVE" &&
    row.type === "temporary" &&
    row.expiresAt !== null &&
    row.expiresAt.getTime() <= now.getTime();
  return {
    id: row.id,
    address: row.address,
    domainId: row.domainId,
    type: row.type as MailboxType,
    status: (expired ? "EXPIRED" : row.status).toLowerCase(),
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    // TODO(INB-001): wire to the real count once message ingestion exists.
    // This slice reads mail JMAP-direct and keeps no DB inbox, so the
    // honest value today is 0 — do not present it as a live count.
    messageCount: 0,
    createdAt: row.createdAt.toISOString(),
  };
}

export class MailboxService {
  private readonly db: Database;
  private readonly jmap: JmapClient;
  private readonly domainName: string;
  /** Stalwart domain ids, cached lazily per domain name (DOM slice). */
  private readonly stalwartDomainIds = new Map<string, string>();

  constructor(deps: MailboxServiceDeps) {
    this.db = deps.db;
    this.jmap = deps.jmap;
    this.domainName = deps.domainName;
    if (deps.stalwartDomainId) this.stalwartDomainIds.set(deps.domainName, deps.stalwartDomainId);
  }

  private async getStalwartDomainId(domainName: string): Promise<string> {
    const cached = this.stalwartDomainIds.get(domainName);
    if (cached) return cached;
    try {
      const resolved = await resolveDomainId(this.jmap, domainName);
      this.stalwartDomainIds.set(domainName, resolved);
      return resolved;
    } catch (err) {
      if (err instanceof JmapError || err instanceof StalwartError) {
        throw stalwartError(`Could not resolve Stalwart domain ${domainName}: ${err.message}`);
      }
      throw err;
    }
  }

  /** ACTIVE domains, by name — used by the bot (/domains + /new domain arg). */
  async listActiveDomains(): Promise<Array<{ id: string; name: string }>> {
    const rows = await this.db
      .select({ id: domains.id, name: domains.name })
      .from(domains)
      .where(eq(domains.status, "ACTIVE"))
      .orderBy(domains.name);
    return rows;
  }

  /**
   * Resolve the domain a create request names: a UUID looks the row up by
   * id, any other non-empty string by name; no domainId means the default
   * pilot domain. A requested domain that is unknown or not ACTIVE is the
   * caller's fault (400); the same failure on the default domain is a
   * server misconfiguration (500 ERR_DOMAIN_NOT_CONFIGURED).
   */
  private async resolveDomain(domainId: unknown): Promise<DomainRow> {
    const isDefault = domainId === undefined || domainId === null;
    let rows: DomainRow[];
    if (isDefault) {
      rows = await this.db
        .select()
        .from(domains)
        .where(eq(domains.name, this.domainName))
        .limit(1);
    } else if (typeof domainId === "string" && isUuid(domainId)) {
      rows = await this.db
        .select()
        .from(domains)
        .where(eq(domains.id, domainId))
        .limit(1);
    } else if (typeof domainId === "string" && domainId.length > 0) {
      rows = await this.db
        .select()
        .from(domains)
        .where(eq(domains.name, domainId))
        .limit(1);
    } else {
      throw new ApiError(
        400,
        "ERR_VALIDATION",
        "domainId must be a domain id (UUID) or a domain name",
      );
    }
    const domain = rows[0];
    if (!domain) {
      if (isDefault) {
        throw new ApiError(
          500,
          "ERR_DOMAIN_NOT_CONFIGURED",
          `Pilot domain ${this.domainName} is not seeded in the database (run migration 0001)`,
        );
      }
      throw new ApiError(400, "ERR_VALIDATION", `Unknown domain: ${String(domainId)}`);
    }
    if (domain.status !== "ACTIVE") {
      if (isDefault) {
        throw new ApiError(
          500,
          "ERR_DOMAIN_NOT_CONFIGURED",
          `Pilot domain ${this.domainName} is not ACTIVE (status: ${domain.status})`,
        );
      }
      throw new ApiError(
        400,
        "ERR_VALIDATION",
        `Domain ${domain.name} is not ACTIVE (status: ${domain.status})`,
      );
    }
    return domain;
  }

  async create(input: CreateMailboxInput): Promise<CreatedMailbox> {
    const type = input.type === undefined ? "temporary" : input.type;
    if (type !== "temporary" && type !== "permanent") {
      throw new ApiError(400, "ERR_VALIDATION", "type must be temporary or permanent");
    }
    const localPart =
      input.localPart === undefined || input.localPart === null || input.localPart === ""
        ? randomLocalPart()
        : validateLocalPart(input.localPart);
    const { minutes } = resolveTtl({ ttl: input.ttl, durationMinutes: input.durationMinutes });
    if (type === "permanent" && (input.ttl !== undefined || input.durationMinutes !== undefined)) {
      throw new ApiError(400, "ERR_VALIDATION", "permanent mailboxes take no TTL");
    }
    const label =
      input.label === undefined || input.label === null ? null : String(input.label);
    if (label !== null && label.length > 255) {
      throw new ApiError(400, "ERR_VALIDATION", "label must be at most 255 characters");
    }

    // Domain: resolve the requested domain (by id or by name), or the
    // default pilot domain when the request names none. Any ACTIVE domain
    // in the DB is servable — the pilot-only gate is gone (DOM slice).
    const domain = await this.resolveDomain(input.domainId);

    const address = `${localPart}@${domain.name}`;
    const existing = await this.db
      .select({ id: mailboxes.id })
      .from(mailboxes)
      .where(eq(mailboxes.address, address))
      .limit(1);
    if (existing.length > 0) {
      throw conflictError(`Mailbox address ${address} already exists`);
    }

    const now = new Date();
    const expiresAt = type === "temporary" ? computeExpiresAt(now, minutes) : null;
    const token = generateMailboxToken();
    const stalwartPassword = generateStalwartPassword();

    // 1) Stalwart account first (external system of record for delivery).
    let stalwartAccountId: string;
    try {
      const stalwartDomainId = await this.getStalwartDomainId(domain.name);
      stalwartAccountId = await createMailboxAccount(this.jmap, {
        domainName: domain.name,
        domainId: stalwartDomainId,
        localPart,
        password: stalwartPassword,
      });
    } catch (err) {
      if (err instanceof JmapError || err instanceof StalwartError) {
        throw stalwartError(`Stalwart account creation failed: ${err.message}`);
      }
      throw err;
    }

    // 2) DB row. On failure, remove the Stalwart account — no orphans.
    const id = uuidv7(now);
    try {
      await this.db.insert(mailboxes).values({
        id,
        domainId: domain.id,
        localPart,
        address,
        type,
        status: type === "permanent" ? "PERMANENT" : "ACTIVE",
        durationMinutes: minutes,
        expiresAt,
        stalwartAccountId,
        accessTokenHash: hashToken(token),
        customLabel: label,
      });
    } catch (err) {
      try {
        await destroyMailboxAccount(this.jmap, stalwartAccountId, localPart);
      } catch {
        // Compensating destroy failed: surface both facts; the orphaned
        // account id is in the error so an operator can reconcile it.
        throw new ApiError(
          500,
          "ERR_INTERNAL",
          `Mailbox insert failed and Stalwart cleanup failed; orphaned Stalwart account ${stalwartAccountId} needs manual reconciliation`,
        );
      }
      if (isUniqueViolation(err)) {
        throw conflictError(`Mailbox address ${address} already exists`);
      }
      throw err;
    }

    const rows = await this.db.select().from(mailboxes).where(eq(mailboxes.id, id)).limit(1);
    const row = rows[0];
    if (!row) throw new ApiError(500, "ERR_INTERNAL", "Mailbox row vanished after insert");
    return { detail: serializeMailbox(row, now), token };
  }

  async getById(id: string): Promise<MailboxRow> {
    if (!isUuid(id)) throw notFoundError();
    const rows = await this.db.select().from(mailboxes).where(eq(mailboxes.id, id)).limit(1);
    const row = rows[0];
    if (!row || row.status === "DELETED" || row.status === "PURGED") throw notFoundError();
    return row;
  }

  /** Load a mailbox for a token-authenticated read; 410 once expired. */
  async getForToken(id: string, token: string | undefined): Promise<MailboxRow> {
    const row = await this.getById(id);
    if (!token || !verifyToken(token, row.accessTokenHash)) {
      throw new ApiError(401, "ERR_MAILBOX_TOKEN_INVALID", "Invalid or missing mailbox token");
    }
    if (
      row.status === "ACTIVE" &&
      row.type === "temporary" &&
      row.expiresAt !== null &&
      row.expiresAt.getTime() <= Date.now()
    ) {
      throw expiredError();
    }
    if (row.status === "EXPIRED") throw expiredError();
    return row;
  }

  /**
   * Extend a temporary mailbox (BOT slice, in-process only — no HTTP route
   * yet; WEB adds the routes later). New expiry = now + minutes.
   * 404 unknown/deleted, 410 already expired, 400 permanent or bad TTL.
   */
  async extend(id: string, minutes: number, now: Date = new Date()): Promise<MailboxDetail> {
    const row = await this.getById(id);
    if (row.type !== "temporary") {
      throw new ApiError(400, "ERR_VALIDATION", "permanent mailboxes do not expire");
    }
    if (!TTL_MINUTES.has(minutes)) {
      throw new ApiError(400, "ERR_VALIDATION", "duration must be one of: 10, 60, 1440, 10080 minutes");
    }
    if (
      row.status === "EXPIRED" ||
      (row.status === "ACTIVE" && row.expiresAt !== null && row.expiresAt.getTime() <= now.getTime())
    ) {
      throw expiredError();
    }
    const expiresAt = computeExpiresAt(now, minutes);
    await this.db
      .update(mailboxes)
      .set({ expiresAt, durationMinutes: minutes, updatedAt: now })
      .where(eq(mailboxes.id, id));
    const updated = await this.getById(id);
    return serializeMailbox(updated, now);
  }

  /**
   * Delete now (BOT slice, in-process only). Destroys the Stalwart account
   * (ownership-guarded by local part) then marks the row DELETED; the
   * purge worker purges it after grace, same as any expired mailbox.
   * 404 unknown/already deleted. If the Stalwart destroy fails the row is
   * left ACTIVE so the operator (or the next purge sweep) can retry — the
   * mailbox must not look deleted while its account still receives mail.
   */
  async deleteMailbox(id: string, now: Date = new Date()): Promise<MailboxDetail> {
    const row = await this.getById(id);
    try {
      await destroyMailboxAccount(this.jmap, row.stalwartAccountId, row.localPart);
    } catch (err) {
      if (err instanceof JmapError || err instanceof StalwartError) {
        throw stalwartError(`Stalwart account destroy failed: ${err.message}`);
      }
      throw err;
    }
    await this.db
      .update(mailboxes)
      .set({ status: "DELETED", updatedAt: now })
      .where(eq(mailboxes.id, id));
    const updated = await this.db.select().from(mailboxes).where(eq(mailboxes.id, id)).limit(1);
    const deleted = updated[0];
    if (!deleted) throw new ApiError(500, "ERR_INTERNAL", "Mailbox row vanished after delete");
    return serializeMailbox(deleted, now);
  }
}

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "23505"
  );
}
