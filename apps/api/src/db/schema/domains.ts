import { boolean, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

/**
 * Domains.
 *
 * DEVIATION (documented): the data-model DDL (`docs/04-technical/database-schema.md`)
 * names the domain column `domain_name`; this slice uses `name`, matching the
 * JMAP `x:Domain` object field the code actually reads (`entry.name`) and the
 * OpenAPI `domainName` property. The DDL is PROPOSED and unaccepted, so the
 * owner should ratify one name at merge.
 *
 * `verification_token` is the DNS TXT token (`domibox-verify=...`). The pilot
 * domain sintaksis.biz.id was verified live in Stage B (DNS/MX) and is seeded
 * ACTIVE by migration 0001.
 */
export const domains = pgTable("domains", {
  id: uuid("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  verificationToken: varchar("verification_token", { length: 128 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("PENDING_VERIFICATION"),
  mxVerified: boolean("mx_verified").notNull().default(false),
  txtVerified: boolean("txt_verified").notNull().default(false),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
