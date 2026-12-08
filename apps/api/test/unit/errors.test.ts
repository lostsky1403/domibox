import { describe, expect, it } from "vitest";
import { ApiError, errorEnvelope, validationError } from "../../src/errors.js";
import { isExpired, shouldPurge } from "../../src/jobs/purge-worker.js";

describe("error envelope (OpenAPI ErrorEnvelope)", () => {
  it("carries code/message/timestamp with success=false", () => {
    const env = errorEnvelope(validationError("bad input", { field: "ttl" }));
    expect(env.success).toBe(false);
    expect(env.error.code).toBe("ERR_VALIDATION");
    expect(env.error.message).toBe("bad input");
    expect(env.error.details).toEqual({ field: "ttl" });
    expect(env.error.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("maps the slice's status codes", () => {
    expect(new ApiError(409, "ERR_MAILBOX_CONFLICT", "x").status).toBe(409);
    expect(new ApiError(410, "ERR_MAILBOX_EXPIRED", "x").status).toBe(410);
    expect(new ApiError(502, "ERR_STALWART_COMMUNICATION", "x").status).toBe(502);
  });
});

describe("purge helpers (MBX-005)", () => {
  const now = new Date("2026-12-07T09:00:00.000Z");
  const past = new Date("2026-12-07T08:00:00.000Z");
  const future = new Date("2026-12-07T10:00:00.000Z");

  it("isExpired compares expires_at to now", () => {
    expect(isExpired(past, now)).toBe(true);
    expect(isExpired(future, now)).toBe(false);
    expect(isExpired(null, now)).toBe(false);
  });

  it("shouldPurge only EXPIRED/DELETED past expires_at + grace", () => {
    expect(shouldPurge("EXPIRED", past, now, 0)).toBe(true);
    expect(shouldPurge("DELETED", past, now, 0)).toBe(true);
    expect(shouldPurge("ACTIVE", past, now, 0)).toBe(false);
    expect(shouldPurge("PERMANENT", null, now, 0)).toBe(false);
    expect(shouldPurge("EXPIRED", future, now, 0)).toBe(false);
    // inside the grace period: not yet
    expect(shouldPurge("EXPIRED", past, now, 2 * 60 * 60_000)).toBe(false);
  });
});
