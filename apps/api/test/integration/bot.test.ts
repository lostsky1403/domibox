/**
 * Telegram bot — live integration (handler-level, real service + JMAP + DB).
 *
 * Live-gated (DOMIBOX_LIVE_TESTS=1 + DATABASE_URL + STALWART_JMAP_URL +
 * admin credentials), same pattern as the other integration tests. The
 * handlers are invoked with a fake grammY ctx — no real Telegram
 * connection is needed for the command flow; the token check at the
 * bottom is a separate suite gated on TELEGRAM_BOT_TOKEN being set.
 *
 * Every test cleans up after itself: the Stalwart account it created is
 * destroyed (ownership-guarded) and the DB rows (mailbox +
 * telegram_mailboxes link) deleted.
 *
 * Run on the VPS with: npm run test:integration (inside the api
 * container, PoC stack running). Test mail is sent via raw SMTP
 * (node:net) to 127.0.0.1:25 — no SMTP client dependency exists.
 */
import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sql } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { Context } from "grammy";
import { createBot } from "../../src/bot/bot.js";
import {
  createCommandHandlers,
  createDrizzleBotStore,
} from "../../src/bot/commands.js";
import { loadEnv } from "../../src/config/env.js";
import { createDb, type Database } from "../../src/db/client.js";
import { mailboxes, telegramMailboxes } from "../../src/db/schema/index.js";
import { MailboxService } from "../../src/modules/mailboxes/service.js";
import { JmapClient } from "../../src/stalwart/jmap-client.js";
import { destroyMailboxAccount } from "../../src/stalwart/stalwart-accounts.js";
import { describeLive, requireLiveEnv } from "./live.js";

const TEST_CHAT_ID = 123456789;

const LIVE = process.env.DOMIBOX_LIVE_TESTS === "1";
const TOKEN_LIVE = LIVE && !!process.env.TELEGRAM_BOT_TOKEN;
const describeTokenLive = TOKEN_LIVE ? describe : describe.skip;

/** Minimal raw-SMTP send (no dependency): EHLO → MAIL → RCPT → DATA → QUIT. */
async function sendTestMail(to: string, subject: string, body: string): Promise<void> {
  const commands = [
    "EHLO domibox-test.local\r\n",
    "MAIL FROM:<bot-test@domibox.local>\r\n",
    `RCPT TO:<${to}>\r\n`,
    "DATA\r\n",
  ];
  const data =
    `From: bot-test@domibox.local\r\nTo: ${to}\r\n` +
    `Subject: ${subject}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${body}\r\n.\r\n`;
  return new Promise<void>((resolve, reject) => {
    const socket = connect(25, "127.0.0.1");
    let stage = 0;
    let buf = "";
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error("SMTP send timed out"));
    }, 15_000);
    const fail = (err: Error): void => {
      clearTimeout(timer);
      socket.destroy();
      reject(err);
    };
    socket.on("error", fail);
    socket.on("data", (chunk) => {
      buf += chunk.toString("utf-8");
      let idx: number;
      while ((idx = buf.indexOf("\r\n")) >= 0) {
        const line = buf.slice(0, idx);
        buf = buf.slice(idx + 2);
        const code = line.slice(0, 3);
        const finalLine = line.length === 3 || line[3] === " ";
        if (code === "4" || code.startsWith("4") || code.startsWith("5")) {
          fail(new Error(`SMTP error: ${line}`));
          return;
        }
        if (!finalLine) continue; // multiline reply (e.g. EHLO): wait for the last line
        if (stage === 0 && code === "220") {
          socket.write(commands[0]);
          stage = 1;
        } else if (stage === 1 && code === "250") {
          socket.write(commands[1]);
          stage = 2;
        } else if (stage === 2 && code === "250") {
          socket.write(commands[2]);
          stage = 3;
        } else if (stage === 3 && code === "250") {
          socket.write(commands[3]);
          stage = 4;
        } else if (stage === 4 && code === "354") {
          socket.write(data);
          stage = 5;
        } else if (stage === 5 && code === "250") {
          socket.write("QUIT\r\n");
          stage = 6;
        } else if (stage === 6 && code === "221") {
          clearTimeout(timer);
          socket.end();
          resolve();
        }
      }
    });
  });
}

function fakeCtx(text: string) {
  const replies: Array<{ text: string; extra?: Record<string, unknown> }> = [];
  const callbackAnswers: string[] = [];
  const ctx = {
    chat: { id: TEST_CHAT_ID },
    message: { text },
    callbackQuery: undefined,
    reply: async (t: string, extra?: Record<string, unknown>) => {
      replies.push({ text: t, extra });
      return undefined as never;
    },
    answerCallbackQuery: async (t?: string) => {
      callbackAnswers.push(t ?? "");
      return undefined as never;
    },
    editMessageText: async () => undefined as never,
  };
  return { ctx: ctx as unknown as Context, replies, callbackAnswers };
}

