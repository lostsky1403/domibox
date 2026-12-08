/**
 * Push hook for the future INB-001 ingestion worker (BOT-003).
 *
 * BOT-003 push needs an ingestion trigger: something must notice a new
 * mail arrives and call the bot. That trigger is INB-001, which has no
 * contract and no worker, so this slice is pull-only (commands) and this
 * module is ONLY the send logic — pure over a mailbox→chat lookup in
 * `telegram_mailboxes`, ready for the future worker to call. It is NOT
 * wired to any trigger in this slice.
 *
 * No OTP field in the notification until the OTP slice lands (BOT-G4).
 */
import { eq } from "drizzle-orm";
import type { Database } from "../db/client.js";
import { telegramMailboxes } from "../db/schema/index.js";

export interface NotifyDeps {
  db: Database;
  sendMessage: (chatId: number, text: string) => Promise<void>;
}

export interface NewMessageInfo {
  mailboxId: string;
  address: string;
  from: string | null;
  subject: string | null;
}

export function formatNewMessageNotification(info: NewMessageInfo): string {
  return [
    `📬 Pesan baru di ${info.address}`,
    `Dari: ${info.from ?? "(tidak diketahui)"}`,
    `Subjek: ${info.subject ?? "(tanpa subjek)"}`,
  ].join("\n");
}

/**
 * Send the new-message notice to every chat that owns the mailbox.
 * Returns the number of chats notified (0 when nobody owns it).
 */
export async function notifyNewMessage(deps: NotifyDeps, info: NewMessageInfo): Promise<number> {
  const rows = await deps.db
    .select({ chatId: telegramMailboxes.chatId })
    .from(telegramMailboxes)
    .where(eq(telegramMailboxes.mailboxId, info.mailboxId));
  const text = formatNewMessageNotification(info);
  for (const row of rows) {
    await deps.sendMessage(row.chatId, text);
  }
  return rows.length;
}
