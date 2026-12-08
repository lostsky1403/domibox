/**
 * Live integration helpers: build the real Fastify app against a live
 * Postgres + Stalwart PoC, and clean up every mailbox a test creates
 * (Stalwart account destroy, ownership-guarded, then DB row delete).
 *
 * Run with: npm run test:integration   (DOMIBOX_LIVE_TESTS=1)
 * Requires: DATABASE_URL, STALWART_JMAP_URL, STALWART_ADMIN_USER,
 * STALWART_ADMIN_PASSWORD. Skipped entirely otherwise (see live.ts).
 *
 * LAZY by design: nothing here touches the environment at suite-collection
 * time. `describe.skip` still executes the suite callback to collect tests,
 * so any env access at that point would fail the file even when skipped.
 * All wiring happens in beforeAll; tests only touch the harness inside it().
 */
import { eq } from "drizzle-orm";
import request from "supertest";
import { afterAll, afterEach, beforeAll } from "vitest";
import { loadEnv } from "../../src/config/env.js";
import { createDb, type Database } from "../../src/db/client.js";
import { mailboxes } from "../../src/db/schema/index.js";
import { buildApp } from "../../src/server.js";
import { JmapClient } from "../../src/stalwart/jmap-client.js";
import { destroyMailboxAccount } from "../../src/stalwart/stalwart-accounts.js";
import { describeLive, requireLiveEnv } from "./live.js";

export { describeLive, request };

export interface LiveHarness {
  db: Database;
  jmap: JmapClient;
  api: ReturnType<typeof request>;
  /** Track created mailbox ids for cleanup. */
  created: Array<{ id: string; localPart: string; stalwartAccountId: string }>;
}

export function liveHarness(): LiveHarness {
  const harness = { created: [] } as unknown as LiveHarness;
  let closeApp: (() => Promise<void>) | null = null;

  beforeAll(async () => {
    requireLiveEnv();
    const env = loadEnv();
    const db = createDb(env.databaseUrl);
    const jmap = new JmapClient(env.stalwartJmapUrl, env.stalwartAdminUser, env.stalwartAdminPassword);
    const app = buildApp({ env, db, jmap });
    await app.ready();
    harness.db = db;
    harness.jmap = jmap;
    harness.api = request(app.server);
    closeApp = async () => {
      await app.close();
    };
  });

  afterEach(async () => {
    // Cleanup in reverse creation order; never fail the test run on a
    // cleanup error, but surface it loudly so orphans get noticed.
    for (const item of harness.created.reverse()) {
      try {
        await destroyMailboxAccount(harness.jmap, item.stalwartAccountId, item.localPart);
      } catch (err) {
        console.error(`cleanup: Stalwart destroy failed for ${item.id}:`, err);
      }
      await harness.db.delete(mailboxes).where(eq(mailboxes.id, item.id));
    }
    harness.created.length = 0;
  });

  afterAll(async () => {
    if (closeApp) await closeApp();
  });

  return harness;
}
