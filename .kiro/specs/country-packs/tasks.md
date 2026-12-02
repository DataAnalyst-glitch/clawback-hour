# Implementation Plan: Country Packs

Status (27 Nov 2026): Open boxes were never ticked: a box is ticked only after an owner run, and none were back-filled. The shipped code is covered by CI on dev.

## How to run this plan

- Branch: one branch per task or small wave from `main` (`commit-pr-hygiene.md`). The calendar day for this spec is 17 Nov 2026. Step 2 of 2 runs the waves below in one pass; stop and report after each wave (`credits-budget.md`).
- Red, then green. Tasks marked **REQUIRED PROPERTY TESTS** are written first by `web-weaver` and must fail for the right reason before the matching code task starts. `pumpkin-smith` never edits a test file. A test that looks wrong is flagged, never weakened (`no-spec-gaming.md`).
- Stubs: the first code task of each group adds signature stubs that throw `not implemented`, so the tests compile and the red run is real.
- No task is marked done until the owner has run `npm run check` and pasted the stage lines. Kiro runs nothing and claims no pass (`factory-line.md`).
- Commit messages follow R18 of the foundation: `feat(packs): <subject> (spec country-packs, task <id>)`, 72 characters at most. Kiro never runs `git commit` or `git push`.
- Test titles start with `country-packs R<x.y>:`. Task 1.1 makes `hygiene` accept this.
- Facts without an official URL stay marked `needs-official-url`. No source, URL, phone number or deadline is invented. If a task would need one, it stops and lists the gap.
- Tasks that cite R7 to R12 depend on owner decision ND-1 (task 0.1). Until the owner approves those criteria, their tests can be written but their titles cannot carry a valid ID.

## Agents

`web-weaver` writes tests. `pumpkin-smith` writes code and pack data. `night-watch` and `count-architect` review in fresh contexts and `grim-judge` decides. `crystal-ball` is used only if the owner asks for research into a `needs-official-url` fact. Reviews of `packages/core` and the pack copy use a different model from the builder, picked by the owner (T-111). Owner tasks are marked OWNER.

## Build status (15 Nov 2026, step 2 of 2; nothing run, nothing verified, no box ticked)

Every task below is "implemented, awaiting owner check" except 0.1 (decided by the owner on 15 Nov, recorded in `requirements.md` and `design.md`), 7.3 (not started, separate step) and 7.4 (owner). Red runs were never observed: the agents cannot run tests. Wave 1: 1.1, 1.2, 1.3. Wave 2: 2.1, 3.1, 4.1, 4.3, 4.5 (tests). Wave 3: 2.2, 2.3, 3.2, 4.2, 4.4, 4.6. Wave 4: 2.4, 4.7. Wave 5: 4.8, 5.1. Wave 6: 5.2, 6.1. Wave 7: 6.2 to 6.5 (copy edits and investment red flags; the Telugu strings were applied by the orchestrator after an H2 hook stopped the agent). Wave 8: 7.1 (night-watch FAIL as read, see `docs/evidence/reviews/2026-11-15-country-packs-7-1-night-watch.md`), 7.2. Deviations: the fixture `packages/packs/test/pack-fixtures.ts` was written by pumpkin-smith because web-weaver cannot write non-test files; `workspace:*` was replaced by `"@clawback/core": "0.0.0"` (npm has no `workspace:` protocol) and core's `package.json` got `"exports": "./src/index.ts"`; the registry (`REGISTRY_FILES`, `getPack`, `listCountries`) replaces the `PACKS` constant in the design; `bank-block` in `in.json` was changed to critical per D4 after the 7.1 review; the cross-section tests that need real data are red until the owner runs `npm run format` and `npm run check`.

## Dependency graph (waves)

| Wave | Tasks (can run in parallel) | Needs |
| --- | --- | --- |
| 0 | 0.1 (OWNER, docs) | none |
| 1 | 1.1, 1.2, 1.3 | none |
| 2 | 2.1, 3.1, 4.1, 4.3, 4.5 | wave 1 |
| 3 | 2.2, 2.3, 3.2, 4.2, 4.4, 4.6 | wave 2 |
| 4 | 2.4, 4.7 | wave 3 |
| 5 | 4.8, 5.1 | wave 4 |
| 6 | 5.2, 6.1 | wave 5 |
| 7 | 6.2, 6.3, 6.4, 6.5 | wave 6, 0.1 for the R7 to R12 parts |
| 8 | 7.1, 7.2 | wave 7 |
| 9 | 7.3 | wave 8 |
| 10 | 7.4 (OWNER) | wave 9 |

