import { bigint, char, index, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { domains } from "./domains.js";

/**
 * Mailboxes — reconciled schema.
 *
 * The data-model DDL and the OpenAPI spec contradict each other, so this slice
 * reconciles them explicitly (see apps/api/README.md § "Schema reconciliation"):
 *
 * - `id` UUIDv7 (time-ordered; the DDL says UUID v7/v4 without choosing).
 * - `type`: 'temporary' | 'permanent' (OpenAPI enum).
 * - `status`: ACTIVE | EXPIRED | DELETED | PURGED | PERMANENT — the functional
 *   spec state machine (docs/02-requirements/functional-specs/02-mailbox-lifecycle.md).
 *   The DDL's 'active' | 'expired' | 'suspended' and the OpenAPI's
 *   [active, expired, suspended] do not cover DELETED/PURGED/PERMANENT, so
 *   they cannot express MBX-004/MBX-005. The API serialises status lowercase.
 * - `stalwart_account_id`: the Stalwart-account mapping. NO doc names this
 *   column; without it the app cannot read a mailbox's inbox (JMAP-direct
 *   read needs the account id) or destroy the account on purge/delete.
 * - `access_token_hash` CHAR(64): SHA-256 hex of the 32-char mailbox token.
 *   Only the hash is stored; the token itself is returned once in the 201
 *   response and is never recoverable afterwards.
 * - `duration_minutes` is kept for OpenAPI compatibility but is DERIVED from
 *   the TTL option (10/60/1440/10080); the TTL enum is the source of truth.
 * - `expires_at` NULL for permanent mailboxes.
 * - `storage_quota_bytes` default 100 MiB (104857600). No doc specifies a
 *   quota; this is a chosen default to be ratified.
 * - The `messages` table is deliberately NOT in this slice: the JMAP-direct
 *   read path needs no DB inbox. It belongs to the INB-001 ingestion slice.
 */
export const mailboxes = pgTable(
  "mailboxes",
  {
    id: uuid("id").primaryKey(),
    domainId: uuid("domain_id")
      .notNull()
      .references(() => domains.id, { onDelete: "cascade" }),
    localPart: varchar("local_part", { length: 64 }).notNull(),
    address: varchar("address", { length: 384 }).notNull(),
    type: varchar("type", { length: 32 }).notNull().default("temporary"),
    status: varchar("status", { length: 32 }).notNull().default("ACTIVE"),
    durationMinutes: bigint("duration_minutes", { mode: "number" }).notNull().default(60),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    stalwartAccountId: text("stalwart_account_id").notNull(),
    accessTokenHash: char("access_token_hash", { length: 64 }).notNull(),
    customLabel: varchar("custom_label", { length: 255 }),
    storageQuotaBytes: bigint("storage_quota_bytes", { mode: "number" })
      .notNull()
      .default(104857600),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("mailboxes_address_unique").on(table.address),
    index("idx_mailboxes_expires_at").on(table.expiresAt),
    index("idx_mailboxes_domain_id").on(table.domainId),
    index("idx_mailboxes_stalwart_account_id").on(table.stalwartAccountId),
  ],
);

export type MailboxRow = typeof mailboxes.$inferSelect;
export type NewMailboxRow = typeof mailboxes.$inferInsert;
