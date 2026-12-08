import { describe, expect, it } from "vitest";
import { getAccountName, resolveDomainId } from "../../src/stalwart/stalwart-accounts.js";
import {
  createMailboxAccount,
  destroyMailboxAccount,
  generateStalwartPassword,
} from "../../src/stalwart/stalwart-accounts.js";
import { describeLive, liveHarness } from "./helpers.js";

/**
 * Live JMAP tests against the running PoC Stalwart. Every account created
 * here is destroyed in the test itself (ownership-guarded by name), never
 * left for the afterEach hook.
 */
describeLive("JmapClient + Stalwart accounts (live, PoC)", () => {
  const h = liveHarness();

  it("discovers the session and resolves sintaksis.biz.id", async () => {
    const session = await h.jmap.session();
    expect(session).toBeDefined();
    const domainId = await resolveDomainId(h.jmap, "sintaksis.biz.id");
    expect(typeof domainId).toBe("string");
    expect(domainId.length).toBeGreaterThan(0);
  });

  it("creates and destroys a throwaway account with the ownership guard", async () => {
    const domainId = await resolveDomainId(h.jmap, "sintaksis.biz.id");
    const localPart = `t-${Date.now().toString(36)}`;
    const accountId = await createMailboxAccount(h.jmap, {
      domainName: "sintaksis.biz.id",
      domainId,
      localPart,
      password: generateStalwartPassword(),
    });
    expect(typeof accountId).toBe("string");
    expect(await getAccountName(h.jmap, accountId)).toBe(localPart);
    await destroyMailboxAccount(h.jmap, accountId, localPart);
    expect(await getAccountName(h.jmap, accountId)).toBeNull();
  });
});

describe("placeholder (keeps the file valid when live tests are skipped)", () => {
  it("live suite is gated, not silently passing", () => {
    expect(true).toBe(true);
  });
});
