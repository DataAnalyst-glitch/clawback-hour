# Implementation Plan: ui-calm-polish

## Overview

Nine owner-walk fixes to `apps/web`: calm blue light theme (R1), merged details screen (R2), "Start a new case" (R3), helpline bar that clears content (R4), shorter 1930 script (R5), UTR format message (R6), compact text-size control (R7), correct input attributes (R8), no dead ends: smooth navigation (R9, added 21 Nov 2026). `packages/core` is not touched. No new dependency.

Method (factory-line, agent-team, testing steering):

- Tests first. `web-weaver` writes every test, in wave 0, and they start red. `pumpkin-smith` writes the code in waves 1 to 5 and never edits a test. No agent does both for the same task.
- Language: TypeScript strict (already fixed by the design).
- Agents cannot run commands. Each task lists a Verify command that the OWNER runs (`npm.cmd` and `npx.cmd` only; targeted runs, no full suite by agents). Nothing is passing until the owner pastes the output (no-spec-gaming rule 4).
- Test names carry the ID, for example `ui-calm-polish R2.1: ...`. Property tests carry the tag `Feature: ui-calm-polish, Property <n>: <title>`, use `fcConfig()` from `test/fc`, no hard-coded seed, and include the edge values from factory-line gate 2 (negative zero, NaN, infinities, empty string, `__proto__` and `constructor` keys, very long strings, unicode and emoji, empty and nested arrays).
- Test sub-tasks are NOT marked optional here, because the testing steering requires test-first work.
- Files that several tasks touch (`app.css`, `app.tsx`, `en.json`, `te.json`, `details-body.tsx`, `ritual-app.tsx`, `use-session.ts`, `hero-app.tsx`, `case-card-screen.tsx`, `after-gate-screens.tsx`, `helpline-bar.tsx`, `step-screen.tsx`) are edited in different waves, never in the same wave. The R9 tasks (3.9 to 3.16) were placed after reading which wave already touches each file: 3.9 only makes new files (wave 1); 3.10 to 3.12 use files that no wave-3 task touches; 3.13 and 3.14 use wave-4 files that no other wave-4 task touches; 3.15 and 3.16 take `app.css` and the catalogs in wave 5, which the other wave-5 task (3.8) does not touch.
- R9 (owner decision, 21 Nov 2026, a scope exception like D137 and D138): the Back button, the step stepper, Phone_Back, the resume choice, "Back to your steps", "Skip for now", focus and scroll, and the helpline on every screen. It changes one existing behaviour (a reload with a saved case shows the Resume_Choice). Tests for it are tasks 1.8 to 1.10 (wave 0), code is tasks 3.9 to 3.16, the decision record is 5.6.
- Owner decisions of 21 Nov 2026 applied here: the IN `confirm` step merges into the evidence step and is recorded as D138 (task 5.4); the light tokens go into `design-system.md` and the night tokens stay for `/judge` (task 5.5); the numeric amount keypad and the padding gap are accepted; the contrast test decides the final hex values; the Telugu text is reviewed by the owner after the run.
- Today is 21 Nov 2026 (submission polish, owner-approved exception like D137).
- Work happens on the branch `ui/calm-polish`. That branch is the undo (see "Undo").

Kiro features used across the plan: spec task with requirement IDs; steering (tone, safety, i18n, testing, design-system, reliability-error-handling, legal-safety); fast-check properties; custom agents `web-weaver` and `pumpkin-smith`; MCP `clawback-pack-validator` (`validate_pack`, `lint_copy`); skill `safety-review`.

## Before wave 0 (owner)

Create and switch to the branch `ui/calm-polish`. Agents then edit files in place. Agents run no git.

## Tasks

