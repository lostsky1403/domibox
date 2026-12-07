# DomiBox Phase 1A — Isolated Stalwart PoC preparation

**Status:** Stage A **PASS** (2026-12-07 10:41 WIB) and Stage B **PASS** (2026-12-07 11:23 WIB) — executed live on `vps-tencent3b` (Tencent Lighthouse `Ubuntu-afW4`). Stack left running: SMTP `0.0.0.0:25`, management loopback `127.0.0.1:18082`.
**Branch:** `feat/phase1a-stalwart-poc` (based on `origin/docs/project-bootstrap` @ `c97a8e4`; stacked PR planned, base `docs/project-bootstrap`).
**Verified against vendor docs:** 2026-11-18 — see `docs/vendor-verification.md`.

---

## 1. Purpose and safety boundary

These files prepare the **minimum executable assets** for a controlled Stalwart mail-engine PoC on `vps-tencent3b`. They are **local-only**. Running them, pulling the image, opening port 25, or touching DNS/firewall/Caddy requires a separate, explicitly authorized task.

Never done by this repo or its scripts:

- Deploying or starting Stalwart on the VPS.
- Changing UFW, Tencent Lighthouse firewall or Cloudflare DNS.
- Editing/restarting host Caddy (systemd service, v2.11.9) on host ports 80/443.
- Touching the unrelated `rustfs` container, its volumes or `rustfs_default` network.
- Creating production mail accounts or committing credentials.
- `docker compose down -v` without owner approval and an ownership check.

The PoC is **component-scoped and independently reversible**: Compose project `domibox-poc`, network `domibox-poc_net`, volumes `domibox-poc_etc` and `domibox-poc_data`, container `domibox-poc-stalwart`.

---

## 2. Vendor-confirmed facts driving this design

| Decision | Vendor evidence | Result here |
| --- | --- | --- |
| Image | `stalwartlabs/stalwart` tags `v1`, `v1.1`, `v1.1.1`; avoid `latest` | Pin **`stalwartlabs/stalwart:v1.1.1`** (current stable, 2026-11-16) |
| Data store | `config.json` holds only the DataStore object; default is embedded RocksDB | RocksDB in `domibox-poc_data`; **no PostgreSQL** for Phase 1A |
| Config model | Everything else is a JMAP object at `/jmap/`; `/api/schema` is read-only | All provisioning via JMAP management API |
| Listeners | Defaults: 25, 465, 993, 995, 4190, 443, 8080; bound inside container | Publish **only** 25 (loopback default) and 127.0.0.1:8080 |
| Bootstrap | First start = wizard on plain HTTP 8080; temp `admin` password in logs; restart after wizard | 8080 published on loopback, reached via SSH tunnel |
| Management auth | HTTP Basic or Bearer API key (`API_<key>`) | Credentials supplied via environment at run time, never committed |
| Aliases | Aliases are a field on `x:Account/set` (`aliases/<n>`); **no `x:Alias/set`** | Use `x:Account/set` create/patch/destroy for alias lifecycle |
| TLS/ACME | Manual DNS management uses TLS-ALPN-01 on 443 | Wizard must use **Manual DNS management**, auto-certificate OFF; self-signed cert expected |
| v1.1.1 change | Masked email is now open source | Supersedes ADR-002/003 "Enterprise-only" premise |

**Not verified until a live authorized run:** SMTP acceptance, STARTTLS negotiation, JMAP session against a live server, alias CRUD, message storage/retrieval, DNS authentication, and external reachability of port 25.

---

## 3. File map

