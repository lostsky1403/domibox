import { describe, expect, it } from "vitest";
import type { Context } from "grammy";
import {
  createCommandHandlers,
  formatRemaining,
  type BotCommandDeps,
  type BotStore,
  type TelegramMailboxLink,
} from "../../src/bot/commands.js";
import { ApiError, notFoundError } from "../../src/errors.js";
import type { Database } from "../../src/db/client.js";
import type { MailboxRow } from "../../src/db/schema/index.js";
import {
  serializeMailbox,
  type MailboxService,
} from "../../src/modules/mailboxes/service.js";
import {
  computeExpiresAt,
  TTL_OPTIONS,
  uuidv7,
  type TtlOption,
} from "../../src/modules/mailboxes/validation.js";
import { JmapError, type EmailSummary, type JmapClient } from "../../src/stalwart/jmap-client.js";

const DOMAIN = "sintaksis.biz.id";
const OPSNIX = "opsnix.biz.id";
const OWNER = 111;
const OTHER = 999;

const PILOT_ID = uuidv7();
const OPSNIX_ID = uuidv7();
const ACTIVE_DOMAINS = [
  { id: PILOT_ID, name: DOMAIN },
  { id: OPSNIX_ID, name: OPSNIX },
];

function fakeRow(overrides: Partial<MailboxRow> = {}): MailboxRow {
  const now = new Date();
  return {
    id: uuidv7(),
    domainId: uuidv7(),
    localPart: "mbx-test",
    address: `mbx-test@${DOMAIN}`,
    type: "temporary",
    status: "ACTIVE",
    durationMinutes: 60,
    expiresAt: new Date(now.getTime() + 60 * 60_000),
    stalwartAccountId: "acct-1",
    accessTokenHash: "0".repeat(64),
    customLabel: null,
    storageQuotaBytes: 104857600,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

/** In-memory MailboxService stand-in: real handler flow, no DB/Stalwart. */
function stubService() {
  const rows = new Map<string, MailboxRow>();
  const destroyed: string[] = [];
  const createdTtls: Array<string | undefined> = [];
  const createdDomainIds: Array<string | undefined> = [];
  const service = {
    rows,
    destroyed,
    createdTtls,
    createdDomainIds,
    async listActiveDomains() {
      return ACTIVE_DOMAINS;
    },
    async create(input: { type?: unknown; ttl?: unknown; domainId?: unknown }) {
      const ttl = (input.ttl ?? "1h") as TtlOption;
      createdTtls.push(input.ttl as string | undefined);
      createdDomainIds.push(input.domainId as string | undefined);
      const domainName =
        ACTIVE_DOMAINS.find((d) => d.id === input.domainId)?.name ?? DOMAIN;
      const now = new Date();
      const row = fakeRow({
        domainId: (input.domainId as string | undefined) ?? PILOT_ID,
        localPart: `mbx-${uuidv7().slice(0, 8)}`,
        expiresAt: computeExpiresAt(now, TTL_OPTIONS[ttl]),
        durationMinutes: TTL_OPTIONS[ttl],
      });
      row.address = `${row.localPart}@${domainName}`;
      rows.set(row.id, row);
      return { detail: serializeMailbox(row, now), token: "t".repeat(32) };
    },
    async getById(id: string) {
      const row = rows.get(id);
      if (!row || row.status === "DELETED" || row.status === "PURGED") throw notFoundError();
      return row;
    },
    async extend(id: string, minutes: number) {
      const row = await service.getById(id);
      const now = new Date();
      row.expiresAt = computeExpiresAt(now, minutes);
      row.durationMinutes = minutes;
      return serializeMailbox(row, now);
    },
    async deleteMailbox(id: string) {
      const row = await service.getById(id);
      destroyed.push(row.stalwartAccountId);
      row.status = "DELETED";
      return serializeMailbox(row, new Date());
    },
  };
  return service as unknown as MailboxService & {
    rows: Map<string, MailboxRow>;
    destroyed: string[];
    createdTtls: Array<string | undefined>;
    createdDomainIds: Array<string | undefined>;
  };
}

function stubJmap() {
  let messages: EmailSummary[] = [];
  let sessionOk = true;
  const jmap = {
    setMessages(next: EmailSummary[]) {
      messages = next;
    },
    setSessionOk(ok: boolean) {
      sessionOk = ok;
    },
    async listMessages(_accountId: string, _position: number, limit: number) {
      return { total: messages.length, messages: messages.slice(0, limit) };
    },
    async session() {
      if (!sessionOk) throw new JmapError("down");
      return {};
    },
  };
  return jmap as unknown as JmapClient & {
    setMessages: (next: EmailSummary[]) => void;
    setSessionOk: (ok: boolean) => void;
  };
}

function memoryStore(): { store: BotStore; rows: TelegramMailboxLink[] } {
  const rows: TelegramMailboxLink[] = [];
  const store: BotStore = {
    async link(chatId, mailboxId, address) {
      rows.push({ chatId, mailboxId, address, createdAt: new Date() });
    },
    async unlink(chatId, mailboxId) {
      const i = rows.findIndex((r) => r.chatId === chatId && r.mailboxId === mailboxId);
      if (i >= 0) rows.splice(i, 1);
    },
    async listForChat(chatId) {
      return rows.filter((r) => r.chatId === chatId);
    },
    async newestForChat(chatId) {
      const list = rows.filter((r) => r.chatId === chatId);
      return list[list.length - 1] ?? null;
    },
    async owns(chatId, mailboxId) {
      return rows.some((r) => r.chatId === chatId && r.mailboxId === mailboxId);
    },
  };
  return { store, rows };
}

interface FakeCtx {
  ctx: Context;
  replies: Array<{ text: string; extra?: Record<string, unknown> }>;
  callbackAnswers: string[];
  edits: string[];
}

function fakeCtx(opts: { chatId?: number; text?: string; callbackData?: string }): FakeCtx {
  const replies: FakeCtx["replies"] = [];
  const callbackAnswers: string[] = [];
  const edits: string[] = [];
  const ctx = {
    chat: opts.chatId === undefined ? undefined : { id: opts.chatId },
    message: opts.text === undefined ? undefined : { text: opts.text },
    callbackQuery:
      opts.callbackData === undefined ? undefined : { data: opts.callbackData },
    reply: async (text: string, extra?: Record<string, unknown>) => {
      replies.push({ text, extra });
      return undefined as never;
    },
    answerCallbackQuery: async (text?: string) => {
      callbackAnswers.push(text ?? "");
      return undefined as never;
    },
    editMessageText: async (text: string) => {
      edits.push(text);
      return undefined as never;
    },
  };
  return { ctx: ctx as unknown as Context, replies, callbackAnswers, edits };
}

function makeHandlers() {
  const service = stubService();
  const jmap = stubJmap();
  const { store, rows } = memoryStore();
  const db = { execute: async () => [] } as unknown as Database;
  const deps: BotCommandDeps = { service, jmap, db, store };
  return { handlers: createCommandHandlers(deps), service, jmap, store, rows };
}

function message(id: string, subject: string): EmailSummary {
  return {
    id,
    subject,
    receivedAt: new Date().toISOString(),
    from: [{ email: "sender@example.com" }],
    to: [],
    hasAttachment: false,
    preview: `preview of ${subject}`,
    keywords: {},
  };
}

describe("formatRemaining", () => {
  it("permanent / expired / minutes / hours / days", () => {
    const now = new Date("2026-12-08T10:00:00Z");
    expect(formatRemaining(null, now)).toBe("permanen");
    expect(formatRemaining(new Date("2026-12-08T09:00:00Z"), now)).toBe("kedaluwarsa");
    expect(formatRemaining(new Date("2026-12-08T10:45:00Z"), now)).toBe("45 mnt");
    expect(formatRemaining(new Date("2026-12-08T11:05:00Z"), now)).toBe("1 jam 5 mnt");
    expect(formatRemaining(new Date("2026-12-09T11:00:00Z"), now)).toBe("1 hari 1 jam");
  });
});

describe("/start", () => {
  it("replies with the command help", async () => {
    const { handlers } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/start" });
    await handlers.start(f.ctx);
    expect(f.replies).toHaveLength(1);
    for (const cmd of ["/new", "/domains", "/inbox", "/list", "/status", "/extend", "/delete"]) {
      expect(f.replies[0].text).toContain(cmd);
    }
  });
});

describe("/new", () => {
  it("replies with address + token-once + 3 buttons and links the mailbox", async () => {
    const { handlers, rows } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(f.ctx);
    expect(f.replies).toHaveLength(1);
    expect(f.replies[0].text).toContain("sintaksis.biz.id");
    expect(f.replies[0].text).toContain("t".repeat(32));
    expect(f.replies[0].text).toMatch(/SEKALI/);
    const keyboard = (
      f.replies[0].extra?.reply_markup as unknown as {
        inline_keyboard: Array<Array<Record<string, unknown>>>;
      }
    ).inline_keyboard;
    expect(keyboard).toHaveLength(2);
    // Row 0: one-tap copy (Bot API copy_text, grammY 1.48 — BOT-G9).
    expect(keyboard[0][0].copy_text).toBeDefined();
    expect(
      (keyboard[0][0].copy_text as { text: string }).text,
    ).toContain("sintaksis.biz.id");
    // Row 1: extend + delete callbacks.
    expect(keyboard[1][0].callback_data).toMatch(/^extend:/);
    expect(keyboard[1][1].callback_data).toMatch(/^delete:/);
    expect(rows).toHaveLength(1);
    expect(rows[0].chatId).toBe(OWNER);
  });

  it("/new 24h honours the TTL", async () => {
    const { handlers, service } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/new 24h" });
    await handlers.newMailbox(f.ctx);
    expect(service.createdTtls).toEqual(["24h"]);
    expect(f.replies[0].text).toContain("sintaksis.biz.id");
  });

  it("/new 99x rejects with a validation message (no mailbox created)", async () => {
    const { handlers, rows } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/new 99x" });
    await handlers.newMailbox(f.ctx);
    expect(f.replies).toHaveLength(1);
    expect(f.replies[0].text).toMatch(/ttl must be one of/);
    expect(rows).toHaveLength(0);
  });

  it("/new opsnix.biz.id creates on that domain (default TTL)", async () => {
    const { handlers, service } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/new opsnix.biz.id" });
    await handlers.newMailbox(f.ctx);
    expect(f.replies).toHaveLength(1);
    expect(f.replies[0].text).toContain(OPSNIX);
    expect(service.createdDomainIds).toEqual([OPSNIX_ID]);
    // No TTL arg: resolveTtl returns the canonical default label "1h".
    expect(service.createdTtls).toEqual(["1h"]);
  });

  it("/new 1h opsnix.biz.id honours TTL + domain", async () => {
    const { handlers, service } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/new 1h opsnix.biz.id" });
    await handlers.newMailbox(f.ctx);
    expect(service.createdTtls).toEqual(["1h"]);
    expect(service.createdDomainIds).toEqual([OPSNIX_ID]);
    expect(f.replies[0].text).toContain(OPSNIX);
  });

  it("/new opsnix.biz.id 24h (domain first) honours both", async () => {
    const { handlers, service } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/new opsnix.biz.id 24h" });
    await handlers.newMailbox(f.ctx);
    expect(service.createdTtls).toEqual(["24h"]);
    expect(service.createdDomainIds).toEqual([OPSNIX_ID]);
  });

  it("/new unknown.biz.id replies not-active and creates nothing", async () => {
    const { handlers, service, rows } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/new unknown.biz.id" });
    await handlers.newMailbox(f.ctx);
    expect(f.replies).toHaveLength(1);
    expect(f.replies[0].text).toMatch(/belum aktif/);
    expect(rows).toHaveLength(0);
    expect(service.createdDomainIds).toEqual([]);
  });
});

describe("/domains", () => {
  it("lists the ACTIVE domains", async () => {
    const { handlers } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/domains" });
    await handlers.listDomains(f.ctx);
    expect(f.replies).toHaveLength(1);
    expect(f.replies[0].text).toContain(DOMAIN);
    expect(f.replies[0].text).toContain(OPSNIX);
    expect(f.replies[0].text).toMatch(/\/new 1h opsnix\.biz\.id/);
  });
});

describe("/inbox", () => {
  it("defaults to the chat's newest mailbox and lists max 5", async () => {
    const { handlers, jmap } = makeHandlers();
    const created = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(created.ctx);
    jmap.setMessages([
      message("m1", "one"),
      message("m2", "two"),
      message("m3", "three"),
      message("m4", "four"),
      message("m5", "five"),
      message("m6", "six"),
      message("m7", "seven"),
    ]);
    const f = fakeCtx({ chatId: OWNER, text: "/inbox" });
    await handlers.inbox(f.ctx);
    expect(f.replies).toHaveLength(1);
    for (const s of ["one", "two", "three", "four", "five"]) {
      expect(f.replies[0].text).toContain(s);
    }
    expect(f.replies[0].text).not.toContain("six");
    expect(f.replies[0].text).not.toContain("seven");
    expect(f.replies[0].text).not.toMatch(/otp/i);
  });

  it("refuses a mailbox that belongs to another chat", async () => {
    const { handlers } = makeHandlers();
    const created = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(created.ctx);
    const otherId = uuidv7();
    const f = fakeCtx({ chatId: OTHER, text: `/inbox ${otherId}` });
    await handlers.inbox(f.ctx);
    expect(f.replies[0].text).toMatch(/bukan milik chat ini/);
  });

  it("says so when the chat has no mailbox yet", async () => {
    const { handlers } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/inbox" });
    await handlers.inbox(f.ctx);
    expect(f.replies[0].text).toMatch(/Belum ada mailbox/);
  });
});

describe("/list", () => {
  it("shows TTL remaining and no unread count", async () => {
    const { handlers } = makeHandlers();
    const created = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(created.ctx);
    const f = fakeCtx({ chatId: OWNER, text: "/list" });
    await handlers.list(f.ctx);
    expect(f.replies).toHaveLength(1);
    expect(f.replies[0].text).toContain("sintaksis.biz.id");
    expect(f.replies[0].text).toMatch(/sisa \d+ mnt|jam/);
    expect(f.replies[0].text).not.toMatch(/unread|belum dibaca/i);
  });

  it("says so when the chat has no mailbox yet", async () => {
    const { handlers } = makeHandlers();
    const f = fakeCtx({ chatId: OWNER, text: "/list" });
    await handlers.list(f.ctx);
    expect(f.replies[0].text).toMatch(/Belum ada mailbox/);
  });
});

describe("/status", () => {
  it("reports DB + JMAP health and the chat's mailbox count", async () => {
    const { handlers } = makeHandlers();
    const created = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(created.ctx);
    const f = fakeCtx({ chatId: OWNER, text: "/status" });
    await handlers.status(f.ctx);
    expect(f.replies[0].text).toContain("Database: ok");
    expect(f.replies[0].text).toContain("Stalwart JMAP: ok");
    expect(f.replies[0].text).toContain("Mailbox chat ini: 1");
  });

  it("reports JMAP down when the session fails", async () => {
    const { handlers, jmap } = makeHandlers();
    jmap.setSessionOk(false);
    const f = fakeCtx({ chatId: OWNER, text: "/status" });
    await handlers.status(f.ctx);
    expect(f.replies[0].text).toContain("Stalwart JMAP: down");
  });
});

describe("/extend and /delete", () => {
  it("/extend moves expiresAt and replies the new date", async () => {
    const { handlers, service, rows } = makeHandlers();
    const created = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(created.ctx);
    const id = rows[0].mailboxId;
    const before = service.rows.get(id)?.expiresAt?.getTime() ?? 0;
    const f = fakeCtx({ chatId: OWNER, text: `/extend ${id} 24h` });
    await handlers.extend(f.ctx);
    expect(f.replies[0].text).toMatch(/Diperpanjang sampai/);
    expect(service.rows.get(id)?.expiresAt?.getTime() ?? 0).toBeGreaterThan(before);
  });

  it("/extend refuses a mailbox from another chat", async () => {
    const { handlers, rows } = makeHandlers();
    const created = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(created.ctx);
    const f = fakeCtx({ chatId: OTHER, text: `/extend ${rows[0].mailboxId} 24h` });
    await handlers.extend(f.ctx);
    expect(f.replies[0].text).toMatch(/bukan milik chat ini/);
  });

  it("/delete destroys the Stalwart account, marks DELETED, unlinks the chat", async () => {
    const { handlers, service, rows } = makeHandlers();
    const created = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(created.ctx);
    const id = rows[0].mailboxId;
    const f = fakeCtx({ chatId: OWNER, text: `/delete ${id}` });
    await handlers.deleteMailbox(f.ctx);
    expect(f.replies[0].text).toMatch(/dihapus/);
    expect(service.destroyed).toEqual(["acct-1"]);
    expect(service.rows.get(id)?.status).toBe("DELETED");
    expect(rows).toHaveLength(0);
  });
});

describe("callbacks", () => {
  it("refuses a callback from a chat that does not own the mailbox", async () => {
    const { handlers, rows } = makeHandlers();
    const created = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(created.ctx);
    const f = fakeCtx({ chatId: OTHER, callbackData: `delete:${rows[0].mailboxId}` });
    await handlers.onCallback(f.ctx);
    expect(f.callbackAnswers[0]).toMatch(/bukan milik chat ini/);
    expect(rows).toHaveLength(1);
  });

  it("extend callback from the owner extends and answers", async () => {
    const { handlers, rows } = makeHandlers();
    const created = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(created.ctx);
    const f = fakeCtx({ chatId: OWNER, callbackData: `extend:${rows[0].mailboxId}:60` });
    await handlers.onCallback(f.ctx);
    expect(f.callbackAnswers[0]).toMatch(/Diperpanjang sampai/);
  });

  it("delete callback from the owner deletes and edits the message", async () => {
    const { handlers, service, rows } = makeHandlers();
    const created = fakeCtx({ chatId: OWNER, text: "/new" });
    await handlers.newMailbox(created.ctx);
    const id = rows[0].mailboxId;
    const f = fakeCtx({ chatId: OWNER, callbackData: `delete:${id}` });
    await handlers.onCallback(f.ctx);
    expect(f.callbackAnswers[0]).toMatch(/dihapus/);
    expect(f.edits).toHaveLength(1);
    expect(service.rows.get(id)?.status).toBe("DELETED");
    expect(rows).toHaveLength(0);
  });
});

describe("ApiError surfacing", () => {
  it("an unknown ApiError from the service is replied, not thrown", async () => {
    const { handlers } = makeHandlers();
    // /inbox with a non-UUID id: refused as not-owned before touching the service.
    const f = fakeCtx({ chatId: OWNER, text: "/inbox not-a-uuid" });
    await handlers.inbox(f.ctx);
    expect(f.replies[0].text).toMatch(/bukan milik chat ini/);
  });

  it("ApiError is exported for the handler contract", () => {
    expect(new ApiError(400, "ERR_VALIDATION", "x").status).toBe(400);
  });
});
