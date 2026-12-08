import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    // Integration tests need a live Postgres + Stalwart PoC; they skip
    // unless DOMIBOX_LIVE_TESTS=1 (see test/integration/live.ts).
    testTimeout: 60_000,
  },
});