| File | Function |
| --- | --- |
| `docker-compose.yml` | Isolated `domibox-poc` project: exact image pin, 25 + loopback 8080 only, dedicated volumes/network/labels, no Caddy/rustfs references. |
| `.env.example` | No-credential template for host bind, admin port and restart policy. Copy locally; never commit `.env`. |
| `.gitignore` | Excludes generated `reports/`, `__pycache__/`, `.env` and logs from commits. |
| `config/config.json.example` | Reference minimal RocksDB DataStore object (`{"@type":"RocksDb","path":"/var/lib/stalwart/"}`). The wizard writes the real file into the volume. |
| `docs/vendor-verification.md` | Vendor facts with source URLs, corrections to older project assumptions, explicit NOT VERIFIED list. |
| `scripts/preflight-check.sh` | Read-only prerequisite check (CPU/RAM/disk/inode, ports, Docker, UFW-with-`sudo -n`, existing workloads). Never changes anything. |
| `scripts/validate.sh` | Local static validation: Compose parse, pin, isolation, loopback bind, port collision, secret scan, placeholder scan, Python compile and mocked self-tests. |
| `scripts/smoke-test.sh` | Thin dispatcher to `poc_runner.py`; default is STATIC. No placeholders, no embedded credentials. |
| `scripts/poc_runner.py` | Real deterministic runner with STATIC / LOCAL / EXTERNAL modes, strict JMAP/HTTP validation, deterministic overall status/exit codes, bounded mail polling, explicit TLS gates, vantage checks, credential sanitization and ownership-guarded cleanup. |
| `scripts/test_poc_runner.py` | 27 mocked fail-closed tests: the original 14 plus overall-status rules, readback failure, ambiguous creation, duplicate/missing/wrong JMAP responses, delayed visibility, polling timeout, missing vantage, STARTTLS failures and credential leakage. |
| `scripts/rollback.sh` | Component-scoped stop (reversible) or `down -v` with ownership check + typed confirmation. |

### Test modes (never conflated)

| Mode | Invocation | What it does |
| --- | --- | --- |
| **STATIC / DRY RUN** (default) | `bash scripts/smoke-test.sh` | Zero network calls. Validates mode/config locally, reports all live tests as `NOT_EXECUTED` and describes intended operations. No account, Docker, DNS or firewall changes. |
| **LOCAL FUNCTIONAL** | `bash scripts/smoke-test.sh --mode local --local-authorized --confirm-local LOCAL-POC --starttls [--insecure-smtp-tls]` | Against an already-running local PoC only. Rejects non-loopback JMAP/SMTP hosts. Registers the created id as run-owned before readback, creates a unique identity, sends to its alias, polls JMAP for the message, then destroys only that id. Credentials via `POC_ADMIN_USER`/`POC_ADMIN_PASS` or `POC_ADMIN_TOKEN`. |
| **EXTERNAL INBOUND** | `bash scripts/smoke-test.sh --mode external --external-smtp-host <public-ip> --external-authorized --confirm-external <public-ip> --starttls --vantage-id <id> --vantage-public-ip <ip> --target-public-ip <ip> --vantage-evidence <how-observed>` | Requires proof of an independent public vantage point; BLOCKED when the origin cannot be shown independent (a local/hairpin test never proves public SMTP reachability). JMAP verification uses the authorized loopback tunnel. |

Common controls: `--poll-deadline <seconds>` (default 15) and `--poll-interval <seconds>` (default 1) bound message-visibility polling; `--starttls` makes TLS an explicit gate; `--insecure-smtp-tls` records an intentional verification skip for the authorized PoC; `--plain-smtp-test` reports plaintext acceptance separately.

Every run writes `reports/<run-id>/report.json` with Test ID, description, preconditions, execution status, expected/actual, evidence location and failure reason. Values are `PASS`, `FAIL`, `BLOCKED` or `NOT_EXECUTED` — valid JSON is never treated as functional success, and an unexecuted test is never PASS. Overall status is deterministic: every required test PASS → `PASS`; any FAIL → `FAIL`; a prerequisite failure → `BLOCKED`; no live tests executed (STATIC) → `NOT_EXECUTED`; otherwise `INCOMPLETE`. Exit codes are `0` (PASS / NOT_EXECUTED), `1` (FAIL), `2` (BLOCKED), `3` (INCOMPLETE). STATIC is never represented as a successful live functional test. Credentials, URL userinfo, sensitive query values and generated account passwords are redacted from all reports and evidence.

