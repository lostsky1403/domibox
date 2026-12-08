/**
 * Live-test gate. Integration tests run ONLY when DOMIBOX_LIVE_TESTS=1 with
 * a real Postgres (DATABASE_URL) and a running Stalwart PoC
 * (STALWART_JMAP_URL + admin credentials). Otherwise they skip — the unit
 * suite must stay runnable anywhere, including CI without services.
 *
 * Every live test cleans up after itself: the Stalwart account it created
 * is destroyed (ownership-guarded) and the DB row deleted, per the PoC
 * ownership-guard pattern. A test that fails before cleanup leaves an
 * account behind; the purge worker (60s sweep) will eventually purge the
 * expired mailbox, but operators should also check Stalwart for stray
 * `mbx-*` / `t-*` accounts after a red run.
 */
import { describe } from "vitest";

export const LIVE = process.env.DOMIBOX_LIVE_TESTS === "1";

/** describe() that becomes describe.skip() unless live tests are enabled. */
export const describeLive = LIVE ? describe : describe.skip;

export function requireLiveEnv(): void {
  for (const key of ["DATABASE_URL", "STALWART_JMAP_URL", "STALWART_ADMIN_USER", "STALWART_ADMIN_PASSWORD"]) {
    if (!process.env[key]) {
      throw new Error(`Live integration tests need ${key} set`);
    }
  }
}
