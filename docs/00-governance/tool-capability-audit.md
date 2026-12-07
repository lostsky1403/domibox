# Tool Capability Audit (DomiBox Bootstrap Session)

**Status:** `PROPOSED`  
**Version:** `0.3`  
**Date:** `2026-12-07`  
**Owner:** `Orchestrator`  

## 1. Purpose
Record the actual execution environment, tool availability, and external system access verified during this bootstrap run. This document is evidence-based; unavailable or unverified capabilities are marked explicitly.

## 2. Environment Snapshot
| Item | Verified Value | Evidence |
| --- | --- | --- |
| Workspace root | `/mnt/f/DomiBox` (Windows path `F:\DomiBox`) | shell context |
| OS / shell | Windows host, bash-emulated tool environment | tool runtime behavior |
| Git repository present | No (`git status` failed: not a git repository) | `git status --short --branch` -> fatal |
| GitHub CLI | Installed (`gh 2.87.3`) but unauthenticated | `gh --version`, `gh auth status` -> not logged in |
| Remote configured | None detected (no git repo) | preflight |
| Node.js | `v24.14.0` | `node -v` |
| Python | `3.13.3` | `python --version` |
| ripgrep (`rg`) | Not installed | `rg --version` failed |
| `jq` | Not installed | `jq --version` failed |

## 3. Session-Provided Research Artifacts (Preflight)
| Artifact | Location (verified) | Notes |
| --- | --- | --- |
| Mail infrastructure research | `local/research-MailInfraResearch.md`, session `MailInfraResearch.md/.json/.jsonl` | Materialized to `docs/09-research/mail-infrastructure-suitability.md` (decoded from JSON string wrapper) |
| UX pattern benchmark research | `local/research-UxPatternResearch.md`, session `UxPatternResearch.md/.json/.jsonl` | Materialized to `docs/09-research/ux-pattern-benchmark.md` (reconstructed from JSON) |
| Problem-value research (source) | **NOT FOUND** in session search; placeholder copied from `F:\DomiBox\docs\09-research\problem-value-research.md` | Requires verified replacement |
| Competitive-comparative research (source) | **NOT FOUND** in session search; placeholder copied from `F:\DomiBox\docs\09-research\competitive-comparative-research.md` | Requires verified replacement |

## 4. External Integrations
### 4.1 GitHub
- **Repo access (MCP):** Verified 2026-12-07 — akun `lostsky1403`, repo `lostsky1403/domibox`: PR #11 (merge `47e66d79`, 13:35) dan PR #12 (merge `84ead65b`, 14:47) dibuat + di-merge lewat GitHub MCP (branch, push file, PR, merge).
- **gh CLI auth:** Not authenticated (`gh auth status` -> not logged in, terverifikasi 2026-12-07 14:56); tidak relevan — bukan jalur kerja, repo operations jalan lewat MCP.
- **Outcome (2026-12-07):** push/PR creation via MCP terbukti jalan (PR #11, PR #12). Satu pengecualian: MCP tidak punya tool hapus branch (49 tool, terverifikasi 2026-12-07) — hapus branch tetap lewat device browser (Chrome laptop Fikri, sudah login GitHub).

### 4.2 Jira
- **Cloud/site:** `fikrichaerul.atlassian.net` (cloudId `f68721b3-e3c7-4a13-aaf9-527700a11dfc`) — verified live 2026-12-07 via `custom.atlassian-jira` (OAuth 2.0 3LO, scope `read:jira-work`, resource-level grant).
- **Project:** `DBX` (id `10007`, name DomiBox, software, team-managed). Lead: Mochammad Fikri Chaerul Chalik Ramdhan.
- **Project verification:** issue types (Subtask 10042, Epic 10043, Story 10044, Bug 10045, Task 10046), required fields, 8 custom fields on DBX screens, and workflow (To Do → In Progress → Done) recorded in `docs/08-delivery/jira-taxonomy.md` v1.0 (DEC-011).
- **Correction (2026-12-07):** this section previously claimed site `husniadil.atlassian.net`, project id `10022`, company-managed Scrum. All three were wrong against the live project.
- **Write capability:** MCP Jira tools available in session; actual mutation success to be verified during Phase 12 with idempotent checks.

## 5. Tooling Available in This Agent Environment
| Category | Capability | Status |
| --- | --- | --- |
| File ops | `read`, `write`, `edit`, `glob`, `grep`, `bash` | Available |
| Planning/delegation | `task`, `todo`, `wait` | Available |
| Research/web | `web_search` (where needed) | Available |
| GitHub MCP | issue/PR/repo tools (branch, push file, PR, merge) | Verified 2026-12-07 (PR #11, PR #12) — kecuali hapus branch (tidak ada tool) |
| Jira MCP | search/get/create/update/transition tools | Available (execution to verify) |
| Diagram/rendering | Mermaid markdown authoring; rendering not separately verified | Text generation available |

## 6. Constraints & Risk Notes
- No existing git history in workspace; bootstrap commits/remote setup must be performed carefully (Phase 11).
- Missing verified sources for two research documents; downstream docs must mark assumptions and trace to placeholders.
- ~~`gh` unauthenticated may block remote push/PR creation; record actual outcome in Phase 11.~~ **Resolved 2026-12-07 (DEC-012):** `gh` CLI memang tidak login, tetapi push/PR creation jalan lewat GitHub MCP (PR #11 merge `47e66d79`, PR #12 merge `84ead65b`). `gh` bukan jalur kerja.
- Jira operations must be idempotent: search-before-create, no duplicate epics/stories/tasks.

## 7. Audit Conclusion
Environment is sufficient for full documentation scaffold generation and local artifact production. GitHub push/PR via MCP verified 2026-12-07 (PR #11, PR #12); branch deletion remains device-browser-only (no MCP tool). Jira board configuration specifics remain contingent on verified auth/permissions at Phase 12 execution time; all outcomes must be recorded truthfully in final report.
