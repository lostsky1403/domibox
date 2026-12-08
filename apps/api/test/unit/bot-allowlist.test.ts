import { describe, expect, it, vi } from "vitest";
import type { Context } from "grammy";
import {
  createAllowlistMiddleware,
  isAllowed,
  parseOwnerChatIds,
  unpairedStartText,
} from "../../src/bot/allowlist.js";

describe("parseOwnerChatIds (TELEGRAM_OWNER_CHAT_IDS)", () => {
  it("parses a comma-separated list, ignoring spaces", () => {
    expect(parseOwnerChatIds("111, 222,333")).toEqual([111, 222, 333]);
  });

  it("empty/missing means nobody paired yet", () => {
    expect(parseOwnerChatIds("")).toEqual([]);
    expect(parseOwnerChatIds(undefined)).toEqual([]);
    expect(parseOwnerChatIds("   ")).toEqual([]);
  });

  it("rejects a non-numeric entry (fail fast, not a silent nobody-paired)", () => {
    expect(() => parseOwnerChatIds("111,abc")).toThrow(/non-numeric/);
  });

  it("rejects an empty entry", () => {
    expect(() => parseOwnerChatIds("111,,222")).toThrow(/empty entry/);
  });
});

describe("isAllowed", () => {
  it("allows a listed chat, drops everything else", () => {
    expect(isAllowed(111, [111, 222])).toBe(true);
    expect(isAllowed(999, [111, 222])).toBe(false);
    expect(isAllowed(undefined, [111])).toBe(false);
    expect(isAllowed(111, [])).toBe(false);
  });
});

describe("unpairedStartText", () => {
  it("names only the sender's own chat id", () => {
    const text = unpairedStartText(123456789);
    expect(text).toContain("123456789");
    expect(text).not.toMatch(/token/i);
    expect(text).not.toMatch(/password/i);
  });
});

function fakeCtx(chatId: number | undefined, text: string) {
  const replies: string[] = [];
  const ctx = {
    chat: chatId === undefined ? undefined : { id: chatId },
    message: { text },
    reply: async (t: string) => {
      replies.push(t);
      return undefined as never;
    },
  };
  return { ctx: ctx as unknown as Context, replies };
}

describe("createAllowlistMiddleware (SEC-006)", () => {
  it("lets a paired chat through to next()", async () => {
    const middleware = createAllowlistMiddleware([111]);
    const { ctx } = fakeCtx(111, "/new");
    const next = vi.fn(async () => {});
    await middleware(ctx, next);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("unpaired /start replies once with the sender's own chat id and executes nothing", async () => {
    const middleware = createAllowlistMiddleware([111]);
    const { ctx, replies } = fakeCtx(999, "/start");
    const next = vi.fn(async () => {});
    await middleware(ctx, next);
    expect(next).not.toHaveBeenCalled();
    expect(replies).toHaveLength(1);
    expect(replies[0]).toContain("999");
  });

  it("unpaired /start@botname is treated as /start", async () => {
    const middleware = createAllowlistMiddleware([111]);
    const { ctx, replies } = fakeCtx(999, "/start@domibox_bot");
    const next = vi.fn(async () => {});
    await middleware(ctx, next);
    expect(next).not.toHaveBeenCalled();
    expect(replies).toHaveLength(1);
  });

  it("every other unpaired command is silently dropped (no reply, no next)", async () => {
    const middleware = createAllowlistMiddleware([111]);
    for (const text of ["/new", "/inbox", "/list", "/status", "/extend x", "/delete x"]) {
      const { ctx, replies } = fakeCtx(999, text);
      const next = vi.fn(async () => {});
      await middleware(ctx, next);
      expect(next).not.toHaveBeenCalled();
      expect(replies).toHaveLength(0);
    }
  });
});
