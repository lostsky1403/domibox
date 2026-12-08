/**
 * Inline keyboards for the bot.
 *
 * Callback data format: `extend:<mailboxId>:<minutes>` and
 * `delete:<mailboxId>`. Every callback re-checks the allowlist AND that
 * the mailbox belongs to the calling chat (row in `telegram_mailboxes`)
 * before acting — see commands.ts `onCallback`.
 *
 * "Salin Alamat" is a one-tap copy button (Bot API `copy_text`).
 * BOT-G9 resolved at implementation: grammY 1.48.0 exposes
 * `InlineKeyboard.copyText(label, text)` natively, so no fallback
 * callback is needed.
 */
import { InlineKeyboard } from "grammy";

export function extendCallbackData(mailboxId: string, minutes: number): string {
  return `extend:${mailboxId}:${minutes}`;
}

export function deleteCallbackData(mailboxId: string): string {
  return `delete:${mailboxId}`;
}

/** Buttons under a /new reply: one-tap copy, extend +1h, delete. */
export function mailboxKeyboard(mailboxId: string, address: string): InlineKeyboard {
  return new InlineKeyboard()
    .copyText("📋 Salin Alamat", address)
    .row()
    .text("⏱️ Perpanjang 1 Jam", extendCallbackData(mailboxId, 60))
    .text("🗑️ Hapus", deleteCallbackData(mailboxId));
}

/** One row per mailbox in /list: extend +1h, delete. Label uses the local part. */
export function mailboxRowKeyboard(mailboxId: string, address: string): InlineKeyboard {
  const local = address.split("@")[0] ?? address;
  const short = local.length > 14 ? `${local.slice(0, 14)}…` : local;
  return new InlineKeyboard()
    .text(`⏱️ +1 Jam ${short}`, extendCallbackData(mailboxId, 60))
    .text(`🗑️ Hapus ${short}`, deleteCallbackData(mailboxId));
}
