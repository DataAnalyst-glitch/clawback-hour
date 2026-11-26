# Implementation Plan: Seal Crack

## Overview

Seven vertical slices in one wave, run in task order. Each task is test first: `web-weaver` writes the failing tests (never touches source), then `pumpkin-smith` writes the minimum code to pass (never touches tests). Language: TypeScript, React. Core is untouched. Agents run no commands and no git. The owner runs the commands in each task with `npm.cmd` or `npx.cmd`, and the full gate as `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`. The owner commits and pushes. Scope exception D143 (under D102, D140).

Test names carry `seal-crack R<x.y>`. Property tests use fast-check with edge-value inputs (empty string, `__proto__`, unicode, empty and nested arrays), a fixed examples list, no hard-coded seed, and no lowered `numRuns` (testing.md, factory-line.md). Reuse existing seal test files and extend them (R9.1).

## Tasks

- [x] 1. Broken-state rule and locale strings
  - Tests first (`web-weaver`): extend the `seal-view` test with `isBroken` (true for `E-CHAIN-BROKEN`, `E-EVENT-INVALID`, false for `OK`). Add property test for Property 1 (mark follows `sealView(log).code !== 'OK'`) and Property 7 (every new key exists in `en` and `te`) in the existing locale parity test.
  - Code (`pumpkin-smith`): add `isBroken(view)` to `apps/web/src/case/seal-view.ts`. Add `seal.broken.stamp`, `seal.broken.announce`, `seal.sound.label`, `seal.sound.on`, `seal.sound.off` to `apps/web/locales/en.json` and `te.json`, calm wording, no "safe", no fear language. Telugu needs a native speaker check before demo.
  - Owner runs: `npx.cmd vitest run apps/web/src/case` and the locale parity test file.
  - Kiro features: spec task with requirement IDs; steering `tone.md`, `i18n.md`, `safety.md`; agents `web-weaver`, `pumpkin-smith`; fast-check Properties 1 and 7; MCP `clawback-pack-validator` `lint_copy` on the new strings.
  - _Requirements: seal-crack R1.1, seal-crack R1.3, seal-crack R1.4, seal-crack R8.1, seal-crack R8.2, seal-crack R8.3, seal-crack R9.1_

- [x] 2. Wax-crack audio port
  - Tests first (`web-weaver`): new `wax-crack` test with a fake `AudioContext` passed in as the window argument. Check `canPlay` is false without the API, no constructor call until `playWaxCrack` runs, duration at most 0.6 s, a throw returns `E-AUDIO-FAILED`, a missing API returns `E-AUDIO-UNAVAILABLE`. Add property test for Property 4 (toggle off: zero contexts across any check sequence; toggle on: one play per failed check) and for Property 5 (audio fault never throws out of the port).
  - Code (`pumpkin-smith`): new `apps/web/src/case/wax-crack.ts` with `canPlay` and `playWaxCrack`. Lazy context, noise burst with fast gain decay, context closed after. No audio files, no storage, no clock reads.
  - Owner runs: `npx.cmd vitest run apps/web/src/case/wax-crack`.
  - Kiro features: spec task; steering `reliability-error-handling.md` (error codes, code-only logs), `testing.md`; agents `web-weaver`, `pumpkin-smith`; fast-check Properties 4 and 5.
  - _Requirements: seal-crack R5.3, seal-crack R6.1, seal-crack R6.2, seal-crack R6.3, seal-crack R6.4, seal-crack R6.5, seal-crack R9.2_

- [x] 3. Shared seal mark component and styles
  - Tests first (`web-weaver`): new `seal-mark` render test. Not broken renders no crack, no stamp, empty live region. Broken renders one crack (`aria-hidden`), the stamp text and one `aria-live="polite"` region. Announcement is written once per `checkId`. Property test for Property 3 (N failed checks give N announcements, none for passing checks). Sound toggle is off on load, has a text label and `aria-pressed`, and is hidden when `canPlay` is false. A CSS guard test checks the stamp tilt is a fixed 2 to 8 degrees, the animation is 0.6 s, `prefers-reduced-motion: reduce` sets `animation: none` for stamp and crack, and only one new colour value (`--seal-red`) is added. A contrast test checks `--seal-red` text on the panel colour is at least 4.5:1. A test checks the sound toggle writes nothing to storage.
  - Code (`pumpkin-smith`): new `apps/web/src/case/seal-mark.tsx` (`SealMark`, sound state passed in, in memory only). Add `.seal-crack`, `.seal-broken-stamp`, `@keyframes seal-stamp` and the reduced-motion rule to `apps/web/src/case/paper.css`. Add `--seal-red` (light in `:root`, night in `[data-theme='night']`) to `packages/ui-kit/src/tokens.css`, and the seal-red-on-panel pair (`seal` role in `Palette`) to `packages/ui-kit/src/token-pairs.ts` (decision c4, owner, Nov 2026).
  - Owner runs: `npx.cmd vitest run apps/web/src/case/seal-mark` and the CSS guard test file.
  - Kiro features: spec task; steering `design-system.md`, `safety.md` (calm screens), `i18n.md`; agents `web-weaver`, `pumpkin-smith`; fast-check Property 3.
  - _Requirements: seal-crack R2.1, seal-crack R2.2, seal-crack R2.3, seal-crack R3.1, seal-crack R3.2, seal-crack R4.1, seal-crack R4.2, seal-crack R4.3, seal-crack R2.4, seal-crack R4.3, seal-crack R5.1, seal-crack R5.2, seal-crack R5.4, seal-crack R1.5_

