# DomiBox API — MBX slice + Telegram bot slice

Fastify v4 + TypeScript + PostgreSQL 16 + Drizzle ORM. Node 24 (Alpine in
the container). The MBX slice implements **MBX-001** (create a mailbox) and
**INB-004** (list a mailbox's messages, JMAP-direct), plus the MBX-005
purge-worker sweep skeleton. The bot slice adds a single-owner Telegram
bot (**BOT-001/002/005**, pull-only) as a second entrypoint in the same
package: `/start /new /inbox /list /status /extend /delete` via grammY
long polling. No OTP in the bot yet (OTP center is kept for later), no
push yet (needs INB-001). Everything else in the OpenAPI surface
(domains, auth, OTP, global inbox, delete/extend/convert HTTP routes) is
a later slice.

> **Status: LIVE VERIFICATION PENDING.** No test in this slice has been run
> against a live Stalwart or Postgres yet — the authoring host has no Node.
> A verifier must deploy this branch on the VPS and run a real
> mailbox-create + test-mail + inbox-read before merge. See
> "How to verify" below.

## Run

```sh
cp .env.example .env        # fill in the Stalwart admin credentials
npm ci
npm run db:migrate          # applies migrations 0001_init + 0002_bot
npm run dev                 # or: npm run build && npm start
```

Bot (needs `TELEGRAM_BOT_TOKEN` + `TELEGRAM_OWNER_CHAT_IDS` in `.env`):

```sh
npm run build && npm run bot   # node dist/bot/main.js (long polling)
```

With Docker Compose (from the repo root, see `infra/app/`):

```sh
cp infra/app/.env.example infra/app/.env   # fill in STALWART_ADMIN_PASSWORD
docker compose -f infra/app/docker-compose.yml up --build
```

Health: `GET /health/live` (always 200 when the process is up),
`GET /health/ready` (200 only when Postgres + Stalwart JMAP both answer).

## Endpoints

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| `POST` | `/api/v1/mailboxes` | none (see Decision 5) | Body: `type` (temporary\|permanent, default temporary), `localPart?`, `ttl?` (`10m`\|`1h`\|`24h`\|`7d`, default `1h`) or `durationMinutes?`, `label?`, `domainId?` (UUID or domain name; default pilot `sintaksis.biz.id`; must be ACTIVE). 201 returns the mailbox **plus its 32-char token, once**. |
| `GET` | `/api/v1/mailboxes/{id}` | none | Mailbox detail. `messageCount` is 0 until INB-001 (see below). |
| `GET` | `/api/v1/mailboxes/{id}/messages?page=1&limit=20` | `X-Mailbox-Token` | Newest first. 401 bad token, 410 expired mailbox, 502 Stalwart failure. |

Error envelope (OpenAPI `ErrorEnvelope`): `{ success: false, error: { code,
message, details?, timestamp } }`. Codes: `ERR_VALIDATION` (400),
`ERR_MAILBOX_TOKEN_INVALID` (401), `ERR_MAILBOX_NOT_FOUND` (404),
`ERR_MAILBOX_CONFLICT` (409), `ERR_MAILBOX_EXPIRED` (410),
`ERR_STALWART_COMMUNICATION` (502), `ERR_DOMAIN_NOT_CONFIGURED` (500),
`ERR_INTERNAL` (500).

## Decisions (provisional — need owner ratification at merge)

All 12 ADRs are unaccepted (Gate 3 approved the doc baseline only,
DEC-008), so every choice below is a decision this slice makes and
documents, not a ratified fact.

1. **Provisioning: dedicated Stalwart account per mailbox.** Proven live by
   the PoC (`x:Account/set` create with alias + password credential).
   DEVIATES from ADR-003's shared-ingestion-account + alias-patch model,
   which was never executed live. A third option — Stalwart v1.1.1 native
   masked email — exists but is unevaluated; noted, not adopted.
2. **Read path: JMAP-direct** (`Email/query` + `Email/get` against Stalwart,
   proven by the PoC). The DB-ingestion webhook/pipe (INB-001) has no
   specified contract and is OUT of this slice — hence no `messages` table.
3. **TTL options: `10m` / `1h` / `24h` / `7d`** per the functional spec and
   SRS. OpenAPI's free-form `durationMinutes` is a known mismatch (see
   "Spec gaps").
4. **Endpoint: `POST /api/v1/mailboxes` with a `type` enum** (OpenAPI
   canonical). The api-spec/SRS variant `POST /mailboxes/temporary` is the
   conflict — not implemented.