---

## 4. Deployment design (for the later authorized run only)

1. **No host port collision.** Caddy owns host 80/443; the Compose file never publishes them. The container's internal 443 listener is harmless because it is in the container network namespace.
2. **Private management.** Setup wizard and JMAP/admin are published only on `127.0.0.1:8080`. Access from the workstation via `ssh -L 8080:127.0.0.1:8080 vps-tencent3b`. Never expose this on `0.0.0.0`.
3. **SMTP listener.** Port 25 published on loopback by default (`POC_SMTP_HOST_IP=127.0.0.1`). Setting it to `0.0.0.0` is `REQUIRES OWNER APPROVAL` and must follow Tencent Lighthouse firewall + UFW changes.
4. **Dedicated resources.** Project/network/volumes/container are all named `domibox-poc*`. Never join `rustfs_default` or any shared network.
5. **RocksDB, no PostgreSQL.** Adequate for single-node PoC; ~2.3 GiB RAM and 48 GB disk are available on the host.
6. **Manual DNS, no ACME automation.** The wizard must select Manual DNS management and disable automatic certificate acquisition, because port 443 is Caddy's and no DNS records are authorized. Expect a self-signed `localhost` certificate until TLS is deliberately arranged.
7. **Rollback independence.** Stop is reversible; data destruction needs an explicit ownership check and owner approval. No shared resource is touched.

### Temporary-alias structure decision

Stalwart 1.1.x stores aliases **on the Account object** (`aliases/<n>`), so the ADR-003 model — one internal ingestion account with aliases patched onto it — is directly implementable. The PoC will use that model as the primary experiment. A dedicated mailbox per alias (proposed in the 2026-11-18 preflight as gate 6) is retained as a comparison case only; no production structure is chosen until the owner decides.

---

## 5. Initialization runbook (NOT executed here)

Executing any of this requires owner authorization recorded first.

1. Confirm approvals in §7 and run `bash scripts/preflight-check.sh` over SSH; resolve every `REVIEW` line that is an actual blocker.
2. Copy `.env.example` to `.env` locally; keep `POC_SMTP_HOST_IP=127.0.0.1` until approved.
3. `docker compose -f docker-compose.yml config` and `bash scripts/validate.sh` locally.
4. `docker compose -f docker-compose.yml -p domibox-poc up -d` on the VPS (authorized run only).
5. In another terminal: `ssh -L 8080:127.0.0.1:8080 vps-tencent3b`.
6. Open `http://127.0.0.1:8080/admin`; read the temporary `admin` password from `docker logs domibox-poc-stalwart 2>&1 | grep -A8 'bootstrap mode'`.
7. Complete the wizard: hostname `mail.sintaksis.biz.id` (or approved PoC host), default domain `sintaksis.biz.id`, **RocksDB default**, **internal directory**, **Console logging**, **Manual DNS management**, automatic certificate OFF. Record the generated administrator address + password securely; do not commit it.
8. Restart the container: `docker compose -f docker-compose.yml -p domibox-poc restart stalwart`.
9. Run the STATIC report first (`bash scripts/smoke-test.sh`). With separate authorization for a running PoC, run the LOCAL or EXTERNAL mode; copy the generated `reports/<run-id>/` evidence to `docs/08-delivery/poc-evidence/` in a later authorized commit (reports are gitignored).
10. Stop with `bash scripts/rollback.sh stop`. Destroy only after approval via `bash scripts/rollback.sh --destroy-data`.

---

## 6. Validation status

**Performed locally (2026-11-18):**

