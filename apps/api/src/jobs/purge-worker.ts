/**
 * Purge worker — MBX-005 (auto-purge) skeleton.
 *
 * Runs a 60s sweep (functional spec: "Scheduler internal memeriksa berkala
 * (setiap 60 detik)"). Two phases:
 *  1. ACTIVE temporary mailboxes past expires_at (+ grace) -> EXPIRED.
 *  2. EXPIRED / DELETED mailboxes past expires_at + grace -> destroy the
 *     Stalwart account (ownership-guarded) and mark the row PURGED.
 *
 * This is a smoke-level implementation of the state transitions only: it
 * does NOT delete message blobs from disk (there is no DB inbox / blob
 * store in this slice — INB-001) and does NOT send notifications. The
 * full MBX-005 (blob deletion, audit rows) is a later slice; the sweep
 * functions are exported pure-over-deps so they are unit-testable.
 */
import { and, eq, lte, or } from "drizzle-orm";
import type { Database } from "../db/client.js";
import { mailboxes } from "../db/schema/index.js";
import type { JmapClient } from "../stalwart/jmap-client.js";
import { destroyMailboxAccount } from "../stalwart/stalwart-accounts.js";

export function isExpired(expiresAt: Date | null, now: Date): boolean {
  return expiresAt !== null && expiresAt.getTime() <= now.getTime();
}

export function shouldPurge(
  status: string,
  expiresAt: Date | null,
  now: Date,
  graceMs: number,
): boolean {
  if (status !== "EXPIRED" && status !== "DELETED") return false;
  if (expiresAt === null) return false;
  return expiresAt.getTime() + graceMs <= now.getTime();
}

/** Phase 1: mark newly-expired ACTIVE temporary mailboxes EXPIRED. Returns count. */
export async function markExpired(db: Database, now: Date): Promise<number> {
  const rows = await db
    .select({ id: mailboxes.id })
    .from(mailboxes)
    .where(
      and(
        eq(mailboxes.status, "ACTIVE"),
        eq(mailboxes.type, "temporary"),
        lte(mailboxes.expiresAt, now),
      ),
    );
  for (const row of rows) {
    await db
      .update(mailboxes)
      .set({ status: "EXPIRED", updatedAt: now })
      .where(eq(mailboxes.id, row.id));
  }
  return rows.length;
}

/**
 * Phase 2: purge EXPIRED/DELETED mailboxes past grace. Destroys the Stalwart
 * account first (ownership-guarded by local part); if the destroy fails the
 * row is left for the next sweep and the error is returned, not swallowed.
 */
export async function purgeDue(
  db: Database,
  jmap: JmapClient,
  now: Date,
  graceMs: number,
): Promise<{ purged: number; failed: Array<{ id: string; error: string }> }> {
  const rows = await db
    .select()
    .from(mailboxes)
    .where(or(eq(mailboxes.status, "EXPIRED"), eq(mailboxes.status, "DELETED")));
  const failed: Array<{ id: string; error: string }> = [];
  let purged = 0;
  for (const row of rows) {
    if (!shouldPurge(row.status, row.expiresAt, now, graceMs)) continue;
    try {
      await destroyMailboxAccount(jmap, row.stalwartAccountId, row.localPart);
    } catch (err) {
      failed.push({ id: row.id, error: err instanceof Error ? err.message : String(err) });
      continue;
    }
    await db
      .update(mailboxes)
      .set({ status: "PURGED", updatedAt: now })
      .where(eq(mailboxes.id, row.id));
    purged += 1;
  }
  return { purged, failed };
}

export function startPurgeWorker(
  db: Database,
  jmap: JmapClient,
  opts: { intervalMs: number; graceMs: number; log?: (msg: string) => void },
): () => void {
  const log = opts.log ?? (() => {});
  let stopped = false;
  const tick = async (): Promise<void> => {
    if (stopped) return;
    const now = new Date();
    try {
      const expired = await markExpired(db, now);
      const { purged, failed } = await purgeDue(db, jmap, now, opts.graceMs);
      if (expired > 0 || purged > 0 || failed.length > 0) {
        log(`purge sweep: expired=${expired} purged=${purged} failed=${failed.length}`);
      }
    } catch (err) {
      log(`purge sweep error: ${err instanceof Error ? err.message : String(err)}`);
    }
  };
  const timer = setInterval(() => void tick(), opts.intervalMs);
  timer.unref();
  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