5. **Auth: inbox read via `X-Mailbox-Token`** (ADR-009). Creation returns
   the 32-char token ONCE in the 201 response — a deviation, because
   OpenAPI's `MailboxDetailResponse` has no token field (without it the
   client could never read its own inbox). Creation itself is
   **unauthenticated** in this slice: the API binds loopback-only and there
   is no admin auth system yet. **Known limitation:** admin auth is a later
   slice and must land before this API is exposed beyond loopback.
6. **Local-part validation** (no rule specified anywhere — chosen default):
   lowercase `[a-z0-9._-]`, 1–64 chars, must start and end alphanumeric, no
   consecutive dots. Random local part = `mbx-` + 12 lowercase hex chars.
7. **Schema (reconciled; DDL and OpenAPI contradict each other):**
   `mailboxes` with `id` UUIDv7, `domain_id`, `local_part`, `address`
   UNIQUE, `type` temporary/permanent, `status`
   ACTIVE/EXPIRED/DELETED/PURGED/PERMANENT (functional-spec state machine),
   `stalwart_account_id` TEXT (the Stalwart-account mapping — no doc names
   this column), `access_token_hash` CHAR(64) (SHA-256), `expires_at`,
   `storage_quota_bytes` default 104857600 (100 MiB, chosen default, no doc
   specifies a quota), `created_at`. `domains`: `id`, `name`, `status`,
   `verification_token`. Seed pilot domain `sintaksis.biz.id` ACTIVE
   (verified live via DNS/MX in Stage B). **No `messages` table** in this
   slice (JMAP-direct read needs no DB inbox; it belongs to INB-001).
8. **Networking — api on host network (fixed 8 Dec 2026, live
   verification):** the PoC Stalwart admin binds 127.0.0.1 only, by
   design; a bridge-networked container cannot reach host loopback
   (`host.docker.internal` resolves to the host gateway IP, which Stalwart
   does not listen on — the as-shipped compose crashed the API on startup
   with ConnectTimeoutError). The api service therefore uses
   `network_mode: host`, binds 127.0.0.1:18083, and reaches JMAP at
   `http://127.0.0.1:18082/jmap/`. Postgres gets a loopback-only published
   port (127.0.0.1:5432) so the host-networked api can reach it. Nothing
   is exposed off-host. Compose project `domibox-app`, fully separate from
   `domibox-poc` — PoC files, containers, volumes and network are never
   touched. A production topology should put the Stalwart admin on a
   private Docker network instead of host loopback; that is a later slice.
9. **Stack pins:** Node 24 (`node:24-alpine`), Fastify v4, TypeScript,
   PostgreSQL 16-alpine, Drizzle ORM (chosen; docs list
   Drizzle/Kysely/Prisma unpinned), pino logging, Vitest + Supertest.
10. **Migration runs at container start (fixed 8 Dec 2026, live
    verification):** the as-shipped image could not migrate at all —
    `dist/db/migrate.js` failed ENOENT because tsc does not copy the .sql
    file, and compose never ran migrations (the first mailbox create 500'd
    on missing tables). The Dockerfile now copies `0001_init.sql` (and
    `0002_bot.sql`) into `dist/db/`, and `docker-entrypoint.sh` runs
    `node dist/db/migrate.js` before the server (idempotent, safe on every
    start). Local dev still uses `npm run db:migrate`.
11. **Multi-domain (DOM slice — opsnix prover, 9 Dec 2026):**
    `MailboxService` resolves the domain per request from `domainId`
    (UUID or domain name; default pilot `sintaksis.biz.id`), requires
    `status = ACTIVE`, and caches Stalwart domain ids per domain name
    (lazy map — one `x:Domain/query` per domain per process). The
    pilot-only gate in `POST /api/v1/mailboxes` is removed. Bot
    `/new [durasi] [domain]` takes order-free args and `/domains` lists
    ACTIVE domains; `/new` without a domain still means the pilot. No
    schema or compose change. Domain rows are registered by the
    verification runbook only after live verification passes for that
    domain — never by migration (an ACTIVE row ahead of proof would be
    the same lie the MBX slice refused). Design doc:
    `domibox-second-domain-design.md` (workspace, not in repo).

## Bot decisions (provisional — need owner ratification at merge)