- `docker compose version` → v2.38.2-desktop.1 available; `docker compose -f docker-compose.yml config --quiet` → exit 0.
- `bash -n` on all shell scripts → exit 0 (via the real Git Bash at `C:\\Program Files\\Git\\bin\\bash.exe`; the `bash` on PATH is a broken WSL shim).
- `python scripts/test_poc_runner.py` → **27/27 mocked tests pass**; no network, Docker or VPS involved.
- `bash scripts/validate.sh` → Compose parse, exact v1.1.1 pin, `domibox-poc` isolation, loopback bind, port-collision review, JSON validity, no secret-like assignments, no `REPLACE_WITH_*` placeholders, Python compile, self-tests.
- `bash scripts/smoke-test.sh` (STATIC) → `overall=NOT_EXECUTED`, `live_functional_test=false`; no network calls.

**Stage A (authorized private PoC, 2026-11-18):** the real LOCAL run passed end-to-end (session, domain/account/alias management, STARTTLS, delivery/retrieval, cleanup). Findings and measurements: `evidence/stage-a-summary.md`; sanitized raw report: `evidence/stage-a-local-report.json`. Live Stalwart differed from the mocks in three ways, now corrected in the runner: session discovery is `/.well-known/jmap`, management `Foo/get` returns `list`, and `urn:stalwart:jmap` is advertised under `accountCapabilities`. **Re-run 2026-12-07 10:41 WIB:** LOCAL mode re-executed on the live stack (run `local-20261207T034151Z-3963b6`) — 8 PASS / 1 BLOCKED / 0 FAIL; container healthy, ports loopback-only at that point.

**Stage B (authorized public inbound test, 2026-11-18):** **BLOCKED at Gate 1** — the supplied Tencent credentials authenticate but enumerate zero CVM instances and Security Groups, so the target Security Group for `ins-f6b2sjfy` cannot be safely identified. No UFW, firewall, DNS or listener change was made. Baseline and requirements: `evidence/stage-b-blocked.md`. **Correction (2026-12-07):** the VPS is a Tencent **Lighthouse** instance (`Ubuntu-afW4`, 2 vCPU / 4 GB / 60 GB, public IP `43.153.206.84`, expires 2027-02-05) — not CVM. The 18 Nov search looked in the wrong product; there is no CVM Security Group for this host. Port 25 is opened via the per-instance Lighthouse firewall (instance → Firewall tab). **Executed 2026-12-07 11:23 WIB:** Stage B fully **PASS** — 5 Cloudflare DNS records (DoH-verified), UFW `allow 25/tcp`, Lighthouse firewall TCP/25, bind `0.0.0.0:25`; external port check 46/63 nodes connected; Gmail → PoC alias delivery in ~5 s with DKIM/SPF/DMARC pass.

**Remaining:** data destruction (`down -v`) needs separate owner approval; the Caddy reverse-proxy stanza remains approval-gated and not authorized.

### Two-stage live handoff (NOT authorized by this repository)

**Stage A — private live PoC** (separate authorization required): deploy `stalwartlabs/stalwart:v1.1.1` using only the `domibox-poc` Compose project; keep SMTP at `127.0.0.1:25` and management at `127.0.0.1:8080`; access management through `ssh -L 8080:127.0.0.1:8080 vps-tencent3b`; use throwaway admin/test identities; run the LOCAL mode with `--starttls --insecure-smtp-tls` against the self-signed PoC certificate; verify real management/mail APIs; measure memory, CPU and disk; preserve Caddy, rustfs, n8n and all other workloads; make **no** Cloudflare, UFW or Lighthouse firewall changes; stop reversibly with `scripts/rollback.sh stop` when finished.

**Stage B — public inbound SMTP** (separate authorization after Stage A passes): Tencent Lighthouse firewall + UFW allow inbound TCP/25; publish the SMTP listener; add the approved Cloudflare MX/A/TXT records; run the EXTERNAL mode from a proven independent vantage; capture evidence. Stage A and Stage B must not be combined into one unreviewed deployment.

---

## 7. Exact changes requiring owner approval