describeLive("Telegram bot commands (live)", () => {
  let db: Database;
  let jmap: JmapClient;
  let handlers: ReturnType<typeof createCommandHandlers>;
  const created: Array<{ id: string; localPart: string; stalwartAccountId: string }> = [];

  beforeAll(async () => {
    requireLiveEnv();
    const env = loadEnv();
    db = createDb(env.databaseUrl);
    jmap = new JmapClient(env.stalwartJmapUrl, env.stalwartAdminUser, env.stalwartAdminPassword);
    // Self-sufficient: apply both migrations idempotently (the compose
    // entrypoint already does this, but the test must not depend on it).
    const dir = join(dirname(fileURLToPath(import.meta.url)), "../../src/db/migrations");
    for (const file of ["0001_init.sql", "0002_bot.sql"]) {
      await db.execute(sql.raw(readFileSync(join(dir, file), "utf-8")));
    }
    const service = new MailboxService({
      db,
      jmap,
      domainName: env.stalwartDomainName,
      stalwartDomainId: env.stalwartDomainId,
    });
    handlers = createCommandHandlers({
      service,
      jmap,
      db,
      store: createDrizzleBotStore(db),
    });
  });

  afterEach(async () => {
    for (const item of created.reverse()) {
      try {
        await destroyMailboxAccount(jmap, item.stalwartAccountId, item.localPart);
      } catch (err) {
        console.error(`cleanup: Stalwart destroy failed for ${item.id}:`, err);
      }
      await db.delete(telegramMailboxes).where(eq(telegramMailboxes.mailboxId, item.id));
      await db.delete(mailboxes).where(eq(mailboxes.id, item.id));
    }
    created.length = 0;
  });

  afterAll(async () => {
    // Drizzle Pool: no explicit close in this codebase (server.ts relies
    // on process exit); nothing to do here.
  });

  async function newMailboxViaBot(): Promise<{ id: string; address: string }> {
    const f = fakeCtx("/new");
    await handlers.newMailbox(f.ctx);
    expect(f.replies).toHaveLength(1);
    const match = /`([^`]+@[^`]+)`/.exec(f.replies[0].text);
    expect(match, "reply must contain the address in a code block").not.toBeNull();
    const address = match?.[1] ?? "";
    const links = await db
      .select()
      .from(telegramMailboxes)
      .where(eq(telegramMailboxes.chatId, TEST_CHAT_ID));
    expect(links).toHaveLength(1);
    expect(links[0].address).toBe(address);
    const rows = await db.select().from(mailboxes).where(eq(mailboxes.id, links[0].mailboxId));
    created.push({
      id: rows[0].id,
      localPart: rows[0].localPart,
      stalwartAccountId: rows[0].stalwartAccountId,
    });
    return { id: rows[0].id, address };
  }

  it("/new creates a real mailbox (DB row + Stalwart account + link row)", async () => {
    const mbx = await newMailboxViaBot();
    const rows = await db.select().from(mailboxes).where(eq(mailboxes.id, mbx.id));
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("ACTIVE");
    expect(rows[0].stalwartAccountId).toBeTruthy();
  });

  it("/inbox shows a real test mail sent via SMTP", async () => {
    const mbx = await newMailboxViaBot();
    const subject = `domibox-bot-live-${Date.now()}`;
    await sendTestMail(mbx.address, subject, "hello from the bot live test");
    // Delivery is fast (Phase 1 read back in ~3-5s); poll up to 30s.
    let seen = false;
    for (let attempt = 0; attempt < 10 && !seen; attempt += 1) {
      const f = fakeCtx("/inbox");
      await handlers.inbox(f.ctx);
      expect(f.replies).toHaveLength(1);
      if (f.replies[0].text.includes(subject)) seen = true;
      else await new Promise((r) => setTimeout(r, 3000));
    }
    expect(seen, `/inbox never showed the test mail (${subject})`).toBe(true);
  }, 60_000); // Poll loop runs up to 30s (10 x 3s); must exceed vitest's 5s default when the config testTimeout is not picked up.

  it("/extend moves expiresAt in the DB", async () => {
    const mbx = await newMailboxViaBot();
    const before = await db.select().from(mailboxes).where(eq(mailboxes.id, mbx.id));
    const f = fakeCtx(`/extend ${mbx.id} 24h`);
    await handlers.extend(f.ctx);
    expect(f.replies[0].text).toMatch(/Diperpanjang sampai/);
    const after = await db.select().from(mailboxes).where(eq(mailboxes.id, mbx.id));
    expect(after[0].expiresAt?.getTime() ?? 0).toBeGreaterThan(
      before[0].expiresAt?.getTime() ?? 0,
    );
  });

  it("/delete destroys the Stalwart account and marks the row DELETED", async () => {
    const mbx = await newMailboxViaBot();
    const f = fakeCtx(`/delete ${mbx.id}`);
    await handlers.deleteMailbox(f.ctx);
    expect(f.replies[0].text).toMatch(/dihapus/);
    const rows = await db.select().from(mailboxes).where(eq(mailboxes.id, mbx.id));
    expect(rows[0].status).toBe("DELETED");
    // The account is gone: a second destroy must fail the ownership
    // readback (getAccountName throws on the unknown id).
    await expect(
      destroyMailboxAccount(jmap, rows[0].stalwartAccountId, rows[0].localPart),
    ).rejects.toThrow();
  });
});

describeTokenLive("Telegram bot token (live)", () => {
  it("createBot with the real token reaches Telegram (getMe)", async () => {
    requireLiveEnv();
    const env = loadEnv();
    const db = createDb(env.databaseUrl);
    const jmap = new JmapClient(env.stalwartJmapUrl, env.stalwartAdminUser, env.stalwartAdminPassword);
    const service = new MailboxService({
      db,
      jmap,
      domainName: env.stalwartDomainName,
      stalwartDomainId: env.stalwartDomainId,
    });
    const bot = createBot({
      service,
      jmap,
      db,
      ownerChatIds: env.telegramOwnerChatIds,
      token: env.telegramBotToken ?? "",
    });
    const me = await bot.api.getMe();
    expect(typeof me.username).toBe("string");
    expect(me.is_bot).toBe(true);
  });
});

describe("placeholder (keeps the file valid when live tests are skipped)", () => {
  it("live suite is gated, not silently passing", () => {
    expect(true).toBe(true);
  });
});
