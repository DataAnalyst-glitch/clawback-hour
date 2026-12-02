# Implementation Plan: Hero Path

Status (27 Nov 2026): shipped; the notes below date from when each task was written; e2e/hero-path.spec.ts covers it.

Status (16 Nov 2026): written for owner approval. Nothing was run; no box is ticked. Read with `requirements.md` and
`design.md`. Phase A (this file) is the only phase done so far. Phase B is tasks 1 to 5 and starts only after the
owner approves. Tasks 6 to 8 are for the next run.

## How to run this plan

- Order for each task (`.kiro/workflows/clawback-feature-pipeline.md`): web-weaver writes the failing tests, then
  pumpkin-smith writes the minimum code. pumpkin-smith never edits a test. If the sub-agents cannot be started, the
  run says so (F-035).
- Agents do not run commands (D108 amendment). The owner runs `npm run format && npm run check`, and `npm run check:ci`
  for e2e. A task is "built, awaiting owner run" until then. Nothing is called passing without a pasted run.
- Test titles start `hero-path R<x.y>:`. Property tests follow the D105 edge-value rule. `numRuns` is never lowered.
- No new dependency except the `react` peerDependency in `packages/ui-kit` (open question 3). No pack content is
  edited. No AI call. No network call. No submit to any official system.
- Review: no per-spec night-watch, count-architect or grim-judge (D112). One `safety-review` skill pass at the end of
  the run. Every new English string goes through the MCP tool `lint_copy` before the run ends.
- Commit message form: `feat(hero): <subject> (spec hero-path, task <id>)`, 72 characters at most.
- Tier: all tasks are Tier 1 (D115a). Task 8.2 (the D63 tamper demo) is promoted to Tier 1 by an owner decision of 16 Nov 2026 (requirements.md, "Owner decisions" item 4).
- Owner answers of 16 Nov 2026 are applied: see "Owner decisions" in `requirements.md`. Task 3.1 also shows the verified phone helpline in the helpline bar for the UK and the bank-card text for the US (R2.10) and the "English only" label (R2.9). Task 5.1 also changes one expectation in `apps/web/src/app.test.ts` (flagged).

## Dependency graph (waves)

| Wave | Tasks | Needs |
| --- | --- | --- |
| 1 | 1.1, 2.1, 3.1, 4.1 | none |
| 2 | 1.2, 2.2, 3.2, 4.2 | wave 1 |
| 3 | 3.3, 4.3, 5.1 | wave 2 |
| 4 | 5.2 | wave 3 |
| Next run | 6.1, 6.2, 7.1, 7.2, 8.1, 8.2 | tasks 1 to 5 |

## Tasks

### 1. Pause Gate (R1) - Phase B

- [x] 1.1 (built, awaiting owner run) Pause rules (pure). Requirements: R1.3, R1.4. Files: `apps/web/src/gate/pause-check.ts`,
  `apps/web/src/gate/pause-check.test.ts`, `apps/web/src/gate/pause-check.prop.test.ts`. Tests: P1 against an
  independent oracle (subset test), ids in rule order, repeats and order ignored, `__proto__`, `constructor`, empty
  string, emoji, very long ids ignored; fixed examples (empty set, each single rule, all five).
- [x] 1.2 (built, awaiting owner run) Gate and Check screens. Requirements: R1.1, R1.2, R1.5, R1.6, R1.8, R1.9. Files:
  `apps/web/src/gate/pause-gate.tsx`, `apps/web/src/gate/pause-check-screen.tsx`, keys `gate.*` in `en.json` and `te.json`.
  Tests: markup test with `renderToStaticMarkup` (question text, two buttons, five checkboxes in rule order, stop and
  no-pattern texts); catalog parity; no "safe" in `gate.*` English values. Depends on 1.1 and 4.2 (ui-kit).

### 2. Country list and Preview facts (R2, pure) - Phase B

- [x] 2.1 (built, awaiting owner run) `previewFacts` (and `previewText`). Requirements: R2.4 to R2.6; property P2. Files: `apps/web/src/country/preview-facts.ts`,
  `preview-facts.test.ts`, `preview-facts.prop.test.ts`. Tests: generated packs with markers, missing URLs, empty
  URLs, secondary sources, `__proto__` and `constructor` keys; oracle written in the test; fixed examples from the
  bundled GB and US packs (GB: two contacts and one deadline; US: one contact, no deadline); never returns an item
  that carries `status`.
