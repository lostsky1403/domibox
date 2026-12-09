import { bigint, index, pgTable, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { mailboxes } from "./mailboxes.js";

/**
 * Telegram mailboxes — BOT slice (not the spec's `telegram_bindings`).
 *
 * Which chat owns which mailbox, so `/list` and the default mailbox of
 * `/inbox` work without persisting any plaintext mailbox token (the token
 * is shown once in the `/new` reply and then forgotten; inbox reads go
 * through MailboxService + JMAP in-process).
 *
 * Deliberately NOT created here (see README § "Bot decisions"):
 * - `telegram_bindings` — its DDL has `user_id REFERENCES users(id)` and
 *   no `users` table exists; bindings belong to the pairing/dashboard slice.
 * - `telegram_sessions` — ADR-008's grammY session store; no grammY
 *   session state is needed (commands are stateless).
 *
 * `chat_id` is BIGINT (Telegram chat ids fit in a JS safe integer).
 */
export const telegramMailboxes = pgTable(
  "telegram_mailboxes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    chatId: bigint("chat_id", { mode: "number" }).notNull(),
    mailboxId: uuid("mailbox_id")
      .notNull()
      .references(() => mailboxes.id, { onDelete: "cascade" }),
    address: varchar("address", { length: 384 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("telegram_mailboxes_chat_mailbox_unique").on(table.chatId, table.mailboxId),
    index("idx_telegram_mailboxes_chat_id").on(table.chatId),
  ],
);

export type TelegramMailboxRow = typeof telegramMailboxes.$inferSelect;
export type NewTelegramMailboxRow = typeof telegramMailboxes.$inferInsert;
