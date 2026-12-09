/**
 * MailboxService multi-domain unit tests (DOM slice, opsnix prover).
 *
 * The service is tested with a fake Drizzle-shaped db (the fake reads the
 * filtered column + value out of drizzle's eq() Param chunk — the chunk
 * two places before the Param is the column, which carries .name) and a
 * REAL JmapClient over a mocked transport (same pattern as
 * jmap-client.test.ts), so Stalwart call validation stays real.
 *
 * Nothing here touches a live DB or Stalwart; the live path is covered by
 * the integration suite on the VPS.
 */
import { describe, expect, it } from "vitest";
import type { Database } from "../../src/db/client.js";
import { domains, type MailboxRow } from "../../src/db/schema/index.js";
import {
  MailboxService,
  type DomainRow,
} from "../../src/modules/mailboxes/service.js";
import { isUuid, uuidv7 } from "../../src/modules/mailboxes/validation.js";
import { ApiError } from "../../src/errors.js";
import { JmapClient, type FetchImpl } from "../../src/stalwart/jmap-client.js";

const PILOT = "sintaksis.biz.id";
const OPSNIX = "opsnix.biz.id";

function domainRow(overrides: Partial<DomainRow> & { name: string }): DomainRow {
  return {
    id: uuidv7(),
    name: overrides.name,
    verificationToken: "v".repeat(32),
    status: "ACTIVE",
    mxVerified: true,
    txtVerified: true,
    lastCheckedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/** Extract { column, value } from a drizzle eq() condition. */
function eqFilter(cond: unknown): { column: string; value: unknown } {
  const chunks = (
    cond as {
      queryChunks?: Array<{ constructor?: { name?: string }; value?: unknown; name?: string }>;
    }
  ).queryChunks ?? [];
  const paramIdx = chunks.findIndex((c) => c?.constructor?.name === "Param");
  if (paramIdx < 2) throw new Error("fakeDb: where() condition has no Param chunk");
  const columnChunk = chunks[paramIdx - 2] as { name?: string } | undefined;
  return { column: columnChunk?.name ?? "?", value: chunks[paramIdx]?.value };
}

function toMailboxRow(vals: Record<string, unknown>): MailboxRow {
  const now = new Date();
  return {
    id: vals.id as string,
    domainId: vals.domainId as string,
    localPart: vals.localPart as string,
    address: vals.address as string,
    type: vals.type as MailboxRow["type"],
    status: vals.status as MailboxRow["status"],
    durationMinutes: vals.durationMinutes as number,
    expiresAt: (vals.expiresAt as Date | null) ?? null,
    stalwartAccountId: vals.stalwartAccountId as string,
    accessTokenHash: vals.accessTokenHash as string,
    customLabel: (vals.customLabel as string | null) ?? null,
    storageQuotaBytes: 104857600,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Fake db: selects filter the configured rows by the eq() column+value;
 * the mailboxes address check returns the configured rows, the by-id
 * re-read returns the row just inserted. Only the chains the service
 * actually uses are stubbed (select/insert); anything else throws.
 */
function fakeDb(cfg: { domainRows: DomainRow[]; addressExists?: MailboxRow[] }) {
  const inserted: Array<Record<string, unknown>> = [];
  const db = {
    _inserted: inserted,
    select() {
      return {
        from(table: unknown) {
          return {
            where(cond: unknown) {
              const { column, value } = eqFilter(cond);
              const rowsFor = (): unknown[] => {
                if (table === domains) {
                  if (column === "id") return cfg.domainRows.filter((d) => d.id === value);
                  if (column === "status") return cfg.domainRows.filter((d) => d.status === value);
                  return cfg.domainRows.filter((d) => d.name === value);
                }
                // mailboxes: address check vs by-id re-read.
                if (column === "address") return cfg.addressExists ?? [];
                const last = inserted[inserted.length - 1];
                return last && last.id === value ? [toMailboxRow(last)] : [];
              };
              return {
                limit: async () => rowsFor(),
                // listActiveDomains orders by name; the fake mimics it.
                orderBy: async () =>
                  [...rowsFor()].sort((a, b) =>
                    String((a as { name?: string }).name ?? "").localeCompare(
                      String((b as { name?: string }).name ?? ""),
                    ),
                  ),
              };
            },
          };
        },
      };
    },
    insert(_table: unknown) {
      return {
        values: async (vals: Record<string, unknown>) => {
          inserted.push(vals);
          return undefined;
        },
      };
    },
    update() {
      throw new Error("fakeDb: update() not stubbed");
    },
    execute: async () => [],
  };
  return db as unknown as Database;
}

/**
 * Real JmapClient over a canned transport. domainIds maps domain name ->
 * Stalwart domain id. The mock answers x:Domain/query+get, x:Account/set
 * create and x:Account/get (readback uses the local part from the create
 * call, exactly like the real flow).
 */
function fakeJmap(domainIds: Record<string, string>) {
  const calls: Array<{ method: string; args: Record<string, unknown> }> = [];
  let createdLocalPart = "";
  const fetchImpl: FetchImpl = async (_url, init) => {
    const body = JSON.parse(init?.body ?? "{}") as {
      methodCalls: Array<[string, Record<string, unknown>, string]>;
    };
    const methodResponses: Array<[string, Record<string, unknown>, string]> = [];
    for (const [method, args, callId] of body.methodCalls) {
      calls.push({ method, args });
      if (method === "x:Domain/query") {
        const name = (args.filter as { name?: string } | undefined)?.name ?? "";
        const id = domainIds[name];
        methodResponses.push([method, { ids: id ? [id] : [] }, callId]);
      } else if (method === "x:Domain/get") {
        const ids = (args.ids as string[]) ?? [];
        const data = ids
          .filter((id) => Object.values(domainIds).includes(id))
          .map((id) => ({
            id,
            name: Object.keys(domainIds).find((k) => domainIds[k] === id),
          }));
        methodResponses.push([method, { data }, callId]);
      } else if (method === "x:Account/set" && args.create) {
        const obj = (args.create as Record<string, Record<string, unknown>>).new1;
        createdLocalPart = String(obj?.name ?? "");
        methodResponses.push([
          method,
          { created: { new1: { id: "acct-1" } }, notCreated: {} },
          callId,
        ]);
      } else if (method === "x:Account/get") {
        methodResponses.push([
          method,
          { data: [{ id: "acct-1", name: createdLocalPart }] },
          callId,
        ]);
      } else {
        throw new Error(`fakeJmap: unexpected method ${method}`);
      }
    }
    return { status: 200, text: async () => JSON.stringify({ methodResponses }) };
  };
  const client = new JmapClient("http://localhost:18082/jmap/", "admin", "secret", fetchImpl);
  return { client, calls };
}

function makeService(domainRows: DomainRow[], domainIds: Record<string, string>) {
  const { client, calls } = fakeJmap(domainIds);
  const db = fakeDb({ domainRows });
  const service = new MailboxService({ db, jmap: client, domainName: PILOT });
  return { service, calls, db };
}

function domainQueryCalls(
  calls: Array<{ method: string; args: Record<string, unknown> }>,
  name: string,
): number {
  return calls.filter(
    (c) =>
      c.method === "x:Domain/query" &&
      (c.args.filter as { name?: string } | undefined)?.name === name,
  ).length;
}

describe("MailboxService.create — per-domain resolve (DOM slice)", () => {
  it("no domainId uses the pilot domain (existing behaviour preserved)", async () => {
    const pilot = domainRow({ name: PILOT });
    const { service, calls } = makeService([pilot], { [PILOT]: "b" });
    const { detail } = await service.create({ type: "temporary" });
    expect(detail.address.endsWith(`@${PILOT}`)).toBe(true);
    expect(detail.domainId).toBe(pilot.id);
    expect(domainQueryCalls(calls, PILOT)).toBe(1);
  });

  it("domainId UUID of an ACTIVE second domain creates there, with that domain's Stalwart id", async () => {
    const pilot = domainRow({ name: PILOT });
    const opsnix = domainRow({ name: OPSNIX });
    const { service, calls } = makeService([pilot, opsnix], { [PILOT]: "b", [OPSNIX]: "op1" });
    const { detail } = await service.create({ type: "temporary", domainId: opsnix.id });
    expect(detail.address.endsWith(`@${OPSNIX}`)).toBe(true);
    expect(detail.domainId).toBe(opsnix.id);
    expect(domainQueryCalls(calls, OPSNIX)).toBe(1);
    const createCall = calls.find(
      (c) => c.method === "x:Account/set" && c.args.create !== undefined,
    );
    const new1 = (createCall?.args.create as Record<string, Record<string, unknown>>).new1;
    expect(new1?.domainId).toBe("op1");
  });

  it("domainId as a domain name string resolves by name", async () => {
    const pilot = domainRow({ name: PILOT });
    const opsnix = domainRow({ name: OPSNIX });
    const { service } = makeService([pilot, opsnix], { [PILOT]: "b", [OPSNIX]: "op1" });
    const { detail } = await service.create({ type: "temporary", domainId: OPSNIX });
    expect(detail.address.endsWith(`@${OPSNIX}`)).toBe(true);
    expect(detail.domainId).toBe(opsnix.id);
  });

  it("unknown domainId UUID rejects 400 (caller's fault, not 500)", async () => {
    const pilot = domainRow({ name: PILOT });
    const { service } = makeService([pilot], { [PILOT]: "b" });
    await expect(service.create({ type: "temporary", domainId: uuidv7() })).rejects.toMatchObject({
      status: 400,
      code: "ERR_VALIDATION",
    });
  });

  it("a non-ACTIVE domain rejects 400", async () => {
    const pilot = domainRow({ name: PILOT });
    const opsnix = domainRow({ name: OPSNIX, status: "PENDING_VERIFICATION" });
    const { service } = makeService([pilot, opsnix], { [PILOT]: "b", [OPSNIX]: "op1" });
    await expect(
      service.create({ type: "temporary", domainId: opsnix.id }),
    ).rejects.toMatchObject({ status: 400, code: "ERR_VALIDATION" });
  });

  it("a non-string domainId rejects 400", async () => {
    const pilot = domainRow({ name: PILOT });
    const { service } = makeService([pilot], { [PILOT]: "b" });
    await expect(
      service.create({ type: "temporary", domainId: 42 }),
    ).rejects.toMatchObject({ status: 400, code: "ERR_VALIDATION" });
  });

  it("Stalwart domain ids are cached per domain name (lazy map)", async () => {
    const pilot = domainRow({ name: PILOT });
    const opsnix = domainRow({ name: OPSNIX });
    const { service, calls } = makeService([pilot, opsnix], { [PILOT]: "b", [OPSNIX]: "op1" });
    await service.create({ type: "temporary", domainId: opsnix.id });
    await service.create({ type: "temporary", domainId: opsnix.id });
    await service.create({ type: "temporary" });
    expect(domainQueryCalls(calls, OPSNIX)).toBe(1);
    expect(domainQueryCalls(calls, PILOT)).toBe(1);
  });
});

describe("MailboxService.listActiveDomains", () => {
  it("returns only ACTIVE domains, sorted by name", async () => {
    const pilot = domainRow({ name: PILOT });
    const opsnix = domainRow({ name: OPSNIX });
    const pending = domainRow({ name: "debugin.web.id", status: "PENDING_VERIFICATION" });
    const { service } = makeService([pilot, opsnix, pending], { [PILOT]: "b" });
    const actives = await service.listActiveDomains();
    expect(actives.map((d) => d.name)).toEqual([OPSNIX, PILOT]);
    expect(actives[0].id).toBe(opsnix.id);
  });
});

describe("ApiError contract used by the new paths", () => {
  it("isUuid distinguishes UUIDs from domain names", () => {
    expect(isUuid(uuidv7())).toBe(true);
    expect(isUuid(OPSNIX)).toBe(false);
    expect(new ApiError(400, "ERR_VALIDATION", "x").status).toBe(400);
  });
});
