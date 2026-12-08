/**
 * Stalwart account provisioning — DEDICATED account per mailbox.
 *
 * DECISION (provisional, needs owner ratification at merge): this slice
 * provisions one dedicated Stalwart account per mailbox, proven live by the
 * PoC (`x:Account/set` create with alias + password credential). This
 * DEVIATES from ADR-003's shared-ingestion-account + alias-patch model,
 * which was never executed live. A third option exists — Stalwart v1.1.1
 * native masked email — but it is unevaluated; noted here, not adopted.
 *
 * Ownership guard (from the PoC): an account is destroyed ONLY after a
 * readback confirms its `name` matches the expected local part. A destroy
 * is never attempted on an id the app did not create in this flow.
 */
import { randomBytes } from "node:crypto";
import { JmapClient, USING_MGMT } from "./jmap-client.js";

export class StalwartError extends Error {}

export class AmbiguousCreationError extends StalwartError {
  constructor(message: string) {
    super(message);
  }
}

export class CleanupError extends StalwartError {
  constructor(message: string) {
    super(message);
  }
}

/** Password for the per-mailbox Stalwart account. Never stored, never logged. */
export function generateStalwartPassword(): string {
  return randomBytes(24).toString("base64url");
}

/**
 * Resolve a domain name to its Stalwart domain id via x:Domain/query + get.
 * The query alone is not trusted: the get result must confirm the exact name.
 */
export async function resolveDomainId(client: JmapClient, domainName: string): Promise<string> {
  const query = await client.call(USING_MGMT, [
    ["x:Domain/query", { filter: { name: domainName } }, "dq"],
  ]);
  const ids = (query.get("dq")?.ids as string[] | undefined) ?? [];
  if (ids.length === 0) {
    throw new StalwartError(`x:Domain/query returned no domain for ${domainName}`);
  }
  const got = await client.call(USING_MGMT, [["x:Domain/get", { ids: ids.slice(0, 10) }, "dg"]]);
  for (const entry of JmapClient.objects(got.get("dg") ?? {})) {
    if (entry.name === domainName && entry.id) return String(entry.id);
  }
  throw new StalwartError(`x:Domain/get did not confirm exact domain ${domainName}`);
}

/**
 * Create one dedicated Stalwart account for a mailbox and return its id.
 * The account's `name` is the mailbox local part; its alias `name` is the
 * bare local part too — Stalwart validates alias names as local parts (the
 * domain is carried by `domainId`). Sending the full address was rejected
 * live with `invalidPatch: Invalid email local part` (fixed 8 Dec 2026).
 * The caller registers the id as run-owned via `onCreated` BEFORE
 * any readback, so a failed verification cannot orphan the account.
 */
export async function createMailboxAccount(
  client: JmapClient,
  opts: {
    domainName: string;
    domainId: string;
    localPart: string;
    password: string;
    onCreated?: (accountId: string) => void;
  },
): Promise<string> {
  const aliasName = opts.localPart;
  const obj = {
    "@type": "User",
    name: opts.localPart,
    domainId: opts.domainId,
    roles: { "@type": "User" },
    permissions: { "@type": "Inherit" },
    quotas: {},
    aliases: { "0": { name: aliasName, domainId: opts.domainId } },
    credentials: { "0": { "@type": "Password", secret: opts.password } },
    encryptionAtRest: { "@type": "Disabled" },
  };
  const resp = await client.call(USING_MGMT, [
    ["x:Account/set", { create: { new1: obj } }, "ac"],
  ]);
  const args = resp.get("ac") ?? {};
  const created = (args.created as Record<string, Record<string, unknown>> | undefined) ?? {};
  const notCreated = (args.notCreated as Record<string, unknown> | undefined) ?? {};
  const entries = Object.values(created).filter(
    (v): v is Record<string, unknown> => typeof v === "object" && v !== null && Boolean(v.id),
  );
  if (Object.keys(created).length !== 1 || entries.length !== 1 || Object.keys(notCreated).length > 0) {
    throw new AmbiguousCreationError(
      "MANUAL RECONCILIATION REQUIRED: ambiguous x:Account/set create result",
    );
  }
  const accountId = String(entries[0].id);
  opts.onCreated?.(accountId);
  // Readback before use: confirm the created account is really ours.
  const name = await getAccountName(client, accountId);
  if (name !== opts.localPart) {
    throw new AmbiguousCreationError(
      `MANUAL RECONCILIATION REQUIRED: created account ${accountId} read back with unexpected name`,
    );
  }
  return accountId;
}

export async function getAccountName(client: JmapClient, accountId: string): Promise<string | null> {
  const resp = await client.call(USING_MGMT, [["x:Account/get", { ids: [accountId] }, "vg"]]);
  const data = JmapClient.objects(resp.get("vg") ?? {});
  const first = data[0];
  return first && typeof first.name === "string" ? first.name : null;
}

/**
 * Destroy a mailbox's Stalwart account, guarded by the ownership check:
 * the account's name must equal the mailbox's local part.
 */
export async function destroyMailboxAccount(
  client: JmapClient,
  accountId: string,
  expectedLocalPart: string,
): Promise<void> {
  const name = await getAccountName(client, accountId);
  if (name !== expectedLocalPart) {
    throw new CleanupError(
      "refusing to delete account: id is not an identity created by this flow (name mismatch)",
    );
  }
  const resp = await client.call(USING_MGMT, [
    ["x:Account/set", { destroy: [accountId] }, "dd"],
  ]);
  const destroyed = (resp.get("dd")?.destroyed as string[] | undefined) ?? [];
  if (!destroyed.includes(accountId)) {
    throw new CleanupError("x:Account/set destroy did not confirm the account id");
  }
}
