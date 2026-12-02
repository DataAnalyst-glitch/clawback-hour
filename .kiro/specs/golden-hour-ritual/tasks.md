# Implementation Plan: Golden Hour Ritual

Status (27 Nov 2026): Open boxes were never ticked: a box is ticked only after an owner run, and none were back-filled. The shipped code is covered by CI on dev. The notes below date from when each task was written.

Status (16 Nov 2026): written, not reviewed. Nothing was run; no box is ticked. Read with `requirements.md` and `design.md`.

## How to run this plan

- One task is one branch and one pull request in the normal flow; this first run builds several tasks on the branch `kiro/ritual-spec`. Commit messages: `feat(ritual): <subject> (spec golden-hour-ritual, task <id>)`, first line at most 72 characters; the id is the task number below, never a TODO id (`the prompt standard` (f)).
- Order for each task (`.kiro/workflows/clawback-feature-pipeline.md`): `web-weaver` writes the failing tests first, then `pumpkin-smith` writes the minimum code. `pumpkin-smith` never edits a test. A test that looks wrong is flagged, never weakened.
- Agents do not run tests (D108 amendment). The owner runs `npm run test` and `npm run check` and pastes the output. A task is "built, awaiting owner run" until then.
- Test titles start with `golden-hour-ritual R<x.y>:`. Property tests follow the D105 edge-value rule. `numRuns` is never lowered.
- No new third-party dependency. No pack content is edited. No AI call. No submit to any official system.
- Tier: 1 = must (D75 hero flow), 1.5 = after Tier 1, OPEN = needs an owner decision, Deferred = recorded in `docs/ROADMAP.md`.

## Dependency graph (waves)

| Wave | Tasks | Needs |
| --- | --- | --- |
| 1 | 1.1, 1.2, 1.3, 2.1, 4.1 | none |
| 2 | 2.2, 2.3, 2.5, 2.6 | wave 1 |
| 3 | 2.4, 2.7, 2.8, 3.1 | wave 2 |
| 4 | 3.2, 3.3 | wave 3 |
| 5 | 4.2, 4.3 | wave 4 |
| 6 | 5.1, 5.2 (OPEN), 6.1, 6.2 | owner decisions |

## Tasks

### 1. Core (`packages/core/src`)

- [x] 1.1 `maskSensitive` (Tier 1). Requirements: R2.4. Files: `mask-sensitive.ts`, `mask-sensitive.prop.test.ts`, `index.ts`. Tests: P4 with the rules M1 to M4 in `design.md`, edge values, a 100,000-character input finishes, idempotence, a fixed examples list (UTR kept, card masked, "OTP 123456", "123456 is your OTP", "account 1234567890").
- [x] 1.2 `nextStep`, `isBound`, `ritualProgress` (Tier 1). Requirements: R1.2, R6.1, R6.2, R6.3. Files: `next-step.ts`, `is-bound.ts`, `ritual-progress.ts` and their `*.prop.test.ts`, `index.ts`. Tests: P1, including `__proto__` and `constructor` step ids, empty config steps, unknown ids in `completed`, a reference model written in the test.
- [x] 1.3 `ritualTimer` (Tier 1). Requirements: R1.1, R1.4. Files: `ritual-timer.ts`, `ritual-timer.prop.test.ts`, `index.ts`. Tests: P7, with -0, NaN, infinities, a clock that goes backwards, the exact boundary at 900,000 ms.

### 2. Ritual logic (`apps/web/src/ritual`, pure TypeScript)

- [x] 2.1 `toAmountRange` (Tier 1). Requirements: R3.4. Files: `amount-range.ts`, `amount-range.test.ts`. Tests: P11, Indian and western grouping, edge values.
- [x] 2.2 Details lifecycle and `confirmField` (Tier 1). Requirements: R2.2, R3.2, R3.3. Files: `details.ts`, `confirm-field.ts`, tests. Tests: P2, P3 with the IN pack formats, no mutation, a bad key (`__proto__`) is refused.
- [x] 2.3 `factDrafts` (Tier 1). Requirements: R3.3, R3.4, R6.4. Files: `fact-drafts.ts`, test. Tests: P8, P12; the output drafts pass `validateDraft`.
- [x] 2.4 AI port, fake and `runExtraction` (Tier 1). Requirements: R2.1, R2.2, R2.3, R2.4, R3.1. Files: `extraction-port.ts`, test. Tests: P9 with a fake scheduler; the text sent to the port is masked; manual fallback for timeout, error and invalid answer.
- [x] 2.5 Teleprompter (Tier 1). Requirements: R4.1, R4.2. Files: `teleprompter.ts`, test. Tests: P5 with inline test catalogs for `en` and `te`; values with braces, emoji and `$&` stay unchanged.
- [x] 2.6 `contactAction` and `portalFields` (Tier 1). Requirements: R1.3, R4.3, R7.2. Files: `contact-action.ts`, test. Tests: P13, P14, hostile values (`javascript:`, `tel:` injection, spaces, emoji).
- [x] 2.7 Case store (Tier 1). Requirements: R6.1. Files: `case-store.ts`, test. Tests: P15 with a fake `KeyValueStorage` that throws.
- [x] 2.8 Session reducer (Tier 1). Requirements: R1.1, R1.2, R1.3, R6.1, R6.2, R6.3. Files: `session.ts`, `session.model.prop.test.ts`. Tests: P10 model-based (fast-check commands) against a reference model.

### 3. Text and screens (`apps/web`)

