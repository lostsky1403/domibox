import { describe, expect, it } from "vitest";
import { formatNewMessageNotification, notifyNewMessage } from "../../src/bot/notify.js";
import type { Database } from "../../src/db/client.js";

describe("formatNewMessageNotification (BOT-003 message shape, no OTP yet)", () => {
  it("shows mailbox, sender, subject — and no OTP field", () => {
    const text = formatNewMessageNotification({
      mailboxId: "m1",
      address: "mbx-abc@sintaksis.biz.id",
      from: "alice@example.com",
      subject: "Your code",
    });
    expect(text).toContain("mbx-abc@sintaksis.biz.id");
    expect(text).toContain("alice@example.com");
    expect(text).toContain("Your code");
    expect(text).not.toMatch(/otp/i);
  });

  it("tolerates missing sender/subject", () => {
    const text = formatNewMessageNotification({
      mailboxId: "m1",
      address: "mbx-abc@sintaksis.biz.id",
      from: null,
      subject: null,
    });
    expect(text).toContain("mbx-abc@sintaksis.biz.id");
  });
});

describe("notifyNewMessage (hook stub — NOT wired to any trigger in this slice)", () => {
  it("sends only to chats that own the mailbox and returns the count", async () => {
    const sent: Array<{ chatId: number; text: string }> = [];
    const db = {
      select: () => ({
        from: () => ({
          where: async () => [{ chatId: 111 }, { chatId: 222 }],
        }),
      }),
    } as unknown as Database;
    const count = await notifyNewMessage(
      {
        db,
        sendMessage: async (chatId, text) => {
          sent.push({ chatId, text });
        },
      },
      { mailboxId: "m1", address: "mbx-abc@sintaksis.biz.id", from: "a@b.c", subject: "hi" },
    );
    expect(count).toBe(2);
    expect(sent.map((s) => s.chatId)).toEqual([111, 222]);
    expect(sent[0].text).toContain("mbx-abc@sintaksis.biz.id");
  });

  it("sends nothing (and returns 0) when nobody owns the mailbox", async () => {
    const db = {
      select: () => ({
        from: () => ({
          where: async () => [],
        }),
      }),
    } as unknown as Database;
    let calls = 0;
    const count = await notifyNewMessage(
      {
        db,
        sendMessage: async () => {
          calls += 1;
        },
      },
      { mailboxId: "m1", address: "mbx-abc@sintaksis.biz.id", from: null, subject: null },
    );
    expect(count).toBe(0);
    expect(calls).toBe(0);
  });
});
