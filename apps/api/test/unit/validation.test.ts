import { describe, expect, it } from "vitest";
import {
  computeExpiresAt,
  randomLocalPart,
  resolveTtl,
  uuidv7,
  validateLocalPart,
} from "../../src/modules/mailboxes/validation.js";
import { ApiError } from "../../src/errors.js";

describe("validateLocalPart (chosen default rule — see validation.ts)", () => {
  it.each(["a", "test.signup", "mbx-abcdef123456", "a-b_c.d9", "x".repeat(64)])(
    "accepts %s",
    (part) => {
      expect(validateLocalPart(part)).toBe(part);
    },
  );

  it.each([
    ["", "empty"],
    ["A", "uppercase"],
    ["-abc", "starts with hyphen"],
    [".abc", "starts with dot"],
    ["abc-", "ends with hyphen"],
    ["abc.", "ends with dot"],
    ["a..b", "consecutive dots"],
    ["a b", "space"],
    ["a/b", "slash"],
    ["x".repeat(65), "65 chars"],
    [123, "non-string"],
  ])("rejects %s (%s)", (part) => {
    expect(() => validateLocalPart(part)).toThrow(ApiError);
  });
});

describe("randomLocalPart", () => {
  it("is mbx- + 12 lowercase hex chars", () => {
    const part = randomLocalPart();
    expect(part).toMatch(/^mbx-[0-9a-f]{12}$/);
    expect(validateLocalPart(part)).toBe(part);
  });

  it("is unique across calls", () => {
    expect(new Set([randomLocalPart(), randomLocalPart(), randomLocalPart()]).size).toBe(3);
  });
});

describe("resolveTtl", () => {
  it("accepts each TTL option", () => {
    expect(resolveTtl({ ttl: "10m" })).toEqual({ ttl: "10m", minutes: 10 });
    expect(resolveTtl({ ttl: "1h" })).toEqual({ ttl: "1h", minutes: 60 });
    expect(resolveTtl({ ttl: "24h" })).toEqual({ ttl: "24h", minutes: 1440 });
    expect(resolveTtl({ ttl: "7d" })).toEqual({ ttl: "7d", minutes: 10080 });
  });

  it("accepts durationMinutes when it matches a TTL option", () => {
    expect(resolveTtl({ durationMinutes: 1440 })).toEqual({ ttl: "24h", minutes: 1440 });
  });

  it("defaults to 1h when nothing is given", () => {
    expect(resolveTtl({})).toEqual({ ttl: "1h", minutes: 60 });
  });

  it("rejects unknown ttl and non-option durations", () => {
    expect(() => resolveTtl({ ttl: "30m" })).toThrow(ApiError);
    expect(() => resolveTtl({ durationMinutes: 30 })).toThrow(ApiError);
    expect(() => resolveTtl({ durationMinutes: 60.5 })).toThrow(ApiError);
  });

  it("rejects ttl and durationMinutes that disagree", () => {
    expect(() => resolveTtl({ ttl: "1h", durationMinutes: 10 })).toThrow(ApiError);
  });
});

describe("computeExpiresAt", () => {
  it("adds minutes to now", () => {
    const now = new Date("2026-12-07T08:00:00.000Z");
    expect(computeExpiresAt(now, 10).toISOString()).toBe("2026-12-07T08:10:00.000Z");
    expect(computeExpiresAt(now, 10080).toISOString()).toBe("2026-12-14T08:00:00.000Z");
  });
});

describe("uuidv7", () => {
  it("matches UUID format with version 7 and variant 8/9/a/b", () => {
    const id = uuidv7(new Date("2026-12-07T08:00:00.000Z"));
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("is time-ordered: later timestamps sort later", () => {
    const a = uuidv7(new Date("2026-12-07T08:00:00.000Z"));
    const b = uuidv7(new Date("2026-12-07T09:00:00.000Z"));
    expect(a < b).toBe(true);
  });
});