- [x] 4. Seal screen shows the broken mark
  - Tests first (`web-weaver`): extend the Seal_Screen test. A failed check shows crack and stamp. A passing check shows neither. The mark holds no event contents. With sound on and a broken check, one play. With sound off, no audio context. A throwing audio port leaves the mark visible.
  - Code (`pumpkin-smith`): wire `SealMark` into `apps/web/src/case/seal-screen.tsx` using `isBroken(sealView(...))`, a `useState(false)` sound flag and a `checkId` counter that increases on each check.
  - Owner runs: `npx.cmd vitest run apps/web/src/case/seal-screen`.
  - Kiro features: spec task; steering `safety.md`, `reliability-error-handling.md`; agents `web-weaver`, `pumpkin-smith`; fast-check Property 1 on the screen.
  - _Requirements: seal-crack R1.1, seal-crack R1.3, seal-crack R1.4, seal-crack R6.1, seal-crack R6.5, seal-crack R9.1_

- [x] 5. Judge seal shows the broken mark
  - Tests first (`web-weaver`): extend the Judge_Seal test. A tampered copy that fails shows the mark. The unchanged original shows none. Property test for Property 2 (any non-empty sample log with one event changed shows the mark). Sound on gives one play per tamper run, sound off gives none.
  - Code (`pumpkin-smith`): wire `SealMark` into `apps/web/src/judge/judge-seal.tsx` using `kind === 'done' && !copyPasses`, with its own in-memory sound flag and `checkId`.
  - Owner runs: `npx.cmd vitest run apps/web/src/judge`.
  - Kiro features: spec task; steering `legal-safety.md` (fictional data only), `testing.md`; agents `web-weaver`, `pumpkin-smith`; fast-check Property 2.
  - _Requirements: seal-crack R1.2, seal-crack R1.3, seal-crack R6.2, seal-crack R9.1_

- [x] 6. Display controls on the start screen only
  - Tests first (`web-weaver`): property test for Property 6 (controls render if and only if the screen is `gate` and the path is not `/judge`). Update the old tests in the `app` test, `e2e/inclusive.spec.ts` and `e2e/shell.spec.ts` to use the controls on the Start_Screen and to assert absence on other screens including `/judge`. A saved choice still applies on every screen, and Home stays on every screen. No assertion weakened.
  - Code (`pumpkin-smith`): in `apps/web/src/app.tsx`, render `TextSizeControl` and the `.lang` group only when `screenId === 'gate'` and the path is not `/judge`. `preferences.ts` is read only.
  - Owner runs: `npx.cmd vitest run apps/web/src/app`, then `npx.cmd playwright test e2e/inclusive.spec.ts e2e/shell.spec.ts`.
  - Kiro features: spec task; steering `design-system.md`, `i18n.md` (language state stays separate from ritual state), `no-spec-gaming.md`; agents `web-weaver`, `pumpkin-smith`; fast-check Property 6.
  - _Requirements: seal-crack R7.1, seal-crack R7.2, seal-crack R7.3, seal-crack R7.4, seal-crack R9.4_

- [x] 7. End-to-end, accessibility, records and final check
  - Tests first (`web-weaver`): one Playwright test that tampers with a case, runs the check and sees the Broken_Stamp. axe-core runs on Seal_Screen and Judge_Seal in normal and broken states with zero violations. Add one reduced-motion e2e check.
  - Code (`pumpkin-smith`): fix only source defects the new tests expose. Add `E-AUDIO-UNAVAILABLE` and `E-AUDIO-FAILED` rows to `docs/RELIABILITY.md`, each pointing to its covering test.
  - Owner runs: `npx.cmd playwright test` for the new e2e and axe tests, then `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`. Then review by `night-watch` and `count-architect` in fresh contexts, then `grim-judge`, plus the `safety-review` skill. The owner commits and pushes.
  - Kiro features: spec task; steering `testing.md`, `reliability-error-handling.md`, `factory-line.md`; agents `web-weaver`, `pumpkin-smith`, `night-watch`, `count-architect`, `grim-judge`; Playwright and axe-core. Nothing is called passing until the owner has run it and pasted the output.
  - _Requirements: seal-crack R4.4, seal-crack R3.1, seal-crack R3.2, seal-crack R6.5, seal-crack R9.3, seal-crack R9.5_

## Notes

- All seven tasks are in one wave. Run them in task number order. Tasks 1 to 3 write different files from tasks 4 to 6, so no file is written by two tasks except the shared test files, which are extended in task order.
- Test sub-steps are required, not optional, because testing.md makes tests first mandatory.
- Agents never run commands or git. The owner runs every command above.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2", "3", "4", "5", "6", "7"] }
  ]
}
```