1. **Long polling, not webhook.** Spec + ADR say webhook over HTTPS. The
   dev VPS has no public HTTPS endpoint for Telegram to call, and a Caddy
   stanza was never authorised. grammY long polling (`bot.start()`) needs
   only outbound HTTPS from the VPS and is the standard single-owner
   setup. The spec'd `POST /api/v1/telegram/webhook` endpoint is a later
   slice, landing with production HTTPS deployment.
2. **Bot in-process in `apps/api`, second entrypoint** (`src/bot/`,
   `node dist/bot/main.js`). It shares the service layer — no HTTP
   bot→API calls — so no plaintext mailbox token is ever persisted: the
   token is shown once in the `/new` reply and then forgotten; inbox reads
   go through `service.getById` + JMAP in-process.
3. **Env allowlist instead of dashboard pairing.** `/pair` is OUT: the
   spec pairing flow needs a Web Dashboard (to mint the 8-char token), a
   `users` table, and `telegram_bindings.user_id` — none exist.
   `TELEGRAM_OWNER_CHAT_IDS` is the allowlist (BOT-001/SEC-006).
   Bootstrap: unpaired `/start` replies once with the sender's OWN chat
   id and executes nothing; every other unpaired update is silently
   dropped. A chat id is not a secret; the bot token is never logged or
   replied.
4. **`telegram_mailboxes` table only** (migration 0002, additive). No
   `telegram_bindings` (its DDL has `user_id REFERENCES users(id)` and no
   `users` table exists), no `telegram_sessions` (no grammY session state
   is needed — commands are stateless).
5. **Service-level extend/delete, no new HTTP endpoints.**
   `MailboxService.extend(id, minutes)` and `deleteMailbox(id)` are used
   by the bot in-process only; the API still exposes only create + get.
   WEB adds the routes later.
6. **Pull-only; push stubbed.** BOT-003 push needs an ingestion trigger
   (INB-001), which has no contract and no worker. `src/bot/notify.ts`
   provides `notifyNewMessage()` — send logic over a mailbox→chat lookup,
   unit-tested with a fake sender — NOT wired to any trigger in this
   slice, and the PR must say so plainly.
7. **Unread count omitted from `/list`** — `messageCount` is honestly 0
   until INB-001; the count is omitted rather than fabricated.
8. **`/otp` OUT** — OTP center is kept for later; `/inbox` shows no OTP
   and there is no "Salin OTP" button until that slice lands.
9. **Unpaired `/start` reveals the sender's own chat id** — bootstrap
   only, discloses nothing else (BOT-001/SEC-006 note).
10. **grammY `1.48.0`, pinned exact**; no session or rate-limiter plugins
    (the single-owner allowlist is the control). "Salin Alamat" is a
    one-tap copy button (Bot API `copy_text`) — grammY 1.48.0 exposes
    `InlineKeyboard.copyText(label, text)` natively, so BOT-G9 is resolved
    in favour of one-tap copy, no fallback callback needed.
11. **Bot service env fixed (8 Dec, pre-merge fix for the live-verification blocker):** `DATABASE_URL` and `STALWART_ADMIN_PASSWORD` in the bot service of `infra/app/docker-compose.yml` were the literal string `<redacted>`, so the bot container exited 1 on start (`getaddrinfo EAI_AGAIN`). Both lines now mirror the api service exactly, so the bot reaches the same Postgres and Stalwart admin as the API. After the push, re-check the pushed file via raw GitHub fetch to confirm the fixed lines survived the push path.

## Bot spec gaps (BOT-G1..G9, continuing the OTP-G series)

- **BOT-G1 — Pairing as spec'd cannot run.** The flow needs a Web
  Dashboard to mint the 8-char token, a `users` table, and
  `telegram_bindings.user_id` — none exist. Slice uses the env allowlist;
  real pairing belongs to the dashboard slice.
- **BOT-G2 — Webhook vs polling.** Tech spec §1 + SRS §4.2 + api-spec all
  say webhook HTTPS; the dev VPS has no public HTTPS and the Caddy stanza
  was never authorised. Slice polls; webhook is a production-deployment
  decision, not a bot-code decision.
- **BOT-G3 — Push has no trigger.** BOT-003 / NFR-006 (≤2s push) assume an
  ingestion pipeline that notices new mail. INB-001 has no contract and no
  worker, so push latency is unmeasurable and push itself is out of this
  slice; only the `notifyNewMessage` hook is stubbed.
- **BOT-G4 — `/otp` + BOT-004 depend on the OTP center**, which Fikri
  kept for later (8 Dec 13:24). No OTP in `/inbox`, no "Salin OTP"
  button, until that slice lands.
