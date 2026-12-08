/**
 * Environment configuration.
 *
 * Required variables fail fast with a named error so a misconfigured deploy
 * is loud at startup instead of failing mid-request. Tests may pass a partial
 * env object; only the fields the code path under test needs are validated
 * by the caller (see `loadEnv` vs `requireEnv`).
 */

export interface AppEnv {
  databaseUrl: string;
  stalwartJmapUrl: string;
  stalwartAdminUser: string;
  stalwartAdminPassword: string;
  stalwartDomainName: string;
  stalwartDomainId: string | null;
  host: string;
  port: number;
  logLevel: string;
  purgeIntervalMs: number;
  purgeGraceMs: number;
}

function read(source: NodeJS.ProcessEnv, key: string, fallback?: string): string {
  const value = source[key];
  if (value !== undefined && value !== "") return value;
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing required environment variable: ${key}`);
}

function readInt(source: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const raw = source[key];
  if (raw === undefined || raw === "") return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`Environment variable ${key} must be a non-negative integer, got: ${raw}`);
  }
  return parsed;
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  return {
    databaseUrl: read(source, "DATABASE_URL"),
    stalwartJmapUrl: read(source, "STALWART_JMAP_URL", "http://host.docker.internal:18082/jmap/"),
    stalwartAdminUser: read(source, "STALWART_ADMIN_USER"),
    stalwartAdminPassword: read(source, "STALWART_ADMIN_PASSWORD"),
    stalwartDomainName: read(source, "STALWART_DOMAIN_NAME", "sintaksis.biz.id"),
    stalwartDomainId: source.STALWART_DOMAIN_ID && source.STALWART_DOMAIN_ID !== ""
      ? source.STALWART_DOMAIN_ID
      : null,
    host: read(source, "HOST", "0.0.0.0"),
    port: readInt(source, "PORT", 18083),
    logLevel: read(source, "LOG_LEVEL", "info"),
    purgeIntervalMs: readInt(source, "PURGE_INTERVAL_MS", 60_000),
    purgeGraceMs: readInt(source, "PURGE_GRACE_MS", 0),
  };
}
