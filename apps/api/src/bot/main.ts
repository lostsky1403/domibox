/**
 * DomiBox Telegram bot entrypoint — `node dist/bot/main.js`.
 *
 * Long polling (bot.start()); no webhook in this slice (no public HTTPS
 * on the dev VPS). Requires TELEGRAM_BOT_TOKEN; fails fast without it.
 * Fail fast on Stalwart too (same as the API server): a bot that cannot
 * reach JMAP cannot read any inbox.
 */
import { loadEnv } from "../config/env.js";
import { createDb } from "../db/client.js";
import { MailboxService } from "../modules/mailboxes/service.js";
import { JmapClient } from "../stalwart/jmap-client.js";
import { createBot } from "./bot.js";

async function main(): Promise<void> {
  const env = loadEnv();
  if (!env.telegramBotToken) {
    throw new Error("TELEGRAM_BOT_TOKEN is required to run the bot (set it in the environment)");
  }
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
    token: env.telegramBotToken,
  });

  await jmap.session();

  const shutdown = async (): Promise<void> => {
    await bot.stop();
    process.exit(0);
  };
  process.on("SIGTERM", () => void shutdown());
  process.on("SIGINT", () => void shutdown());

  console.log(
    `DomiBox bot starting (long polling, ${env.telegramOwnerChatIds.length} owner chat(s))`,
  );
  await bot.start();
}

const isMain = process.argv[1]?.endsWith("bot/main.js") ?? false;
if (isMain) {
  main().catch((err: unknown) => {
    console.error(err);
    process.exit(1);
  });
}
