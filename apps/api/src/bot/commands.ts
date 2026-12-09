/**
 * Telegram command handlers — /start /new /inbox /list /status
 * /extend /delete + inline-button callbacks.
 *
 * Handlers are pure over injected deps (`BotCommandDeps`), so unit tests
 * can invoke them with a fake grammY ctx + stub service/JMAP/store.
 * The allowlist middleware (allowlist.ts) runs first, so handlers may
 * assume the chat is paired — but they still guard on `ctx.chat` and
 * re-check mailbox ownership on every command/callback, because a chat
 * id alone does not prove it owns a given mailbox id.
 *
 * No OTP anywhere in this slice (OTP center is kept for later):
 * `/inbox` shows from/subject/preview only, and there is no `/otp`
 * command. No plaintext mailbox token is ever persisted — the token is
 * shown once in the `/new` reply and then forgotten.
 */
import { and, desc, eq } from "drizzle-orm";
import type { Context } from "grammy";
import type { Database } from "../db/client.js";
import { pingDb } from "../db/client.js";
import { mailboxes, telegramMailboxes, type TelegramMailboxRow } from "../db/schema/index.js";
import { ApiError } from "../errors.js";
import {
  serializeMailbox,
  type MailboxService,
} from "../modules/mailboxes/service.js";
import { isUuid, resolveTtl } from "../modules/mailboxes/validation.js";
import { JmapError, type JmapClient } from "../stalwart/jmap-client.js";
import { mailboxKeyboard, mailboxRowKeyboard } from "./keyboards.js";

export interface TelegramMailboxLink {
  chatId: number;
  mailboxId: string;
  address: string;
  createdAt: Date;
}

export interface BotStore {
  link(chatId: number, mailboxId: string, address: string): Promise<void>;
  unlink(chatId: number, mailboxId: string): Promise<void>;
  listForChat(chatId: number): Promise<TelegramMailboxLink[]>;
  newestForChat(chatId: number): Promise<TelegramMailboxLink | null>;
  owns(chatId: number, mailboxId: string): Promise<boolean>;
}

function toLink(row: TelegramMailboxRow): TelegramMailboxLink {
  return {
    chatId: row.chatId,
    mailboxId: row.mailboxId,
    address: row.address,
    createdAt: row.createdAt,
  };
}

export function createDrizzleBotStore(db: Database): BotStore {
  return {
    async link(chatId, mailboxId, address) {
      await db.insert(telegramMailboxes).values({ chatId, mailboxId, address });
    },
    async unlink(chatId, mailboxId) {
      await db
        .delete(telegramMailboxes)
        .where(
          and(
            eq(telegramMailboxes.chatId, chatId),
            eq(telegramMailboxes.mailboxId, mailboxId),
          ),
        );
    },
    async listForChat(chatId) {
      const rows = await db
        .select()
        .from(telegramMailboxes)
        .where(eq(telegramMailboxes.chatId, chatId))
        .orderBy(desc(telegramMailboxes.createdAt));
      return rows.map(toLink);
    },
    async newestForChat(chatId) {
      const rows = await db
        .select()
        .from(telegramMailboxes)
        .where(eq(telegramMailboxes.chatId, chatId))
        .orderBy(desc(telegramMailboxes.createdAt))
        .limit(1);
      return rows[0] ? toLink(rows[0]) : null;
    },
    async owns(chatId, mailboxId) {
      const rows = await db
        .select({ id: telegramMailboxes.id })
        .from(telegramMailboxes)
        .where(
          and(
            eq(telegramMailboxes.chatId, chatId),
            eq(telegramMailboxes.mailboxId, mailboxId),
          ),
        )
        .limit(1);
      return rows.length > 0;
    },
  };
}

export interface BotCommandDeps {
  service: MailboxService;
  jmap: JmapClient;
  db: Database;
  store: BotStore;
}

