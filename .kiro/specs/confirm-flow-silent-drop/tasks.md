# Implementation Plan

Status (27 Nov 2026): shipped; the notes below date from when each task was written; e2e/confirm-flow.spec.ts covers it.

## Overview

Status: written, not built. Nothing below has run. Kiro runs no tests and no git. The owner runs every check. Requirement IDs are in `bugfix.md`, Introduction.

## Tasks

- [x] 1. Journey e2e test, written first and failing before the fix (red). Agent: web-weaver. (Written; owner's red run on 19 Nov 2026: 5 failed, R1.1 R3.1 R4.1 R5.1 R6.1.)
  - Write the test in the e2e folder as one journey, with a mobile viewport. Use fake data only.
  - Type values in step 2 without tapping "This is correct". Check they reach the 1930 call script and the Complaint Packet (R1.1).
  - Check that an AI-suggested value shows "Suggested. Please check it." and does not reach the script until the person taps "This is correct" (R2.1).
  - Leave two values unconfirmed and press "Done, next step" on step 3. Check the one line shows the count "2" and both buttons, "Confirm all" and "Go on without them". Check each button works (R3.1). Check that "Go on without them" leaves those values "To fill" in the packet and out of the script (R4.1).
  - On step 3, edit 45000 to 4500. Check the script and the packet show 4500. Check step 3 shows ₹4,500 next to the field (R5.1, R6.1).
  - Test names carry the requirement ID, for example `confirm-flow-silent-drop R5.1: editing on step 3 confirms the value and reaches the script and packet`.
  - Add the edge-value inputs from `.kiro/steering/factory-line.md` where a property test is used. The journey is an example test, so the rule applies to any generated input only.
  - Expected result before the fix: R1.1, R3.1 and R4.1 fail. R2.1, R5.1 and R6.1 may fail too. The builder must not change this test.

- [x] 2. The fix. Agent: pumpkin-smith (a different agent from web-weaver). Minimum code to make task 1 pass. (Built 19 Nov 2026; owner run pending. Built as: new `enterField` command in `session.ts`; field groups, step 3 rupee text in `details-body.tsx`; hold with count line, "Confirm all" and "Go on without them" in `step-screen.tsx`; keys `ritual.confirm.pending.one`, `ritual.confirm.pending.many`, `ritual.confirm.all`, `ritual.confirm.goOn` in `en.json` and `te.json`, Telugu drafts. These key names differ from the `ritual.unconfirmed.*` names listed below; the tests set the copy, not the names. Field groups use `title`, not `aria-labelledby`, so `getByLabel` stays unique.)
  - Never edit a test file. If a test looks wrong, stop and report it, as `.kiro/steering/no-spec-gaming.md` says.
  - Typed value: `editField` in `apps/web/src/ritual/details.ts` stores a typed value as confirmed. Run the same checks as `confirmField` in `confirm-field.ts` (reference format, length, masking, amount range). A failed check sets the inline E-VALIDATION hint and does not confirm (R1.1, 3.3).
  - Suggested value: keep the "This is correct" tap for values from `proposeFields` (R2.1, 3.1).
  - Step 3 warning: when "Done, next step" is pressed with unconfirmed values, show the warning and hold the step until a button is tapped (R3.1). The screen that renders the Done button is not identified yet. `ritual.step.done` is in `apps/web/locales/en.json`, but `step-content.ts` does not hold it. The builder finds the file with a search.
  - "Go on without them": the packet keeps "To fill" for those values (`packet-rows.ts` already does this) and the script omits them (`teleprompter.ts` already does this) (R4.1).
  - Step 3: every value stays visible and editable. Edited values are stored as typed, confirmed values (R5.1).
  - Amount display on step 3: a formatted text beside the input with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })`. The input keeps the raw digits. The packet copy button copies the raw digits (R6.1).
  - Copy, in the same change, in `apps/web/locales/en.json` and `apps/web/locales/te.json` (ICU keys, `ritual.<element>.<purpose>` per `.kiro/steering/i18n.md`):
    - `ritual.unconfirmed.line`: en `{count, plural, one {# value is not confirmed yet. Confirm it, or go on without it.} other {# values are not confirmed yet. Confirm them, or go on without them.}}`; te `{count, plural, other {# విలువలు ఇంకా నిర్ధారించలేదు. వాటిని నిర్ధారించండి, లేదా లేకుండానే కొనసాగండి.}}`
    - `ritual.unconfirmed.confirmAll`: en "Confirm all"; te "అన్నీ నిర్ధారించండి"
    - `ritual.unconfirmed.goOn`: en "Go on without them"; te "లేకుండానే కొనసాగండి"
    - The Telugu strings are drafts. A native speaker approves them before the demo (`.kiro/steering/i18n.md`, rule 8).
  - Keep the copy calm and in the second person, as `.kiro/steering/tone.md` says.

  - [x] 2.1 Typecheck fix: model-based session test has no enterField case. Agent: web-weaver (test file only). (Built. Owner run: model test 2 of 2 passed, typecheck clean.)
    - `npm run typecheck` fails at `apps/web/src/ritual/session.model.prop.test.ts` line 124. The function `applyToModel(model, command)` has a `switch (command.type)` with no case for the new `enterField` command, so the switch is not exhaustive.
    - `apps/web/src/ritual/session.ts` (lines ~283-292) handles `enterField` as: run `editField` (key must be a detail key, value masked and cut), then, if no error, run `confirmField` with the kept value. If confirm fails, the result is the edited session (status 'edited', no error shown, no fact saved). If the edit itself fails (bad key), return that error.
    - Mirror this in `applyToModel`: for a bad key return false (like `editField`). Otherwise apply the `editField` model (set `{ value: mapped, status: 'edited' }` using the `EDITS` table), then call `confirmInModel(model, key, mappedValue)` and, whatever it returns, return true (a failed confirm is not an error for `enterField`). Keep facts and event counts in step with `confirmInModel`.
    - Add `enterField` to `commandArb`, with the same weight as `editField` (4), over the same pools: `fc.constantFrom(...DETAIL_KEYS, ...BAD_KEYS)` for the key and `fc.constantFrom(...EDITS.map((e) => e[0]))` for the value.
    - Requirement IDs: `confirm-flow-silent-drop R1.1` (a typed value is confirmed) and `golden-hour-ritual R1.2 R1.3 R6.1 R6.2 R6.3` (the existing test name).
    - Never weaken an assertion, never lower `numRuns`, never touch non-test source. Include a pinned example test if a counterexample appears.
    - Expected result: `npm.cmd run typecheck` passes and the model test passes.
    - Verify: the owner runs `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check` and `npx.cmd vitest run apps/web/src/ritual/session.model.prop.test.ts`.
    - _Requirements: confirm-flow-silent-drop R1.1; golden-hour-ritual R1.2, R1.3, R6.1, R6.2, R6.3_

- [x] 3. Update old e2e tests to the D132 behaviour. Agent: web-weaver (test files only). (Written 20 Nov 2026. Ticked 2 Dec 2026: CI run 46165256364 on PR #74 passed 174 e2e tests, per `docs/HYBRID_AI.md` live evidence and the README numbers table; owner report.)
  - CI failed 10 old e2e tests because they tap "This is correct" on typed values. Per D132 a typed value is confirmed on entry (R1.1), so that tap no longer exists for typed values. The tap stays only for suggested values and for a typed value that failed its check.
  - `e2e/hero-path.spec.ts`, `reachFinale`: the loop of three "This is correct" taps is removed. The page now checks that "Confirmed" shows 3 times, so the removed step still has a check.
  - `e2e/ritual.spec.ts`, test "every step shows once, in order, to the finale": the same loop is removed. The existing `Confirmed` count of 3 stays.
  - `e2e/ritual.spec.ts`, test "golden-hour-ritual R3.2 R3.3": the tap on the failed reference stays. The "not confirmed" check is now scoped to the reference field group, because the typed "How you paid" value is confirmed on entry and made the page-wide count wrong.
  - No assertion is weakened or deleted. No source file is touched.
  - Expected result: the 10 listed e2e tests pass. Nothing has run.
  - Verify: the owner runs `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check:ci`.
  - _Requirements: confirm-flow-silent-drop R1.1, R2.1; golden-hour-ritual R3.2, R3.3_

- [x] 4. Blank the Firebase build variables in the e2e web server. Agent: web-weaver was asked but is blocked from non-test files, so the parent chat applied the edit. (Written 20 Nov 2026. Ticked 2 Dec 2026: `playwright.config.ts` `webServer.env` sets the six `VITE_FIREBASE_*` and `VITE_APPCHECK_*` names to `""`, read in this pass; CI run 46165256364 passed 174 e2e tests.)
  - Found by the blast-radius check: `apps/web/.env.local` holds `VITE_FIREBASE_*`, and the e2e `webServer` build inlines them. Locally, 2 tests in `e2e/ritual-failure.spec.ts` therefore ran with the AI configured. CI has no such file.
  - In `playwright.config.ts`, `webServer.env` sets every `VITE_FIREBASE_*` and `VITE_APPCHECK_*` name from `.env.example` to `""`. `firebase-config.ts` treats an empty value as not configured, and process env wins over `.env.local` in Vite.
  - Unit tests already inject their own env, so none of them change.
  - Never read or print `.env.local`. No test is weakened.
  - Expected result: the 2 tests pass locally with `.env.local` present, and CI is unchanged.
  - Verify: the owner runs the e2e script, then `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check:ci`.
  - _Requirements: golden-hour-ritual R6.2 (failure paths); no new requirement_

- [ ] 5. Deferred after the hackathon: `apps/web/src/ritual/session.enter-field.test.ts` is not in the repo (checked 2 Dec 2026), so the pinned example is missing, and the open owner question on `OTP ••••` is unanswered. Model fix and pinned regression for the CI counterexample (seed 5253034). Agent: web-weaver (test files only); the parent chat added this entry because web-weaver cannot write under `.kiro/**`. (Written 20 Nov 2026, awaiting owner run.)
  - CI failed `apps/web/src/ritual/session.model.prop.test.ts`. Counterexample: open, then enterField incidentTime "OTP 481516". The model expected 1 event and the code gave 2.
  - Diagnosis: the model was wrong. `enterField` masks the typed text first (`editField`, `maskSensitive`). The check in `confirm-field.ts` then sees `OTP ••••`, which masking does not change. golden-hour-ritual C21 (owner D-4) refuses a value only when it is card-like or masking would change it. The model's extra rule "a value holding the mask token is never confirmed" is in no spec. The raw digits are never stored.
  - Change: `isSensitiveForEnter` in the model drops the mask-token clause. New `apps/web/src/ritual/session.enter-field.test.ts` pins the counterexample as an example test and checks that `481516` is in neither the log nor the view.
  - No assertion is weakened, `numRuns` is unchanged, no seed is hard-coded, and no source file is touched.
  - Open question for the owner: should a masked placeholder such as `OTP ••••` be confirmable as an incident time? If not, that is a new requirement plus a source change (pumpkin-smith), written test-first.
  - Expected result: the model test and the new example test pass.
  - Verify: the owner runs `npx.cmd vitest run apps/web/src/ritual/session.model.prop.test.ts apps/web/src/ritual/session.enter-field.test.ts`, then `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`.
  - Kiro features used: spec task with requirement IDs; steering testing.md, no-spec-gaming.md, safety.md, factory-line.md; fast-check model-based property test with a pinned example; custom agent web-weaver.
  - _Requirements: confirm-flow-silent-drop R1.1; golden-hour-ritual R2.4, R3.2, R3.4, R6.4 (C21)_

## Task Dependency Graph

- Task 1 (red test) comes first.
- Task 2 (fix) depends on task 1. It starts only after task 1 fails for the stated reason.
- Task 2.1 (typecheck fix in the model test) depends on task 2.

```json
{
  "waves": [
    { "wave": 1, "tasks": ["1"] },
    { "wave": 2, "tasks": ["2"], "dependsOn": ["1"] },
    { "wave": 3, "tasks": ["2.1"], "dependsOn": ["2"] },
    { "wave": 4, "tasks": ["3"], "dependsOn": ["2"] },
    { "wave": 5, "tasks": ["4"] },
    { "wave": 6, "tasks": ["5"], "dependsOn": ["2.1"] }
  ]
}
```

## Notes

### Commands the owner runs (agents cannot run commands)

Use `npm.cmd` and `npx.cmd` on Windows. Set the sandbox variable first.

1. After task 1, the owner runs the journey test and confirms it fails for the reason in task 1 (red).
2. After task 2, the owner runs `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`.
3. The owner runs the e2e script from the root `package.json`, with the name taken from that file. Kiro did not read `package.json` in this session.
4. If the repo-wide guard tests change (`catalogs.test.ts`, `screens-hygiene.test.ts`), the owner includes them in the targeted run, as `docs/FRICTION_LOG.md` F-053 requires.
5. After task 2.1, the owner runs `npx.cmd vitest run apps/web/src/ritual/session.model.prop.test.ts`, then `npm.cmd run typecheck`, then `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`.
