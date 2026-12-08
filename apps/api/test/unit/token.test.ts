import { describe, expect, it } from "vitest";
import { generateMailboxToken, hashToken, verifyToken } from "../../src/modules/mailboxes/validation.js";

describe("mailbox token", () => {
  it("generates a 32-char URL-safe token", () => {
    const token = generateMailboxToken();
    expect(token).toHaveLength(32);
    expect(token).toMatch(/^[A-Za-z0-9_-]{32}$/);
  });

  it("hashes deterministically to 64 hex chars (SHA-256)", () => {
    expect(hashToken("abc")).toBe(hashToken("abc"));
    expect(hashToken("abc")).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken("abc")).not.toBe(hashToken("abd"));
  });

  it("verifies the right token and rejects anything else", () => {
    const token = generateMailboxToken();
    const hash = hashToken(token);
    expect(verifyToken(token, hash)).toBe(true);
    expect(verifyToken("wrong-token", hash)).toBe(false);
    expect(verifyToken("", hash)).toBe(false);
    expect(verifyToken(token, hashToken("other"))).toBe(false);
  });
});
