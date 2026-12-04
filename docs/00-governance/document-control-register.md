# Document Control Register (DomiBox)

**Status:** `PROPOSED`  
**Version:** `0.7`  
**Date:** `2026-12-04`  
**Owner:** `Governance / Orchestrator`  
**Related Documents:**
- `docs/00-governance/documentation-standards.md`
- `docs/00-governance/revision-and-approval-policy.md`
- `docs/00-governance/raci-matrix.md`
- `docs/README.md`

---

## 1. Purpose & Management Rules
Register Kontrol Dokumen ini memetakan seluruh dokumen terkendali (*controlled documents*) dalam proyek DomiBox, mencatat status siklus hidup, versi, tanggal pembaruan terakhir, penanggung jawab (*owner*), dan kategori fase.

### Aturan Pembaruan:
- Setiap dokumen baru yang dibuat dalam repositori wajib didaftarkan di sini.
- Perubahan status (misal dari `PROPOSED` menjadi `APPROVED` atau `SUPERSEDED`) wajib dimutakhirkan pada tabel di bawah.
- Dokumen dilarang ditandai `APPROVED` tanpa adanya bukti peninjauan dan persetujuan formal sesuai `revision-and-approval-policy.md`.

---

## 2. Master Register Dokumen Terkendali

| Domain / ID | Path Dokumen | Judul / Deskripsi Singkat | Status | Versi | Tanggal | Pemilik (Owner) | Bukti / Catatan |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| **GOV-01** | `docs/00-governance/project-charter.md` | Project Charter DomiBox Bootstrap | `PROPOSED` | 0.2 | 2026-12-03 | Orchestrator | Draft inisiasi awal bootstrap |
| **GOV-02** | `docs/00-governance/documentation-standards.md` | Standar Dokumentasi, Metadata, & ID Canonical | `PROPOSED` | 0.2 | 2026-11-15 | Governance | Shared contract seluruh fase |
| **GOV-03** | `docs/00-governance/revision-and-approval-policy.md` | Kebijakan Revisi, Versi, & Persetujuan | `PROPOSED` | 0.2 | 2026-11-15 | Governance | Prosedur kontrol perubahan |
| **GOV-04** | `docs/00-governance/decision-log.md` | Log Keputusan Proyek (`DEC-*`) | `PROPOSED` | 0.3 | 2026-12-04 | Governance | Mencatat DEC-001 s/d DEC-009 |
| **GOV-05** | `docs/00-governance/open-questions.md` | Register Pertanyaan Terbuka (`Q-*`) | `PROPOSED` | 0.3 | 2026-12-04 | Governance / Shared | Mencatat Q-001 s/d Q-006; Q-002 ditutup per DEC-009 |
| **GOV-06** | `docs/00-governance/glossary.md` | Glosarium Istilah & Singkatan DomiBox | `PROPOSED` | 0.2 | 2026-11-15 | Governance | Definisi istilah teknis dan domain |
| **GOV-07** | `docs/00-governance/tool-capability-audit.md` | Audit Kemampuan Lingkungan, MCP, & Tooling | `PROPOSED` | 0.2 | 2026-11-15 | Orchestrator | Fakta terverifikasi pra-terbang |
| **GOV-08** | `docs/00-governance/prd-template-audit.md` | Audit Template PRD Asli vs Standar | `PROPOSED` | 0.2 | 2026-11-15 | Product Governance | Evaluasi GAP template PRD |
| **GOV-09** | `docs/00-governance/raci-matrix.md` | Matriks RACI Tata Kelola & Siklus Dokumen | `PROPOSED` | 0.2 | 2026-11-15 | Governance | Pembagian peran tingkat tata kelola |
| **GOV-10** | `docs/00-governance/communication-plan.md` | Rencana Komunikasi, Review, & Eskalasi | `PROPOSED` | 0.2 | 2026-11-15 | Governance | Saluran & ritme komunikasi |
| **GOV-11** | `docs/00-governance/document-control-register.md` | Register Kontrol Dokumen Master | `PROPOSED` | 0.7 | 2026-12-04 | Governance | Dokumen ini; versi = versi header dokumen ini |
| **GOV-12** | `docs/00-governance/assumption-log.md` | Log Asumsi Proyek Terkonsolidasi (`A-*`) | `PROPOSED` | 0.2 | 2026-11-15 | Governance / Product | Konsolidasi asumsi lintas domain |
| **GOV-13** | `docs/00-governance/risk-register.md` | Register Risiko Proyek (`RISK-*`) | `PROPOSED` | 0.2 | 2026-11-15 | Governance / Risk | Risiko bootstrap dan lintas domain |
| **PRD-01** | `docs/TEMPLATE_PRD.md` | Template PRD Asli (Dipertahankan Verbatim) | `PROPOSED` | 0.2 | 2026-11-15 | Product | Template bawaan sebelum bootstrap |
| **PRD-02** | `docs/01-product/prd/TEMPLATE_PRD_IMPROVED.md` | Template PRD Disempurnakan (Traceable) | `PROPOSED` | 0.2 | 2026-11-15 | Product | Rekomendasi audit PRD template |
| **PRD-03** | `docs/01-product/prd/product-requirements-document.md` | Product Requirements Document DomiBox | `PROPOSED` | 0.2 | 2026-11-15 | ProductDocs | Draft Phase 3 (agent-authored) |
| **PROD-01** | `docs/01-product/product-vision.md` | Visi Produk & Proposisi Nilai | `PROPOSED` | 0.2 | 2026-11-15 | ProductDocs | Draft Phase 3 |
| **PROD-02** | `docs/01-product/personas-and-user-segments.md` | Persona & Segmentasi Pengguna | `PROPOSED` | 0.2 | 2026-11-15 | ProductDocs | Draft Phase 3 |
| **PROD-03** | `docs/01-product/mvp-scope.md` | Cakupan MVP & Batasan Rilis | `PROPOSED` | 0.2 | 2026-11-15 | ProductDocs | Draft Phase 3 |
| **PROD-04** | `docs/01-product/stakeholder-map.md` | Peta Pemangku Kepentingan | `PROPOSED` | 0.2 | 2026-11-15 | ProductDocs | Draft Phase 3 |
| **REQ-01** | `docs/02-requirements/traceability/traceability-matrix.md` | Requirements Traceability Matrix (RTM) | `SYNCED` | 0.4 | 2026-12-04 | ReqTrace | Disinkronkan ke DEC-005/DEC-007 (PR #6) + BR-001 split Q-001/Q-002 (PR #7) |
| **REQ-02** | `docs/02-requirements/requirements-assumptions-register.md` | Register Asumsi & Evidence Gaps Kebutuhan | `PROPOSED` | 0.2 | 2026-11-15 | ReqTrace | Draft Phase 3 |
| **ARCH-00** | `docs/03-architecture/architecture-overview.md` | Ringkasan Arsitektur Sistem (Draft Skeleton) | `PROPOSED` | 0.2 | 2026-11-15 | Architecture | Skeleton; detail Phase 4 |
| **ARCH-ADR** | `docs/03-architecture/adr/ADR-001.md` … `ADR-012.md` | Architecture Decision Records (Skeletons) | `PROPOSED` | 0.2 | 2026-11-15 | Architecture | Skeletons; detail Phase 4 |
| **RES-01** | `docs/09-research/mail-infrastructure-suitability.md` | Riset Kelayakan Infrastruktur Email | `PROPOSED` | 0.2 | 2026-11-15 | Research | Terverifikasi: sumber sesi didekode |
| **RES-02** | `docs/09-research/ux-pattern-benchmark.md` | Riset UX Pattern & Benchmark Mailbox | `PROPOSED` | 0.2 | 2026-11-15 | Research | Terverifikasi: rekonstruksi sesi |
| **RES-03** | `docs/09-research/problem-value-research.md` | Riset Nilai Masalah Pengguna (Placeholder) | `PROPOSED` | 0.2 | 2026-11-15 | Research | Bukti asli belum ditemukan (`Q-001`) |
| **RES-04** | `docs/09-research/competitive-comparative-research.md`| Riset Komparasi Kompetitif | `PROPOSED` | 1.0 | 2026-12-04 | Research | Matriks 9 kompetitor bersumber; Q-002 ditutup per DEC-009 |
| **DOC-IDX**| `docs/README.md` | Indeks Navigasi & Peta Dokumentasi Master | `PROPOSED` | 0.6 | 2026-12-04 | Orchestrator | Indeks kanonikal v0.6; re-check preflight §14 (PR #8) |

---

## 2a. Register Tambahan — Housekeeping 2026-12-03

Artefak berikut sudah ada di repo pada branch `docs/project-bootstrap` tetapi belum terdaftar di §2. Didaftarkan di sini agar register = kenyataan repo. ID kanonikal baru tidak ditetapkan dalam housekeeping ini; penomoran diserahkan ke Governance sesuai `documentation-standards.md`. Dua file yang sudah terdaftar di §2 namun belum terindeks di `docs/README.md` — `docs/00-governance/assumption-log.md` (GOV-12) dan `docs/TEMPLATE_PRD.md` (PRD-01) — didaftarkan ke indeks pada perubahan yang sama.

| Path Dokumen | Judul / Deskripsi Singkat | Status | Versi | Tanggal | Pemilik (Owner) | Bukti / Catatan |
| :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| `docs/05-security-privacy/README.md` | Scaffold penanda struktur 05-security-privacy | `SCAFFOLD` | 0.1 | 2026-11-15 | TBD | Penanda struktur; kanonikal per DEC-006; folder kini berisi threat-model.md |
| `docs/05-security-privacy/threat-model.md` | Pemodelan ancaman STRIDE & mitigasi SEC-* | `PROPOSED` | 0.1 | 2026-11-15 | SecurityDocs | Dipindahkan dari `docs/05-security/` per DEC-006; isi tidak berubah (SHA `5f17c73e…`) |
| `docs/06-quality/README.md` | Scaffold penanda struktur 06-quality | `SCAFFOLD` | 0.1 | 2026-11-15 | TBD | Penanda struktur saja, bukan isi final |
| `docs/07-operations/README.md` | Scaffold penanda struktur 07-operations | `SCAFFOLD` | 0.1 | 2026-11-15 | TBD | Penanda struktur saja, bukan isi final |
| `docs/08-delivery/README.md` | Scaffold penanda struktur 08-delivery | `SCAFFOLD` | 0.1 | 2026-11-15 | TBD | Penanda struktur saja, bukan isi final |
| `docs/08-delivery/bootstrap-status-report.md` | Laporan status bootstrap & verifikasi struktur | `PROPOSED` | 0.3 | 2026-12-03 | DeliveryDocs | Versi naik 0.2 → 0.3 pada penamaan ini (DEC-006) |
| `docs/08-delivery/jira-sync-map.json` | Peta sinkronisasi ID lokal ke kunci Jira DBX | `PROPOSED` | — | 2026-11-15 | DeliveryDocs | JSON; 31 entri DBX-1..DBX-31, sync_status verified |
| `docs/08-delivery/phase1-preflight-report.md` | Laporan preflight Phase 1 (DNS/VPS) | `PROPOSED` | — | 2026-12-04 | DeliveryDocs | Re-check 2026-12-04 (§14): vonis 18 Nov tetap berlaku (VPS up, DNS tidak berubah); SSH/Docker belum dicek ulang; PoC tetap NO-GO sampai approval §7 |
| `docs/08-delivery/phase1-readiness-review.md` | Review kesiapan Phase 1 | `PROPOSED` | 0.4 | 2026-12-03 | DeliveryDocs | Versi naik 0.3 → 0.4 pada penamaan ini (DEC-006, DEC-008); Gate 3 disetujui per DEC-008 |
| `docs/08-delivery/recovery-state.md` | Status pemulihan/rekonsiliasi Jira & RTM | `PROPOSED` | 0.2 | 2026-11-16 | DeliveryDocs | Bukti mentah recovery, bukan spesifikasi |
| `docs/08-delivery/plans/phase1-poc-execution-plan.md` | Rencana eksekusi PoC Phase 1 | `PROPOSED` | 0.3 | 2026-11-18 | DeliveryDocs | Belum dieksekusi; seluruh item To Do |
| `docs/08-delivery/milestones/README.md` | Penanda folder milestone | `SCAFFOLD` | 0.1 | 2026-12-03 | TBD | Dibuat pada housekeeping ini; belum ada artefak milestone |
| `docs/11-release/README.md` | Scaffold penanda struktur 11-release | `SCAFFOLD` | 0.1 | 2026-11-14 | TBD | Penanda struktur saja, bukan isi final; rename dari 10-release per DEC-006 |
| `docs/10-ux/README.md` | Scaffold penanda struktur 10-ux | `SCAFFOLD` | 0.1 | 2026-11-15 | TBD | Penanda struktur saja, bukan isi final |
| `docs/templates/TEMPLATE_PRD.v1-original.md` | Arsip template PRD asli v1 | `PROPOSED` | — | 2026-11-14 | Product | Dipertahankan per DEC-002; identik SHA `ee9aacb7…` dengan PRD-01 |

---

## 3. Matriks Perencanaan Dokumen Fase Mendatang (Downstream Placeholders)

Dokumen-dokumen berikut dijadwalkan untuk disusun pada fase turunan (Phase 3–10). Register ini mencatat ekspektasi path dan pemilik untuk menjaga konsistensi penelusuran. **Direkonsiliasi 2026-12-04 terhadap `main` (PR #1, #3–#8 sudah merge):** kolom "Status Rencana" kini menyatakan keadaan aktual tiap path — `PROPOSED` + versi header file bila file ada; `TIDAK ADA` bila path ekspektasi tidak pernah dibuat, disertai path aktualnya. Snapshot lama 2026-11-14 sudah tidak berlaku.

| Domain Fase | Ekspektasi Path | Rencana Judul / Isi Dokumen | Status Rencana | Target Fase |
| :--- | :--- | :--- | :---: | :---: |
| **01-Product** | `docs/01-product/prd/product-requirements-document.md` | Product Requirements Document DomiBox | `PROPOSED` v0.1 (2026-11-14) — file ada; terdaftar §2 PRD-03 | Phase 3 |
| **01-Product** | `docs/01-product/mvp-scope.md` | Definisi Batasan Ruang Lingkup MVP | `PROPOSED` v0.1 (2026-11-14) — file ada; terdaftar §2 PROD-03 | Phase 3 |
| **02-Requirements** | `docs/02-requirements/srs.md` | Software Requirements Specification (`FR-*`, `NFR-*`)| `PROPOSED` v0.1 (2026-11-15) — file ada; status lama "IN PROGRESS (ReqCore)" kedaluwarsa | Phase 3 |
| **02-Requirements** | `docs/02-requirements/traceability/traceability-matrix.md` | Requirements Traceability Matrix (RTM) Master | `SYNCED` v0.4 (2026-12-04) — sinkron DEC-005/DEC-007 (PR #6), BR-001 split Q-001/Q-002 (PR #7); terdaftar §2 REQ-01 | Phase 3 |
| **02-Requirements** | `docs/02-requirements/business-requirements.md` | Business Requirements Document (`BR-*`) | `TIDAK ADA` — path ekspektasi tidak pernah dibuat; aktual: `docs/02-requirements/brd.md` (BR-001..004), `PROPOSED` v0.1 (2026-11-15) | Phase 3 |
| **02-Requirements** | `docs/02-requirements/functional-requirements.md` | Spesifikasi Kebutuhan Fungsional (`FR-*`) | `TIDAK ADA` — path ekspektasi tidak pernah dibuat; aktual: `docs/02-requirements/functional-specs/` (7 file modul DOM/MBX/INB/OTP/BOT/WEB/OPS), `PROPOSED` | Phase 3 |
| **02-Requirements** | `docs/02-requirements/non-functional-requirements.md` | Spesifikasi Kebutuhan Non-Fungsional (`NFR-*`/`SEC-*`) | `TIDAK ADA` — path ekspektasi tidak pernah dibuat; aktual: `docs/02-requirements/nfr-spec.md` (NFR-001..012) + `docs/02-requirements/security-privacy-requirements.md` (SEC-001..012), `PROPOSED` v0.1 (2026-11-15) | Phase 3 |
| **03-Architecture** | `docs/03-architecture/architecture-overview.md` | Ringkasan Arsitektur Sistem | `PROPOSED` v0.1 (2026-11-15) — file ada, masih skeleton; terdaftar §2 ARCH-00 | Phase 4 |
| **03-Architecture** | `docs/03-architecture/adr/` | Kumpulan Architecture Decision Records (`ADR-001` dst) | `PROPOSED` (skeletons) — ADR-001..012 ada; terdaftar §2 ARCH-ADR | Phase 4 |
| **04-Technical** | `docs/04-technical/api/openapi.yaml` | Spesifikasi API RESTful DomiBox (OpenAPI 3.1) | `PROPOSED` — file ada: OpenAPI 3.1.0, info version 0.1.0 | Phase 7 |
| **04-Technical** | `docs/04-technical/api-specification.md` | Arsitektur REST API & Rute Endpoint | `PROPOSED` v0.1 (2026-11-15) — file ada | Phase 7 |
| **04-Technical** | `docs/04-technical/database-schema.md` | Skema Database DDL & Kamus Data | `PROPOSED` v0.1 (2026-11-15) — file ada | Phase 7 |
| **04-Technical** | `docs/04-technical/data-model.md` | Spesifikasi Model Data & Entitas Relasional | `PROPOSED` v0.1 (2026-11-15) — file ada | Phase 7 |
| **04-Technical** | `docs/04-technical/telegram-bot-specification.md` | Spesifikasi Teknis Bot Telegram (grammY) | `PROPOSED` v0.1 (2026-11-15) — file ada | Phase 7 |
| **04-Technical** | `docs/04-technical/mail-flow-specification.md` | Pipeline Pemrosesan Email & Ingest Inbound | `PROPOSED` v0.1 (2026-11-15) — file ada | Phase 7 |
| **04-Technical** | `docs/04-technical/otp-extraction-specification.md` | Ekstraksi Heuristik & Regex OTP / Magic Link | `PROPOSED` v0.1 (2026-11-15) — file ada | Phase 7 |
| **04-Technical** | `docs/04-technical/deployment-specification.md` | Orkestrasi Docker Compose & Alokasi Resource | `PROPOSED` v0.1 (2026-11-15) — file ada | Phase 7 |
| **04-Technical** | `docs/04-technical/error-catalogue.md` | Katalog Kode Kesalahan & Format Envelope | `PROPOSED` v0.1 (2026-11-15) — file ada | Phase 7 |
| **05-Security-Privacy** | `docs/05-security-privacy/threat-model.md` | Model Ancaman (Threat Model & STRIDE) | `PROPOSED` v0.1 (2026-11-15) — file ada, kanonikal per DEC-006; terdaftar §2a | Phase 6 |
| **05-Security-Privacy** | `docs/05-security-privacy/security-requirements.md` | Kontrol Keamanan & Privasi (`SEC-*`) | `TIDAK ADA` — path ekspektasi tidak pernah dibuat; SEC-001..012 ada di `docs/02-requirements/security-privacy-requirements.md`, `PROPOSED` v0.1 (2026-11-15) | Phase 6 |
| **06-Quality** | `docs/06-quality/test-strategy.md` | Strategi Pengujian & Quality Gate | `PROPOSED` v0.1 (2026-11-15) — file ada; TC-001..008 tercakup di dalamnya | Phase 6 |
| **06-Quality** | `docs/06-quality/test-cases/` | Katalog Kasus Uji (`TC-*`) | `TIDAK ADA` — direktori tidak pernah dibuat; TC-001..008 tercakup di `test-strategy.md` | Phase 6 |
| **07-Operations** | `docs/07-operations/deployment-guide.md` | Panduan Deployment & Konfigurasi VPS | `TIDAK ADA` — path ekspektasi tidak pernah dibuat; aktual: `docs/07-operations/deployment-architecture.md`, `PROPOSED` v0.1 (2026-11-15) | Phase 7 |
| **07-Operations** | `docs/07-operations/monitoring-runbook.md` | Runbook Pemantauan & Observabilitas | `TIDAK ADA` — path ekspektasi tidak pernah dibuat; cakupan runbook ada di `deployment-architecture.md` | Phase 7 |
| **08-Delivery** | `docs/08-delivery/epic-backlog.md` | Backlog 14 Epics, Stories, & Tasks Jira | `TIDAK ADA` — path ekspektasi tidak pernah dibuat; aktual: `docs/08-delivery/epic-catalogue.md`, `PROPOSED` v0.1 (2026-11-15), 14 Epic DBX | Phase 8 |
| **08-Delivery** | `docs/08-delivery/jira-sync-map.json` | Peta Sinkronisasi ID Lokal ke Kunci Jira DBX | `PROPOSED` — file ada; 31 entri DBX-1..DBX-31, sync_status verified; terdaftar §2a | Phase 12 |
| **10-UX** | `docs/10-ux/information-architecture.md` | Arsitektur Informasi & Alur Pengguna | `TIDAK ADA` — path ekspektasi tidak pernah dibuat; aktual: `docs/01-product/ia-and-interaction-spec.md`, `PROPOSED` v1.0 (2026-11-15) | Phase 9 |

### Catatan rekonsiliasi §3 — 2026-12-04
- 18 dari 27 path ekspektasi ADA di `main` (semua `PROPOSED` v0.1, kecuali RTM `SYNCED` v0.4 dan `openapi.yaml` info v0.1.0); `jira-sync-map.json` ada tanpa versi header.
- 9 path ekspektasi TIDAK PERNAH DIBUAT: `business-requirements.md`, `functional-requirements.md`, `non-functional-requirements.md`, `05-security-privacy/security-requirements.md`, `test-cases/`, `deployment-guide.md`, `monitoring-runbook.md`, `epic-backlog.md`, `10-ux/information-architecture.md` — isinya tercakup di path aktual yang dicatat pada tiap baris di atas.
- Status lama "IN PROGRESS (ReqCore)" untuk keempat file requirements di §3 sudah kedaluwarsa — file-file aktual berstatus `PROPOSED` v0.1 sejak 2026-11-15.
- §2 belum mendaftarkan sebagian besar file di §3 ini (`brd.md`, `srs.md`, `nfr-spec.md`, `security-privacy-requirements.md`, `functional-specs/`, seluruh `04-technical/`, `test-strategy.md`, `deployment-architecture.md`, `epic-catalogue.md`, dsb.) — ID kanonikal masih diserahkan ke Governance (lihat §2a); tidak ada ID baru ditetapkan di PR ini.
- Selisih versi register vs header file: §2 mencatat PRD-03, PROD-03, ARCH-00, ARCH-ADR v0.2 sementara header file-nya v0.1 — konvensi versi perlu diputuskan Governance; tidak diubah di PR ini.
- Keadaan tata kelola 2026-12-04: DEC-001..DEC-009 tercatat; Q-002/Q-003/Q-004 ditutup, Q-001/Q-005/Q-006 masih Open; Gate 3 disetujui per DEC-008; PoC Stalwart tetap NO-GO sampai approval §7; preflight re-check 2026-12-04 tercatat di `phase1-preflight-report.md` §14.

---

## 4. Riwayat Perubahan Register
| Versi | Tanggal | Deskripsi Perubahan | Penanggung Jawab |
| :---: | :---: | :--- | :---: |
| `0.1` | 2026-11-14 | Inisialisasi awal register kontrol dokumen untuk artefak Phase 1 & 2 beserta placeholder fase turunan. | Governance / Orchestrator |
| `0.2` | 2026-11-15 | Rekonsiliasi lengkap seluruh artefak Fase 1 s/d 8: spesifikasi fungsional 01..07, diagram arsitektur, spesifikasi teknis, keamanan, kualitas, dan delivery backlog. | Governance / Orchestrator |
| `0.3` | 2026-12-03 | Housekeeping index-sync: daftarkan 15 artefak yang ada tapi belum terdaftar (§2a), perbarui status jira-sync-map di §3; tanpa perubahan isi substantif. | leadbot/housekeeping-index-sync |
| `0.4` | 2026-12-03 | Penamaan kanonikal DEC-006 (05-security-privacy, 11-release) + pencatatan Q-003/DEC-005, Q-004/DEC-007, Gate 3/DEC-008; perbarui referensi path di indeks/register. | leadbot/naming-q003 |
| `0.5` | 2026-12-04 | Riset kompetitor Q-002: competitive-comparative-research.md v0.1 → v1.0 (DEC-009), Q-002 ditutup; perbarui indeks (v0.5) dan register RES-04/GOV-04/GOV-05. | leadbot/research-q002 |
| `0.6` | 2026-12-04 | Re-check preflight VPS+DNS 2026-12-04: addendum §14 di phase1-preflight-report.md (VPS up, DNS tidak berubah, SSH/Docker belum dicek ulang; PoC tetap NO-GO); perbarui indeks (v0.6) dan register §2a. | leadbot/preflight-recheck-20261204 |
| `0.7` | 2026-12-04 | Rekonsiliasi §3 menyeluruh ke `main` 2026-12-04: 18/27 path ekspektasi ada (PROPOSED v0.1, RTM SYNCED v0.4), 9 path tidak pernah dibuat — dicatat path aktualnya (brd.md, functional-specs/, nfr-spec.md, security-privacy-requirements.md, deployment-architecture.md, epic-catalogue.md, ia-and-interaction-spec.md); perbarui §2 DOC-IDX (v0.6), REQ-01 (SYNCED v0.4), GOV-11 (v0.7), §2a recovery-state (v0.2) dan poc-execution-plan (v0.3). | leadbot/dcr-s3-reconcile-20261204 |
