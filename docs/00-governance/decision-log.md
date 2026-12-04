# Decision Log (DomiBox)

**Status:** `PROPOSED`  
**Version:** `0.3`  
**Date:** `2026-12-04`  
**Owner:** `Governance / Orchestrator`  

## Purpose
Track key project/documentation decisions, rationale, alternatives, and impacts. This log complements ADRs (architecture-specific decisions).

## Decision Entries
| ID | Date | Decision | Context | Options Considered | Rationale | Impact | Status | Links |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | 2026-11-14 | Use canonical ID schemes (BR/FR/NFR/SEC/ADR/TC/RISK/Q/DEC) across docs | Need consistent traceability for bootstrap artifacts and Jira mapping | Ad hoc IDs; per-document numbering; canonical cross-doc scheme | Canonical scheme improves traceability, auditability, and delivery mapping | All downstream docs must conform | APPROVED (session bootstrap) | `docs/00-governance/documentation-standards.md` |
| DEC-002 | 2026-11-14 | Preserve original PRD template and add improved version | Existing template lacks governance/traceability/security coverage | Replace in place; preserve and augment | Preserve history while enabling better future PRDs | Both templates coexist; improved one preferred | APPROVED (session bootstrap) | `docs/00-governance/prd-template-audit.md`, `docs/01-product/prd/TEMPLATE_PRD_IMPROVED.md` |
| DEC-003 | 2026-11-14 | Mark missing/problematic research sources explicitly instead of inventing content | Two required research source files not found in session search; two others required repair | Fabricate research; omit artifacts; create explicit placeholders with gaps | Preserves integrity and auditability | Downstream docs must record evidence gaps/assumptions | APPROVED (session bootstrap) | `docs/09-research/problem-value-research.md`, `docs/09-research/competitive-comparative-research.md` |
| DEC-004 | 2026-11-15 | Materialize canonical research outputs (F1-F6) while preserving source artifacts | Ensure all canonical research paths (mail-infrastructure-feasibility, ux-pattern-research, tech-stack-evaluation, security-controls-research) exist with verifiable F1-F6 evidence labels | Overwrite existing research files; create canonical aliases; reconcile and cross-link | Preserves historical research detail in suitability/benchmark while providing standardized canonical documents | Downstream architecture, requirements, and governance docs gain unambiguous canonical links | APPROVED (session bootstrap) | `docs/09-research/mail-infrastructure-feasibility.md`, `docs/09-research/ux-pattern-research.md`, `docs/09-research/tech-stack-evaluation.md`, `docs/09-research/security-controls-research.md` |
| DEC-005 | 2026-12-03 | MVP DomiBox mencakup mailbox permanen DAN mailbox temporary | Q-003: batas MVP antara kemampuan mailbox temporary dan permanen | Temporary saja; permanen saja; dua-duanya | Keputusan owner (Fikri) 2026-12-03; mengonfirmasi asumsi A-001 charter | PRD, BR/FR/NFR/SEC, epics/stories; Q-003 ditutup | APPROVED (owner) | `docs/00-governance/open-questions.md` (Q-003) |
| DEC-006 | 2026-12-03 | Kanonikal: `docs/05-security-privacy/` (threat-model.md pindah ke sana, `docs/05-security/` dihapus); `docs/10-ux/` tetap 10, `docs/10-release/` menjadi `docs/11-release/` | Duplikasi folder keamanan dan penomoran dobel 10; charter §5 sudah menunjuk 05-security-privacy | Pertahankan 05-security; pertahankan 05-security-privacy; hapus 10-release; renumber 11-release | Mengikuti rekomendasi yang disetujui owner; satu folder kanonikal per domain menghilangkan ambiguitas pencarian | Semua referensi path diperbarui (indeks, DCR, ADR-009, readiness-review, status report) | APPROVED (owner) | `docs/README.md`, `docs/00-governance/document-control-register.md` |
| DEC-007 | 2026-12-03 | Model autentikasi MVP: Hybrid — mailbox temporary boleh anonim, mailbox permanen HARUS akun | Q-004: model autentikasi/identitas MVP (anonymous, account-based, hybrid) | Anonymous penuh; account-based penuh; hybrid | Keputusan owner (Fikri) 2026-12-03 | ADRs, FR/SEC/NFR, API design, data model; Q-004 ditutup | APPROVED (owner) | `docs/00-governance/open-questions.md` (Q-004) |
| DEC-008 | 2026-12-03 | Gate 3: baseline arsitektur + produk PR #1 disetujui owner | PR #1 menyatakan baseline NOT APPROVED, Gate 3 pending owner review | Setujui baseline; tolak baseline; tunda | Keputusan owner (Fikri) 2026-12-03 | Menghapus blocker Gate 3; dokumen individual tetap PROPOSED sampai disetujui formal; ADR-001..012, nilai yang diusulkan, dan gate PoC lainnya tetap terbuka | APPROVED (owner) | `docs/08-delivery/phase1-readiness-review.md` |

| DEC-009 | 2026-12-04 | Q-002 ditutup: riset kompetitor lengkap menggantikan placeholder (matriks 9 kompetitor bersumber, matriks harga USD snapshot 2026-12-04, analisis diferensiasi) | Q-002: temuan terverifikasi untuk Competitive-Comparative Research; placeholder v0.1 dibuat per DEC-003 | Biarkan placeholder; riset tanpa sumber | Riset bersumber dari dokumentasi resmi vendor + perbandingan sekunder yang diverifikasi silang, dengan label confidence dan daftar konflik/yang tidak ditemukan | `docs/09-research/competitive-comparative-research.md` v1.0; Q-002 ditutup; Q-001 tetap terbuka | APPROVED (research) | `docs/09-research/competitive-comparative-research.md`, `docs/00-governance/open-questions.md` (Q-002) |

## Update Rules
- Append new decisions; do not rewrite history except factual corrections (note correction in a new row or revision note).
- Reference impacted docs/IDs.
- Superseded decisions must point to replacement decision.
