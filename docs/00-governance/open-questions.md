# Open Questions Register (DomiBox)

**Status:** `PROPOSED`  
**Version:** `0.6`  
**Date:** `2026-12-07`  
**Owner:** `Governance / Product / Architecture (shared)`  

## Purpose
Track unresolved questions that affect scope, requirements, architecture, delivery, security, or operations.

## Open Questions
| ID | Question | Category | Impacted Artifacts/IDs | Owner | Needed By | Priority | Status | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Q-001 | What are the verified source findings for Problem-Value Research? | Research/Evidence | `docs/09-research/problem-value-research.md`, BR/FR derivation | Product/Research | Before requirements baseline approval | High | Closed | Ditutup 2026-12-07 (DEC-010): atestasi owner — alat pribadi dulu, multi-user kemudian; ketiga masalah sama penting; alasan membangun tercatat di `docs/09-research/problem-value-research.md` v1.0. |
| Q-002 | What are the verified source findings for Competitive-Comparative Research? | Research/Evidence | `docs/09-research/competitive-comparative-research.md`, positioning/requirements | Product/Research | Before requirements baseline approval | High | Closed | Riset selesai 2026-12-04 (DEC-009): matriks 9 kompetitor bersumber di `docs/09-research/competitive-comparative-research.md` v1.0. |
| Q-003 | What are the MVP boundaries between temporary and permanent mailbox capabilities? | Product Scope | PRD, BR/FR/NFR/SEC, epics/stories | Product | Before Phase 3/8 finalization | High | Closed | Diputuskan 2026-12-03 oleh Fikri (owner): MVP mencakup mailbox permanen DAN temporary. Lihat DEC-005. |
| Q-004 | What authentication/identity model is required for MVP (anonymous, account-based, hybrid)? | Architecture/Security | ADRs, FR/SEC/NFR, API design | Architecture/Security | Before architecture baseline | High | Closed | Diputuskan 2026-12-03 oleh Fikri (owner): Hybrid — temporary boleh anonim, permanen HARUS akun. Lihat DEC-007. |
| Q-005 | What is the authoritative Jira issue taxonomy/required fields in DBX for Epics/Stories/Tasks/Spikes? | Delivery Tooling | Jira sync, delivery docs | Delivery/Orchestrator | Phase 12 | Medium | Closed | Ditutup 2026-12-07 (DEC-011): live probe — situs `fikrichaerul.atlassian.net`, proyek DBX team-managed, 5 tipe issue tanpa Spike, field wajib minimal, 8 custom field di layar DBX. Lihat `docs/08-delivery/jira-taxonomy.md` v1.0. |
| Q-006 | Is GitHub push/PR creation permitted with available credentials in this environment? | Repo/Process | Phase 11 outputs | Orchestrator/User | Phase 11 | Medium | Closed | Ditutup 2026-12-07 (DEC-012): push/PR creation terbukti jalan via GitHub MCP — PR #11 (merge `47e66d79`, 13:35) dan PR #12 (merge `84ead65b`, 14:47) dibuat + di-merge lewat MCP. Catatan `gh` unauthenticated basi: `gh` CLI memang tidak login di VM (terverifikasi 2026-12-07), tapi bukan jalur kerja. Pengecualian: MCP tidak punya tool hapus branch (49 tool, terverifikasi 2026-12-07) — hapus branch tetap lewat device browser (Chrome laptop, sudah login GitHub). |

## Closure Rules
- When resolved, update `Status` to `Closed`, add resolution summary in Notes, and link decision/change references.
- If a question becomes a formal decision, add `DEC-*` entry and cross-reference.