/** Human remaining time, e.g. "45 mnt", "1 jam 5 mnt", "2 hari 3 jam". */
export function formatRemaining(expiresAt: Date | null, now: Date = new Date()): string {
  if (expiresAt === null) return "permanen";
  const ms = expiresAt.getTime() - now.getTime();
  if (ms <= 0) return "kedaluwarsa";
  const totalMinutes = Math.floor(ms / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} hari`);
  if (hours > 0) parts.push(`${hours} jam`);
  if (minutes > 0 || parts.length === 0) parts.push(`${minutes} mnt`);
  return parts.join(" ");
}

/** Args after the command word, e.g. "/new 24h" -> ["24h"]. */
function commandArgs(ctx: Context): string[] {
  const text = ctx.message?.text ?? "";
  const parts = text.trim().split(/\s+/);
  return parts.slice(1);
}

function chatIdOf(ctx: Context): number | undefined {
  return ctx.chat?.id;
}

async function replyError(ctx: Context, err: unknown): Promise<void> {
  if (err instanceof ApiError) {
    await ctx.reply(`Gagal: ${err.message}`);
    return;
  }
  throw err;
}

const HELP = [
  "Halo — DomiBox sudah dipasangkan untuk chat ini.",
  "",
  "Perintah:",
  "/new [durasi] [domain] — buat mailbox sementara (durasi: 10m, 1h, 24h, 7d; default 1h; domain default sintaksis.biz.id)",
  "/domains — daftar domain aktif",
  "/inbox [id] — 5 pesan terbaru (default: mailbox terbaru)",
  "/list — mailbox kamu + sisa waktu",
  "/status — kesehatan API",
  "/extend <id> [durasi] — perpanjang mailbox",
  "/delete <id> — hapus mailbox sekarang",
].join("\n");

export function createCommandHandlers(deps: BotCommandDeps) {
  const { service, jmap, db, store } = deps;

  async function start(ctx: Context): Promise<void> {
    await ctx.reply(HELP);
  }

  async function newMailbox(ctx: Context): Promise<void> {
    const chatId = chatIdOf(ctx);
    if (chatId === undefined) return;
    // Args are order-free: a TTL label (10m/1h/24h/7d) and/or a domain
    // name (contains a dot) — "/new 1h opsnix.biz.id" and
    // "/new opsnix.biz.id 24h" mean the same. Anything else is fed to
    // resolveTtl so the user gets the familiar "ttl must be one of"
    // error (e.g. /new 99x).
    const TTL_LABELS = new Set(["10m", "1h", "24h", "7d"]);
    let ttlArg: string | undefined;
    let domainArg: string | undefined;
    let otherArg: string | undefined;
    for (const arg of commandArgs(ctx)) {
      if (ttlArg === undefined && TTL_LABELS.has(arg)) ttlArg = arg;
      else if (domainArg === undefined && arg.includes(".")) domainArg = arg;
      else if (otherArg === undefined) otherArg = arg;
    }
    let ttl: ReturnType<typeof resolveTtl>["ttl"];
    try {
      // resolveTtl returns the canonical TTL label; pass it back so the
      // service validates the same value (default 1h when no arg given).
      ({ ttl } = resolveTtl({ ttl: otherArg ?? ttlArg }));
    } catch (err) {
      await replyError(ctx, err);
      return;
    }
    let domainId: string | undefined;
    if (domainArg !== undefined) {
      const actives = await service.listActiveDomains();
      const match = actives.find((d) => d.name === domainArg);
      if (!match) {
        await ctx.reply(`Domain ${domainArg} belum aktif di DomiBox.`);
        return;
      }
      domainId = match.id;
    }
    try {
      const { detail, token } = await service.create({ type: "temporary", ttl, domainId });
      await store.link(chatId, detail.id, detail.address);
      const text = [
        "Mailbox baru dibuat.",
        "",
        `\`${detail.address}\``,
        "",
        "Token (hanya ditampilkan SEKALI — simpan baik-baik, token ini",
        "yang dipakai untuk membaca inbox lewat API):",
        `\`${token}\``,
        "",
        `Berlaku sampai: ${detail.expiresAt ?? "—"}`,
      ].join("\n");
      await ctx.reply(text, {
        parse_mode: "Markdown",
        reply_markup: mailboxKeyboard(detail.id, detail.address),
      });
    } catch (err) {
      await replyError(ctx, err);
    }
  }

  async function inbox(ctx: Context): Promise<void> {
    const chatId = chatIdOf(ctx);
    if (chatId === undefined) return;
    const [mailboxIdArg] = commandArgs(ctx);
    let link: TelegramMailboxLink | null = null;
    if (mailboxIdArg !== undefined) {
      if (!isUuid(mailboxIdArg) || !(await store.owns(chatId, mailboxIdArg))) {
        await ctx.reply("Mailbox itu bukan milik chat ini.");
        return;
      }
      const links = await store.listForChat(chatId);
      link = links.find((l) => l.mailboxId === mailboxIdArg) ?? null;
    } else {
      link = await store.newestForChat(chatId);
    }
    if (link === null) {
      await ctx.reply("Belum ada mailbox — kirim /new dulu.");
      return;
    }
    let row;
    try {
      row = await service.getById(link.mailboxId);
    } catch (err) {
      await replyError(ctx, err);
      return;
    }
    let result;
    try {
      result = await jmap.listMessages(row.stalwartAccountId, 0, 5);
    } catch (err) {
      if (err instanceof JmapError) {
        await ctx.reply("Gagal membaca inbox: Stalwart tidak bisa dihubungi.");
        return;
      }
      throw err;
    }
    if (result.messages.length === 0) {
      await ctx.reply(`Inbox ${link.address} masih kosong.`);
      return;
    }
    const lines = [`Inbox ${link.address} (${result.messages.length} pesan terbaru):`, ""];
    for (const [i, m] of result.messages.entries()) {
      const from = m.from[0]?.email ?? m.from[0]?.name ?? "(tidak diketahui)";
      const preview = (m.preview ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
      lines.push(`${i + 1}. ${from} — ${m.subject ?? "(tanpa subjek)"}`);
      lines.push(`   ${m.receivedAt ?? ""}${preview ? ` · ${preview}` : ""}`);
    }
    await ctx.reply(lines.join("\n"));
  }

  async function list(ctx: Context): Promise<void> {
    const chatId = chatIdOf(ctx);
    if (chatId === undefined) return;
    const links = await store.listForChat(chatId);
    if (links.length === 0) {
      await ctx.reply("Belum ada mailbox — kirim /new dulu.");
      return;
    }
    const now = new Date();
    const lines: string[] = [`Mailbox kamu (${links.length}):`, ""];
    const keyboardRows: Array<{ mailboxId: string; address: string }> = [];
    for (const link of links) {
      let detail;
      try {
        const row = await service.getById(link.mailboxId);
        detail = serializeMailbox(row, now);
      } catch {
        // Row deleted/purged without the link: skip it here; the link is
        // cleaned up when /delete runs or the next /list sweep notices it.
        continue;
      }
      const remaining =
        detail.expiresAt !== null
          ? formatRemaining(new Date(detail.expiresAt), now)
          : "permanen";
      lines.push(`• ${link.address} — sisa ${remaining} (${detail.status})`);
      keyboardRows.push({ mailboxId: link.mailboxId, address: link.address });
    }
    if (keyboardRows.length === 0) {
      await ctx.reply("Belum ada mailbox aktif — kirim /new dulu.");
      return;
    }
    // One keyboard, one row per mailbox (extend +1h, delete).
    let keyboard = mailboxRowKeyboard(keyboardRows[0].mailboxId, keyboardRows[0].address);
    for (const row of keyboardRows.slice(1)) {
      keyboard = keyboard.row().text(
        `⏱️ +1 Jam ${(row.address.split("@")[0] ?? "").slice(0, 14)}`,
        `extend:${row.mailboxId}:60`,
      ).text(
        `🗑️ Hapus ${(row.address.split("@")[0] ?? "").slice(0, 14)}`,
        `delete:${row.mailboxId}`,
      );
    }
    await ctx.reply(lines.join("\n"), { reply_markup: keyboard });
  }

  async function listDomains(ctx: Context): Promise<void> {
    const chatId = chatIdOf(ctx);
    if (chatId === undefined) return;
    const actives = await service.listActiveDomains();
    if (actives.length === 0) {
      await ctx.reply("Belum ada domain aktif di DomiBox.");
      return;
    }
    const lines = ["Domain aktif di DomiBox:", ""];
    for (const d of actives) lines.push(`• ${d.name}`);
    lines.push("", "Pakai: /new [durasi] [domain] — contoh: /new 1h opsnix.biz.id");
    await ctx.reply(lines.join("\n"));
  }

  async function status(ctx: Context): Promise<void> {
    const chatId = chatIdOf(ctx);
    if (chatId === undefined) return;
    const [dbOk, jmapOk] = await Promise.all([
      pingDb(db),
      jmap
        .session()
        .then(() => true)
        .catch(() => false),
    ]);
    const count = (await store.listForChat(chatId)).length;
    await ctx.reply(
      [
        "Status DomiBox",
        `Database: ${dbOk ? "ok" : "down"}`,
        `Stalwart JMAP: ${jmapOk ? "ok" : "down"}`,
        `Mailbox chat ini: ${count}`,
      ].join("\n"),
    );
  }

  async function extend(ctx: Context): Promise<void> {
    const chatId = chatIdOf(ctx);
    if (chatId === undefined) return;
    const [mailboxId, durasi] = commandArgs(ctx);
    if (mailboxId === undefined) {
      await ctx.reply("Pakai: /extend <id> [durasi] — contoh: /extend <id> 24h");
      return;
    }
    if (!isUuid(mailboxId) || !(await store.owns(chatId, mailboxId))) {
      await ctx.reply("Mailbox itu bukan milik chat ini.");
      return;
    }
    let minutes: number;
    try {
      ({ minutes } = resolveTtl({ ttl: durasi }));
    } catch (err) {
      await replyError(ctx, err);
      return;
    }
    try {
      const detail = await service.extend(mailboxId, minutes);
      await ctx.reply(`Diperpanjang sampai ${detail.expiresAt ?? "—"}.`);
    } catch (err) {
      await replyError(ctx, err);
    }
  }

  async function deleteMailbox(ctx: Context): Promise<void> {
    const chatId = chatIdOf(ctx);
    if (chatId === undefined) return;
    const [mailboxId] = commandArgs(ctx);
    if (mailboxId === undefined) {
      await ctx.reply("Pakai: /delete <id> — id bisa dilihat di /list.");
      return;
    }
    if (!isUuid(mailboxId) || !(await store.owns(chatId, mailboxId))) {
      await ctx.reply("Mailbox itu bukan milik chat ini.");
      return;
    }
    try {
      const detail = await service.deleteMailbox(mailboxId);
      await store.unlink(chatId, mailboxId);
      await ctx.reply(`Mailbox ${detail.address} dihapus.`);
    } catch (err) {
      await replyError(ctx, err);
    }
  }

  async function onCallback(ctx: Context): Promise<void> {
    const chatId = chatIdOf(ctx);
    const data = ctx.callbackQuery?.data ?? "";
    if (chatId === undefined || data === "") return;
    const [action, mailboxId, arg] = data.split(":");
    if (
      (action !== "extend" && action !== "delete") ||
      mailboxId === undefined ||
      !isUuid(mailboxId) ||
      !(await store.owns(chatId, mailboxId))
    ) {
      await ctx.answerCallbackQuery("Mailbox itu bukan milik chat ini.");
      return;
    }
    try {
      if (action === "extend") {
        const minutes = Number.parseInt(arg ?? "60", 10);
        const detail = await service.extend(mailboxId, minutes);
        await ctx.answerCallbackQuery(`Diperpanjang sampai ${detail.expiresAt ?? "—"}.`);
      } else {
        const detail = await service.deleteMailbox(mailboxId);
        await store.unlink(chatId, mailboxId);
        await ctx.answerCallbackQuery(`Mailbox ${detail.address} dihapus.`);
        try {
          await ctx.editMessageText(`Mailbox ${detail.address} dihapus.`);
        } catch {
          // Message already edited/deleted — the callback answer above
          // already told the user the outcome.
        }
      }
    } catch (err) {
      if (err instanceof ApiError) {
        await ctx.answerCallbackQuery(`Gagal: ${err.message}`);
        return;
      }
      throw err;
    }
  }

  return { start, newMailbox, inbox, list, listDomains, status, extend, deleteMailbox, onCallback };
}