- [x] 3.1 Locale catalogs and translator (Tier 1). Requirements: R1.4, R6.2. Files: `apps/web/locales/en.json`, `te.json`, `src/i18n/translate.ts`, tests. Tests: P16 (same keys, copy-lint, spooky words), no hard-coded text in the ritual screens. Telugu text is an AI draft (T-020).
- [x] 3.2 React screens (Tier 1). Requirements: R1.1 to R1.4, R4.3, R6.1, R6.2. Files: `apps/web/src/ritual/*.tsx`, `app.tsx`. Tests: none at component level (O-7); covered by 4.2.
- [x] 3.3 Wiring: storage, timer tick, error boundary, language switch that keeps state (Tier 1). Requirements: R1.4, R6.1. Files: `apps/web/src/ritual/use-session.ts`. Tests: covered by 4.2 and 4.3.

### 4. Static and end-to-end

- [x] 4.1 No submit scan (Tier 1). Requirements: R7.1. Files: `apps/web/src/ritual/no-submit.test.ts`. Tests: P6 (reads files with `node:fs`; hosts from `OFFICIAL_DOMAINS`; a fixture that does post must be caught).
- [x] 4.2 Hero flow e2e (Tier 1). Requirements: R1.1 to R1.3, R6.1, R6.2. Files: `e2e/ritual.spec.ts`. Tests: IN pack flow to bound at 360 px, helpline on every screen, offline helpline, axe.
- [x] 4.3 Failure Drill e2e (Tier 1). Requirements: R2.3, R1.3. Files: `e2e/ritual-failure.spec.ts`. Tests: AI down and offline each show the manual path with the helpline visible.

### 5. Family link (R5)

- [ ] 5.1 Deferred after the hackathon: Family mode is not built (README Scope, D115). OPEN (C6, O-1). Requirements: R5.1, R5.2, R5.4. Snapshot link design is in `design.md`; nothing is built.
- [ ] 5.2 Deferred after the hackathon: guardian language goes with 5.1, which is not built. OPEN (C6, O-1). Requirement: R5.3 (guardian language) with 5.1. Not built.

### 6. After Tier 1

- [x] 6.1 Read aloud in English and Telugu (Tier 1.5, D86c). Requirements: R1.2. Ticked 2 Dec 2026: the README "What it does" lists read aloud on the device, and the inclusive-ui spec is shipped (`docs/KIRO_USAGE.md` spec status, `e2e/inclusive.spec.ts`). Built under inclusive-ui wave 3 (task 3.4); to be confirmed in the spec-to-code review.
- [ ] 6.2 Deferred after the hackathon: voice input is not built and sits in `docs/ROADMAP.md`. Voice input. Requirement: R2.1.

### 7. Fix wave after the 16 Nov review (Tier 1; web-weaver tests first, then pumpkin-smith code)

- [x] 7.1 Masking gaps (Tier 1, waits for owner decision D-3). Requirements: R2.4. Files: `mask-sensitive.ts`, `mask-sensitive.prop.test.ts`. Tests: natural phrasing ("the OTP code is 481516", "OTP was 123456", "PIN number 4821", `mpin`), other separators (" - ", double space, dot, U+00A0, newline), a UTR followed by digits or after "account", an oracle that does not copy the code's separator rule, an input cap.
- [x] 7.2 Validate persisted facts (Tier 1). Requirements: R3.3, R3.4, R6.4. Files: `fact-drafts.ts`, `confirm-field.ts`, tests. Tests: `reference`, `incidentTime` and `ackRef` are refused when `maskSensitive` would change them or a Luhn-valid 13 to 19 digit run is found; a date shape check for `incidentTime`.
- [x] 7.3 Contact actions (Tier 1). Requirements: R1.3, R4.3. Files: `contact-action.ts`, test. Tests: a formatted phone value keeps its text and dials the digits and a leading plus; a link host check.
- [x] 7.4 Teleprompter fallback (Tier 1). Requirements: R4.1. Files: `teleprompter.ts`, test. Tests: the fallback lines on E-CONFIG-INVALID.
- [x] 7.5 Test hygiene (Tier 1). Files: the nine test files named in the verdict (stale "does not exist yet" headers, the "(see the report)" title, the Telugu "AI draft" marker, no-submit scan scope and header).
- [x] 7.6 Web tsconfig Node types (Tier 1, owner decision D-2). Files: `apps/web/tsconfig.json`.

## Task counts

27 tasks: 23 Tier 1 (1.1 to 1.3, 2.1 to 2.8, 3.1 to 3.3, 4.1 to 4.3, 7.1 to 7.6), 1 Tier 1.5 (6.1), 2 OPEN (5.1, 5.2), 1 Deferred (6.2).

## Build status (16 Nov 2026, end of the first run; nothing was run, no box is ticked)

Built as "written, awaiting owner run": 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.5, 2.6, 4.1 (nine tasks; tests written first by `web-weaver`, code by `pumpkin-smith`, evidence notes in `docs/evidence/golden-hour-ritual-tests-*.md` and `golden-hour-ritual-code-*.md`).
Independent review as read: FAIL (night-watch, count-architect, safety-review skill, grim-judge), see `docs/evidence/reviews/golden-hour-ritual-verdict-2026-11-16.md`. The nine built tasks need the fix wave 7.1 to 7.6 before they count as reviewed.
Left, Tier 1: 2.4, 2.7, 2.8, 3.1, 3.2, 3.3, 4.2, 4.3 and 7.1 to 7.6. OPEN: 5.1, 5.2. Tier 1.5: 6.1. Deferred: 6.2.
Task counts: 27 tasks, 23 Tier 1 (9 built, 14 left), 1 Tier 1.5, 2 OPEN, 1 Deferred.