- [x] 2.2 (built, awaiting owner run) `countryOptions` and `chooseScreen`. Requirements: R1.7, R2.1 to R2.3. Files:
  `apps/web/src/country/country-list.ts`, `apps/web/src/app-screen.ts` and tests. Tests: IN is full, GB and US are
  preview, the full list equals `listCountries()`; a table test of every row of the screen table in `design.md`;
  an opened session always wins over the Gate (property over route and country values).

### 3. Country picker screens (R2) - Phase B

- [x] 3.1 (built, awaiting owner run) Picker and Preview screens. Requirements: R2.1, R2.2, R2.4, R2.6, R2.9. Files:
  `apps/web/src/country/country-picker.tsx`, `apps/web/src/country/country-preview.tsx`, keys `picker.*` and
  `preview.*` in both catalogs, and a test. Tests: markup shows the label for GB and US and not for IN; the Preview
  has a source link per item and no `1930`, no step list, no progress; empty case shows `preview.empty`; English pack
  text carries `lang="en"` when the page is Telugu. Depends on 2.1 and 4.2.
- [x] 3.2 (built, awaiting owner run) `HeroApp` and `app.tsx` wiring. Requirements: R1.7, R2.7, R6.5. Files: `apps/web/src/hero-app.tsx`,
  `apps/web/src/app.tsx`, `apps/web/src/ritual/ritual-app.tsx` (session passed in, `useSession` called once in
  `HeroApp`), tests in `app.test.ts` style. Tests: the shell still has one `main` and one `h1` "Clawback Hour";
  switching country or language keeps the session; the existing ritual tests stay green unchanged. Depends on 1.2,
  2.2 and 3.1.
- [x] 3.3 (built, awaiting owner run; no dedicated test, see TODO) E-CONFIG-INVALID message for a country. Requirements: R2.8. Files: the existing `ritual.error.*` keys in both
  catalogs (one key added if missing: a "Back to India" action text), `country-preview.tsx`. Tests: a pack load
  failure shows the message and the button, never a raw error.

### 4. ui-kit (T-167) - Phase B

- [x] 4.1 (built, awaiting owner run) Components. Requirements: R6.4, R6.6. Files: `packages/ui-kit/src/button.tsx`, `card.tsx`, `notice.tsx`,
  `field.tsx`, `packages/ui-kit/src/index.ts`, `packages/ui-kit/package.json` (`react` as pinned `peerDependency`,
  after owner answer 3), `packages/ui-kit/tsconfig.json` (`jsx` setting, as `apps/web/tsconfig.json`). Tests:
  `*.test.tsx` beside each file with `renderToStaticMarkup`: class names match the app's existing classes, `Notice`
  has `role="status"`, `Field` wires label, hint and error with `aria-describedby`, text with `<`, `&` and `$&` is
  escaped and unchanged, no `style` attribute is ever emitted.
- [x] 4.2 (built, awaiting owner run) Mechanical swaps. Requirements: R6.6. Files: `apps/web/src/ritual/ritual-app.tsx` (three notice boxes),
  `apps/web/src/ritual/start-screen.tsx` (button). No behaviour change; the existing ritual tests and
  `screens-hygiene.test.ts` stay as they are and must still pass. Other ritual screens are listed in TODO, not
  changed. Depends on 4.1.
- [x] 4.3 (written, awaiting owner run) `hero-hygiene.test.ts`. Requirements: R1.6, R5.5, R6.6. Files: `apps/web/src/hero-hygiene.test.ts` (new,
  the existing scan is not edited). Tests: for `gate`, `country`, `case` and `ui-kit` files: no inline style, no
  `dangerouslySetInnerHTML`, no `<form>`, no `fetch`, no console, no `setInterval`, no countdown or candle words; the
  English `gate.*`, `seal.*` values contain neither "safe" nor a word of the spooky list.

### 5. e2e - Phase B

- [x] 5.1 (written, awaiting owner run; `app.test.ts` first-screen expectation also changed, flagged) Update ritual navigation (open question 5). Files: `e2e/ritual.spec.ts` and `e2e/ritual-failure.spec.ts`: the
  `start()` helper taps "Yes, I have" before "I lost money"; the first-screen test is adjusted to the Gate. No
  assertion is removed or weakened; the assertions that the start screen has the helpline and the notices stay.
