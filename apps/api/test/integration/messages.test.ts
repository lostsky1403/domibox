import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { mailboxes } from "../../src/db/schema/index.js";
import { describeLive, liveHarness } from "./helpers.js";

describeLive("GET /api/v1/mailboxes/{id}/messages (live)", () => {
  const h = liveHarness();

  async function makeMailbox(): Promise<{ id: string; token: string; localPart: string }> {
    const res = await h.api.post("/api/v1/mailboxes").send({ type: "temporary", ttl: "1h" });
    expect(res.status).toBe(201);
    const rows = await h.db.select().from(mailboxes).where(eq(mailboxes.id, res.body.data.id));
    h.created.push({
      id: res.body.data.id,
      localPart: res.body.data.address.split("@")[0],
      stalwartAccountId: rows[0].stalwartAccountId,
    });
    return { id: res.body.data.id, token: res.body.data.token, localPart: res.body.data.address.split("@")[0] };
  }

  it("lists an empty inbox for a fresh mailbox", async () => {
    const mbx = await makeMailbox();
    const res = await h.api
      .get(`/api/v1/mailboxes/${mbx.id}/messages`)
      .set("X-Mailbox-Token", mbx.token);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual([]);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 20, totalItems: 0 });
  });

  it("401s without a token and with a wrong token", async () => {
    const mbx = await makeMailbox();
    const noToken = await h.api.get(`/api/v1/mailboxes/${mbx.id}/messages`);
    expect(noToken.status).toBe(401);
    expect(noToken.body.error.code).toBe("ERR_MAILBOX_TOKEN_INVALID");

    const wrong = await h.api
      .get(`/api/v1/mailboxes/${mbx.id}/messages`)
      .set("X-Mailbox-Token", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa");
    expect(wrong.status).toBe(401);
  });

  it("400s on limit > 100", async () => {
    const mbx = await makeMailbox();
    const res = await h.api
      .get(`/api/v1/mailboxes/${mbx.id}/messages?limit=101`)
      .set("X-Mailbox-Token", mbx.token);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("ERR_VALIDATION");
  });
});

describe("placeholder (keeps the file valid when live tests are skipped)", () => {
  it("live suite is gated, not silently passing", () => {
    expect(true).toBe(true);
  });
});
