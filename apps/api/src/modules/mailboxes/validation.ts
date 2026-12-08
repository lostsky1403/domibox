/**
 * Mailbox validation, TTL math, tokens, UUIDv7.
 *
 * LOCAL-PART RULE (chosen default — no rule is specified anywhere in the
 * docs; document and ratify at merge): lowercase [a-z0-9._-], 1–64 chars,
 * must start with an alphanumeric, must end with an alphanumeric, no
 * consecutive dots. Random local part = "mbx-" + 12 lowercase hex chars.
 *
 * TTL (functional spec + SRS, authoritative): 10m / 1h / 24h / 7d.
 * The OpenAPI `durationMinutes` field is a KNOWN MISMATCH: it accepts any
 * integer. This slice accepts both spellings — `ttl` ("10m"|"1h"|"24h"|"7d")
 * or `durationMinutes` (must equal 10, 60, 1440 or 10080) — defaults to 1h,
 * and rejects the request when both are given and disagree.
 */
import { randomBytes } from "node:crypto";
import { createHash, timingSafeEqual } from "node:crypto";
import { validationError } from "../../errors.js";

export const TTL_OPTIONS = {
  "10m": 10,
  "1h": 60,
  "24h": 1440,
  "7d": 10080,
} as const;

export type TtlOption = keyof typeof TTL_OPTIONS;
export const TTL_MINUTES = new Set<number>(Object.values(TTL_OPTIONS));
export const DEFAULT_TTL_MINUTES = 60;

const LOCAL_PART_RE = /^[a-z0-9][a-z0-9._-]{0,62}[a-z0-9]$|^[a-z0-9]$/;

export function validateLocalPart(localPart: unknown): string {
  if (typeof localPart !== "string") {
    throw validationError("localPart must be a string");
  }
  if (localPart.length < 1 || localPart.length > 64) {
    throw validationError("localPart must be 1-64 characters");
  }
  if (!LOCAL_PART_RE.test(localPart)) {
    throw validationError(
      "localPart must be lowercase [a-z0-9._-], start and end with an alphanumeric",
    );
  }
  if (localPart.includes("..")) {
    throw validationError("localPart must not contain consecutive dots");
  }
  return localPart;
}

export function randomLocalPart(): string {
  return `mbx-${randomBytes(6).toString("hex")}`;
}

export function resolveTtl(input: {
  ttl?: unknown;
  durationMinutes?: unknown;
}): { ttl: TtlOption; minutes: number } {
  const ttl = input.ttl;
  const durationMinutes = input.durationMinutes;
  if (ttl !== undefined && ttl !== null) {
    if (typeof ttl !== "string" || !(ttl in TTL_OPTIONS)) {
      throw validationError("ttl must be one of: 10m, 1h, 24h, 7d");
    }
    const minutes = TTL_OPTIONS[ttl as TtlOption];
    if (durationMinutes !== undefined && durationMinutes !== null && durationMinutes !== minutes) {
      throw validationError("ttl and durationMinutes disagree");
    }
    return { ttl: ttl as TtlOption, minutes };
  }
  if (durationMinutes !== undefined && durationMinutes !== null) {
    if (typeof durationMinutes !== "number" || !Number.isInteger(durationMinutes)) {
      throw validationError("durationMinutes must be an integer");
    }
    if (!TTL_MINUTES.has(durationMinutes)) {
      throw validationError("durationMinutes must be one of: 10, 60, 1440, 10080");
    }
    const entry = (Object.entries(TTL_OPTIONS) as Array<[TtlOption, number]>).find(
      ([, m]) => m === durationMinutes,
    );
    return { ttl: entry?.[0] ?? "1h", minutes: durationMinutes };
  }
  return { ttl: "1h", minutes: DEFAULT_TTL_MINUTES };
}

export function computeExpiresAt(now: Date, minutes: number): Date {
  return new Date(now.getTime() + minutes * 60_000);
}

/** 32-char URL-safe token (24 random bytes, base64url). Returned ONCE at creation. */
export function generateMailboxToken(): string {
  return randomBytes(24).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf-8").digest("hex");
}

export function verifyToken(token: string, hash: string): boolean {
  if (typeof token !== "string" || token.length === 0) return false;
  const candidate = Buffer.from(hashToken(token), "utf-8");
  const expected = Buffer.from(hash, "utf-8");
  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

/** UUIDv7: 48-bit unix-ms timestamp + version/variant bits + random. */
export function uuidv7(now: Date = new Date()): string {
  const ms = now.getTime();
  const rand = randomBytes(10);
  const hex = (n: number, len: number): string => n.toString(16).padStart(len, "0");
  const timeHex = hex(ms, 12);
  const randHex = [...rand].map((b) => hex(b, 2)).join("");
  // 48-bit ms timestamp (12 hex) + ver 7 + 12-bit rand_a (3 hex)
  // + variant (1 hex) + 62-bit rand_b (15 hex) = 32 hex chars.
  const v = `7${randHex.slice(0, 3)}`;
  const variant = ((parseInt(randHex.slice(3, 4), 16) & 0x3) | 0x8).toString(16) + randHex.slice(4, 7);
  const tail = randHex.slice(7, 19);
  return `${timeHex.slice(0, 8)}-${timeHex.slice(8, 12)}-${v}-${variant}-${tail}`;
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
