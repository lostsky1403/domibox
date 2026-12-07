# Problem-Value Research (DomiBox)

**Status:** `APPROVED`  
**Version:** `1.0`  
**Date:** `2026-12-07`  
**Owner:** `Fikri (owner)`  
**Decision:** `DEC-010` (Q-001 closed)  
**Previous version:** `0.1` (placeholder, 2026-11-14, per DEC-003)

## Evidence Basis
This document replaces the v0.1 placeholder created per DEC-003 (missing source artifacts were marked explicitly instead of invented). Q-001 is closed on the basis of **owner attestation**: on 2026-12-07 the owner (Fikri) answered the four Q-001 interview questions in the project chat. His attestation is the primary evidence for the problem/value statements below; where a claim rests on another source, the source is labelled. Nothing in this document is presented as measured user research — no survey or usage log was conducted, per the owner's answer 4.

## Owner Attestation (2026-12-07)
Interview answers by Fikri (owner), recorded in substance:
1. **Who is DomiBox for?** "Alat pribadi awalnya, tapi pengen org bisa pake juga." — A personal tool first; other people/organisations should be able to use it later. Multi-user use is a **future ambition, NOT MVP scope** (OOS-MUL-02 and OOS-BIL-03 stay out of scope).
2. **Which problem matters most?** "Ketiganya kalau bisa." — All three matter equally: QA/testing speed, privacy, and beating blocklists. **No ranking.**
3. **Why build instead of using an existing tool?** "Karena dari awal brainstorming dikasih tau gk ada project serupa. Saya kan punya banyak domain, jadi pengen dibuatin mail box cepat, simpel, lengkap, cepet ganti ganti email atau buat email nya." — From the start of brainstorming he was told no similar project exists; he owns many domains and wants a mailbox that is fast, simple, complete, and quick to switch between or create emails.
4. **Is attestation sufficient to close Q-001?** "Cukup." — Yes; no survey or usage log is required.

## Problem Statements (evidence-labelled)
| ID | Problem | Evidence | Status |
| --- | --- | --- | --- |
| PRB-001 | Spam fatigue & breach exposure from sharing the primary email | Owner attestation (answer 2: privacy matters equally). No personal spam/breach incident was attested. | `ASSUMPTION` |
| PRB-002 | Public temp-mail domains get blocklisted | `VERIFIED` via Q-002 competitive research (DEC-009) + UX benchmark. Owner attestation (answer 2) confirms blocklists matter equally. | `VERIFIED` |
| PRB-003 | OTP extraction friction | `VERIFIED` via UX benchmark. Owner attestation (answers 2–3) confirms speed/simplicity matter. | `VERIFIED` |
| PRB-004 | Disposable mail trap (account locked when temp address expires) | No personal incident attested by the owner. Basis remains the need for TTL flexibility / permanent conversion (answer 3). | `ASSUMPTION` |
| PRB-005 | Traditional mail-server setup complexity | `VERIFIED` via infrastructure-feasibility research. Owner attestation (answer 3: "cepat, simpel, lengkap") supports the simplicity need. | `VERIFIED` |

## Value Hypotheses (evidence-labelled)
| ID | Value | Evidence | Status |
| --- | --- | --- | --- |
| VAL-001 | Custom-domain anti-block | Owner attestation (answers 2–3: many domains, blocklists matter). Quantitative target (~100% registration success) is unmeasured. | `ASSUMPTION` |
| VAL-002 | Zero-friction OTP copy (~25s → <5s) | The ~25s baseline is an unsourced estimate; no measured baseline exists. Direction supported by owner attestation (answers 2–3). | `PROPOSED` |
| VAL-003 | Mailbox lifecycle flexibility (TTL / permanent conversion) | Owner attestation (answer 3: fast create/switch) supports the need. Quantitative target (100% trap elimination) is unmeasured. | `PROPOSED` |
| VAL-004 | Multi-channel access (Telegram Bot + Web Dashboard) | No owner statement on channels in the attestation. | `PROPOSED` |
| VAL-005 | Data sovereignty & sanitisation | `VERIFIED` as conceptual design only. | `VERIFIED` (conceptual design) |

## Differentiator (corrected framing)
**Correction — do NOT state "no similar project exists" as a fact.** Q-002 (closed, DEC-009) established that addy.io and SimpleLogin already solve permanent-alias-on-own-domain, are open source, and are self-hostable. The owner's statement in answer 3 ("dikasih tau gk ada project serupa") is recorded as what he was told during brainstorming — it is owner attestation about his own information at the time, not a research finding.

The accurate differentiator, per Q-002: **no tool combines fast multi-domain mailbox creation/switching + a built-in inbox + an OTP panel + Telegram + self-hosted.** That combination — speed and completeness across many domains, in one self-hosted platform — is what the owner asked for (answer 3).

## Scope Consequences
- MVP stays single-owner private (A-REQ-001). Future multi-user/org use is an ambition for after MVP; OOS-MUL-02 (multi-tenancy) and OOS-BIL-03 (billing) remain out of MVP scope.
- The three problems (QA speed, privacy, blocklists) are equal priority; no ranking is applied to MVP planning.
- Success metrics in the BRD (§5) remain `PROPOSED` targets — they are not measurements. The Stalwart PoC (Stage A+B PASS, 7 Dec 2026) proves the mail engine works; it proves nothing about the problem or the value.

## Traceability
- Closes Q-001 (`docs/00-governance/open-questions.md`), decision DEC-010 (`docs/00-governance/decision-log.md`).
- Updates: `docs/01-product/product-vision.md` (PRB/VAL evidence notes), `docs/01-product/personas-and-user-segments.md` (Budi Sysadmin need verified), `docs/01-product/mvp-scope.md` (§6), `docs/02-requirements/brd.md` (§4.2), `docs/01-product/prd/product-requirements-document.md` (§11.2), `docs/02-requirements/traceability/traceability-matrix.md` (FR-003, §4).
