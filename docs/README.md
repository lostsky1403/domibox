# DomiBox Documentation Index

| Status | Versi | Tanggal | Penulis | Dokumen Terkait |
| --- | --- | --- | --- | --- |
| PROPOSED | 0.7 | 2026-12-04 | leadbot/readme-rtm-sync-20261204 | `docs/00-governance/project-charter.md`<br>`docs/00-governance/document-control-register.md` |

---

## 1. Tujuan Dokumen (Purpose)
Dokumen ini merupakan indeks kanonikal (*Master Documentation Index*) untuk seluruh artefak rekayasa, produk, arsitektur, spesifikasi teknis, keamanan, kualitas, operasional, dan tata kelola rilis platform **DomiBox** (*Self-Hosted Multi-Domain Email Management Platform*).

---

## 2. Peta Navigasi Struktur Dokumentasi (Documentation Directory Map)

```
docs/
├── TEMPLATE_PRD.md                    # Template PRD asli (PRD-01, dipertahankan verbatim)
├── templates/                         # Arsip template PRD asli
│   └── TEMPLATE_PRD.v1-original.md    # Arsip template PRD v1 original (DEC-002)
├── 00-governance/                     # Piagam, tata kelola, keputusan, & kontrol dokumen
│   ├── project-charter.md             # Piagam proyek & sasaran strategis (GOAL-001..004)
│   ├── documentation-standards.md     # Standar penamaan, metadata, & skema ID kanonikal
│   ├── document-control-register.md   # Register kontrol versi & riwayat dokumen
│   ├── decision-log.md                # Log keputusan tata kelola (DEC-001..009)
│   ├── open-questions.md              # Register pertanyaan terbuka & celah bukti (Q-001..006)
│   ├── risk-register.md               # Register risiko proyek & teknis (RISK-001..009)
│   ├── raci-matrix.md                 # Matriks akuntabilitas & peran pemangku kepentingan
│   ├── communication-plan.md          # Rencana komunikasi berkala
│   ├── revision-and-approval-policy.md# Kebijakan perubahan & persetujuan
│   ├── glossary.md                    # Glosarium terminologi rekayasa email
│   ├── tool-capability-audit.md       # Audit kapabilitas MCP & lingkungan eksekusi
│   ├── assumption-log.md              # Log asumsi proyek terkonsolidasi (GOV-12)
│   └── prd-template-audit.md          # Audit kesesuaian template PRD awal
├── 01-product/                        # Visi, cakupan, personas, & persyaratan produk
│   ├── product-vision.md              # Visi produk & pilar nilai
│   ├── mvp-scope.md                   # Batasan cakupan MVP vs Fase 2
│   ├── value-proposition.md           # Analisis proposisi nilai
│   ├── personas-and-user-segments.md  # Definisi pengguna target (STK-001..004)
│   ├── stakeholder-map.md             # Pemetaan pemangku kepentingan
│   ├── ux-principles.md               # Prinsip desain antarmuka
│   ├── ia-and-interaction-spec.md     # Arsitektur informasi & spesifikasi interaksi
│   ├── prototype-notes.md             # Catatan purwarupa & pengujian konsep
│   └── prd/
│       ├── product-requirements-document.md # Dokumen Persyaratan Produk kanonikal (PRD v0.1)
│       └── TEMPLATE_PRD_IMPROVED.md   # Template PRD terstandardisasi ISO/IEC/IEEE 29148
├── 02-requirements/                   # Spesifikasi kebutuhan teknis & fungsional
│   ├── brd.md                         # Business Requirements Document (BR-001..004)
│   ├── srs.md                         # Software Requirements Specification (FR-001..008)
│   ├── nfr-spec.md                    # Non-Functional Requirements (NFR-001..012)
│   ├── security-privacy-requirements.md # Persyaratan keamanan & privasi (SEC-001..012)
│   ├── requirements-assumptions-register.md # Register asumsi kebutuhan (A-001..005)
│   ├── scope-and-change-control.md    # Mekanisme kontrol perubahan ruang lingkup
│   ├── traceability/
│   │   └── traceability-matrix.md     # Matriks keterlacakan kebutuhan (RTM kanonikal)
│   └── functional-specs/              # Spesifikasi rinci per modul fungsional
│       ├── 01-domain-management.md    # Modul DOM-001..005
│       ├── 02-mailbox-lifecycle.md    # Modul MBX-001..005
│       ├── 03-inbox-management.md     # Modul INB-001..005
│       ├── 04-otp-center.md           # Modul OTP-001..005
│       ├── 05-telegram-bot.md         # Modul BOT-001..005
│       ├── 06-web-dashboard.md        # Modul WEB-001..005
│       └── 07-admin-operations.md     # Modul OPS-001..005
├── 03-architecture/                   # Desain arsitektur sistem & keputusan teknis
│   ├── architecture-overview.md       # Ringkasan arsitektur modular monolith
│   ├── tech-evaluation-matrix.md      # Matriks perbandingan teknologi
│   ├── capacity-planning.md           # Anggaran sumber daya VPS & estimasi kapasitas
│   ├── failure-mode-analysis.md       # FMEA analisis mode kegagalan sistem
│   ├── adr/                           # Architecture Decision Records (ADR-001..012)
│   └── diagrams/                      # Diagram arsitektur & sequence (Mermaid)
│       ├── c4-system-context.md       # C4 Level 1: System Context
│       ├── c4-container.md            # C4 Level 2: Container
│       ├── component-diagram.md       # C4 Level 3: Backend Core Component
│       ├── deployment-diagram.md      # Topologi kontainer Docker fisik
│       ├── email-flow-sequence.md     # Alur penerimaan inbound & ekstraksi
│       ├── domain-onboarding-flow.md  # Alur registrasi & verifikasi DNS
│       ├── mailbox-lifecycle-state-machine.md # State machine siklus mailbox
│       ├── expiration-deletion-flow.md# Alur pembersihan TTL & auto-purge
│       └── network-port-matrix.md     # Matriks jaringan, port, & firewall UFW
├── 04-technical/                      # Spesifikasi teknis implementasi
│   ├── data-model.md                  # Spesifikasi model data logis & fisik
│   ├── database-schema.md             # Skema DDL PostgreSQL 16 & Drizzle ORM
│   ├── api-specification.md           # Ikhtisar arsitektur REST API & rute
│   ├── telegram-bot-specification.md  # Spesifikasi teknis bot Telegram (grammY)
│   ├── mail-flow-specification.md     # Spesifikasi pipeline pemrosesan email masuk
│   ├── otp-extraction-specification.md # Spesifikasi heuristik & regex ekstraksi OTP
│   ├── deployment-specification.md    # Spesifikasi orkestrasi Docker Compose produksi
│   ├── error-catalogue.md             # Katalog kode kesalahan & standard envelope
│   └── api/
│       └── openapi.yaml               # Spesifikasi REST API OpenAPI 3.1.0
├── 05-security-privacy/               # Keamanan & privasi (kanonikal per DEC-006)
│   ├── README.md                      # Scaffold penanda struktur (SCAFFOLD)
│   └── threat-model.md                # Pemodelan ancaman STRIDE & mitigasi SEC-*
├── 06-quality/                        # Rencana & strategi pengujian
│   ├── README.md                      # Scaffold penanda struktur (SCAFFOLD)
│   └── test-strategy.md               # Master Test Plan & matriks kasus uji (TC-001..008)
├── 07-operations/                     # Strategi deployment & pengoperasian
│   ├── README.md                      # Scaffold penanda struktur (SCAFFOLD)
│   └── deployment-architecture.md     # Topologi Docker Compose & runbook operasional
├── 08-delivery/                       # Rencana rilis & pemetaan backlog Jira
│   ├── README.md                      # Scaffold penanda struktur (SCAFFOLD)
│   ├── epic-catalogue.md              # 14 Epic kanonikal Jira (DBX) & katalog user story
│   ├── bootstrap-status-report.md     # Laporan status bootstrap & verifikasi struktur
│   ├── jira-sync-map.json             # Peta sinkronisasi ID lokal ke kunci Jira DBX (31 entri)
│   ├── phase1-preflight-report.md     # Laporan preflight Phase 1 (DNS/VPS)
│   ├── phase1-readiness-review.md     # Review kesiapan Phase 1 (Gate 3 disetujui per DEC-008)
│   ├── recovery-state.md              # Status pemulihan/rekonsiliasi Jira & RTM
│   ├── milestones/                    # Artefak milestone (saat ini hanya README penanda)
│   │   └── README.md                  # Penanda folder milestone (SCAFFOLD)
│   └── plans/
│       └── phase1-poc-execution-plan.md # Rencana eksekusi PoC Phase 1
├── 09-research/                       # Dokumen riset primer & bukti empiris
    ├── mail-infrastructure-feasibility.md # Riset kelayakan infrastruktur mail (F1-F6)
    ├── mail-infrastructure-suitability.md # Studi kelayakan engine email Stalwart
    ├── ux-pattern-research.md         # Riset pola antarmuka pengguna
    ├── ux-pattern-benchmark.md        # Benchmark pola UX disposable mailbox
    ├── tech-stack-evaluation.md       # Evaluasi tumpukan teknologi backend/frontend
    ├── security-controls-research.md  # Riset kontrol keamanan email self-hosted
    ├── problem-value-research.md      # Riset nilai masalah (placeholder gap Q-001)
    └── competitive-comparative-research.md # Riset kompetitor (matriks 9 kompetitor bersumber; Q-002 ditutup per DEC-009)
├── 11-release/                        # Rilis (scaffold; artefak rinci belum ada)
│   └── README.md                      # Scaffold penanda struktur (SCAFFOLD)
└── 10-ux/                             # UX (scaffold; artefak rinci belum ada)
    └── README.md                      # Scaffold penanda struktur (SCAFFOLD)
```

