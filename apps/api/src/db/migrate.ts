/**
 * Minimal migration runner: applies src/db/migrations/*.sql in order
 * (0001_init, then 0002_bot). Run with `npm run db:migrate`
 * (DATABASE_URL must be set). Idempotent — the SQL uses IF NOT EXISTS /
 * ON CONFLICT DO NOTHING. Not a full migration framework; later slices
 * should adopt drizzle-kit migrations with a journal once the schema
 * stabilises.
 *
 * In the Docker image the entrypoint runs `node dist/db/migrate.js`
 * before the server starts; the Dockerfile copies every *.sql migration
 * into dist/db/ because tsc does not copy .sql assets (without it the
 * runner fails ENOENT in the image — found in live verification, 8 Dec 2026).
 *
 * Concurrency (F-4, fixed for production): the api and bot containers
 * both run this entrypoint, so on a fresh database two runners can start
 * at once and race on CREATE EXTENSION (not atomic under concurrency) —
 * the loser used to exit 1. applyMigrations therefore takes a
 * session-level pg_advisory_lock before any migration SQL and releases
 * it afterwards: the second runner waits instead of failing. This holds
 * for every start scenario (fresh deploy, restart, reboot, update),
 * unlike manual start ordering.
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { loadEnv } from "../config/env.js";

const MIGRATIONS = ["0001_init.sql", "0002_bot.sql"] as const;

/**
 * Fixed advisory-lock key for the migration runner. Arbitrary but stable:
 * every DomiBox process must use the same key for the lock to serialise
 * them. ("domi" as ASCII hex.)
 */
export const MIGRATION_LOCK_KEY = 0x646f6d69;

/** The slice of pg's Client the runner needs — faked in unit tests. */
export interface MigrationClient {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

export interface Migration {
  file: string;
  sql: string;
}

/**
 * Apply migrations in order under the advisory lock. The lock is taken
 * before the first migration statement and released in a finally, so a
 * failing migration never leaves the lock held. (It is session-level, so
 * disconnecting would release it anyway; explicit unlock keeps the
 * client usable and the intent obvious.)
 */
export async function applyMigrations(
  client: MigrationClient,
  migrations: readonly Migration[],
  log: (message: string) => void = console.log,
): Promise<void> {
  await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK_KEY]);
  try {
    for (const { file, sql } of migrations) {
      await client.query(sql);
      log(`migration ${file.replace(/\.sql$/, "")} applied`);
    }
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock($1)", [MIGRATION_LOCK_KEY]);
    } catch {
      // Best effort only: never mask the migration result (success or
      // failure) with an unlock error. The session lock is released by
      // Postgres when the connection closes regardless.
    }
  }
}

async function main(): Promise<void> {
  const env = loadEnv();
  const dir = dirname(fileURLToPath(import.meta.url));
  const migrations = MIGRATIONS.map((file) => ({
    file,
    sql: readFileSync(join(dir, file), "utf-8"),
  }));
  const client = new Client({ connectionString: env.databaseUrl });
  await client.connect();
  try {
    await applyMigrations(client, migrations);
  } finally {
    await client.end();
  }
}

// Run only when executed directly (node dist/db/migrate.js / tsx
// src/db/migrate.ts), not when imported by tests.
const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  main().catch((err: unknown) => {
    console.error(err);
    process.exit(1);
  });
}