- **BOT-G5 — MBX-002/MBX-004 (extend/delete) are not in the API.** Only
  POST create + GET by id exist. Slice adds service methods used
  in-process only; no HTTP routes (WEB adds them later).
- **BOT-G6 — Unread count needs INB-001.** BOT-005 acceptance asks for
  unread counts; `messageCount` is honestly 0 (Phase 1 TODO) and there is
  no DB inbox to count from. `/list` omits the count rather than
  fabricating it.
- **BOT-G7 — `telegram_bindings` FK points at nothing.** DDL says
  `user_id REFERENCES users(id)` but no `users` table exists in code or
  migration 0001. Bindings table deferred to the pairing slice.
- **BOT-G8 — Doc contradictions.** (a) ADR-008 cites SEC-005 for the owner
  allowlist, but SEC-005 is HTML sanitisation/anti-XSS; the allowlist
  control is SEC-006. (b) Deployment-spec puts `TELEGRAM_BOT_TOKEN` in
  the `api` service env yet defines no bot service — it predates any bot
  architecture. Both flagged for docs governance.
- **BOT-G9 — "Salin" button mechanics: RESOLVED at implementation.**
  Bot API `copy_text` inline buttons ARE exposed by the pinned grammY
  1.48.0 (`InlineKeyboard.copyText`); one-tap copy is used, no fallback
  callback needed.

## Spec gaps hit while building

- **DDL vs OpenAPI, `domains` column:** DDL says `domain_name`, JMAP
  `x:Domain` objects and OpenAPI say `name`/`domainName`. This slice uses
  `name`. Ratify one name at merge.
- **Status enums disagree three ways:** DDL `active|expired|suspended`,
  OpenAPI `active|expired|suspended`, functional spec
  `ACTIVE|EXPIRED|DELETED|PURGED|PERMANENT`. The spec's machine is the only
  one that can express MBX-004/MBX-005, so the DB stores it and the API
  serialises lowercase. `suspended` has no meaning in the state machine and
  is not implemented.
- **OpenAPI `durationMinutes` vs spec TTL enum:** the slice accepts both
  spellings (`ttl` or `durationMinutes`), requires `durationMinutes` to
  equal 10/60/1440/10080, defaults to 60, and 400s when both disagree.
- **OpenAPI `MailboxDetailResponse` has no token field** (see Decision 5).
- **`messageCount` in `GET /mailboxes/{id}` is 0** in this slice. The honest
  value would need an `Email/query` count per mailbox; wiring it is a
  one-line follow-up once the verifier confirms the admin account can query
  per-account totals. It is 0 with a TODO, not a fabricated count.
- **INB-004 message shape:** the OpenAPI `MessageDetailResponse` assumes a
  DB message with `bodyText`/`bodyHtmlSanitized`/`extractedOtp`. JMAP-direct
  returns `preview` (mapped to `bodyText`), no HTML body and no OTP yet —
  `bodyHtmlSanitized` is null, `extractedOtp` null, `hasOtp` false until the
  OTP-extraction slice lands.
- **No admin password rotation story:** the per-mailbox Stalwart password is
  generated at creation, used once for the account create, and never
  stored. Inbox reads use the admin account + `accountId`, so the mailbox
  password is never needed again — but there is no rotation/recovery flow
  if the admin credential changes. Later slice.

## Tests

```sh
npm run test:unit          # always runnable, mocked transport, no services
npm run test:integration   # live only: DOMIBOX_LIVE_TESTS=1 + DATABASE_URL
                           # + STALWART_JMAP_URL + admin credentials
```

Unit (94 tests, all green): local-part/TTL/token/UUIDv7 rules, JMAP strict
validation with a mocked transport (every call id exactly once,
method-name match, `type:"error"` fails, non-empty
`notCreated`/`notUpdated`/`notDestroyed` fails, `Foo/get` accepts `list`
or `data`), error-envelope mapping (409/410/502), purge helpers, plus the
bot slice (34 tests): allowlist parsing + unpaired /start reply + silent
drop, command handlers with a fake ctx + stub service/JMAP (token-once +
3 buttons, TTL handling, inbox max 5, ownership refusals, extend/delete,
callbacks), notify hook (send-only-to-owners, 0 when unowned), plus the
DOM slice (14 tests): per-domain resolve in the service (UUID + name,
unknown/non-ACTIVE/non-string domainId 400s, per-name Stalwart-id cache,
`listActiveDomains` only-ACTIVE sorted) and bot domain args
(`/new <domain>`, `/new 1h <domain>` either order, unknown domain refused,
`/domains` list) — the service tests use a fake Drizzle-shaped db and a
real JmapClient over a mocked transport.
Integration (Supertest, live-gated, each test destroys its Stalwart
account ownership-guarded and deletes its DB row): mailbox create
(random/custom/permanent), 409 conflict, 400s, 404, message list (empty
inbox, 401s, limit validation), JMAP session + domain resolve +
throwaway account create/destroy, plus bot commands live (`/new` creates
a real mailbox, `/inbox` shows a real SMTP test mail, `/extend` moves
`expiresAt`, `/delete` destroys the account + marks DELETED) and a
`getMe` token check (skipped unless `TELEGRAM_BOT_TOKEN` is set).

