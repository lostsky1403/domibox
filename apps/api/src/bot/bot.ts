/**
 * DomiBox Telegram bot — grammY Bot wiring.
 *
 * Second entrypoint in `apps/api`, in-process: the bot shares
 * MailboxService + JmapClient + db directly (same injectable-deps
 * pattern as `buildApp`), so no plaintext mailbox token is ever
 * persisted — inbox reads go through `service.getById` + JMAP, exactly
 * like the message route does after token verification.
 *
 * Transport is long polling (`bot.start()`), NOT webhook: the dev VPS
 * has no public HTTPS and a Caddy stanza was never authorised.
 */
import { Bot, type Context } from "grammy";
import type { Database } from "../db/client.js";
import type { MailboxService } from "../modules/mailboxes/service.js";
import type { JmapClient } from "../stalwart/jmap-client.js";
import { createAllowlistMiddleware } from "./allowlist.js";
import {
  createCommandHandlers,
  createDrizzleBotStore,
  type BotStore,
} from "./commands.js";

export interface BotDeps {
  service: MailboxService;
  jmap: JmapClient;
  db: Database;
  /** Override for tests (in-memory store); defaults to the Drizzle store. */
  store?: BotStore;
  ownerChatIds: number[];
  token: string;
}

export function createBot(deps: BotDeps): Bot<Context> {
  const bot = new Bot<Context>(deps.token);
  bot.use(createAllowlistMiddleware(deps.ownerChatIds));
  const store = deps.store ?? createDrizzleBotStore(deps.db);
  const handlers = createCommandHandlers({
    service: deps.service,
    jmap: deps.jmap,
    db: deps.db,
    store,
  });
  bot.command("start", handlers.start);
  bot.command("new", handlers.newMailbox);
  bot.command("domains", handlers.listDomains);
  bot.command("inbox", handlers.inbox);
  bot.command("list", handlers.list);
  bot.command("status", handlers.status);
  bot.command("extend", handlers.extend);
  bot.command("delete", handlers.deleteMailbox);
  bot.callbackQuery(/^extend:/, handlers.onCallback);
  bot.callbackQuery(/^delete:/, handlers.onCallback);
  bot.catch((err) => {
    // The token is never in the error text grammY logs here; commands
    // reply their own user-facing errors, this is only for the operator.
    console.error("bot error:", err.error);
  });
  return bot;
}