---

## 3. Matriks Status Dokumen Utama (Document Status Register)

| Wilayah / Kategori | Dokumen Kunci | Status | Catatan Validasi / Bukti |
| --- | --- | :---: | --- |
| **00 Governance** | `project-charter.md`, `documentation-standards.md`, `assumption-log.md` | `PROPOSED` | Fondasi tata kelola & standar metadata. Diturunkan dari `VERIFIED` pada housekeeping 2026-12-03: seluruh dokumen masih `PROPOSED` v0.1. Gate 3 disetujui per DEC-008 (2026-12-03); persetujuan dokumen individual tetap menunggu. |
| **01 Product** | `prd/product-requirements-document.md`, `mvp-scope.md` | `PROPOSED` | Berpijak pada batasan terverifikasi VPS `vps-tencent3b`. |
| **02 Requirements** | `brd.md`, `srs.md`, `nfr-spec.md`, `functional-specs/*`, `traceability/traceability-matrix.md` | `PROPOSED` (RTM `SYNCED` v0.4) | 35 spesifikasi fungsional terpetakan (`DOM`, `MBX`, `INB`, `OTP`, `BOT`, `WEB`, `OPS`). RTM `SYNCED` v0.4 (2026-12-04): sinkron DEC-005/DEC-007 (PR #6) + BR-001 split Q-001/Q-002 (PR #7); dokumen lain di baris ini tetap `PROPOSED`. |
| **03 Architecture** | `architecture-overview.md`, `adr/ADR-001..012.md` | `PROPOSED` | Arsitektur modular monolith Fastify + Stalwart + PostgreSQL. |
| **04 Technical** | `database-schema.md`, `api/openapi.yaml`, `error-catalogue.md` | `PROPOSED` | Skema relasional & kontrak antarmuka OpenAPI 3.1. |
| **05 Security & Privacy** | `docs/05-security-privacy/threat-model.md` | `PROPOSED` | Pemodelan ancaman STRIDE & mitigasi `SEC-001..012`. Kanonikal per DEC-006. |
| **06 Quality** | `test-strategy.md` | `PROPOSED` | Rencana pengujian piramida Vitest + Playwright (`TC-001..008`). |
| **07 Operations** | `deployment-architecture.md` | `PROPOSED` | Topologi Docker Compose pada node VPS Tencent Cloud. |
| **08 Delivery** | `epic-catalogue.md`, `bootstrap-status-report.md`, `jira-sync-map.json`, `phase1-preflight-report.md`, `phase1-readiness-review.md`, `recovery-state.md`, `plans/phase1-poc-execution-plan.md` | `PROPOSED` | 14 Epic terstruktur siap sinkronisasi Jira DBX; sync-map 31 entri DBX-1..31. Gate 3 disetujui per DEC-008 (2026-12-03). Re-check preflight 2026-12-04: VPS up, DNS tidak berubah; SSH/Docker belum dicek ulang — lihat `phase1-preflight-report.md` §14. |
| **09 Research** | `mail-infrastructure-feasibility.md`, `ux-pattern-research.md` | `PROPOSED` | Bukti empiris inspeksi infrastruktur VPS 2026-11-14 (`F1..F6`). Diturunkan dari `VERIFIED` pada housekeeping 2026-12-03: satu riset masih placeholder (Q-001); Q-002 selesai 2026-12-04 (matriks 9 kompetitor, DEC-009). Ada klaim `NOT VERIFIED` di dalam dokumen. |
| **Scaffold** | `05-security-privacy/README.md`, `06-quality/README.md`, `07-operations/README.md`, `08-delivery/README.md`, `11-release/README.md`, `10-ux/README.md` | `SCAFFOLD` | Penanda struktur saja, bukan isi final; Owner TBD. |
| **Template arsip** | `docs/templates/TEMPLATE_PRD.v1-original.md` | `PROPOSED` | Arsip template PRD asli dipertahankan per DEC-002; `docs/TEMPLATE_PRD.md` tetap kanonikal (PRD-01). |

---

## 4. Catatan Housekeeping (2026-12-03)

Perubahan pada branch `docs/housekeeping-index-sync` (PR housekeeping, base `docs/project-bootstrap`):

- Duplikat template PRD: `docs/00-governance/TEMPLATE_PRD.md` dan `docs/templates/TEMPLATE_PRD.backup.md` dihapus (identik SHA `ee9aacb7…` dengan `docs/TEMPLATE_PRD.md`). Arsip original dipertahankan di `docs/templates/TEMPLATE_PRD.v1-original.md` per DEC-002.
- 16 file yang ada di repo tapi belum terindeks kini didaftarkan di peta §2 dan matriks §3 (termasuk 7 file `08-delivery/`, `assumption-log.md`, 7 scaffold README, dan arsip template).
- Status `VERIFIED` pada Governance dan Research diturunkan menjadi `PROPOSED` (lihat catatan pada matriks §3).
- Referensi rusak `../../07-arsitektur/std.md` di `mail-infrastructure-suitability.md` ditandai "referensi tidak ditemukan — perlu dikonfirmasi".
- Hitungan diagram di `phase1-readiness-review.md` diperbaiki menjadi 9 file; rentang ID pada peta §2 diperbarui (DEC-001..004, RISK-001..009).
- Folder `docs/08-delivery/milestones/` diberi `README.md` penanda (GitHub tidak menyimpan folder kosong); belum ada artefak milestone.
- Tidak ada perubahan isi substantif PRD/SRS/NFR/SEC/ADR/OpenAPI, tidak ada open question yang ditutup, dan Gate 3 tidak berubah.

---

## 5. Catatan Penamaan & Q-003 (2026-12-03)

Perubahan pada branch `docs/naming-q003` (PR penamaan, base `docs/project-bootstrap`):

- DEC-005: Q-003 diputuskan owner (Fikri) — MVP DomiBox mencakup mailbox permanen DAN mailbox temporary. Q-003 ditutup di `docs/00-governance/open-questions.md`.
- DEC-006: penamaan kanonikal — `docs/05-security-privacy/` (threat-model.md dipindahkan ke sana; `docs/05-security/` dihapus) dan `docs/10-release/` menjadi `docs/11-release/` (`docs/10-ux/` tetap 10).
- DEC-007: Q-004 diputuskan owner (Fikri) — Hybrid: temporary boleh anonim, permanen HARUS akun. Q-004 ditutup di `docs/00-governance/open-questions.md`.
- DEC-008: Gate 3 disetujui owner (Fikri) — baseline arsitektur + produk PR #1 disetujui.

---

## 6. Catatan Riset Kompetitor Q-002 (2026-12-04)

Perubahan pada branch `docs/research-competitive-q002` (PR riset Q-002, base `main`):

- `docs/09-research/competitive-comparative-research.md` v0.1 → v1.0: placeholder diganti riset lengkap — matriks 9 kompetitor (1secmail, mail.tm, temp-mail.org, temp-mail.io, Guerrilla Mail, SimpleLogin, addy.io, Firefox Relay, DuckDuckGo Email Protection), matriks harga USD snapshot 2026-12-04, analisis diferensiasi, dan daftar konflik/yang tidak ditemukan. Q-002 ditutup per DEC-009; Q-001 tetap terbuka.
- Tidak ada perubahan FR yang diusulkan dari riset ini; tiga pola (deactivate/reactivate, catch-all + auto-create regex, kategori/filter) dicatat sebagai kandidat Fase 2.

---

## 7. Catatan Re-check Preflight (2026-12-04)

Perubahan pada branch `docs/preflight-recheck-20261204` (PR re-check preflight, base `main`):

- `docs/08-delivery/phase1-preflight-report.md` ditambah addendum §14 (re-check 2026-12-04): klaim 18 Nov tetap berlaku untuk hal yang bisa dicek ulang dari VM (VPS up — HTTP 80 jawab 301 hidup dari 2 jalur; DNS identik dengan baseline 18 Nov), klaim 16 Nov kedaluwarsa. Isi 18 Nov (§1–§13) tidak diubah.
- Bukti SSH/Docker 18 Nov (Docker 29.9.3, port 25 bebas di host, disk) tidak dapat diverifikasi ulang dari VM ini (tanpa akses SSH) — statusnya "dilaporkan 18 Nov, belum dicek ulang", bukan dibantah. Port 443, 22, dan 25 eksternal juga tidak dapat diverifikasi dari VM ini.
- Catatan metode: `nc -vz` dan `dig` lokal dari VM ini tidak dapat dipercaya (nc palsu semua port sukses; dig jawab CGNAT) — bukti memakai DoH + curl lewat proxy.
- PoC Stalwart tetap NO-GO sampai approval §7 dicatat owner; tidak ada item §7 yang disetujui addendum ini.

---

## 8. Catatan Status RTM (2026-12-04)

Perubahan pada branch `docs/readme-rtm-sync-20261204` (PR perbaikan README §3, base `main`):

- Baris matriks §3 wilayah 02 Requirements diperbaiki: `traceability/traceability-matrix.md` ditambahkan ke daftar dokumen dan RTM dinyatakan `SYNCED` v0.4 (2026-12-04) — sinkron DEC-005/DEC-007 (PR #6) + BR-001 split Q-001/Q-002 (PR #7); dokumen lain di baris itu tetap `PROPOSED`.
- Tidak ada perubahan isi substantif dokumen lain; tidak ada DEC baru, tidak ada open question yang ditutup.