- [x] 5.2 (written, awaiting owner run of `npm run check:ci`) `e2e/hero-path.spec.ts` (360 px, axe). Requirements: R1.1 to R1.5, R1.7, R2.1 to R2.4, R2.7. Tests: first
  screen shows the Gate and the picker; Yes reaches the ritual start; No with one tick shows "Stop. Call the official
  number yourself."; No with no tick shows "That does not mean it is genuine."; UK shows the label and a Report Fraud
  link, no "Call 1930", no "I lost money"; US shows only the IC3 link; Back to India keeps typed values; reload with an
  opened case skips the Gate; offline load still shows the helpline. The owner runs it with `npm run check:ci`.

### 6. Case card (R3) - next run

- [x] 6.1 (built, awaiting owner run) `deadlineRows` and `cardView` (pure). Requirements: R3.2 to R3.6; property P3. Files:
  `apps/web/src/case/deadline-rows.ts`, `case-card.ts`, tests. Tests: day-count oracle written in the test; missing
  incident date never gives a date; `bank-notice` and `claim` anchors give "unknown"; `asap` gives the pack message;
  a rule `months` and `workingDays` example with a holiday; edge values for the date string.
- [x] 6.2 (built, awaiting owner run; the component is `case-card-screen.tsx`, `case-card.ts` re-exports it) Case card screen and the "Case card" button under the finale. Requirements: R3.1, R3.4, R3.5. Files:
  `apps/web/src/case/case-card.tsx`, keys `card.*`, the finale in `ritual-app.tsx`. Tests: markup shows the check
  sentence beside every date and a source link per deadline that has a URL; no countdown, no "overdue".

### 7. Complaint Packet (R4) - next run

- [x] 7.1 (built, awaiting owner run) `packetRows` and `copyText` (pure). Requirements: R4.1 to R4.4; property P4. Files:
  `apps/web/src/case/packet-rows.ts`, `copy-port.ts`, tests. Tests: entry count equals `packetFields.length`; value
  iff `portalValues` has one; a sensitive value never appears; a rejecting clipboard gives E-COPY-FAILED; a missing
  clipboard gives E-COPY-FAILED. Adds the E-COPY-FAILED row to `docs/RELIABILITY.md`.
- [x] 7.2 (built, awaiting owner run) Packet screen. Requirements: R4.2, R4.3, R4.5, R4.6. Files: `apps/web/src/case/packet-screen.tsx`, keys
  `packet.*`. Tests: "To fill" has no button; one button per value; the portal link is a plain link; no submit.

### 8. Case Seal verify (R5) - next run

- [x] 8.1 (built, awaiting owner run) `sealView` and the screen. Requirements: R5.1, R5.2, R5.5. Files: `apps/web/src/case/seal-view.ts`,
  `seal-screen.tsx`, keys `seal.*`, tests. Tests: head is 64 hex characters or the genesis value; a valid log checks
  OK; a broken log shows the code and not the contents.
- [x] 8.2 (built, awaiting owner run; promoted to Tier 1 by the owner note under D115) `tamperCopy` and the demo (Tier 1.5, open question 4). Requirements: R5.3, R5.4; property P5. Files:
  `apps/web/src/case/tamper-copy.ts`, test, the demo button in `seal-screen.tsx`. Tests: for any non-empty valid log
  `verifyChain(tamperCopy(log))` fails; the original equals a `structuredClone` taken before; storage spy sees no
  write; two taps give the same result; the empty log leaves the button off.

### 9. Records - end of each run

- [x] 9.1 (ticked 2 Dec 2026: `docs/kiro-journal.md`, `docs/KIRO_USAGE.md` and `docs/FRICTION_LOG.md` exist and carry the hero-path records; this file's header says shipped) Tick finished tasks here; TODO notes (T-167, T-168 and the next run); journal, KIRO_USAGE (the `lint_copy`
  call and its result), FRICTION_LOG; every line ends with "Model: <selector value>".

## Commands the owner runs after Phase B (agents run nothing)

1. `npm install` (only if the ui-kit `peerDependency` is approved and added).
2. `npm run format && npm run check`. Paste any failure; each is fixed at its root cause on the test side or the
   source side, with evidence.
3. `npm run check:ci` for the e2e and axe run.

## Kiroween evidence this plan will produce

Spec `.kiro/specs/hero-path/`; property tests `pause-check.prop.test.ts`, `preview-facts.prop.test.ts`; the MCP
`lint_copy` call (screenshot task T-170); ui-kit components. None counts as proven until a run is pasted.