- [x] 1. Wave 0: write the failing tests (agent `web-weaver`)
  - [x] 1.1 Theme tests (R1)
    - Create `packages/ui-kit/src/token-pairs.light.prop.test.ts`: **Property 1** (every pair in `LIGHT_TOKEN_PAIRS` and `TOKEN_PAIRS` meets its minimum; every forbidden pair is below 4.5; the seven hex values in the `:root` block and in the `[data-theme='night']` block of `tokens.css` equal `LIGHT_PALETTE` and `NIGHT_PALETTE`).
    - Edit `packages/ui-kit/src/token-pairs.prop.test.ts`: its `PALETTE` map and hex-to-CSS match now cover both blocks.
    - Create `apps/web/src/theme.test.ts`: `themeFor('/judge')` is `night`, `themeFor('/')` is `light`; `App` sets `data-theme` on `html` for `/judge` and removes it on leaving.
    - Create `apps/web/src/colour-constants.test.ts`: `index.html` `theme-color` and `vite.config.ts` `INK` equal the light `ink` in `tokens.css`; no raw hex in `app.css`, `apps/web/src` or `packages/ui-kit/src` outside `tokens.css`.
    - Files: `packages/ui-kit/src/token-pairs.light.prop.test.ts`, `packages/ui-kit/src/token-pairs.prop.test.ts`, `apps/web/src/theme.test.ts`, `apps/web/src/colour-constants.test.ts`.
    - Kiro features: spec task, property test, steering design-system.
    - Verify (owner, expected red before wave 1): `npx.cmd vitest run packages/ui-kit apps/web/src/theme.test.ts apps/web/src/colour-constants.test.ts`
    - _Requirements: 1.2, 1.3, 1.4, 1.5_

  - [x] 1.2 Merged details screen tests (R2)
    - Edit `apps/web/src/ritual/step-screens.test.ts`: remove `confirm: 'confirm'` from the expected table; add `'confirm'` to the ids that map to `generic`.
    - Edit `apps/web/src/ritual/session.test.ts`: remove `'confirm'` from `CHAIN`; `progress.total` follows the pack and equals 6.
    - Edit `apps/web/src/ritual/session.model.prop.test.ts`: **Property 2** (IN order `tell, evidence, call-1930, save-ack, bank-block, portal-complaint`; out-of-order completion is denied with `E-TRANSITION-DENIED`; replay gives the same state). Confirm no literal step id is used besides the reference order written in the test.
    - Create `apps/web/src/ritual/details-body.prop.test.tsx`: **Property 3** (the number of "This is correct" buttons equals the number of `proposed` fields; none for `edited` or `confirmed`).
    - Edit `apps/web/src/ritual/details-body.consent.test.tsx` and `details-body.suggest.test.tsx`: drop the `mode` prop. Add examples for R2.2 (all seven fields, rupee line, hints and the unverified note shown), R2.4 (tap confirms) and R2.5 (typed value confirmed on entry, D132).
    - Files: `apps/web/src/ritual/step-screens.test.ts`, `session.test.ts`, `session.model.prop.test.ts`, `details-body.prop.test.tsx`, `details-body.consent.test.tsx`, `details-body.suggest.test.tsx` (all in `apps/web/src/ritual/`).
    - Kiro features: spec task, model-based property test, steering testing.
    - Verify (owner, expected red): `npx.cmd vitest run apps/web/src/ritual/step-screens.test.ts apps/web/src/ritual/session.test.ts apps/web/src/ritual/session.model.prop.test.ts apps/web/src/ritual/details-body`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [x] 1.3 Start a new case tests (R3)
    - Create or extend `apps/web/src/ritual/case-store.prop.test.ts`: **Property 4** (save then `clearCase` then `loadCase` gives an empty log; a second `clearCase` equals the first; a throwing `removeItem` gives `E-STORAGE` only). Add `removeItem` to every in-memory `KeyValueStorage` fake in tests (the typecheck lists them).
    - Create `apps/web/src/ritual/new-case-control.test.tsx`: opens on tap; cancel makes zero `removeItem` calls and closes; confirm calls `onConfirm` once; both buttons exist; focus returns to the opening button on cancel.
    - Add example tests that the Finale (`ritual-app.tsx`) and the Case_Card (`case-card-screen.tsx`) each show the button (extend `apps/web/src/case/*.test.tsx` and `finale-card-button.test.tsx`; add the `onStartNew` prop where the typecheck needs it).
    - Add a `hero-app` example: confirm twice leaves one reset state (D79), the route is the start screen and storage holds no case key. Add a test that an `E-STORAGE` removal failure still resets memory and shows the storage notice (covers the RELIABILITY row in 3.2).
    - Files: `apps/web/src/ritual/case-store.prop.test.ts`, `apps/web/src/ritual/new-case-control.test.tsx`, `apps/web/src/case/*.test.tsx`, `apps/web/src/ritual/finale-card-button.test.tsx`, any test file holding a `KeyValueStorage` fake, and a hero-app test file `apps/web/src/hero-app.reset.test.tsx` (new).
    - Kiro features: spec task, property test for idempotency (reliability steering), steering safety.
    - Verify (owner, expected red): `npx.cmd vitest run apps/web/src/ritual/case-store apps/web/src/ritual/new-case-control apps/web/src/case apps/web/src/hero-app.reset.test.tsx`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [x] 1.4 Helpline bar tests (R4)
    - Create `apps/web/src/ritual/bar-height.prop.test.ts`: **Property 5** (`barHeightValue` is `null` for non-finite or at most 0, including NaN, infinities, `-0`; otherwise `/^\d+px$/` and an integer not below the input).
    - Create `apps/web/src/ritual/use-input-focus.test.tsx`: focus on a text input sets `data-input-focus` on `html`; blur removes it; moving between two inputs keeps it; checkbox, radio and button do not set it.
    - Add a `use-bar-height` example (property written to `--helpline-height`; removed on unmount; jsdom fallback measures once).
    - Files: `apps/web/src/ritual/bar-height.prop.test.ts`, `apps/web/src/ritual/use-input-focus.test.tsx`, `apps/web/src/ritual/use-bar-height.test.tsx`.
    - Kiro features: spec task, property test, steering design-system.
    - Verify (owner, expected red): `npx.cmd vitest run apps/web/src/ritual/bar-height apps/web/src/ritual/use-input-focus apps/web/src/ritual/use-bar-height`
    - _Requirements: 4.1, 4.3, 4.4, 4.5_

  - [x] 1.5 1930 script tests (R5)
    - Edit `apps/web/src/ritual/teleprompter.test.ts`: **Property 6** (line ids from `buildTeleprompter` and `plainTeleprompterLines` never contain `helpline`; they equal the reference list `intro` (templated builder only), `amount`, `when`, `reference`, `bank`, `beneficiary`, `ack`, each present only when confirmed, in that order, with unchanged text). The reference list is written in the test. Remove `helpline` from the catalogs and id lists (lines near 203, 466, 487 to 504). The "nothing confirmed" plain case becomes an empty list.
    - Files: `apps/web/src/ritual/teleprompter.test.ts`.
    - Kiro features: spec task, property test, steering tone.
    - Verify (owner, expected red): `npx.cmd vitest run apps/web/src/ritual/teleprompter.test.ts`
    - _Requirements: 5.1, 5.2, 5.4_

  - [x] 1.6 Reference message, input mode, input attribute and catalog tests (R3, R5, R6, R8)
    - Create `apps/web/src/ritual/field-input.prop.test.ts`: **Property 7** (`referenceHint` is `format` iff non-empty, fixed-length digits-only format for the mode, and `validateRef` is `invalid` for `length` or `characters`; valid values give `none`), **Property 8** (a failing reference is kept as `enterField` defines, status not `confirmed`, no other field changes), **Property 9** (`inputModeOf` returns `numeric` for `amount`, `text` for other keys except `reference`, and `numeric` for `reference` iff the matched format is digit-only). Formats come from `getPack('IN')` plus a synthetic non-digit format.
    - Add an announcer-spy example: the message is announced once when it appears, not when it disappears (R6.6); the input has `aria-invalid` and `aria-describedby` while the message shows.
    - Edit `packages/ui-kit/src/field.test.tsx`: `Field` always renders `autoComplete="off"` and an `inputMode` (default `text`).
    - Create `apps/web/src/input-attributes-hygiene.test.ts`: exports and tests `findInputOffenders(source)`; a bad snippet gives offenders; scans non-test `.tsx` in `apps/web/src` and `packages/ui-kit/src` for missing `autoComplete="off"` or `inputMode`, `type="password"`, and ids or names matching `/otp|pin|cvv|passw/i`.
    - Create `apps/web/src/ui-calm-polish-catalog.test.ts`: `ritual.teleprompter.helpline` is absent in en and te (R5.3); `ritual.reference.format` and `ritual.reference.check` exist in en and te with one `{digits}` each (R6.5); the five `ritual.newCase.*` keys have en and te parity; `ritual.step.evidence.why` is under 40 words in en.
    - Files: `apps/web/src/ritual/field-input.prop.test.ts`, `packages/ui-kit/src/field.test.tsx`, `apps/web/src/input-attributes-hygiene.test.ts`, `apps/web/src/ui-calm-polish-catalog.test.ts`, `apps/web/src/ritual/details-body.reference.test.tsx` (new, announcer and aria example).
    - Kiro features: spec task, property tests, repo guard test, steering safety (rule 1), steering i18n.
    - Verify (owner, expected red): `npx.cmd vitest run apps/web/src/ritual/field-input apps/web/src/ritual/details-body.reference.test.tsx apps/web/src/input-attributes-hygiene.test.ts apps/web/src/ui-calm-polish-catalog.test.ts packages/ui-kit/src/field.test.tsx`
    - _Requirements: 3.4, 5.3, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 1.7 End-to-end test updates (R1, R2, R3, R4, R7)
    - `e2e/ritual-failure.spec.ts`: "of 7" becomes "of 6" at lines 31, 110, 129; re-read the intent of line 31 (the step after details is now the call script, step 3 of 6).
    - `e2e/inclusive.spec.ts`: "Step 1 of 7" becomes "of 6" (lines 80, 217); axe runs on gate, ritual screens, card, packet, seal in the light theme and on `/judge` in the night theme; 360 px at A++: the last control sits above the bar and `main` padding-bottom is at least the bar height; with an input focused the bar is one row and the call link is clickable; text-size group: three buttons share one `y`, each at least 48 by 48 px, group height at most 15% of viewport at A++, typing then picking a size keeps the value.
    - `e2e/hero-path.spec.ts`: "of 7" becomes "of 6" (lines 185, 187); `reachFinale` (lines 277 to 290) loses the second `next()`; the `Confirmed` count of 3 is asserted on the details screen; add the new-case journey (finale, "Start a new case", confirm, start screen, `localStorage` holds no case key).
    - `e2e/ritual.spec.ts`: `expectStep` numbers after the details step drop by 1 and totals become 6; the reference test (lines 116 to 133) types a bad reference, expects the inline message and the "not confirmed yet" hold.
    - `e2e/confirm-flow.spec.ts`: one `next()` to leave the details screen (lines 135 to 136, 148 to 149); the R5.1 and R6.1 "step 3" tests use the details step; the rupee line is checked on the details screen.
    - Files: `e2e/ritual-failure.spec.ts`, `e2e/inclusive.spec.ts`, `e2e/hero-path.spec.ts`, `e2e/ritual.spec.ts`, `e2e/confirm-flow.spec.ts`.
    - Kiro features: spec task, Playwright (mobile viewport) and axe-core per testing steering.
    - Verify (owner, after wave 5; reading proof only until then): `npx.cmd playwright test e2e/ritual-failure.spec.ts e2e/inclusive.spec.ts e2e/hero-path.spec.ts e2e/ritual.spec.ts e2e/confirm-flow.spec.ts`
    - _Requirements: 1.4, 1.6, 2.6, 3.5, 4.1, 4.2, 4.3, 4.5, 7.1, 7.2, 7.3, 7.5_

  - [x] 1.8 Navigation unit and property tests (R9)
    - Create `apps/web/src/ritual/step-view.prop.test.ts`: **Property 10** (shown index always in `[0, maxViewIndex]`; `stepBack` never below 0; `stepForward` never past the frontier and gives `null` at it; `reopen` of a not-yet step leaves the pointer unchanged; indexes include negative, `-0`, `NaN`, `Infinity`, fractions and beyond the end) and **Property 11** (`stepStates`: one entry per step, exactly one `current`, completed others `done`, the rest `not-yet`; the rendered stepper has the same item count, a name "Step i of n, <state>" on every item, a button on `done` items only, no `onClick` and no button on `current` and `not-yet`). Pack orders come from `getPack('IN')` and from generated orders.
    - Create `apps/web/src/ritual/step-nav.model.prop.test.ts`: **Property 12** (any sequence of back, forward, reopen and skip leaves the log equal under `structuredClone` comparison, completed steps completed, `details` equal, `restoreSession` view unchanged) and **Property 15** (Skip with the optional step next leaves the log unchanged and the step not completed; no Skip button when a critical step is next). Reference lists are written in the test, not copied from the code.
    - Create `apps/web/src/ritual/nav-history.prop.test.ts`: **Property 13** (pure `historyPlan` model: effects are `replace` and `push` only; step 1 and screens before the Ritual yield no effect; one `push` per view change to step 2 or later or to an after-steps screen; at most one `replace` per load, before the first `push`; a pop to a current-load entry sets that view clamped to the reachable range; a pop to an earlier-load entry or an entry with no app state is ignored). No first-press notice and no second-press leave. Load ids are passed in as arguments.
    - Create `apps/web/src/hero-app.resume.test.tsx` (real `HeroApp` in `ritual/mini-render.testkit.ts`, in-memory storage with `removeItem`): **Property 14** (for every valid prefix of the IN order saved as a log, the Resume_Choice shows; "Continue where you left off" shows the step `nextStep` gave before the save and the log is equal to the saved log; "Start a new case" then confirm gives an empty stored case, and a second confirm changes nothing). Examples: the Resume_Choice shows the helpline bar and writes nothing to storage when it opens; a broken saved text shows "We could not open your saved case." and no Resume_Choice; cancel in the New_Case_Dialog keeps the Resume_Choice.
    - Create examples: `step-stepper.test.tsx` (names, one `aria-current="step"`, buttons only for done dots, not-yet dots not focusable), `use-ritual-history.test.tsx` (fake `History` and a `popstate` source: step 1 and screens before the Ritual add no entry, step 2 and later push, a pop sets the view from the entry's key, a pop to an earlier-load entry is ignored, nothing is intercepted at the first screen; no-op when `history` is missing), `step-screen.nav.test.tsx` (Back on steps 2 and later and absent on step 1; reopened done step shows "Continue", not "Done", and sends no `completeStep`; Skip only on the optional step and it sends no command and calls `onOpenCard`), `back-to-steps.test.tsx` (the button on card, packet, seal; on the Finale only when `view.next === null`), `helpline-everywhere.test.tsx` (a `HelplineBar` is present for every screen kind: gate, check, start, step, finale, resume, card, packet, seal, GB and US preview, preview error, and `/judge`).
    - Edit `apps/web/src/a11y/use-screen-focus.test.tsx`: add that `scrollTo(0, 0)` runs once per screen change after focus, not on the first render, and that it is a no-op when `window.scrollTo` is missing. Keep every existing assertion.
    - Create `apps/web/src/ui-calm-polish-nav-catalog.test.ts`: the keys `ritual.nav.back`, `.forward`, `.skip`, `.backToSteps`, `.stepperLabel`, `.step`, `.state.done`, `.state.current`, `.state.notYet`, `.reopened`, `ritual.resume.title`, `.body`, `.continue` exist in en and te with the same placeholders; `ritual.nav.firstScreen` does not exist in either; en `ritual.nav.step` has `{current}`, `{total}` and `{state}`; `ritual.resume.continue` is exactly "Continue where you left off"; no new en or te value contains "safe", "must", "urgent" or "guarantee".
    - Edit `apps/web/src/hero-app.reset.test.tsx`: the stage helper clicks "Continue where you left off" before the finale assertions (R3.4 at line 98 and every test in the file that stages a saved case); assertions unchanged. Edit `apps/web/src/case/finale-card-button.test.tsx` (lines 49 to 53) and `apps/web/src/lazy-screens.test.tsx` (lines 190 to 194): add `restored: false` to the `RitualController` fakes, and any other fake the typecheck lists.
    - Files: `apps/web/src/ritual/step-view.prop.test.ts`, `step-nav.model.prop.test.ts`, `nav-history.prop.test.ts`, `step-stepper.test.tsx`, `use-ritual-history.test.tsx`, `step-screen.nav.test.tsx`, `back-to-steps.test.tsx`, `helpline-everywhere.test.tsx`, `apps/web/src/hero-app.resume.test.tsx`, `apps/web/src/hero-app.reset.test.tsx`, `apps/web/src/a11y/use-screen-focus.test.tsx`, `apps/web/src/ui-calm-polish-nav-catalog.test.ts`, `apps/web/src/case/finale-card-button.test.tsx`, `apps/web/src/lazy-screens.test.tsx` (new files under `apps/web/src/ritual/` unless a full path is given).
    - Agent: `web-weaver`. Kiro features: spec task with requirement IDs, model-based and property tests (each tagged `Feature: ui-calm-polish, Property <n>: <title>`, `fcConfig()`, no hard-coded seed, factory-line edge values: negative zero, NaN, infinities, empty string, `__proto__` and `constructor` keys, very long strings, unicode and emoji, empty and nested arrays, plus fixed examples), steering testing, tone, i18n, safety.
    - Verify (owner, expected red before wave 1): `npx.cmd vitest run apps/web/src/ritual/step-view apps/web/src/ritual/step-nav apps/web/src/ritual/nav-history apps/web/src/ritual/step-stepper apps/web/src/ritual/use-ritual-history apps/web/src/ritual/step-screen.nav apps/web/src/ritual/back-to-steps apps/web/src/ritual/helpline-everywhere apps/web/src/hero-app.resume.test.tsx apps/web/src/hero-app.reset.test.tsx apps/web/src/a11y/use-screen-focus.test.tsx apps/web/src/ui-calm-polish-nav-catalog.test.ts`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.10, 9.11, 9.12, 9.13, 9.14, 9.15, 9.16, 9.17, 9.18, 9.19_

  - [x] 1.9 No-dead-ends end-to-end test (R9)
    - Create `e2e/no-dead-ends.spec.ts` (360 px viewport). One walk visits every screen: the Pause Gate, the Check and its result, ritual steps 1 to 6, the Finale, the Case_Card, the Complaint_Packet, the Case_Seal, the Resume_Choice (after a reload with a saved case), `/judge`, the GB and US previews, and the New_Case_Dialog panel. On each screen it asserts at least one forward or back control, and the Helpline_Controls the pack holds for that screen (the "Call 1930" link and "Report online" where the India pack has them; the GB and US previews assert the contacts their pack shows).
    - Journeys: (a) type a value on step 2, tap Back, tap forward again: the typed value and "Confirmed" are still there; (b) stepper at 360 px and A++: six dots on one row (same `y`), each at least 48 by 48 px, done dots are buttons, the current dot has `aria-current="step"`, not-yet dots are not buttons; tapping a done dot reopens that step; (c) `page.goBack()` inside the Ritual moves one step back and stays in the app; at the first step the app does not intercept it (no notice, no extra entry); (d) reload with a saved case shows the Resume_Choice with the helpline, "Continue where you left off" shows the same step, "Start a new case" opens the dialog and cancel keeps the case; (e) on step 6 "Skip for now" opens the Case_Card, "Back to your steps" returns to step 6 and step 6 is still not complete (no new case event: `localStorage` text for `clawback.case.v1` equal before and after); (f) after each step change, focus is on the step heading and `window.scrollY` is 0; (g) axe on every new screen state (Resume_Choice, reopened step, stepper).
    - Files: `e2e/no-dead-ends.spec.ts`.
    - Agent: `web-weaver`. Kiro features: spec task, Playwright (mobile viewport) and axe-core per testing steering.
    - Verify (owner, after wave 5; reading proof only until then): `npx.cmd playwright test e2e/no-dead-ends.spec.ts`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 9.10, 9.11, 9.12, 9.14, 9.16, 9.18_

  - [x] 1.10 Update the existing end-to-end walks for the resume choice (R9.4)
    - `e2e/ritual.spec.ts`, test at lines 103 to 113 ("R6.1 ... restored on reload"): after `page.reload()` expect the Resume_Choice, click "Continue where you left off", then `expectStep(page, 3)` as before.
    - `e2e/hero-path.spec.ts`, test "hero-path R1.7" at lines 180 to 190: after the reload expect the Resume_Choice and no Gate question, click "Continue where you left off", then keep the same four assertions (progress "Step 1 of 6", no Gate question, no "Yes, I have", India helpline).
    - `e2e/hero-path.spec.ts`, seal test at lines 459 to 463: click "Continue where you left off" after the reload, before `openCard`; the seal code assertion is unchanged.
    - No change expected, to be confirmed by the sweep: `e2e/hero-path.spec.ts` lines 373 to 376 (case already cleared, Gate expected) and 200 to 207 (offline reload before a case), `e2e/ritual-failure.spec.ts` lines 82 to 88 and 115 to 127 (the broken saved case must still show "We could not open your saved case." with no Resume_Choice), `e2e/inclusive.spec.ts` lines 270 to 275, `e2e/ritual.spec.ts` lines 185 to 191, `e2e/shell.spec.ts` lines 90 to 96, `e2e/confirm-flow.spec.ts` (no reload found). No assertion is removed or weakened.
    - Files: `e2e/ritual.spec.ts`, `e2e/hero-path.spec.ts`; others only if the sweep in 5.3 finds a reload with a Saved_Case.
    - Agent: `web-weaver`. Kiro features: spec task, Playwright, steering testing and no-spec-gaming.
    - Verify (owner, after wave 5; reading proof only until then): `npx.cmd playwright test e2e/ritual.spec.ts e2e/hero-path.spec.ts e2e/ritual-failure.spec.ts`
    - _Requirements: 9.4, 9.12, 9.15_

- [x] 2. Checkpoint: tests are red for the right reasons
  - Ensure all tests pass, ask the user if questions arise. At this point the owner expects failures only from missing code, and `npm.cmd run typecheck` lists only the missing exports and props. The checkpoint also covers the new R9 tests from 1.8, 1.9 and 1.10 (red for missing code only; `restored` is missing on `RitualController` until 3.11).

- [x] 3. Waves 1 to 5: write the code (agent `pumpkin-smith`, never edits a test file)
  - [x] 3.1 Light theme and night theme (R1), wave 1
    - `tokens.css`: light values in `:root`, the existing dark values in `[data-theme='night']` after it (palette in design Component 1; adjust a hex only if Property 1 fails).
    - `token-pairs.ts`: `Palette`, `NIGHT_PALETTE`, `LIGHT_PALETTE`, `pairsFor`, `forbiddenFor`, plus `LIGHT_TOKEN_PAIRS` and `LIGHT_FORBIDDEN_PAIRS`; the existing exports keep their values.
    - New `theme.ts` with `themeFor`; `app.tsx` `useLayoutEffect` sets and clears `data-theme` through `setAttribute`.
    - `app.css`: `html { color-scheme: light; }` and `[data-theme='night'] { color-scheme: dark; }`. `index.html` `theme-color` and `vite.config.ts` `INK` become the light `ink`. No icon regeneration.
    - Files: `packages/ui-kit/src/tokens.css`, `packages/ui-kit/src/token-pairs.ts`, `apps/web/src/theme.ts`, `apps/web/src/app.tsx`, `apps/web/src/app.css`, `apps/web/index.html`, `apps/web/vite.config.ts`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering design-system, property test from 1.1.
    - Verify (owner): `npx.cmd vitest run packages/ui-kit apps/web/src/theme.test.ts apps/web/src/colour-constants.test.ts`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [x] 3.2 Pack change and merged details screen (R2), wave 1
    - `packages/packs/in.json`: remove step `confirm` (owner decision D138, recorded in 5.4); `call-1930` gets `"requires": ["evidence"]`; keep the `confirm` message keys. `us.json` and `gb.json` unchanged.
    - `step-screens.ts`: drop `'confirm'` from `SCREEN_KINDS` and `TABLE`.
    - `details-body.tsx`: remove `mode`; show the union of the two old modes (design Component 2); "This is correct" only for `proposed`; "Confirmed" for `confirmed`.
    - `step-screen.tsx`: hold logic keys on `screenKindOf(step.id) === 'details'`.
    - `en.json` and `te.json`: `ritual.step.evidence.why` as in the design (under 40 words; te AI draft, native review pending).
    - Files: `packages/packs/in.json`, `apps/web/src/ritual/step-screens.ts`, `apps/web/src/ritual/step-screen.tsx`, `apps/web/src/ritual/details-body.tsx`, `apps/web/locales/en.json`, `apps/web/locales/te.json`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, MCP `validate_pack` (run in 3.7), steering i18n and tone.
    - Verify (owner): `npx.cmd vitest run packages/packs apps/web/src/ritual/step-screens.test.ts apps/web/src/ritual/session apps/web/src/ritual/details-body`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

  - [x] 3.3 Start a new case (R3), wave 2
    - `case-store.ts`: `removeItem` on `KeyValueStorage`; `clearCase(storage)` returning `Result<true, StorageError>`, a throw maps to `E-STORAGE`.
    - `browser-storage.ts`: add `removeItem`. `use-session.ts`: `startNew` calls `clearCase` first; on failure resets memory and sets `storageIssue`.
    - New `new-case-control.tsx` (in-page `notice-box`, not `window.confirm`; focus heading on open; cancel returns focus).
    - `ritual-app.tsx` (finale, optional `onStartNew`), `case-card-screen.tsx` (`onStartNew`), `after-gate-screens.tsx` (pass through `CardRoute`), `hero-app.tsx` (`handleNewCase` resets route to `'gate'` and clears `ticked`, `result`, `copied`, `failed`, `checked`, `demo`).
    - `en.json` and `te.json`: `ritual.newCase.cta`, `.title`, `.body`, `.confirm`, `.cancel` (tone: calm, no blame).
    - Files: `apps/web/src/ritual/case-store.ts`, `browser-storage.ts`, `use-session.ts`, `new-case-control.tsx`, `ritual-app.tsx`, `apps/web/src/case/case-card-screen.tsx`, `apps/web/src/after-gate-screens.tsx`, `apps/web/src/hero-app.tsx`, `apps/web/locales/en.json`, `apps/web/locales/te.json`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering reliability (E-STORAGE, idempotency D79), steering tone.
    - Verify (owner): `npm.cmd run typecheck` then `npx.cmd vitest run apps/web/src/ritual apps/web/src/case apps/web/src/hero-app.reset.test.tsx`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [x] 3.4 Helpline bar clears content (R4), wave 2
    - New `bar-height.ts` (`barHeightValue`), `use-bar-height.ts` (`ResizeObserver`, jsdom fallback, writes `--helpline-height`, removes on unmount), `use-input-focus.ts` (`focusin` and `focusout` set and clear `data-input-focus` on `html`).
    - `helpline-bar.tsx`: `ref` on the fixed `.helpline` div. `app.tsx`: call `useInputFocusFlag()` once. `app.css`: `main` padding-bottom `calc(var(--helpline-height, <old constant>) + var(--space-4))`; hide `.helpline-name` and the secondary button under `html[data-input-focus]`. The call button stays.
    - Files: `apps/web/src/ritual/bar-height.ts`, `use-bar-height.ts`, `use-input-focus.ts`, `helpline-bar.tsx`, `apps/web/src/app.tsx`, `apps/web/src/app.css`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering reliability (helpline always reachable), steering design-system.
    - Verify (owner): `npx.cmd vitest run apps/web/src/ritual/bar-height apps/web/src/ritual/use-input-focus apps/web/src/ritual/use-bar-height apps/web/src/inclusive-hygiene.test.ts`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [x] 3.5 Cleaner 1930 script (R5), wave 3
    - `teleprompter.ts`: remove the `helpline` entry from `LINES`, the `'helpline'` variant of `Source` and both `case 'helpline'` branches; remove the `helpline` parameter from both input types; `plainTeleprompterLines` loses its helpline line. `teleprompter-body.tsx`: stop passing `helpline`. `en.json` and `te.json`: delete `ritual.teleprompter.helpline`. The `intro` line stays.
    - Files: `apps/web/src/ritual/teleprompter.ts`, `apps/web/src/ritual/teleprompter-body.tsx`, `apps/web/locales/en.json`, `apps/web/locales/te.json`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering i18n.
    - Verify (owner): `npx.cmd vitest run apps/web/src/ritual/teleprompter.test.ts apps/web/src/ui-calm-polish-catalog.test.ts`
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [x] 3.6 Compact text-size control (R7), wave 3
    - `app.css` only: `.text-size { flex-wrap: nowrap; gap: var(--space-1); margin: var(--space-1) 0; }` and `.text-size .button { min-width: 48px; min-height: 48px; padding: var(--space-1) var(--space-2); }`. `text-size-control.tsx` is not changed.
    - Files: `apps/web/src/app.css`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering design-system and i18n (longer strings).
    - Verify (owner): `npx.cmd vitest run packages/ui-kit/src/text-size-control.test.tsx apps/web/src/inclusive-hygiene.test.ts`; layout is checked by the Playwright run in 1.7.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 3.7 Reference format message and input-mode helper (R6, R8.2), wave 4
    - New `field-input.ts`: `referenceHint`, `inputModeOf`, internal `digitFormat` (constant regex, never built from pack data, never echoes the value). Export `paymentModeOf` from `session.ts` with no behaviour change.
    - `details-body.tsx`: for `reference` only, render `<p id="field-reference-hint" className="hint field-error">` with the two sentences, set `aria-invalid` and `aria-describedby`, and announce the text with `useAnnounce()` from a `useEffect` keyed on the text. The typed value is not touched.
    - `en.json` and `te.json`: `ritual.reference.format` and `ritual.reference.check`. `app.css`: `.field-error { color: var(--color-moon); font-weight: 600; }`.
    - Files: `apps/web/src/ritual/field-input.ts`, `apps/web/src/ritual/session.ts`, `apps/web/src/ritual/details-body.tsx`, `apps/web/locales/en.json`, `apps/web/locales/te.json`, `apps/web/src/app.css`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering tone (no blame, next action), steering reliability (E-VALIDATION inline).
    - Verify (owner): `npx.cmd vitest run apps/web/src/ritual/field-input apps/web/src/ritual/details-body apps/web/src/ritual/session`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 8.2_

  - [x] 3.8 Input attributes (R8), wave 5
    - `details-body.tsx`: `inputMode={inputModeOf(...)}` and `autoComplete="off"` on the field inputs; `autoComplete="off"` and `inputMode="text"` on the describe textarea. `ack-body.tsx`: `inputMode="text"` and `autoComplete="off"`. `packages/ui-kit/src/field.tsx`: always `autoComplete="off"`, optional `inputMode` prop (default `'text'`). Labels and hints unchanged.
    - Files: `apps/web/src/ritual/details-body.tsx`, `apps/web/src/ritual/ack-body.tsx`, `packages/ui-kit/src/field.tsx`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering safety (rule 1), repo guard test from 1.6.
    - Verify (owner): `npx.cmd vitest run apps/web/src/input-attributes-hygiene.test.ts packages/ui-kit/src/field.test.tsx apps/web/src/ritual/details-body`
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 3.9 Navigation helpers, hooks and stepper component (R9), wave 1
    - New files only, so no clash with 3.1 and 3.2. `step-view.ts` (`frontierIndex`, `maxViewIndex`, `shownIndex`, `stepBack`, `stepForward`, `reopen`, `stepStates`; pure, no I/O, no clock; design Component 9). `nav-history.ts` (`historyPlan`: pure model of the history rule, load id passed in; effects `replace` and `push` only; no entry for step 1 or screens before the Ritual; a pop to an earlier-load entry is ignored). `use-step-view.ts` (holds the View_Pointer, `null` means follow the frontier; never saved, never a core event). `use-ritual-history.ts` (runs the plan with `window.history` and `popstate`; does nothing when `history` is missing). `step-stepper.tsx` (`StepStepper`: `ol`, one item per step, buttons for done dots only, `aria-current="step"` on the current one, `aria-disabled` and no `onClick` on not-yet dots, names through `ritual.nav.step`).
    - Files: `apps/web/src/ritual/step-view.ts`, `nav-history.ts`, `use-step-view.ts`, `use-ritual-history.ts`, `step-stepper.tsx`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, property tests from 1.8, steering design-system (48 px targets, tokens only) and reliability (no crash without `history`).
    - Verify (owner): `npx.cmd vitest run apps/web/src/ritual/step-view apps/web/src/ritual/nav-history apps/web/src/ritual/step-stepper apps/web/src/ritual/use-ritual-history` (the stepper names read catalog keys that arrive in 3.16, so name-text assertions are checked after 3.16)
    - _Requirements: 9.1, 9.2, 9.3, 9.10, 9.11, 9.18_

  - [x] 3.10 Back, Continue, Skip, "Back to your steps" and Finale buttons (R9), wave 3
    - `step-screen.tsx` (after 3.2): new optional props: it receives the shown `step`, `reopened`, `onBack`, `onForward`, `onOpenCard`, `states` and `onOpenStep`. It shows the stepper under the progress line, a Back button when the shown step is not the first, "Continue" instead of "Done" and no `completeStep` when `reopened`, and "Skip for now" (calls `onOpenCard`, sends no command) only when `!step.critical` and not reopened.
    - `ritual-app.tsx` (after 3.3): pass the new props through to `StepView`; the Finale shows "See your case card" and, only when `view.next === null`, "Back to your steps" (new optional prop `onBackToSteps`). New props are optional so the build stays green until 3.13 wires them.
    - `case-card-screen.tsx` (after 3.3), `packet-screen.tsx`, `seal-screen.tsx`: a secondary "Back to your steps" button through a new optional prop `onBackToSteps`; the existing back-to-card buttons stay. `after-gate-screens.tsx` (after 3.3): pass the prop through `CardRoute`, `PacketRoute` and `SealRoute`.
    - Files: `apps/web/src/ritual/step-screen.tsx`, `apps/web/src/ritual/ritual-app.tsx`, `apps/web/src/case/case-card-screen.tsx`, `apps/web/src/case/packet-screen.tsx`, `apps/web/src/case/seal-screen.tsx`, `apps/web/src/after-gate-screens.tsx`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering tone (calm, no blame), reliability (idempotency D79: a reopened step never sends `completeStep`), design-system.
    - Verify (owner, after 3.16 for label text): `npm.cmd run typecheck` then `npx.cmd vitest run apps/web/src/ritual/step-screen apps/web/src/case apps/web/src/ritual/back-to-steps`
    - _Requirements: 9.1, 9.2, 9.5, 9.6, 9.10, 9.16, 9.18_

  - [x] 3.11 Resume choice screen and the `restored` flag (R9), wave 3
    - `use-session.ts` (after 3.3): add `readonly restored: boolean` to `RitualController`; it is true only when `loadCase` returned at least one event and `restoreSession` succeeded. A failed load keeps `restoreFailed` and sets `restored` false. `startNew` sets `restored` false.
    - New `resume-choice.tsx`: heading (`ritual.resume.title`, uses `ScreenHeading`), one line (`ritual.resume.body`), a primary "Continue where you left off" button (`ritual.resume.continue`), and the existing `NewCaseControl` as the second action. It draws no `HelplineBar` itself; `HeroApp` draws it (3.13). It reads no network and writes nothing on open.
    - Files: `apps/web/src/ritual/use-session.ts`, `apps/web/src/ritual/resume-choice.tsx`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering reliability (offline, never lose the case, E-STORAGE paths unchanged), safety, tone.
    - Verify (owner): `npm.cmd run typecheck` then `npx.cmd vitest run apps/web/src/ritual/use-session apps/web/src/hero-app.resume.test.tsx` (the full resume tests pass after 3.13 and 3.16)
    - _Requirements: 9.4, 9.12, 9.13, 9.14, 9.15_

  - [x] 3.12 Helpline on `/judge` (R9.8), wave 3
    - `app.tsx` (after 3.4): draw `HelplineBar` under the Judge_Board, using the IN pack and helpline from the existing `buildContext` (the same source as `FALLBACK_HELPLINE`). Read `apps/web/src/judge/judge-board.tsx` first; if a board test or the judge-board spec forbids the bar there, stop and report instead of choosing (design Open point R9-a). No raw colour; the dark theme from R1 still applies.
    - Files: `apps/web/src/app.tsx`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering reliability (offline-safe helpline on every screen), design-system.
    - Verify (owner): `npx.cmd vitest run apps/web/src/app apps/web/src/ritual/helpline-everywhere apps/web/src/judge`
    - _Requirements: 9.8, 9.17_

  - [x] 3.13 Wire the pointer, the history and the resume choice in `HeroApp` (R9), wave 4
    - `hero-app.tsx` (after 3.3): use `useStepView` and `useRitualHistory`; compute `shownStep` from the pointer and pass it, `reopened`, `states`, `onBack`, `onForward`, `onOpenStep`, `onOpenCard` and `onBackToSteps` down; `handleBackToSteps` sets the route to the ritual route and the pointer to `null` (Finale with `next === null` sets it to the last step). Change `screenId` for a step from `step:${view.next.id}` to `step:${shownStep.id}`. Add `resumePending` (true while `controller.restored` and not chosen): draw `ResumeChoice` with `HelplineBar`, screen id `resume`; "Continue" sets it false and the pointer `null`; the New_Case_Dialog confirm calls the R3 `handleNewCase`. A failed load keeps the existing notice and shows no Resume_Choice. The history hook adds no entry at step 1 or before the Ritual and never intercepts Phone_Back there; there is no notice line.
    - Files: `apps/web/src/hero-app.tsx`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering reliability (autosave, helpline, idempotency), safety (calm screens, no promise).
    - Verify (owner): `npm.cmd run typecheck` then `npx.cmd vitest run apps/web/src/hero-app apps/web/src/ritual apps/web/src/case`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.10, 9.11, 9.12, 9.13, 9.14, 9.15, 9.16_

  - [x] 3.14 Scroll to the top on a step change (R9.7), wave 4
    - `use-screen-focus.ts`: after `element.focus()`, call an exported `scrollToTop()` that runs `window.scrollTo(0, 0)` only when `typeof window !== 'undefined'` and `typeof window.scrollTo === 'function'` (no smooth behaviour). The first render still moves nothing.
    - Files: `apps/web/src/a11y/use-screen-focus.ts`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering design-system (reduced motion), inclusive-ui focus rules.
    - Verify (owner): `npx.cmd vitest run apps/web/src/a11y`
    - _Requirements: 9.7_

  - [x] 3.15 Stepper and navigation styles (R9), wave 5
    - `app.css`: `.step-stepper` (flex, no wrap, gap `--space-1`, space-between), `.step-dot` (48 px by 48 px target in px, 16 px visible mark), marks for done, current and not-yet that differ by shape as well as colour, `.nav-row` for Back and Skip, and the `sr-only` text if the class does not exist. Tokens only, no raw hex.
    - Files: `apps/web/src/app.css`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering design-system and i18n (strings ~40% longer).
    - Verify (owner): `npx.cmd vitest run apps/web/src/colour-constants.test.ts apps/web/src/inclusive-hygiene.test.ts`; layout is checked by the Playwright run in 1.9.
    - _Requirements: 9.2, 9.17, 9.18_

  - [x] 3.16 Navigation strings in en and te (R9), wave 5
    - `en.json` and `te.json`: the keys in design Component 9 (`ritual.nav.back`, `.forward`, `.skip`, `.backToSteps`, `.stepperLabel`, `.step`, `.state.done`, `.state.current`, `.state.notYet`, `.reopened`, `ritual.resume.title`, `.body`, `.continue`; there is no `ritual.nav.firstScreen`). English text exactly as in the design table ("Continue where you left off" is exact; "Start a new case" reuses `ritual.newCase.cta`). Telugu is an AI draft, native review pending. Short sentences, no blame, no fear, no promise, no "safe".
    - Files: `apps/web/locales/en.json`, `apps/web/locales/te.json`.
    - Agent: `pumpkin-smith`. Kiro features: spec task, steering i18n and tone, MCP `lint_copy` (run in 5.1).
    - Verify (owner): `npx.cmd vitest run apps/web/src/ui-calm-polish-nav-catalog.test.ts apps/web/src/ui-calm-polish-catalog.test.ts`, then the render tests of 3.9 to 3.13: `npx.cmd vitest run apps/web/src/ritual apps/web/src/case apps/web/src/hero-app`
    - _Requirements: 9.19_

- [x] 4. Checkpoint: code complete
  - Ensure all tests pass, ask the user if questions arise. The owner runs `npm.cmd run typecheck` and the targeted vitest runs above before wave 6.

- [x] 5. Wave 6: catalogs, records and sweep
  - [x] 5.1 Catalog and pack checks through the MCP server
    - After all catalog and pack edits: run `lint_copy` (clawback-pack-validator) on `apps/web/locales/en.json` and `te.json` (new and changed keys: `ritual.newCase.*`, `ritual.reference.*`, `ritual.step.evidence.why`, and the R9 keys `ritual.nav.*` and `ritual.resume.*`), and `validate_pack` on `packages/packs/in.json` (the only pack changed by this spec, in 3.2; R9 changes no pack, so no other pack is validated). Check for blame, shame, fear, promises of recovery and "must". Report findings; any copy fix goes back to `pumpkin-smith` as a new small task, and `lint_copy` runs again.
    - Files: none (read-only checks); fixes, if any, in `apps/web/locales/en.json`, `apps/web/locales/te.json`, `packages/packs/in.json`.
    - Agent: the main Kiro session runs the MCP tools (the Coven agents have no MCP grant listed). Kiro features: MCP `clawback-pack-validator` (`lint_copy`, `validate_pack`), steering tone and i18n.
    - Verify (owner): `npx.cmd vitest run packages/packs apps/web/src/ui-calm-polish-catalog.test.ts` and read the two MCP reports.
    - _Requirements: 2.2, 3.4, 5.3, 6.5, 9.19_

  - [x] 5.2 Add the E-STORAGE row for "clear case" to `docs/RELIABILITY.md`
    - Add one row: failure "case removal throws on Start a new case"; code E-STORAGE; user sees "Saving is limited here. Please keep this page open."; system resets the in-memory case anyway and shows the notice; covering test: the E-STORAGE example in `apps/web/src/ritual/case-store.prop.test.ts` and `apps/web/src/hero-app.reset.test.tsx` (task 1.3).
    - Files: `docs/RELIABILITY.md`.
    - Agent: none of the Coven may write `docs/RELIABILITY.md`; the main Kiro session (cheaper model, records work) or the owner makes this one-line edit with an edit tool, not a shell replace (F-024). Kiro features: steering reliability-error-handling.
    - Verify (owner): `Select-String -Path docs/RELIABILITY.md -Pattern "Start a new case"`
    - _Requirements: 3.5_

  - [x] 5.3 Final sweep for the removed step and stale counts
    - Search `e2e`, `apps` and `packages` for `of 7`, `'confirm'` and `evidence` (the first search output was truncated). For each hit: a test file is fixed by `web-weaver` in place; a non-test hit is listed and sent to `pumpkin-smith` as a fix. Expected harmless hits (message keys `ritual.step.confirm.*`, `ritual.confirm.empty`, the `evidence` step id) are listed and left.
    - Also check `packages/packs` tests that list IN step ids, `apps/web/src/inclusive-hygiene.test.ts`, and any `KeyValueStorage` fake without `removeItem`.
    - R9 sweep: search `e2e`, `apps` and `packages` for tests that rely on the silent restore, that is `reload(`, `restoreSession`, `loadCase`, `useSession`, `restoreFailed`, `clawback.case.v1`, `addInitScript` and `setItem` with a saved case, and any fake `RitualController` without `restored`. Each hit is either updated to click "Continue where you left off" and keep its assertions (task 1.10 lists the known ones), or listed as unaffected (no Saved_Case, or the broken-case path of R9.15). Also check that no test counts the `button` roles of a step screen in a way the Back, Skip and stepper change.
    - Files: any test file under `e2e/`, `apps/`, `packages/` that the sweep finds (named in the task note).
    - Agent: `web-weaver` for tests, `pumpkin-smith` for non-test hits. Kiro features: spec task, steering testing.
    - Verify (owner): `Select-String -Path e2e,apps,packages -Pattern "of 7|'confirm'|evidence" -Recurse -Exclude node_modules,dist` and `Select-String -Path e2e,apps,packages -Pattern "reload\(|restoreSession|loadCase|restoreFailed|clawback.case.v1" -Recurse -Exclude node_modules,dist` then `npm.cmd run typecheck` then `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`
    - _Requirements: 2.1, 2.6, 9.4_

  - [x] 5.4 Record D138 in `docs/DECISIONS.md`
    - Add decision D138 (21 Nov 2026, owner approved): the IN pack loses the `confirm` step; its checking work merges into the `evidence` step (the details screen); the `confirm` message keys stay in the pack and catalogs; `call-1930` requires `evidence`. State that it is a scope-lock exception like D137. Read the end of `docs/DECISIONS.md` first and follow its entry format and the next free number.
    - Files: `docs/DECISIONS.md`.
    - Agent: none of the Coven may write `docs/`; the main Kiro session or the owner makes the edit with an edit tool, not a shell replace (F-024). Kiro features: spec task, steering factory-line (decision changes need the owner's yes, given 21 Nov 2026).
    - Verify (owner): `Select-String -Path docs/DECISIONS.md -Pattern "D138"`
    - _Requirements: 2.1_

  - [x] 5.5 Add the light tokens to `.kiro/steering/design-system.md`
    - Run after 3.1, and after the owner has run the contrast test from 1.1 and 3.1, so the hex values written here are the final values of `LIGHT_PALETTE` in `tokens.css` (the contrast test decides them, not the design estimates). Add a dated note (21 Nov 2026, D138 scope exception, owner approved) with the seven light tokens and their roles. Keep the existing night tokens and say they now apply to `/judge` only.
    - Files: `.kiro/steering/design-system.md`.
    - Agent: no Coven agent (`.kiro/**` is denied to all of them); the main Kiro session or the owner makes the edit with an edit tool. Kiro features: spec task, steering design-system.
    - Verify (owner): compare each hex in the note with `packages/ui-kit/src/tokens.css`, then `npx.cmd vitest run packages/ui-kit`
    - _Requirements: 1.2, 1.3, 1.5_

  - [x] 5.6 Record the R9 scope exception in `docs/DECISIONS.md`
    - Add a decision (21 Nov 2026, owner approved, a scope-lock exception like D137 and D138): R9 "No dead ends: smooth navigation" is added to ui-calm-polish; a reload with a Saved_Case shows the Resume_Choice (this changes hero-path R1.7 and golden-hour-ritual R6.1); Back and reopen are a view pointer, not a core event. Read the end of `docs/DECISIONS.md` first and use the next free number and the entry format; do not guess the number.
    - Files: `docs/DECISIONS.md`.
    - Agent: none of the Coven may write `docs/`; the main Kiro session or the owner makes the edit with an edit tool, not a shell replace (F-024). Kiro features: spec task, steering factory-line (decision changes need the owner's yes, given 21 Nov 2026).
    - Verify (owner): `Select-String -Path docs/DECISIONS.md -Pattern "No dead ends"`
    - _Requirements: 9.4_

- [x] 6. Wave 7: final safety review
  - [x] 6.1 Run the `safety-review` skill on the whole change
    - Activate the `safety-review` skill and review: `apps/web/locales/en.json`, `te.json` (new and changed keys), `new-case-control.tsx`, `details-body.tsx`, `ack-body.tsx`, `field-input.ts`, `teleprompter.ts`, `packages/packs/in.json` (confirm step removal), and the R9 files (`resume-choice.tsx`, `step-stepper.tsx`, `use-ritual-history.ts`, `step-screen.tsx` Back and Skip, the `ritual.nav.*` and `ritual.resume.*` keys; check that Back and Skip never complete or hide a step, the Resume_Choice keeps the helpline, and no copy blames, frightens or promises). Check: no OTP, PIN, CVV or password field, calm tone, no "safe", no recovery promise, no identifier leak in logs or the hint message, cite-or-drop unaffected, helpline reachable in every bar state. End with one PASS or FAIL verdict and reasons. Pass the two-key rule: reviewers did not write the code; `night-watch`, `count-architect` and `grim-judge` follow as in factory-line step 5 if the owner wants them.
    - Files: none (read-only review). Report may be saved by `grim-judge` under `docs/evidence/reviews/` if invoked.
    - Agent: the skill `safety-review` (reviewer, not the builder). Kiro features: skill `safety-review`, steering safety, tone, legal-safety.
    - Verify (owner): read the verdict line; then `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`, then `npm.cmd run check:ci` for the e2e and axe runs.
    - _Requirements: 1.1, 2.2, 3.4, 5.1, 6.1, 6.2, 8.3_

## Notes

- Tasks marked with `*` are optional; none are used here (test-first steering).
- Property tests: Properties 1 to 15. Properties 1 to 9 are placed in tasks 1.1 to 1.6, one tag per property. Property 8 and 9 sit with 7 in one file because they share fixtures. Properties 10 to 15 (R9) are placed in task 1.8: 10 and 11 in `step-view.prop.test.ts`, 12 and 15 in `step-nav.model.prop.test.ts`, 13 in `nav-history.prop.test.ts`, 14 in `hero-app.resume.test.tsx`.
- R9 test updates that the resume choice forces are in task 1.10 (e2e) and task 1.8 (unit); the sweep for any others is task 5.3.
- No agent runs git. The owner commits once per spec step with a message such as `feat(web): calm light theme and merged details (spec ui-calm-polish, task 3.1)`.
- Credits: `Credits: pending | Task: ui-calm-polish | Model: Auto`

## Undo

The branch `ui/calm-polish` is the undo. The owner discards that branch to undo everything. Agents run no git. R9 adds no stored data and no event, so undoing it needs no data step: the saved case format is the same before and after, and a case saved with R9 opens without R9 (it restores straight to the step again).

## Open points for the owner

1. **Telugu review.** The new and changed Telugu strings are AI drafts. The owner reviews them after the run (i18n rule 8).
2. **Light first paint on `/judge`.** The page is light for a moment before the night theme applies, because the CSP forbids an inline script. The content also shifts slightly when the bar shrinks on input focus.
3. **Final hex values.** The contrast test from task 1.1 decides them. Task 5.5 copies the final values into `design-system.md`.
4. **R9 Telugu review.** Every `ritual.nav.*` and `ritual.resume.*` Telugu string is an AI draft; the owner reviews them after the run.
5. **R9.4 behaviour change.** A reload with a saved case now shows the Resume_Choice. This changes hero-path R1.7 and golden-hour-ritual R6.1. Tests are updated, not weakened (tasks 1.8, 1.10). The older spec texts get a dated note only if the owner says so. The decision record is task 5.6.
6. **R9.8 on `/judge`.** The Judge_Board has no helpline today. Task 3.12 adds the bar; it stops and reports if the judge-board spec or tests forbid it (design Open point R9-a).
7. **R9.3 and R9.11 back rule (changed by the owner, 21 Nov 2026).** Rule 3 was changed: Phone_Back is not intercepted on the first step or before the Ritual, and the browser behaves normally there (design Open point R9-b, resolved). History entries cover step 2 and later plus the Finale, card, packet and seal (R9-h). Telugu will be reviewed by the owner after the run. `/judge` gets the helpline bar (owner confirmed; the helpline-everywhere rule wins, R9-a).
8. **R9.5 Finale.** "Back to your steps" shows on the Finale only when all steps are done, because step 6 already sits under the Finale while it is open (R9-c).
9. **Reopened steps.** A reopened done step shows "Continue", not "Done" (R9-i). Whether an edit is accepted after the step is done is not yet read in `session.ts` (R9-e). One frame of the Gate can show before the Resume_Choice (R9-d).
10. **Scope.** R9 is a scope-lock exception approved on 21 Nov 2026 and needs a D-number (task 5.6). Today's calendar entry is the aftercare and i18n-toggle spec refine, so this is an owner-approved exception.

Resolved on 21 Nov 2026 and removed from the list: pack scope (D138, task 5.4), R5 wording, the numeric amount keypad, the padding gap, the steering note (task 5.5), the contrast hex values (decided by the test).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7", "1.8", "1.9", "1.10"] },
    { "id": 1, "tasks": ["3.1", "3.2", "3.9"] },
    { "id": 2, "tasks": ["3.3", "3.4"] },
    { "id": 3, "tasks": ["3.5", "3.6", "3.10", "3.11", "3.12"] },
    { "id": 4, "tasks": ["3.7", "3.13", "3.14"] },
    { "id": 5, "tasks": ["3.8", "3.15", "3.16"] },
    { "id": 6, "tasks": ["5.1", "5.2", "5.3", "5.4", "5.5", "5.6"] },
    { "id": 7, "tasks": ["6.1"] }
  ]
}
```

## Gate check

- Calendar day and master-plan step: 21 Nov 2026; the calendar entry for that day is the aftercare and i18n-toggle spec refine, so ui-calm-polish R9 is an owner-approved exception like D137 and D138
- T-IDs: T-202, T-203, T-204 (named in requirements.md); others unknown
- Decisions checked (latest D in docs/DECISIONS.md and scope lock D102): D138 added by owner approval; R9 needs a new D-number (task 5.6); D100 to D109 entries not read this session
- Kiroween requirement and criterion helped: Costume-grade UI and usability of the Frankenstein entry (design quality and spec-driven use of Kiro)
- Hybrid AI track link: none
- Master cut order: unknown (not read); this is polish work, so the owner confirms it is not ahead of a higher-priority item
- Files touched: `.kiro/specs/ui-calm-polish/requirements.md`, `.kiro/specs/ui-calm-polish/design.md`, `.kiro/specs/ui-calm-polish/tasks.md`
- Sources read this session: the planning list (Locked calendar only), the three ui-calm-polish spec files, `apps/web/src/ritual/ritual-app.tsx`, `use-session.ts`, `step-screen.tsx` (lines 55 to 120), `apps/web/src/hero-app.tsx`, `apps/web/src/a11y/use-screen-focus.ts`, `packages/packs/in.json` (search only), `session.ts`, `app.tsx` and `apps/web/src/judge` (search only), and search results over `e2e` and `apps/web/src` tests

> Note (21 Nov 2026, PR #61 CI, 11 e2e failures, 4 causes): (1) `step-screen.tsx` progress line now shows the step on screen after Back (R9.1). (2) `ritual.spec.ts` no longer expects "1930" in the script (R5 removed it on purpose). (3) `ritual.spec.ts` and `no-dead-ends.spec.ts` target visible text and the Gate heading, not the visually-hidden announcer. (4) `inclusive.spec.ts` R4.1 scrolls to the bottom and waits before measuring at A++. Written, not run: `npm run format`, the unit tests and e2e are not yet run (shell sandbox failed to start). The owner runs them.

> Note (21 Nov 2026, local e2e, 4 failures in `e2e/no-dead-ends.spec.ts`, chromium-mobile): (1) the dot glyph was a text node, so the current dot read "…you are here●"; `step-stepper.tsx` now draws it with `::before` in `app.css` (R9.2, R9.18). (2) "Done, next step" is the real button name (`ritual.step.done`); step 1 after Phone_Back is a reopened step and shows Continue, so the test at line ~392 now expects Continue (R9.3, R9.10). (3) test (b) at 360 px and A++: dots were 47 px wide because the 0.25rem gaps took the width; `.step-stepper` gap is now 0 (R9.2, R9.18). Written, not run: format and e2e are for the owner.

> Note (21 Nov 2026, PR #61 CI on Linux, 2 e2e fail that pass on Windows): (A) inclusive R4.1 "call script" at A++: `use-bar-height.ts` cleanup now measures another `.helpline` still on the page instead of removing `--helpline-height` (R4.1); `readBarFacts` messages now carry innerHeight, scrollY, scrollHeight, barTop, barHeight, main padding-bottom, the property value, data-input-focus and the last control's first 80 characters. (B) no-dead-ends (g) axe colour-contrast: `expectNoAxeViolations` now prints each node's target and failureSummary; the contrast fix waits for that log. Root cause of A is not proven: the 135 px padding is about a compact bar plus the 1rem, so a stale measurement is the lead, not a fact. Written, not run: the owner runs the unit tests and e2e.