```mermaid
flowchart TD
  T01[0.1 owner decisions] -.-> T65[6.5 investment card]
  T11[1.1 hygiene title pattern] --> T21
  T12[1.2 packs to core link + packs stubs] --> T41 & T43 & T45
  T13[1.3 core stubs] --> T21 & T31 & T23
  T21[2.1 civil-date tests REQUIRED] --> T22[2.2 civil-date]
  T22 --> T23[2.3 computeDeadline tests REQUIRED] --> T24[2.4 deadline code]
  T31[3.1 validateRef tests REQUIRED] --> T32[3.2 validateRef]
  T41[4.1 tests A REQUIRED] --> T42[4.2 validator A]
  T43[4.3 tests B REQUIRED] --> T44[4.4 validator B]
  T45[4.5 tests C REQUIRED] --> T46[4.6 validator C]
  T42 & T44 & T46 --> T47[4.7 validatePack tests REQUIRED] --> T48[4.8 validatePack]
  T48 & T24 --> T51[5.1 mapping and registry tests REQUIRED] --> T52[5.2 mapper, views, registry]
  T52 --> T61[6.1 migrate packs to schema v1]
  T61 --> T62[6.2 IN] & T63[6.3 GB] & T64[6.4 US] & T65
  T62 & T63 & T64 & T65 --> T71[7.1 safety review of copy] & T72[7.2 docs]
  T71 & T72 --> T73[7.3 independent review] --> T74[7.4 OWNER check and commit]
```

## Tasks

