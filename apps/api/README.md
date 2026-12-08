# DomiBox API — Phase 1 MBX slice

Fastify v4 + TypeScript + PostgreSQL 16 + Drizzle ORM. Node 24 (Alpine in
the container). This slice implements **MBX-001** (create a mailbox) and
**INB-004** (list a mailbox's messages, JMAP-direct), plus the MBX-005
purge-worker sweep skeleton. Everything else in the OpenAPI surface
(domains, auth, OTP, global inbox, delete/extend/convert) is a later slice.

> **Status: LIVE VERIFICATION PENDING.** No test in this slice has been run
> against a live Stalwart or Postgres yet — the authoring host has no Node.
> A verifier must deploy this branch on the VPS and run a real
> mailbox-create + test-mail + inbox-read before merge. See
> "How to verify" below.

## Run

```sh
cp .env.example .env        # fill in the Stalwart admin credentials
npm ci
npm run db:migrate          # applies src/db/migrations/0001_init.sql
npm run dev                 # or: npm run build && npm start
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
| `POST` | `/api/v1/mailboxes` | none (see Decision 5) | Body: `type` (temporary\|permanent, default temporary), `localPart?`, `ttl?` (`10m`\|`1h`\|`24h`\|`7d`, default `1h`) or `durationMinutes?`, `label?`, `domainId?` (must match the pilot domain). 201 returns the mailbox **plus its 32-char token, once**. |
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
    on missing tables). The Dockerfile now copies `0001_init.sql` into
    `dist/db/`, and `docker-entrypoint.sh` runs `node dist/db/migrate.js`
    before the server (idempotent, safe on every start). Local dev still
    uses `npm run db:migrate`.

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

Unit: local-part/TTL/token/UUIDv7 rules, JMAP strict validation with a
mocked transport (every call id exactly once, method-name match,
`type:"error"` fails, non-empty `notCreated`/`notUpdated`/`notDestroyed`
fails, `Foo/get` accepts `list` or `data`), error-envelope mapping
(409/410/502), purge helpers. Integration (Supertest, live-gated, each
test destroys its Stalwart account ownership-guarded and deletes its DB
row): mailbox create (random/custom/permanent), 409 conflict, 400s,
404, message list (empty inbox, 401s, limit validation), JMAP session +
domain resolve + throwaway account create/destroy.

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

## Layout

```
src/
  server.ts               Fastify bootstrap, /health/live + /health/ready
  config/env.ts           env parsing (fail fast on missing required vars)
  db/client.ts            Drizzle + pg Pool
  db/schema/              domains + mailboxes (Drizzle)
  db/migrations/0001_init.sql   DDL + pilot-domain seed
  db/migrate.ts           minimal idempotent migration runner
  errors.ts               ApiError + OpenAPI error envelope
  modules/mailboxes/      validation (local part/TTL/token/UUIDv7),
                          service (create/get, compensating Stalwart cleanup),
                          routes (POST/GET)
  modules/messages/       GET .../messages (INB-004, X-Mailbox-Token)
  stalwart/jmap-client.ts JMAP client, strict validation ported from the PoC
  stalwart/stalwart-accounts.ts  domain resolve, account create/destroy
                          (ownership-guarded)
  jobs/purge-worker.ts    MBX-005 60s sweep (mark EXPIRED, purge past grace)
test/unit/  test/integration/   (see Tests)
```
