-- DomiBox Phase 1 MBX slice — 0001_init
-- PostgreSQL 16. All timestamps TIMESTAMPTZ (UTC). Primary keys UUIDv7
-- (generated client-side by the app; gen_random_uuid() is the fallback
-- default so rows inserted by other tooling still get an id).
--
-- Reconciled schema: see apps/api/src/db/schema/mailboxes.ts and
-- apps/api/README.md § "Schema reconciliation" for every deviation from
-- docs/04-technical/database-schema.md and docs/04-technical/api/openapi.yaml.
-- The messages table is deliberately NOT created in this slice (JMAP-direct
-- read needs no DB inbox; it belongs to the INB-001 ingestion slice).

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS domains (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    verification_token VARCHAR(128) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING_VERIFICATION',
    mx_verified BOOLEAN NOT NULL DEFAULT FALSE,
    txt_verified BOOLEAN NOT NULL DEFAULT FALSE,
    last_checked_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_domains_status ON domains(status);

CREATE TABLE IF NOT EXISTS mailboxes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    domain_id UUID NOT NULL REFERENCES domains(id) ON DELETE CASCADE,
    local_part VARCHAR(64) NOT NULL,
    address VARCHAR(384) NOT NULL UNIQUE,
    type VARCHAR(32) NOT NULL DEFAULT 'temporary',
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    duration_minutes INTEGER NOT NULL DEFAULT 60,
    expires_at TIMESTAMPTZ NULL,
    stalwart_account_id TEXT NOT NULL,
    access_token_hash CHAR(64) NOT NULL,
    custom_label VARCHAR(255) NULL,
    storage_quota_bytes BIGINT NOT NULL DEFAULT 104857600,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_mailboxes_expires_at ON mailboxes(expires_at) WHERE status = 'ACTIVE';
CREATE INDEX IF NOT EXISTS idx_mailboxes_domain_id ON mailboxes(domain_id);
CREATE INDEX IF NOT EXISTS idx_mailboxes_stalwart_account_id ON mailboxes(stalwart_account_id);

-- Pilot domain seed. sintaksis.biz.id was verified live in Stage B
-- (DNS/MX). The verification token is a seed placeholder: the real TXT
-- token lives in DNS already; this row only marks the domain ACTIVE for the
-- app. Re-running the migration is a no-op (ON CONFLICT DO NOTHING).
INSERT INTO domains (name, verification_token, status, mx_verified, txt_verified)
VALUES (
  'sintaksis.biz.id',
  'domibox-verify-seed',
  'ACTIVE',
  TRUE,
  TRUE
)
ON CONFLICT (name) DO NOTHING;
