/**
 * DomiBox API — Fastify bootstrap (Phase 1 MBX slice).
 *
 * Endpoints: POST /api/v1/mailboxes, GET /api/v1/mailboxes/{id},
 * GET /api/v1/mailboxes/{id}/messages, /health/live, /health/ready.
 *
 * `buildApp` takes injectable deps so tests can run the real HTTP stack
 * against fakes without a database or Stalwart. `start()` wires the real
 * deps from the environment and is only invoked when the file is run
 * directly (not when imported by tests).
 */
import Fastify, { type FastifyInstance } from "fastify";
import { loadEnv, type AppEnv } from "./config/env.js";
import { createDb, pingDb, type Database } from "./db/client.js";
import { ApiError, errorEnvelope } from "./errors.js";
import { startPurgeWorker } from "./jobs/purge-worker.js";
import { registerMailboxRoutes } from "./modules/mailboxes/routes.js";
import { MailboxService } from "./modules/mailboxes/service.js";
import { registerMessageRoutes } from "./modules/messages/routes.js";
import { JmapClient, JmapError } from "./stalwart/jmap-client.js";

export interface AppDeps {
  env: AppEnv;
  db: Database;
  jmap: JmapClient;
}

export function buildApp(deps: AppDeps): FastifyInstance {
  const { env, db, jmap } = deps;
  const app = Fastify({ logger: { level: env.logLevel } });
  const service = new MailboxService({
    db,
    jmap,
    domainName: env.stalwartDomainName,
    stalwartDomainId: env.stalwartDomainId,
  });

  app.setErrorHandler((err, _request, reply) => {
    if (err instanceof ApiError) {
      return reply.status(err.status).send(errorEnvelope(err));
    }
    if (err && typeof err === "object" && "validation" in err) {
      return reply
        .status(400)
        .send(errorEnvelope(new ApiError(400, "ERR_VALIDATION", "Invalid request")));
    }
    app.log.error(err);
    return reply.status(500).send(errorEnvelope(new ApiError(500, "ERR_INTERNAL", "Internal server error")));
  });

  app.get("/health/live", async () => ({ status: "ok" }));

  app.get("/health/ready", async (_request, reply) => {
    const [dbOk, jmapOk] = await Promise.all([
      pingDb(db),
      jmap
        .session()
        .then(() => true)
        .catch((err: unknown) => {
          if (err instanceof JmapError) return false;
          return false;
        }),
    ]);
    const ready = dbOk && jmapOk;
    return reply.status(ready ? 200 : 503).send({
      status: ready ? "ready" : "not_ready",
      database: dbOk ? "ok" : "down",
      stalwartJmap: jmapOk ? "ok" : "down",
    });
  });

  registerMailboxRoutes(app, service);
  registerMessageRoutes(app, service, jmap);
  return app;
}

async function start(): Promise<void> {
  const env = loadEnv();
  const db = createDb(env.databaseUrl);
  const jmap = new JmapClient(env.stalwartJmapUrl, env.stalwartAdminUser, env.stalwartAdminPassword);
  const app = buildApp({ env, db, jmap });

  // Fail fast if Stalwart is unreachable or the session lacks capabilities.
  await jmap.session();
  const stopPurge = startPurgeWorker(db, jmap, {
    intervalMs: env.purgeIntervalMs,
    graceMs: env.purgeGraceMs,
    log: (msg) => app.log.info(msg),
  });

  await app.listen({ host: env.host, port: env.port });
  app.log.info(`DomiBox API listening on ${env.host}:${env.port}`);

  const shutdown = async (): Promise<void> => {
    stopPurge();
    await app.close();
    process.exit(0);
  };
  process.on("SIGTERM", () => void shutdown());
  process.on("SIGINT", () => void shutdown());
}

const isMain = process.argv[1]?.endsWith("server.js") ?? false;
if (isMain) {
  start().catch((err: unknown) => {
    console.error(err);
    process.exit(1);
  });
}
