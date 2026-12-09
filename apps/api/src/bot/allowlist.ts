/**
 * Telegram allowlist — BOT-001 / SEC-006 (env allowlist, not dashboard
 * pairing; see README § "Bot decisions" and gap BOT-G1).
 *
 * The spec pairing flow needs a Web Dashboard (to mint the 8-char token),
 * a `users` table, and `telegram_bindings.user_id` — none of them exist.
 * Smallest honest slice for a single owner: `TELEGRAM_OWNER_CHAT_IDS`,
 * a comma-separated list set at deploy time. Only those chats get
 * command responses.
 *
 * Bootstrap (no dashboard exists to learn a chat id from): `/start`
 * from an UNPAIRED chat replies once with a short "belum dipasangkan"
 * notice that includes the sender's OWN chat id, and executes nothing.
 * That id discloses nothing except what the sender can already see via
 * @userinfobot. All other commands from unpaired chats are silently
 * dropped (SEC-006). The bot token itself is never logged or replied.
 */
import type { Context, MiddlewareFn } from "grammy";
import { parseOwnerChatIds } from "../config/env.js";

export { parseOwnerChatIds };

export function isAllowed(chatId: number | undefined, ownerChatIds: number[]): boolean {
  return chatId !== undefined && ownerChatIds.includes(chatId);
}

/** Unpaired /start reply: names nothing except the sender's own chat id. */
export function unpairedStartText(chatId: number): string {
  return [
    "Bot ini belum dipasangkan untuk chat ini.",
    "",
    `Chat ID kamu: \`${chatId}\``,
    "Berikan ID ini ke pemilik DomiBox untuk dipasangkan, lalu kirim /start lagi.",
  ].join("\n");
}

const START_RE = /^\/start(@\S+)?(\s|$)/;

export function createAllowlistMiddleware(ownerChatIds: number[]): MiddlewareFn<Context> {
  return async (ctx, next) => {
    const chatId = ctx.chat?.id;
    if (isAllowed(chatId, ownerChatIds)) return next();
    const text = ctx.message?.text ?? "";
    if (chatId !== undefined && START_RE.test(text)) {
      await ctx.reply(unpairedStartText(chatId), { parse_mode: "Markdown" });
    }
    // Silently dropped: no reply, no next() (SEC-006).
    return;
  };
}