**Stage A (private PoC):**
1. Accept the `stalwartlabs/stalwart:v1.1.1` pin (ADR-002 says v1.0.3; PoC plan says v1.1.0).
2. Authorize deployment of the isolated `domibox-poc` stack with loopback-only SMTP/management and throwaway admin/test identities.
3. Authorize the intentionally skipped TLS certificate verification for the self-signed PoC (`--insecure-smtp-tls`), reported explicitly by T-T03.
4. Authorize reversible teardown; data destruction (`down -v`) separately, with ownership check.

**Stage B (public inbound, only after Stage A):**
5. Tencent Lighthouse firewall inbound TCP/25 for instance `Ubuntu-afW4` (per-instance firewall: instance → Firewall tab).
6. UFW `allow 25/tcp` (currently not allowed per owner evidence).
7. Cloudflare A `mail.sintaksis.biz.id` → `43.153.206.84`, MX → mail (10), SPF, DMARC, DKIM — DNS Only. **Not changed in this task.**
8. Host bind `POC_SMTP_HOST_IP=0.0.0.0` only after items 5–7.
9. Independent vantage evidence for the EXTERNAL test.

**Separate, approval-gated:** any Caddy reverse-proxy stanza for Stalwart HTTPS/JMAP. No Stage A or Stage B change is authorized by this repository.

**Go/No-Go:** local preparation and the fail-closed harness are complete; Stage A and Stage B are **NO-GO until the corresponding approvals above are recorded and executed in separate authorized tasks**.

### Approval record — 2026-12-05

- **Disetujui oleh owner (Fikri), 2026-12-05 17:03 WIB.**
- **Stage A (item 1–4): DISETUJUI** — pin `stalwartlabs/stalwart:v1.1.1`, deploy stack `domibox-poc` terisolasi loopback-only, skip verifikasi TLS self-signed (`--insecure-smtp-tls`), teardown reversibel.
- **Stage B (item 5–9): DISETUJUI dengan syarat** — eksekusi Stage B hanya setelah Stage A lolos; item 8 (`POC_SMTP_HOST_IP=0.0.0.0`) hanya setelah item 5–7 dieksekusi (firewall Lighthouse TCP/25, UFW `allow 25/tcp`, DNS Cloudflare A/MX/SPF/DMARC/DKIM `mail.sintaksis.biz.id`); item 9 (bukti independen tes eksternal) tetap wajib.
- **Tetap butuh persetujuan terpisah:** hapus data (`down -v`) — tidak dicakup approval ini.
- **Tetap tidak diizinkan di sini:** reverse-proxy Caddy untuk Stalwart HTTPS/JMAP.
- **Koreksi 2026-12-07:** item 5 yang tertulis "Tencent SG" sebenarnya firewall per-instance **Lighthouse** — VPS ini instance Lighthouse `Ubuntu-afW4`, bukan CVM. Isi persetujuan tidak berubah; hanya nama mekanismenya yang dikoreksi.
- **Catatan:** approval ini hanya mencatat persetujuan owner. Eksekusi Stage A dan Stage B dilakukan di tugas terpisah yang diotorisasi, bukan di tugas ini; tidak ada perubahan firewall/DNS/UFW yang dibuat di sini.

---

## 8. References

- Official install/Docker: https://stalw.art/docs/install/platform/docker/
- Configuration model: https://stalw.art/docs/configuration/
- Listeners: https://stalw.art/docs/server/listener
- Management API: https://stalw.art/docs/management/
- Accounts/aliases: https://stalw.art/docs/auth/accounts/manage
- CLI: https://stalw.art/docs/management/cli/
- Releases/tags: https://github.com/stalwartlabs/stalwart/releases , https://stalw.art/docs/install/upgrade
- Project docs: `docs/08-delivery/phase1-preflight-report.md`, `docs/08-delivery/plans/phase1-poc-execution-plan.md`, `docs/03-architecture/diagrams/network-port-matrix.md`, `docs/03-architecture/adr/ADR-002.md`, `ADR-003.md`, `ADR-004.md`
