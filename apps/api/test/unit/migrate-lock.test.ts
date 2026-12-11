import { describe, expect, it } from "vitest";
import {
  applyMigrations,
  MIGRATION_LOCK_KEY,
  type Migration,
  type MigrationClient,
} from "../../src/db/migrate.js";

/**
 * F-4 regression tests: api + bot both run the migration entrypoint, so
 * the runner must serialise on a pg advisory lock — lock before any
 * migration SQL, unlock afterwards even on failure.
 *
 * Honest limit: a fake client proves call ordering, not real Postgres
 * serialisation. The live proof is two containers starting together on
 * a fresh database (production rollout step 6).
 */

interface RecordedCall {
  sql: string;
  params?: unknown[];
}

function fakeClient(failOn?: string): {
  client: MigrationClient;
  calls: RecordedCall[];
} {
  const calls: RecordedCall[] = [];
  const client: MigrationClient = {
    async query(sql: string, params?: unknown[]): Promise<unknown> {
      calls.push({ sql, params });
      if (failOn !== undefined && sql.includes(failOn)) {
        throw new Error(`boom: ${failOn}`);
      }
      return {};
    },
  };
  return { client, calls };
}

const MIGRATIONS: Migration[] = [
  { file: "0001_init.sql", sql: "CREATE EXTENSION IF NOT EXISTS pgcrypto;" },
  { file: "0002_bot.sql", sql: "CREATE TABLE IF NOT EXISTS telegram_mailboxes ();" },
];

describe("applyMigrations advisory lock (F-4)", () => {
  it("takes the lock before any migration SQL and releases it after", async () => {
    const { client, calls } = fakeClient();
    const logs: string[] = [];

    await applyMigrations(client, MIGRATIONS, (m) => logs.push(m));

    expect(calls.map((c) => c.sql)).toEqual([
      "SELECT pg_advisory_lock($1)",
      MIGRATIONS[0]!.sql,
      MIGRATIONS[1]!.sql,
      "SELECT pg_advisory_unlock($1)",
    ]);
    expect(calls[0]!.params).toEqual([MIGRATION_LOCK_KEY]);
    expect(calls[3]!.params).toEqual([MIGRATION_LOCK_KEY]);
    expect(logs).toEqual(["migration 0001_init applied", "migration 0002_bot applied"]);
  });

  it("releases the lock when a migration fails, and propagates the error", async () => {
    const { client, calls } = fakeClient("telegram_mailboxes");

    await expect(applyMigrations(client, MIGRATIONS, () => {})).rejects.toThrow(
      "boom: telegram_mailboxes",
    );

    expect(calls.map((c) => c.sql)).toEqual([
      "SELECT pg_advisory_lock($1)",
      MIGRATIONS[0]!.sql,
      MIGRATIONS[1]!.sql,
      "SELECT pg_advisory_unlock($1)",
    ]);
  });

  it("does not run migration SQL when taking the lock fails", async () => {
    const { client, calls } = fakeClient("pg_advisory_lock($1)");

    await expect(applyMigrations(client, MIGRATIONS, () => {})).rejects.toThrow(
      "boom: pg_advisory_lock($1)",
    );

    // No lock held -> nothing applied, and no unlock attempted.
    expect(calls.map((c) => c.sql)).toEqual(["SELECT pg_advisory_lock($1)"]);
  });

  it("does not mask a migration failure when unlock also fails", async () => {
    const calls: RecordedCall[] = [];
    const client: MigrationClient = {
      async query(sql: string, params?: unknown[]): Promise<unknown> {
        calls.push({ sql, params });
        if (sql.includes("pgcrypto")) throw new Error("migration failed");
        if (sql.includes("pg_advisory_unlock")) throw new Error("unlock failed");
        return {};
      },
    };

    await expect(applyMigrations(client, MIGRATIONS, () => {})).rejects.toThrow(
      "migration failed",
    );
    expect(calls.at(-1)!.sql).toBe("SELECT pg_advisory_unlock($1)");
  });
});