## How to verify (for the verifier, on the VPS)

1. `docker compose -f infra/app/docker-compose.yml up --build -d` (PoC
   stack must be RUNNING first — the API talks to its JMAP on 18082).
   The migration runs automatically at container start; no manual psql.
2. `curl localhost:18083/health/ready` → 200, `database: ok`,
   `stalwartJmap: ok`.
3. `curl -X POST localhost:18083/api/v1/mailboxes -d '{"ttl":"10m"}'` →
   201 with address + token. Save the token — it is shown once.
4. Send a test mail to that address (from outside, via SMTP 25, or via
   `swaks` from the VPS), then
   `curl localhost:18083/api/v1/mailboxes/<id>/messages -H "X-Mailbox-Token: <token>"`
   → the message listed, newest first.
5. `npm run test:integration` inside the api container with
   `DOMIBOX_LIVE_TESTS=1`.
6. Check no stray `mbx-*` accounts remain in Stalwart afterwards
   (`x:Account/query` or the purge sweep after the 10m TTL expires).

### Bot (needs a real token + Fikri's chat)

7. Create the bot via @BotFather (name/username are Fikri's choice) and
   put the token in `.env` as `TELEGRAM_BOT_TOKEN` (via the Secure Vault,
   never in chat). The `bot` service starts with the stack in step 1.
8. Send `/start` to the bot from Fikri's Telegram: it replies once with
   his chat id ("belum dipasangkan"). Paste that id into `.env` as
   `TELEGRAM_OWNER_CHAT_IDS` and restart the bot
   (`docker compose -f infra/app/docker-compose.yml restart bot`).
9. `/start` again → paired help. `/new` → real mailbox (address + token
   shown once). Send a test mail to it, `/inbox` → the mail listed.
   `/extend <id> 24h`, `/list`, `/status`, `/delete <id>` — each replies
   in seconds. An unknown chat's commands are silently dropped (send
   `/start` from another account to check: one "belum dipasangkan" reply
   with its own chat id, nothing else).
10. `npm run test:integration` also runs the bot live tests (needs
    `TELEGRAM_BOT_TOKEN` set for the `getMe` check; the command tests
    use a fake ctx against the real service/JMAP/DB).

## Layout

```
src/
  server.ts               Fastify bootstrap, /health/live + /health/ready
  config/env.ts           env parsing (fail fast on missing required vars)
  db/client.ts            Drizzle + pg Pool
  db/schema/              domains + mailboxes + telegram_mailboxes (Drizzle)
  db/migrations/0001_init.sql   DDL + pilot-domain seed
  db/migrations/0002_bot.sql    telegram_mailboxes (additive, idempotent)
  db/migrate.ts           minimal idempotent migration runner (0001, 0002)
  errors.ts               ApiError + OpenAPI error envelope
  modules/mailboxes/      validation (local part/TTL/token/UUIDv7),
                          service (create/get/extend/deleteMailbox,
                          compensating Stalwart cleanup),
                          routes (POST/GET)
  modules/messages/       GET .../messages (INB-004, X-Mailbox-Token)
  bot/                    grammY bot: bot.ts (wiring), main.ts (polling
                          entrypoint), commands.ts (handlers + BotStore),
                          keyboards.ts, allowlist.ts, notify.ts (push hook
                          stub, NOT wired to any trigger)
  stalwart/jmap-client.ts JMAP client, strict validation ported from the PoC
  stalwart/stalwart-accounts.ts  domain resolve, account create/destroy
                          (ownership-guarded)
  jobs/purge-worker.ts    MBX-005 60s sweep (mark EXPIRED, purge past grace)
test/unit/  test/integration/   (see Tests)
```
