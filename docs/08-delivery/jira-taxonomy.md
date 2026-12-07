# Jira Taxonomy — Project DBX (DomiBox)

**Status:** `APPROVED`  
**Version:** `1.0`  
**Date:** `2026-12-07`  
**Owner:** `Delivery/Orchestrator`  

## 1. Purpose
Record the authoritative Jira issue taxonomy and required fields for project DBX, as observed live on the Atlassian site. This closes Q-005 (DEC-011).

## 2. Evidence Basis
- Live probe 2026-12-07 14:03 WIB, read-only, all reads HTTP 200, scope `read:jira-work` via `custom.atlassian-jira` (OAuth 2.0 3LO, resource-level grant).
- Endpoints read: `/rest/api/3/project/DBX`, `/rest/api/3/project/DBX/statuses`, `/rest/api/3/issue/createmeta?projectKeys=DBX`, `/rest/api/3/field`, JQL `project = DBX` (sample DBX-27–DBX-31).
- No writes were made. No issue was created, edited, or transitioned.
- Prior evidence (2026-11-15/16 sync: 31 issues, parent linkage, descriptions/AC) is recorded in `docs/08-delivery/jira-sync-map.json` and `docs/08-delivery/recovery-state.md`. This document does not re-verify those; it records project configuration (types, required fields, custom fields, workflow).

## 3. Site & Project Identity
| Item | Verified Value |
| --- | --- |
| Site | `fikrichaerul.atlassian.net` |
| Cloud ID | `f68721b3-e3c7-4a13-aaf9-527700a11dfc` |
| Project key | `DBX` |
| Project ID | `10007` |
| Project name | DomiBox |
| Project type | Software (`software`), team-managed (`simplified: true`, `style: next-gen`) |
| Project lead | Mochammad Fikri Chaerul Chalik Ramdhan |

**Correction:** `docs/00-governance/tool-capability-audit.md` §4.2 previously claimed site `husniadil.atlassian.net`, project id `10022`, company-managed Scrum. All three were wrong against the live project and are corrected in this PR (DEC-011). The `husniadil.atlassian.net` claim was never verified against any live DomiBox project; the authoritative site for DBX is `fikrichaerul.atlassian.net`.

## 4. Issue Types (5 — no Spike type)
| Type | ID | Subtask | Hierarchy level |
| --- | --- | --- | --- |
| Subtask | 10042 | yes | -1 |
| Epic | 10043 | no | 1 |
| Story | 10044 | no | 0 |
| Bug | 10045 | no | 0 |
| Task | 10046 | no | 0 |

There is **no `Spike` issue type** in DBX. A spike is a convention, not a type (see §5).

## 5. Spike Convention
A spike is a **Task with label `spike`**.
- Verified live 2026-12-07: DBX-2 is a Task, status To Do, labels `[infrastructure, spike]`, parent DBX-13 (EPIC-12).
- Do not create a `Spike` issue type; do not label non-spike work `spike`.

## 6. Required Fields (createmeta, 2026-12-07)
| Issue type | Required fields |
| --- | --- |
| Epic | `issuetype`, `project`, `reporter`, `summary` |
| Story | `issuetype`, `project`, `reporter`, `summary` |
| Bug | `issuetype`, `project`, `reporter`, `summary` |
| Task | `issuetype`, `project`, `reporter`, `summary` |
| Subtask | `issuetype`, `project`, `reporter`, `summary`, `parent` |

Everything else is **optional** on all types, including story points, start date, sprint, assignee, description, labels, and every custom field. No field other than the four above (five for Subtask) can block issue creation.

## 7. Custom Fields on DBX Screens (8)
| Field | ID | Notes |
| --- | --- | --- |
| Development | customfield_10000 | |
| Team | customfield_10001 | |
| Start date | customfield_10015 | Optional. Answers readiness-review gap (a). |
| Story point estimate | customfield_10016 | Optional. The story-points field used by DBX. |
| Issue color | customfield_10017 | Epic only. |
| Rank | customfield_10019 | |
| Sprint | customfield_10020 | Optional. Answers readiness-review gap (b). |
| Flagged | customfield_10021 | |

Site-wide context (for disambiguation, not DBX scope):
- The site has 88 fields / 44 custom fields total; the other 36 custom fields are site-wide fields not on DBX screens.
- Two story-points-like fields exist site-wide: `customfield_10016` "Story point estimate" (used by DBX) and `customfield_10039` "Story Points" (NOT on DBX screens — do not use for DBX estimates).
- `customfield_10011` "Epic Name" exists site-wide but is NOT on DBX screens (team-managed Epics do not use Epic Name).
- No `component` field appears in createmeta for DBX. The project's components list is empty (verified in project.json).

## 8. Workflow (identical for all 5 types)
Default team-managed flow: **To Do → In Progress → Done**.
| Status | ID | Category |
| --- | --- | --- |
| To Do | 10008 | To Do |
| In Progress | 3 | In Progress |
| Done | 10009 | Done |

No other statuses, no custom transitions, no per-type variation (verified in statuses.json for all 5 types).

## 9. Labels (observed)
| Scope | Labels | Evidence |
| --- | --- | --- |
| Stories | `domibox`, `mvp`, `story` | Verified live 2026-12-07 (sample DBX-27–DBX-31) |
| Spike task | `infrastructure`, `spike` | Verified live 2026-12-07 (DBX-2) |
| Epics | `domibox`, `epic` | From `jira-sync-map.json` (2026-11-15) — NOT re-verified live in this probe |

## 10. Idempotency Rule (standing)
Jira operations must be idempotent: search-before-create; no duplicate epics/stories/tasks. (Per A-002 mitigation and tool-capability-audit §6.)

## 11. What This Does NOT Cover
- Epic descriptions / acceptance criteria were **not** reviewed in this probe (still `not_reviewed` in the sync map; see recovery-state.md BLK-REC-004 residual).
- Acceptance criteria are written but **not executed/tested**.
- No sprint is assigned; no start dates are set on any issue.
- Story points are not set on DBX-29..DBX-31.
- The local sync map (`jira-sync-map.json`) and epic catalogue remain the source of truth for issue-level content; this document is authoritative for project configuration only.

## 12. Change Control
- Re-probe at Phase 12 (per the open-questions register note) or whenever the DBX project configuration changes; update this document in place with a new version and a DEC entry.
- If a field or type changes live, the live project wins; record the change here, do not edit history.
