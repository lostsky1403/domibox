/**
 * Minimal migration runner: applies src/db/migrations/0001_init.sql.
 * Run with `npm run db:migrate` (DATABASE_URL must be set).
 * Idempotent — the SQL uses IF NOT EXISTS / ON CONFLICT DO NOTHING.
 * Not a full migration framework; later slices should adopt drizzle-kit
 * migrations with a journal once the schema stabilises.
 *
 * In the Docker image the entrypoint runs `node dist/db/migrate.js`
 * before the server starts; the Dockerfile copies 0001_init.sql into
 * dist/db/ because tsc does not copy .sql assets (without it the runner
 * fails ENOENT in the image — found in live verification, 8 Dec 2026).
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "pg";
import { loadEnv } from "../config/env.js";

async function main(): Promise<void> {
  const env = loadEnv();
  const dir = dirname(fileURLToPath(import.meta.url));
  const sql = readFileSync(join(dir, "0001_init.sql"), "utf-8");
  const client = new Client({ connectionString: env.databaseUrl });
  await client.connect();
  try {
    await client.query(sql);
    console.log("migration 0001_init applied");
  } finally {
    await client.end();
  }
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