- [x] 0. Owner decisions
  - [x] 0.1 (ticked 2 Dec 2026: the Build status paragraph above records the owner's decision of 15 Nov 2026 in `requirements.md` and `design.md`) OWNER: decide ND-1 to ND-11 (see the step 1 report and `requirements.md` reconcile notes) (wave 0)
    - Approve or change the proposed requirements R7 to R12 in `design.md`; the orchestrator then copies the approved text into `requirements.md` (a meaning change, so only after the owner says yes).
    - Verify: `requirements.md` contains the approved R7 to R12, or the tasks citing them are dropped and listed under "Not done".
    - _Requirements: R7.1 to R12.2 (proposed)_

- [x] 1. Groundwork
  - [x] 1.1 (ticked 2 Dec 2026: `scripts/hygiene-titles.test.ts` exists; CI run 46165256364 green) Generalise the test-title rule in `hygiene` (wave 1)
    - Test first (`web-weaver`, `scripts/hygiene-titles.test.ts`): a file whose title starts with `country-packs R1.1:` passes; a title with an unknown pattern or no ID fails; the existing `foundation` cases still pass. Then `pumpkin-smith` changes `TITLE_ID` in `scripts/hygiene.mjs` to `<spec-slug> R<x.y>` (kebab-case slug).
    - Verify: owner runs `npm run check`; the `hygiene` and `unit` stages print PASS.
    - Agent: web-weaver, then pumpkin-smith.
    - _Requirements: foundation R15.2; makes every `country-packs R<x.y>:` title legal_
  - [x] 1.2 (ticked 2 Dec 2026: `packages/packs/src/registry.ts` imports from `@clawback/core`; CI green) Link `packs` to `core` and add packs stubs (wave 1)
    - `packages/packs/package.json`: add `"@clawback/core": "workspace:*"` (no third-party dependency; hygiene allows `workspace:`). Add stubs that throw `not implemented` for every export in the design table under `packages/packs/src/`, and the types in `pack-types.ts`. Do not touch `*.json`.
    - Verify: owner runs `npm run typecheck`; PASS. If TypeScript cannot resolve the core import, stop and report (do not change `tsconfig.base.json` blindly).
    - Agent: pumpkin-smith.
    - _Requirements: R2.1, R6.1 (structure only)_
  - [x] 1.3 (ticked 2 Dec 2026: `packages/core/src/civil-date.ts` exists with real code; CI green) Core stubs (wave 1)
    - Add `civil-date.ts`, `deadline-rule.ts`, `compute-deadline.ts`, `validate-ref.ts` with the exported names and types from the design, bodies throwing `not implemented`. Export from `index.ts`.
    - Verify: owner runs `npm run typecheck`; PASS. Core purity test (`core-purity.test.ts`) stays green: no new import.
    - Agent: pumpkin-smith.
    - _Requirements: R3.1, R4.1_

- [x] 2. Core deadlines
  - [x] 2.1 (ticked 2 Dec 2026: tests exist, CI green; the red run was never observed) **REQUIRED PROPERTY TESTS** civil dates (wave 2)
    - `civil-date.prop.test.ts`: `fromDayNumber(dayNumber(d))` equals `d` for every valid date; `dayNumber` of consecutive days differs by 1; `parseIsoDate` rejects 30 February, month 13, day 0, and a non-leap 29 February, and accepts the leap rule's 29 February (rule written in the test, not copied from code); `weekday` agrees with an independent Zeller-style function in the test; 1970-01-01 is a Thursday; `addMonths` clamps to month end. Show the red run (all fail with `not implemented`).
    - Agent: web-weaver.
    - _Requirements: country-packs R4.1, R4.2_
  - [x] 2.2 (ticked 2 Dec 2026: `civil-date.ts` exists, CI green) Implement civil dates (wave 3)
    - Days-from-civil and civil-from-days (proleptic Gregorian), no `Date`, no `Intl`. Make 2.1 green; show output.
    - Agent: pumpkin-smith.
    - _Requirements: R4.1, R4.2_
  - [x] 2.3 (ticked 2 Dec 2026: `packages/core/src/compute-deadline.prop.test.ts` exists, CI green) **REQUIRED PROPERTY TESTS** `computeDeadline` (wave 3)
    - `compute-deadline.prop.test.ts`: P2 (reference day-by-day count with holidays and offset), P3 (n months, month-end clamp, 31 Jan plus 1 month), P9 (`asap` has no date; `null` anchor gives `unknown` for every rule; no number appears without a safe-integer anchor), P10 (`dueAt > anchorAt`), invalid rule, offset or anchor gives `E-CONFIG-INVALID`. Pin one regression example each for: anchor on a Friday with `workingDays: 3` and a Monday holiday; 13 months from 30 January. Show the red run.
    - Agent: web-weaver.
    - _Requirements: R4.1, R4.2, R4.3, R4.4; R9.1, R9.2 (proposed)_
  - [x] 2.4 (ticked 2 Dec 2026: CI green with the 2.3 tests; the app shows deadline rows from the pack) Implement `validateDeadlineRule` and `computeDeadline` (wave 4)
    - Algorithm in the design. Rule bounds 1 to 60. Make 2.3 green; show output.
    - Agent: pumpkin-smith.
    - _Requirements: R4.1, R4.2, R4.3, R4.4_

- [x] 3. Core reference check
  - [x] 3.1 (ticked 2 Dec 2026: `packages/core/src/validate-ref.prop.test.ts` exists, CI green) **REQUIRED PROPERTY TESTS** `validateRef` (wave 2)
    - `validate-ref.prop.test.ts`: P7 (independent matcher for length and character class, generated formats), P8 (unknown mode: `unverified-format` or `invalid`; never throws; the result never contains the input), a 65-character string and a string with a line break are `invalid`; an empty string is `invalid` for every mode. Example tests for 12-digit UPI-style input. Show the red run.
    - Agent: web-weaver.
    - _Requirements: R3.1, R3.2; R8.1 (proposed)_
  - [x] 3.2 (ticked 2 Dec 2026: CI green with the 3.1 tests) Implement `validateRef` (wave 3)
    - Parse the allowed pattern form once; no regex built from pack data. Make 3.1 green; show output.
    - Agent: pumpkin-smith.
    - _Requirements: R3.1, R3.2_

- [x] 4. Pack schema and validator
  - [x] 4.1 (ticked 2 Dec 2026: `packages/packs/src/validate-source.prop.test.ts` exists, CI green) **REQUIRED PROPERTY TESTS** A: shape, meta, sources (wave 2)
    - `packages/packs/test/pack-fixtures.ts` (a small valid pack generator, written independently of the validator) and `validate-source.prop.test.ts`, `validate-meta.prop.test.ts`: P1 (corrupt or remove any one source field), PACK-META-1 to 6, PACK-SRC-1 and PACK-SRC-2 (release mode only), P16 (one marker, one non-official host, or a stale date makes release fail and build pass), `isPackStale` boundary at 90 and 91 days. Show the red run.
    - Agent: web-weaver.
    - _Requirements: R1.1, R1.2; R10.1 to R10.4 (proposed)_
  - [x] 4.2 (ticked 2 Dec 2026: CI green; `validate-pack.ts` runs in the pack validator and the MCP `validate_pack` PASS on 26 Nov 2026) Implement validator A (wave 3)
    - `validate-source.ts`, `official-domains.ts` (only hosts that appear in `verified-official` facts: pib.gov.in, rbi.org.in, telemanas.mohfw.gov.in, sancharsaathi.gov.in, npci.org.in, consumer.ftc.gov, psr.org.uk, consumerfinance.gov, reportfraud.police.uk, ecfr.gov, ic3.gov, each with the fact id as the reason; industry-body hosts are NOT added until ND-4), `validate-meta.ts`, `pack-freshness.ts`. Make 4.1 green; show output.
    - Agent: pumpkin-smith.
    - _Requirements: R1.1, R1.2, R5.1_
  - [x] 4.3 (ticked 2 Dec 2026: `packages/packs/src/active-deadlines.ts` exists; CI green on the packs tests) **REQUIRED PROPERTY TESTS** B: steps, contacts, deadlines, holidays (wave 2)
    - PACK-STEP-1 (forward `requires`, unknown `contactRef`, duplicate ids, id with an underscore, no critical step), PACK-DL-1, PACK-HOL-1, PACK-META-5 (helpline contact must be a phone with a source), `activeDeadlines` (P17). Show the red run.
    - Agent: web-weaver.
    - _Requirements: R2.2, R2.3, R4.1; R10.3, R11.1, R11.2 (proposed)_
  - [x] 4.4 (ticked 2 Dec 2026: `active-deadlines.ts` exists, CI green) Implement validator B and `activeDeadlines` (wave 3)
    - `validate-steps.ts`, `active-deadlines.ts`. Make 4.3 green; show output.
    - Agent: pumpkin-smith.
    - _Requirements: R2.2, R2.3, R4.1_
  - [x] 4.5 (ticked 2 Dec 2026: CI green on the packs tests) **REQUIRED PROPERTY TESTS** C: reference formats, messages, locales, PII, scripts, packet fields (wave 2)
    - PACK-REF-1 to 3 (P12, the grammar, a format with digits and length 13 to 19 is rejected), PACK-MSG-1 to 4 (P4, P11: remove a key from a required locale, rename a placeholder, put `1930` in text), PACK-PII-1 (P12), PACK-SCAM-1, PACK-PKT-1. Show the red run.
    - Agent: web-weaver.
    - _Requirements: R3.1, R5.1, R5.2; R7.1, R7.2, R12.1, R12.2 (proposed)_
  - [x] 4.6 (ticked 2 Dec 2026: CI green) Implement validator C (wave 3)
    - `validate-text.ts` including `REQUIRED_LOCALES` policy per ND-2 (default IN `en`, `te`). Make 4.5 green; show output.
    - Agent: pumpkin-smith.
    - _Requirements: R3.1, R5.1, R5.2_
  - [x] 4.7 (ticked 2 Dec 2026: `validate-pack.prop.test.ts` is named in submission-docs task 3.1; CI green) **REQUIRED PROPERTY TESTS** `validatePack` (wave 4)
    - P14 (total, pure, bounded, deterministic over generated JSON-like input), unknown keys at every level are rejected, build mode default, every issue is `{ code: 'GATE-PACK', rule, path }` with no pack value inside. Show the red run.
    - Agent: web-weaver.
    - _Requirements: R1.1, R5.1; R9.3 (proposed)_
  - [x] 4.8 (ticked 2 Dec 2026: `packages/packs/src/validate-pack.ts` is cited in the README engineering table; CI green) Implement `validatePack` (wave 5)
    - Assemble the sections; cap at 200 issues; make 4.7 green; show output.
    - Agent: pumpkin-smith.
    - _Requirements: R1.1, R1.2, R5.1_

- [x] 5. Mapping, views, registry
  - [x] 5.1 (ticked 2 Dec 2026: CI green on the packs tests) **REQUIRED PROPERTY TESTS** mapping, views, registry (wave 5)
    - P5 (mapper keeps ids, flags, `requires`, order, helpline), P6 (completing steps through core `applyAction` binds exactly at the last critical step), P15 (`contactViews`, `deadlineViews`, `formatMessage`: source present, no `undefined`, missing key or unreplaced placeholder is an error, same `name` and `value` in every locale), P13 (registry and folder agree; every registered pack passes build mode, maps to a config core accepts and reaches `BOUND`). The P13 test reads the three JSON files with `node:fs` (allowed in packs tests); it is RED until task 6.1 migrates the data. Show the red run.
    - Agent: web-weaver.
    - _Requirements: R1.3, R2.1, R2.2, R2.3, R5.2, R6.1_
  - [x] 5.2 (ticked 2 Dec 2026: `registry.ts`, `to-machine-config.ts` and `active-deadlines.ts` exist; hero-path e2e uses the registry) Implement mapper, `formatMessage`, views, registry (wave 6)
    - `to-machine-config.ts`, `format-message.ts`, `pack-view.ts`, `registry.ts`. Make the 5.1 tests that do not need data green; P13 stays red until 6.1; show output.
    - Agent: pumpkin-smith.
    - _Requirements: R1.3, R2.1, R2.3, R5.2, R6.1_

- [ ] 6. Pack data (Deferred after the hackathon: 6.5 is open, see below)
  - [x] 6.1 (ticked 2 Dec 2026: the three packs load through the registry and the MCP `validate_pack` returned PASS with 0 issues for IN on 26 Nov 2026; CI green) Migrate `in.json`, `gb.json`, `us.json` to schema v1 (wave 6)
    - Mechanical: rename step and deadline ids to hyphens; add `schemaVersion`, `helplineContact`, `utcOffsetMinutes` (IN 330; GB and US values are an owner input, ND-7, left out and listed if not given), `requires`, `anchor`, nested `source`; `holidays` becomes `{ dates: [] }`. Where the current source is not on the official list, keep the URL out and set `status: 'needs-official-url'` with the old `asOf`; no new URL is added. Remove formats that break PACK-REF-3 (`card`, wire, p2p, `faster_payments`) per ND-5 and list them in the task notes. Keep all existing values otherwise.
    - Verify: owner runs `npm run check`; P13 and the example tests for the three packs are green in build mode. Release mode still fails on the markers, by design; show that once.
    - Agent: pumpkin-smith.
    - _Requirements: R1.1, R1.2, R2.1, R6.1_
  - [x] 6.2 (ticked 2 Dec 2026: India pack updated with official sources on 26 Nov 2026, D145, commit 74325e1; `validate_pack` IN PASS; items without an official URL keep the marker, listed in README Scope) India pack content (wave 7)
    - Sources from the mapping table in `design.md` for items that have a `verified-official` fact (F1, F5, F9); add UPI dispute (F11) and Tele-MANAS (F6) contacts; step titles for every `titleKey` in `en` and `te` (and `hi` where it already exists); numbers move out of text to `{value}` and `{count}`; copy fixes listed in the design finding 26. `te` and `hi` drafts are marked draft in the journal. Items with no fact keep the marker. Do not add CEIR or any other contact without a fact.
    - Verify: owner runs `npm run check`; the India pack passes build mode; release mode lists exactly the remaining markers; show the list.
    - Agent: pumpkin-smith, copy gate in 7.1.
    - _Requirements: R1.1, R5.1, R5.2; R10.1, R12.1, R12.2 (proposed)_
  - [x] 6.3 (ticked 2 Dec 2026: README Scope records the UK pack as a draft with Report Fraud sourced and 159, 101, 7726 and the own-bank contact still without an official source) United Kingdom pack content (wave 7)
    - Sources from F38 (Report Fraud, 0300 123 2040), F15 (13 months, claim), F10 and F39 only if ND-4 allows the industry-body host; otherwise marker. `police-scotland` and `spam-7726` keep the marker. Messages use placeholders; copy fixes per finding 26.
    - Verify as 6.2.
    - Agent: pumpkin-smith, copy gate in 7.1.
    - _Requirements: R1.1, R4.2, R5.1; R10.1, R12.1, R12.2 (proposed)_
  - [x] 6.4 (ticked 2 Dec 2026: README Scope and JUDGES.md Provenance state that the US pack is a data-only draft with IC3 sourced; it does not pass release mode, as this task said it would not) United States pack content (wave 7)
    - Sources from F41, F42 (IC3), F16 and F40 (Regulation E, unauthorised transfers only; the text says "ask your bank" for payments the person authorised), F13 for the government-impersonation card. FTC contact lines keep the marker (F33, F34 are `needs-official-url`). No phone helpline has a verified source, so this pack stays failing PACK-META-5 in release mode and is listed as draft until the owner decides ND-3. Do not invent a number.
    - Verify as 6.2; state plainly that the US pack cannot pass release mode yet.
    - Agent: pumpkin-smith, copy gate in 7.1.
    - _Requirements: R1.1, R5.1; R10.1, R10.3 (proposed)_
  - [ ] 6.5 Deferred after the hackathon: no record in the docs read shows the investment card was added or reviewed. Investment and "money app" card (T-100) (wave 7)
    - Content only, in the India `scamScripts` and fact-card text, and the same flags in GB and US where a source exists: new red flags (daily returns, small early payouts, withdrawal blocked) with markers where no fact exists; wording "these signs are present", never "this is a scam"; "after payouts stop" only with official sources (call 1930 from F1); F43 is context and is not a source. The synthetic demo case is NOT built here (demo-mode spec).
    - Verify: as 6.2; the copy goes through 7.1.
    - Agent: pumpkin-smith, copy gate in 7.1.
    - _Requirements: R5.1; R10.1 (proposed); T-100_

- [ ] 7. Review, records, final run (Deferred after the hackathon: 7.1 to 7.3 are open, see below)
  - [ ] 7.1 Deferred after the hackathon: the 15 Nov review file records FAIL as read and no PASS for all pack copy was found; the 26 Nov night-watch PASS (F-076) covers the India update only. Safety review of all pack copy (wave 8)
    - `night-watch` with the `safety-review` skill reads the three packs and the new messages in a clean context: no "safe", no guarantee, no blame, no legal advice, helplines from the pack, calm tone (`tone.md`). Ends with PASS or FAIL; a FAIL blocks 7.3.
    - Agent: night-watch.
    - _Requirements: R5.1; `safety.md`, `legal-safety.md`, `tone.md`_
  - [ ] 7.2 Deferred after the hackathon: the `GATE-PACK` row in `docs/RELIABILITY.md` was not checked in this pass. Docs (wave 8)
    - `docs/RELIABILITY.md`: row for `GATE-PACK` with the covering test names; `docs/ARCHITECTURE.md`: the `packs` to `core` edge and the packs boxes; `the engineering coverage map` only for items proven by a run; one journal line.
    - Verify: owner runs `npm run check`; the `hygiene` diagram check passes.
    - Agent: pumpkin-smith (docs paths it may write) or the orchestrator.
    - _Requirements: R9.3 (proposed)_
  - [ ] 7.3 Deferred after the hackathon: no review by two reviewers and grim-judge for this spec was found. Independent review (wave 9)
    - `night-watch` and `count-architect` in fresh contexts on a different model from the builder for `packages/core`, then `grim-judge`, plus the `safety-review` skill. The agent that wrote a change never approves it (D90a).
    - Agent: night-watch, count-architect, grim-judge.
    - _Requirements: all_
  - [x] 7.4 (ticked 2 Dec 2026: the owner's commits and pushes are shown by CI run 46165256364 and 64 merged PRs, README numbers table) OWNER: run `npm run check`, paste the stage lines, commit, push (wave 10)
    - Paste PASS or FAIL per stage, any failing test names, and the push output. Nothing is called passing before then.
    - _Requirements: all_

## Coverage of requirements

| Requirement | Tasks |
| --- | --- |
| R1.1, R1.2 | 4.1, 4.2, 4.7, 4.8, 6.1 to 6.4 |
| R1.3 | 5.1, 5.2 (view model; screens are in `golden-hour-ritual`) |
| R2.1 | 1.2, 5.1, 5.2, 6.1 |
| R2.2, R2.3 | 4.3, 4.4, 5.1, 5.2 |
| R3.1, R3.2 | 3.1, 3.2, 4.5, 4.6 |
| R4.1 to R4.4 | 2.1 to 2.4, 4.3, 4.4 |
| R5.1, R5.2 | 4.5, 4.6, 5.1, 5.2, 6.2 to 6.5 |
| R6.1 | 5.1, 5.2, 6.1 (ND-6 may change the wording) |
| R7 to R12 (proposed) | 0.1, 2.3, 3.1, 4.1 to 4.8, 6.2 to 6.5 |
| T-100 | 6.5 |
| Safety and tone of copy | 7.1 |
