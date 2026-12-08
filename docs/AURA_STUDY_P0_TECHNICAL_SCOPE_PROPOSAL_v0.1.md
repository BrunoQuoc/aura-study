# AURA STUDY — P0 Technical Scope Proposal v0.1

**Task:** AS-PRODUCT-REFOCUS-001 · **Date:** 2026-12-07 (Asia/Ho_Chi_Minh) · **Status:** NOVA control-side draft — AURA CORE independent technical/security review PENDING  
**Mode:** PROPOSAL ONLY · No implementation, no migration, no data extraction · **Production: NO-GO**  
**Canonical tracker:** [GitHub #46](https://github.com/BrunoQuoc/aura-study/issues/46)  
**Business owner:** AURA STUDY · **Technical reviewer:** AURA CORE · **Executor after gated approval:** Codex · **Control:** NOVA CONTROL CENTER · **Final decision:** Owner

## 1. Decision and baseline

AURA STUDY remains the existing product, not a rebuild/new repository. Protect Student V6, Admin V3, the existing visual design and both URLs:
- Student: https://brunoquoc.github.io/aura-study/student-direct.html
- Admin: https://brunoquoc.github.io/aura-study/admin-direct.html

Pinned verified baseline: `main@0b47ffe982e48b3ec338948d967d0216a5e8d3e6` (2026-11-18). Audit `AURA_STUDY_PRODUCT_GAP_ANALYSIS_v1.0` reconciles 153 requirements (25 P0, 103 P1, 25 P2); action categories KEEP 23 / FIX 31 / IMPROVE 70 / BUILD 16 / HOLD 6 / SIMPLIFY 7. These are **backlog classes**, not completion percentages.

Evidence limitations: original audit ZIP outer checksum and full evidence tree have **not** been independently rehashed in this environment. Source file excerpts, issue/PR metadata and audit text have been read; current live student auth and full real-device recovery **not** verified. Staging Supabase `ufqzuowjhdqpydqvcsob` was reported INACTIVE; independently recheck state before any activation decision. V7 PR #45 is OPEN and **HOLD**. Keep data, raw sources, old branches and pending PRs untouched.

## 2. Sequenced work packages and gates

| Package | Priority | Scope and deliverable | Gate before promotion |
|---|---|---|---|
| B0 DATA PRESERVATION | P0 | Per-device/learner inventory method; read-only provenance manifest; backup of sanitized test state; restore rehearsal and rollback proof | Owner approves scope before accessing real family data. Do not upload personal data or secrets to public GitHub |
| B1 SESSION & STORAGE | P0 | Patch design for logout snapshot loss, learner-key namespaces, shared-storage 2-tab collision; Auth verification, reset/revoke/error UX | B0 recovery proof; AURA CORE security review; staged branch tests before any runtime use |
| B2 GRADING & MEDIA SAFETY | P0/P1 | Preserve media on MCQ shuffle, block incomplete questions, stable question IDs, attempt event idempotency; maintain reviewed answer version | Dedicated tests + content/reviewer gate |
| B3 DAILY LEARNING PILOT | P1 | One reviewed Math 6 topic (10–20 eligible MCQ); Admin assignment → Today → practice/resume → submit → learner-scoped results; bounded sync and conflict behavior | B0–B2 approved, native Auth/RLS checked on test accounts, content signoff |
| B4 USABILITY & ACCEPTANCE | P1 | Desktop/tablet/phone QA, iPad/Safari, two-device consistency, concise guide, rollback validation | User acceptance + independent review |
| B5 INTELLIGENCE | P2 | Smart selector, spaced practice and progress-based planning | Only reliable and learner-owned attempt data |
| B6 V7/official exams/essays | HOLD | Decide auto-publish policy and signed professional rubric independently | New policy and release approval; PR #45 not mergeable under present gate |

**Target pilot:** one synthetic pilot learner first, then one authorized real learner; one school-aligned Math 6 topic; 10–20 questions with source/version, media, approved keys, explanations and signed expert verification. Permissions must be tested with **two synthetic learners** before any real data.

## 3. File-level change map (proposed allowlist, not implementation authorization)

| Existing root file(s) | Source observation | Proposed bounded change |
|---|---|---|
| `student_cloud_access_v5.js` | `lock()` snapshots then clears learning keys and calls `gate()`, which snapshots active runtime again; `learningKey()` does not cover `aura_lesson_practice_*`; browser tabs share physical localStorage | Design pure snapshot transaction and no second empty snapshot; enumerate learning key namespace; learner isolation with revision/session fencing; fail closed rather than overwrite |
| `lesson_maps_ui.js` | Lesson draft persists at `aura_lesson_practice_<lessonId>` | Versioned learner-scoped draft key/access adapter; retain legacy data until mapped by evidence; do not automatically assign unlabeled legacy progress |
| `generator.js` | `auraShuffleMc` copies stem/options/answer but not `image`, `needsImage`, `imageLabel` | Preserve allowed media fields and source/version metadata; reject or mark ungradable items with required missing media; no silent grading |
| `learner_tools.js` | `questionKey` strips operators; `recordExamLearning` counts repeated submissions | Stable source item ID/version; attempt/submission ID; deduplicate completed events; legacy key migration only after mapping approval |
| `generator_guard.js` | English rewrite normalizes a single expected answer; semantically valid variants may be scored wrong | Only mark fully deterministic approved variants; otherwise REVIEW_REQUIRED / ungraded; do not change past scores silently |
| `backup.js` | Existing backup/restore operates across many `aura_*` keys without robust learner ownership or transactional rollback | Backup/restore vNext **additive** format with owner/scope metadata, source/sha manifest, dry-run validation and failure rollback; preserve original backups |
| `student_learning_navigation_v5.js`, `student_experience.js`, `smart_engine.js`, `admin_unified_v3.js` and related auth/Edge code | Daily assignment and cross-device reporting not end-to-end; specific paths/contracts require deeper AURA CORE inspection | No broad edits in B1; map dependencies and API/RLS contract before B3 |
| `student-direct.html`, `admin-direct.html` | Existing primary URLs/layout are stable | Preserve entrypoints; only add audited script revisions/UX changes after explicit design review |
| `tests/*` | Synthetic/Node coverage exists but misses per-learner namespace and double-submit edge cases | Add isolated regression tests; verify real browser and server separately |

**Do not touch** V7 PR #45, migration scripts, staging credentials, protected question release pointers, real Drive files, student accounts, or main branch until explicit release gate. Any actual coding PR must include a narrower, separately reviewed allowlist and data-safety test plan.

## 4. Required B0 recovery protocol

1. Label each data class and owner: per-device localStorage/IndexedDB, learner account/profile, draft, attempts, answer/rubric version, cloud records, raw Drive INBOX/DATA. Map keys without exposing names, passwords, JWTs, contact details, or actual answers in public evidence.
2. Inventory a **test-only** profile on an isolated test browser first: counts, schema, namespace/learner surrogate, version and SHA-256 manifest. Do not assume cloud or device contains zero data because a connector returns none.
3. Build backup with per-learner scope, hash, timestamp and version. Do not delete or overwrite legacy keys while provenance is ambiguous. Export sensitive snapshots only to a user-approved private destination, not public issue/PR/artifacts.
4. On synthetic isolated copies: restore → compare manifest/count/hash and semantic state → introduce a corruption/failure → prove rollback restores original bytes and ownership. Log proof without PII.
5. Real family-data inventory, cloud snapshots, migration and any owner mapping remain separate approval gates.

**Stop conditions:** unknown source ownership, missing backups, checksum mismatch, inconsistent schema, stale revision, quota full or unrecoverable draft. Halt writes and escalate; do not silently reconstruct or relabel history.

## 5. B1/B2 acceptance matrix (minimum, no synthetic-only GO)

| Scenario | Required result |
|---|---|
| Learner A saves draft, logs out and logs back in | Draft retained exactly; no post-clear empty snapshot overwrites |
| A → B → A in same browser | B cannot see/edit A's draft, wrong-book, attempts or report |
| Two tabs, shared localStorage, A vs B | Cross-tab fencing; no invisible re-attribution; collision reported and safe recovery |
| Reload, browser close, offline, reconnect | Latest confirmed draft persists; pending sync shown honestly; no silent overwrite |
| Reset/revoke/password change | Native Auth/Edge and server ownership checked; inaccessible account fail closed |
| Data import/restore with conflicts/legacy IDs | Dry-run identifies conflicts; exact rollback; no arbitrary ownership assignment |
| MCQ requiring image but image missing | Question withheld/ungradable; no score with invented denominator |
| Shuffle MCQ with valid image | Image, required flags, image label, answer mapping and item ID preserved |
| Two source questions with '+' vs '-' | Distinct stable item IDs; no operator-normalization collision |
| Double-click submit, retry after timeout | Exactly one immutable attempt/submission event; wrong-book counter unchanged on duplicate |
| Alternative valid wording in short-answer | Approved equivalence or NEEDS_REVIEW, not confidently marked wrong |
| Pilot cross-device Admin → Student → Admin | Assignment and learner report correct, server-enforced row access; progress sync survives reconnect |

Required proof: deterministic unit tests and VM/localStorage probes; browser two-context tests; native staging Auth/RLS two synthetic users; actual iPad/Safari & desktop after scope and backend activation separately approved; documented pass/fail and evidence hashes. A 200 status from GitHub Pages is not end-to-end acceptance.

## 6. Delivery and go/no-go gates

- **Gate G0:** scope read-only, file map and manifest complete. NOVA reviews P0 priorities.
- **Gate G1:** Owner approves isolated branch implementation of B0/B1 with restricted test data; AURA CORE reviews security. No main merge.
- **Gate G2:** local PR + tests + independent validation; backup/restore synthetic PASS and no regression to Student V6/Admin V3. 
- **Gate G3:** Owner separately approves staging resume/config, permitted test accounts, any cloud spending/quota, and data/recovery operations. If project remains INACTIVE, native Auth/RLS and two-device live sync are BLOCKED.
- **Gate G4:** qualified content reviewer signs exactly one versioned Math 6 pilot batch; no draft essay rubric as official grade.
- **Gate G5:** end-to-end pilot, privacy and device acceptance; separate Owner approval before production release/main merge/deploy/automation.

**Prohibited under current scope:** resume/provision Supabase, SQL/Auth mutations, real family-data export, scheduler/automation activation, main merge, production GitHub Pages deploy, official grading or student auto-publication. Do not mistake a general aim to finish for approval to cross a specific high-impact gate.

## 7. Effort, costs and risk

Audit provisional engineering/QA effort for narrow pilot: **11–20 person-days** (foundation+recovery 3–5; reviewed batch+grader 2–4 plus expert review; learning loop 4–7; QA/handoff 2–4). This is a planning range, not a guaranteed completion date or budget. New cloud spend target is USD 0 within existing quota, **not verified**; do not upgrade a plan or buy services without authorization.

Top risks: (1) silent learner data loss on logout, (2) cross-learner data leakage, (3) unapproved/incorrect grading from missing media or ambiguous answers, (4) staging inactive/RLS untested, (5) unusable old backups, (6) V7 release-policy conflict. Rollback must be data-aware; restoring UI code is insufficient after a schema or state mutation.

## 8. Reviewer decisions requested

**AURA CORE:** independently verify file map, audit evidence and original checksums when bytes become available; split B1 into minimum patchable PRs; review storage ownership/race/security and build test acceptance spec; return **PASS / CONDITION / REJECT**, exact files, commands, CI evidence and blockers.

**NOVA / Owner:** authorize limited B0/B1 code changes only after reviewer scope, separately decide cloud test environment and cost ceiling, pilot topic and qualified curriculum reviewer, real-device tests and final release. PR #45 stays HOLD absent a separate approved V7 content-quality policy.

## 9. Evidence references

- `AURA_STUDY_PRODUCT_GAP_ANALYSIS_v1.0` (07/12/2026), `PRODUCT_GAP_MATRIX.csv` (153 unique requirement IDs).
- Repo main: `BrunoQuoc/aura-study@0b47ffe982e48b3ec338948d967d0216a5e8d3e6`.
- Source files were inspected at the pinned SHA (not on live server).
- GitHub issue #46, issues #15/#17/#25/#26, and HOLD PR #45.
- Audit reports browser synthetic Student 6 / Admin 18, Node 182/183, Python 9/9 and JS syntax 98/99; not equivalent to real-device or cloud acceptance.

**Next action:** AURA CORE technical/security review this proposal and return a bounded B0/B1 execution PR plan to NOVA. No automatic deployment or paid activation.
