# AURA STUDY — B0/B1 Synthetic Acceptance Specification v0.1

**Task:** AS-PRODUCT-REFOCUS-001 · **Date:** 2026-12-07 (ICT) · **Review target:** AURA CORE · **Tracker:** [#46](https://github.com/BrunoQuoc/aura-study/issues/46) · **Planning PR:** [#47](https://github.com/BrunoQuoc/aura-study/pull/47)

**STATE: REVIEW INPUT ONLY — NOT AURA CORE SIGNOFF / NOT IMPLEMENTATION APPROVAL.**

## 0. Source controls and boundaries

Pinned main: `0b47ffe982e48b3ec338948d967d0216a5e8d3e6`. Owner gave **conditional B0/B1 synthetic-only implementation approval**, effective **only after independent AURA CORE review** [Issue #46 evidence](https://github.com/BrunoQuoc/aura-study/issues/46#issuecomment-7473288423). This specification does not itself satisfy that condition.

Current proposed B0/B1 file allowlist: `backup.js`, `student_cloud_access_v5.js`, `lesson_maps_ui.js` and new dedicated synthetic test files; review may narrow it. **No HTML, Supabase, SQL, RLS, cloud API configuration, real account/data, main merge, deployment or payment**. Preserve existing Student V6 and Admin V3.

Read-only source findings: 
- `student_cloud_access_v5.js`: `lock()` calls `snapshot()` and `gate()` can snapshot cleared runtime again; `mirror()` uses tab-local `activeLearner` and shared browser storage.
- `learningKey()` excludes `aura_lesson_practice_*`; `lesson_maps_ui.js` persists unsuffixed `aura_lesson_practice_<lessonId>`.
- `backup.js` selects broad `/^(aura_|exam_|review_)/` keys and restores by sequential writes without transaction/rollback or learner scope.
- These observations identify design risks; they do not prove any real student's data was lost.

## 1. Synthetic fixtures (no PII, secrets or real content)

Create two deterministic fictional learner IDs `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa` (A) and `bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb` (B). Use browser storage mocks with two *separate execution contexts* that share one underlying origin storage; explicit event-queue scheduling and controlled storage failures. No actual Supabase JWT or real password.

Suggested fixture classes:
- A-only: `aura_cloud_learning_v5:A`, `aura_lesson_state`, `aura_lesson_practice_TOAN6_TEST`, `exam_SYNTHETIC`, `aura_wrong_book_v1`.
- B-only: same categories with distinguishable `A-*` / `B-*` sentinel answers.
- Legacy-unowned: `aura_lesson_practice_UNCLAIMED` and historical unsuffixed `exam_OLD`; ownership **unknown**, must not be auto-attributed.
- Forbidden: `sb-*-auth-token`, `refresh_token`, `password`, `SUPABASE_SERVICE_ROLE_KEY` and unknown `aura_auth_token`; must never be included in a backup just because of prefix.
- Corrupt: truncated JSON, invalid schema version, forged owner ID, wrong hash, oversize payload and key with disallowed namespace.

Each fixture must be synthetic and safely publishable; test artifacts contain only aliases, digests, pass/fail, no raw personal state.

## 2. B0 — Required backup and restore matrix

| ID | Setup and action | PASS condition |
|---|---|---|
| B0-01 | Export validated synthetic A state, no secrets | Explicit allowlisted keys only; manifest includes schema, owner, timestamp, source version and deterministic per-key digest |
| B0-02 | Export same canonical fixture twice with fixed clock | Canonical digest equal (timestamp excluded from content digest or clock fixed) |
| B0-03 | Request export with unknown learner owner | Abort; original bytes unchanged; no guessing A/B |
| B0-04 | Insert auth token/password under known and prefixed keys | Token/password never exported; reject potentially sensitive/unknown keys |
| B0-05 | Restore A snapshot into current B session | Ownership mismatch rejected before mutation |
| B0-06 | Restore valid A snapshot on A-only isolated copy | All approved key values restored byte-for-byte; user-visible preview before commit |
| B0-07 | Tamper with one backup key while retaining digest | Reject checksum mismatch, make zero changes |
| B0-08 | Invalid JSON, unsupported schema and missing owner | Reject before any writes |
| B0-09 | Inject quota exception at first or middle write | Transaction abort; byte-exact rollback of prior state and no partial foreign keys |
| B0-10 | Inject exception during removal and during rollback | Deterministic failure state, recovery journal/side-copy retained; **never claim successful recovery** |
| B0-11 | Retry same verified restore after an interrupted run | Idempotent or explicitly conflict-blocked; no double import |
| B0-12 | Legacy practice data lacks learner owner | Preserve separately as unclaimed; neither A nor B automatically inherit |
| B0-13 | Test save/storage quota nearly exhausted | Fail closed; do not clear existing data or overwrite last known good snapshot |
| B0-14 | Rollback drill on synthetic copy after injected corruption | Compare pre/post keys, values, owner and hash; PASS only with exact equality |

**Critical caveat:** Browser `localStorage` has no cross-key atomic transaction and rollback may fail under hard quota/crash. A proposed `backup.js` patch must specify a practical recovery journal/durable-copy strategy and honestly label where automatic recovery is not guaranteed. A test that passes only in memory is not sufficient to claim crash-safe persistence.

## 3. B1 — Learner isolation/session matrix

| ID | Setup and action | PASS condition |
|---|---|---|
| B1-01 | A answers, locks out, logs back in | A draft, wrong-book and attempt bytes preserved; lock does not replace snapshot with `{}` |
| B1-02 | A triggers lock twice | Snapshot is stable and no extra destructive clear |
| B1-03 | Save fails before logout due to quota | A unpersisted in-memory data is not silently destroyed; user sees recovery/blocked state |
| B1-04 | A logs out → B logs in → A logs in | Each learner sees own draft/history only |
| B1-05 | Two tabs share origin; tab1 A, tab2 B | No tab can relabel or overwrite other learner's snapshots |
| B1-06 | Tab1 A is stale; B became active; A calls `setItem` | Write rejected **before storage mutation**, A and B snapshots unchanged |
| B1-07 | Stale tab calls `removeItem` and `clear` | Neither learner's owned data removed or re-attributed |
| B1-08 | Stale tab A unload/visibility hidden/focus after B login | No snapshot of B state under A ID; invalid session locked/fenced |
| B1-09 | Reload session after saved A draft | Correct A draft restored, no cross-learner keys |
| B1-10 | Offline before verify → reconnect | No unverified learner writes; restored data only after valid account verification |
| B1-11 | Failed/revoked auth verification | Gate fail closed, no B or A data disclosure, no accidental storage reinitialization |
| B1-12 | Multiple rapid A/B switches with reordered storage events | One unambiguous owner; no race-dependent leakage |
| B1-13 | Legacy `aura_lesson_practice_*` exists without owner | Quarantine/retain; does not attach to first verified user |
| B1-14 | Valid scoped lesson practice, submit, reload | Practice state isolated and persists for same learner |
| B1-15 | Simulator throws on `Storage.setItem` / `removeItem` | No unauthorized mutation, explicit error and retained recovery source |
| B1-16 | Tab and app close while async verify in flight | Stale promise cannot activate/wipe different current learner |
| B1-17 | Browser storage cleared externally while A logged in | UI correctly warns about missing locally stored progress, not false synced/complete |
| B1-18 | A and B have identical question keys and timestamps | Different learner namespace keeps histories separate |

**Pre-write fencing requirement:** cross-tab safety needs a checked current owner/session generation/revision *at the moment of mutation*. Merely listening for storage events or checking `verified` once when a tab opens is insufficient. Reviewer must discuss race windows and whether a stronger coordination/storage primitive is required. Must not deploy a speculative fix with unproven ownership.

## 4. QA evidence, exit criteria, stop conditions

For each row record: test ID, exact file/commit, test runner + version, input fixture hash, observed PASS/FAIL, failure reproduction, resulting owner/keys snapshot digest and CI link if available. Include *negative* cases, not just sunny-path tests.

Review first on a **synthetic local test-only branch** once AURA CORE has returned and recorded **PASS** or **CONDITIONAL PASS with all blocking conditions met**. Do not invoke native cloud Auth/RLS tests before separate staging approval. After patch, rerun baseline Student V6/Admin V3 synthetic regression and compare behavior against main.

**Minimum B0/B1 code exit:**
1. B0-01..B0-14 all PASS or explicitly documented unresolved FAIL with NO-GO; no retained real data.
2. B1-01..B1-18 all PASS, including two-tab stale-owner negative cases.
3. AURA CORE independent technical/security validation signed for *actual code*, distinct from proposal review.
4. Reviewer asserts no forbidden files, no cloud/data/production change and safe fallback/rollback.
5. NOVA acceptance records evidence and gates, then seeks separate approval for B2/B3/cloud/real-device work.

**Mandatory STOP:** owner ambiguity, token/credential leak, lost snapshot, failed rollback, undeclared service change, real learner data encountered, Auth/RLS touching an inactive cloud backend, non-deterministic tab race, or missing reviewer verdict.

## 5. Reviewer decision template

AURA CORE should post on PR #47 (and link Issue #46):
- **Identity/role of independent reviewer** and source ref reviewed
- **Verdict:** PASS / CONDITIONAL PASS / REJECT
- **Allowlisted code paths:** exact filenames and permitted test files
- **B0 recovery design:** quota and partial restore behavior
- **B1 concurrency design:** pre-write fence; legacy unowned data policy
- **Blocking conditions:** each with evidence and owner
- **Execution handoff:** Codex may start B0 only when all blocking conditions are satisfied; no cloud/main/production
- **Evidence:** reviewed commit, links to tests/scans, no false CI PASS claims

This is a **reviewer-ready specification**, not a simulated independent review.


## 6. NOVA local model-level counterexamples (2026-12-07; not reviewer signoff)

The NOVA controller inspected `main@0b47ffe` root source code and executed **four synthetic Node v22.16.0 state-transition models** of the observed JS logic. Each scenario used only artificial `A-attempt`, `B-attempt`, fake UUIDs or fake localStorage values. These are **modeled reproductions of source-observed operations, NOT direct execution of the live source, browser E2E, CI, AURA CORE independent review or proof of any real learner impact**. The models yielded:

| Risk test | Model outcome | Expected safe behavior | Source locus |
|---|---|---|---|
| B1-01 logout | **UNSAFE_REPRODUCED**: saved `aura_attempts` became `{}` after `lock→gate` | A's last nonempty state retained | `student_cloud_access_v5.js` lines 36–45, 109–113, 162–169 |
| B1-08 stale tab | **UNSAFE_REPRODUCED**: tab A snapshot contained `B-attempt` | Reject stale A snapshot before reading/writing B storage | `student_cloud_access_v5.js` lines 36–45 and 173–178 |
| B1-13 missing namespace | **UNSAFE_REPRODUCED**: `learningKey('aura_lesson_practice_TOAN6_TEST')` returned false | Practice key recognized and mapped to verified owner, legacy unowned quarantined | `student_cloud_access_v5.js` lines 17–24; `lesson_maps_ui.js` lines 50–53 |
| B0-09 restore exception | **UNSAFE_REPRODUCED**: first key `new`, second key `old-state` after injected second-write failure | Atomic or recoverable transaction with byte-equal pre-state | `backup.js` lines 2–4 |

**Result:** 4/4 chosen *negative control scenarios* reproduced an unsafe model state; **this is not a percentage of project defects**, and does not show 4 actual production failures. The outcome supplies a concrete reviewer target. Repeat each case against exact source-loaded JS in a sandbox with browser Storage semantics and independent fixtures after the review gate; include quota/no-rollback caveats, cross-tab interleavings and a clean pre/post SHA manifest.

**AURA CORE should explicitly rule on:** (a) whether `gate()` is invoked with `verified` and `activeLearner` still true during `lock()`; (b) whether any other runtime guard prevents stale-tab snapshot misattribution; (c) full legacy key coverage; (d) backup prefix secret-exclusion/ownership and transaction behavior. **No application or cloud code has been changed by this evidence gathering.**


## 7. Original-source executable reproduction (2026-12-07)

**New, higher-fidelity evidence (NOVA; NOT independent AURA CORE validation):** Original source text was fetched from the GitHub connector at pinned `main@0b47ffe982e48b3ec338948d967d0216a5e8d3e6`, then executed verbatim inside a JavaScript function with synthetic browser interfaces. The code being tested was **not rewritten as a model**; only `window`, `document`, `Storage`, `fetch` and file-picker services were mocked locally. Mock `fetch` returned a **synthetic** Student profile, never contacted the configured Supabase endpoint.

Source file blob SHA (GitHub content SHA, not a SHA-256 checksum):
- `student_cloud_access_v5.js`: `7e74b9ca9ae2cf283d571d8d03c9c49180315676`.
- `backup.js`: `f96fd7259928f2464d439d34908227f00cc25459`.

Synthetic learner identities were `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa` (A) and `bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb` (B). Both fake identities were returned through the stubbed verified profile response. There were **zero network calls** and **zero actual users/secrets/answers**.

| Case | Exact original-source execution | Observed output | Verdict |
|---|---|---|---|
| `SRC-B1-LOCK` | Auth A → `localStorage.setItem('aura_attempts','A-attempt-1')` → `window.AURA_STUDENT_ONE_LOGIN_V5.lock()` | Pre-lock owner snapshot `A-attempt-1`; post-lock same owner's snapshot omits `aura_attempts` | **UNSAFE_REPRODUCED** |
| `SRC-B1-STALE-TAB` | Two source-loaded JS contexts share a `Map`-backed origin storage, A authenticated in context 1, B authenticated in context 2; B writes `B-only`, stale A context calls exported `snapshot()` | Owner A's snapshot contains `B-only` | **UNSAFE_REPRODUCED** |
| `SRC-B1-PRACTICE-LEAK` | Auth A sets `aura_lesson_practice_TEST = A-practice`; auth B on same shared origin storage; read key in context B | Context B returns `A-practice` | **UNSAFE_REPRODUCED** |
| `SRC-B0-PARTIAL-RESTORE` | Execute original `backup.js` with fake file picker and input containing `aura_attempts=new-A`, `aura_lesson_state=new-B`; throw synthetic quota exception on second `setItem` | First key = `new-A` while second remains `old-B`; alert reports error; no rollback | **UNSAFE_REPRODUCED** |

**Scope and confidence:** These four tests now execute the actual JavaScript statements from the pinned repository, unlike the earlier pure model-level examples in Section 6. The tests still use hand-built browser mocks; they do **not** validate real browser scheduling, IndexedDB, native Auth/RLS, Safari, actual cloud connectivity, a real device, or a recovery result after a crash. The tests are deliberately negative controls, so 4/4 means four selected failure cases were reproducible, **not** that all system behavior fails, that real students were affected, or that implementation/CI is complete.

**AURA CORE decision needed:** Define exact remediation and B0/B1 allowlist, resolve on-disk rollback limits and cross-tab fencing, then issue an independently attributable PASS / CONDITIONAL PASS / REJECT on PR #47. Owner's conditional code permission starts only after that review gate is met. No app code, cloud, real data or deployment changed in this execution.
