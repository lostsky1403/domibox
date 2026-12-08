import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { mailboxes } from "../../src/db/schema/index.js";
import { describeLive, liveHarness } from "./helpers.js";

describeLive("POST /api/v1/mailboxes (live, against PoC Stalwart)", () => {
  const h = liveHarness();

  it("creates a random mailbox and returns its token exactly once", async () => {
    const res = await h.api.post("/api/v1/mailboxes").send({ type: "temporary", ttl: "10m" });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    const data = res.body.data;
    expect(data.address).toMatch(/^mbx-[0-9a-f]{12}@sintaksis\.biz\.id$/);
    expect(data.type).toBe("temporary");
    expect(data.status).toBe("active");
    expect(typeof data.token).toBe("string");
    expect(data.token).toHaveLength(32);
    expect(data.expiresAt).toBeTruthy();

    // Record for cleanup; verify the DB row + Stalwart mapping exist.
    const rows = await h.db.select().from(mailboxes).where(eq(mailboxes.id, data.id));
    expect(rows).toHaveLength(1);
    expect(rows[0].stalwartAccountId).toBeTruthy();
    expect(rows[0].accessTokenHash).not.toContain(data.token);
    h.created.push({
      id: data.id,
      localPart: data.address.split("@")[0],
      stalwartAccountId: rows[0].stalwartAccountId,
    });

    // The token is never returned again.
    const again = await h.api.get(`/api/v1/mailboxes/${data.id}`);
    expect(again.status).toBe(200);
    expect(again.body.data.token).toBeUndefined();
  });

  it("creates a custom local part with durationMinutes", async () => {
    const localPart = `t-${Date.now().toString(36)}`;
    const res = await h.api
      .post("/api/v1/mailboxes")
      .send({ type: "temporary", localPart, durationMinutes: 60 });
    expect(res.status).toBe(201);
    expect(res.body.data.address).toBe(`${localPart}@sintaksis.biz.id`);
    const rows = await h.db.select().from(mailboxes).where(eq(mailboxes.id, res.body.data.id));
    h.created.push({
      id: res.body.data.id,
      localPart,
      stalwartAccountId: rows[0].stalwartAccountId,
    });
  });

  it("creates a permanent mailbox with no expiry", async () => {
    const res = await h.api.post("/api/v1/mailboxes").send({ type: "permanent" });
    expect(res.status).toBe(201);
    expect(res.body.data.type).toBe("permanent");
    expect(res.body.data.status).toBe("permanent");
    expect(res.body.data.expiresAt).toBeNull();
    const rows = await h.db.select().from(mailboxes).where(eq(mailboxes.id, res.body.data.id));
    h.created.push({
      id: res.body.data.id,
      localPart: res.body.data.address.split("@")[0],
      stalwartAccountId: rows[0].stalwartAccountId,
    });
  });

  it("409s on a duplicate address (ERR_MAILBOX_CONFLICT)", async () => {
    const localPart = `dup-${Date.now().toString(36)}`;
    const first = await h.api.post("/api/v1/mailboxes").send({ localPart, ttl: "1h" });
    expect(first.status).toBe(201);
    const rows = await h.db.select().from(mailboxes).where(eq(mailboxes.id, first.body.data.id));
    h.created.push({
      id: first.body.data.id,
      localPart,
      stalwartAccountId: rows[0].stalwartAccountId,
    });
    const second = await h.api.post("/api/v1/mailboxes").send({ localPart, ttl: "1h" });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe("ERR_MAILBOX_CONFLICT");
  });

  it("400s on a bad local part and on a non-option TTL", async () => {
    const badPart = await h.api.post("/api/v1/mailboxes").send({ localPart: "Bad Part!" });
    expect(badPart.status).toBe(400);
    expect(badPart.body.error.code).toBe("ERR_VALIDATION");

    const badTtl = await h.api.post("/api/v1/mailboxes").send({ ttl: "30m" });
    expect(badTtl.status).toBe(400);

    const badDuration = await h.api.post("/api/v1/mailboxes").send({ durationMinutes: 30 });
    expect(badDuration.status).toBe(400);
  });

  it("404s on an unknown mailbox id", async () => {
    const res = await h.api.get("/api/v1/mailboxes/00000000-0000-7000-8000-000000000000");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("ERR_MAILBOX_NOT_FOUND");
  });
});

describe("placeholder (keeps the file valid when live tests are skipped)", () => {
  it("live suite is gated, not silently passing", () => {
    expect(true).toBe(true);
  });
});
