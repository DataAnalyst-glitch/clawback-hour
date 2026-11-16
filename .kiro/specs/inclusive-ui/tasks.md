# Implementation Plan: Inclusive UI

Status (16 Nov 2026): Phases A to C written. Nothing run. Every tick below means "written, awaiting owner run" only.
Build notes: the tests were written first by web-weaver, the code by pumpkin-smith (sub-agents). The shared
`fake-speech-engine.ts` was not written (permission rule); each speech test holds its own fake. Notice keeps
`role="status"` (hero-path R6.6 test). New ui-kit components are reached by subpath exports, not `index.ts`
(`index.test.ts` pins four exports). Two extra keys were added: `ritual.finale.done`, `read.step.title`.
Order: tests first (web-weaver), then code (pumpkin-smith), per wave. Agents never run commands; the owner runs
`npm run format && npm run check` after each wave. Test titles start with `inclusive-ui R<x.y>:`.
Edge values for property tests (D105): negative zero, NaN, Infinity, empty string, `__proto__`, `constructor`,
very long strings, unicode and emoji, empty and nested arrays. Never lower `numRuns`; no fixed seed.

## Wave 1: tokens (R5)

- [x] 1.1 Tokens as CSS custom properties. Verify: `tokens.css` has all tokens of design 2.1 to 2.4; `app.css` imports it
  and has no raw hex values; `apps/web` look unchanged. (R5.1, R5.3, R5.4, R5.7)
  - Files: `packages/ui-kit/src/tokens.css`, `apps/web/src/app.css`, `packages/ui-kit/src/index.ts`.
- [x] 1.2 Contrast function and pair list with tests. Verify: every pair in design 2.2 meets its minimum; the forbidden
  pair Mist on Flame is listed and fails. (R5.2, R5.8, P7)
  - Files: `contrast.ts`, `token-pairs.ts`, `contrast.test.ts`, `token-pairs.prop.test.ts`.
  - Tests first: the pair list is read from `token-pairs.ts`; a second test parses `tokens.css` and checks every hex
    in it appears in the pair list (so CSS and TS cannot drift).
- [x] 1.3 Text size attribute CSS. Verify: `html[data-text-size='large']` 125%, `largest` 150%, `normal` 100%; tap target
  and helpline layout from design 2.4 and 2.5. (R1.5, R1.9, R5.3)

## Wave 2: preferences and text size control (R1)

- [x] 2.1 `preferences.ts` pure parse and serialise, with property tests (P5). (R1.3)
- [x] 2.2 `use-preferences.ts`: load, save in try/catch, set `data-text-size` in the first render. (R1.3, R1.4)
- [x] 2.3 `TextSizeControl` in ui-kit and placement in `App` next to the language group. Language is saved too. (R1.1, R1.2)
- [x] 2.4 Strings `text.size.*` in en and te. (R7.5)

## Wave 3: read aloud (R2)

- [x] 3.1 Read the existing keys, then `what-to-read.ts` with property test P3 (en and te, every screen id). Add
  missing keys (`read.gate.instruction`, `preview.error.*`, and `ritual.finale.done` only if needed). (R2.2, R2.10)
- [x] 3.2 `pick-voice.ts` with property test P4. (R2.5, R2.6)
- [x] 3.3 `speech-controller.ts` with a fake engine (test helper `fake-speech-engine.ts`): P1 (never auto-starts), P2
  (stops on change), no-voice, unsupported, English offer. (R2.3, R2.4, R2.6, R2.7)
- [x] 3.4 `speech-adapter.ts` (the only file naming `speechSynthesis`), `use-read-aloud.ts`, `ReadAloudButton`. The button
  is shown on Gate, Check and its results, Preview, ritual start, every step and the finale. (R2.1, R2.9)
- [x] 3.5 `inclusive-hygiene.test.ts` part 1: only the adapter names `speechSynthesis`; no `speak(` call outside an
  `onClick` handler or the controller. (R7.2)

## Wave 4: icons (R2.8)

- [x] 4.1 Ten icon components and `icons.test.tsx` (aria-hidden, no title, no banned name). (R2.8, R5.5)
- [x] 4.2 `Button` `icon` prop; icons on: helpline call, Report online, Read aloud, Stop, Share, Copy, Yes, Check, Back,
  I lost money. Existing button texts do not change. (R2.8)

## Wave 5: Cannot call? Report online and Family message (R4)

- [x] 5.1 `report-online.ts` and `family-message.ts` with tests and property test P6. (R4.2, R4.3, R4.4)
- [x] 5.2 `share-adapter.ts` with tests: share, copy, both fail. (R4.5, R4.6)
- [x] 5.3 `HelpBlock` (ui-kit) and `HelplineBar` changes: report-online link in the bar, family message in `details`.
  Every call action has the link (hygiene test). (R4.1, R4.7, R4.8)
- [x] 5.4 Strings `help.*` in en and te; `lint_copy` on every en string. (R4.8, R1.10)

## Wave 6: screen reader polish and item (g) (R3, R6)

- [x] 6.1 `announcer.tsx` (one live region), `use-screen-focus.ts`, `ScreenHeading`; apply on Gate, Check, Preview,
  ritual start, step and finale. (R3.3, R3.6)
- [x] 6.2 `PreviewError` with the India helpline bar, Back to India, Read aloud; offline fallback link. Read
  `ritual-context.ts` first. (R6.1 to R6.4)
- [x] 6.3 Hygiene part 2: no positive `tabIndex`, no `onClick` on non-button elements in victim screens, no banned
  spooky words, sentence length. Replace any offending code. (R3.1, R3.4, R5.5, R1.10)
- [x] 6.4 Non-colour states: chosen chip shows a check glyph; finale and error already have text. (R3.7)

## Wave 7: e2e (R1, R3, R4, R6)

- [x] 7.1 `e2e/inclusive.spec.ts`: axe on Gate, Check, Stop, None, Preview (GB), ritual start and the first step at
  `normal`, `large` and `largest`. (R1.6)
- [x] 7.2 Keyboard-only walk of the hero path (Tab, Enter, Space only). (R3.4)
- [x] 7.3 Report-online link beside every call action; no horizontal scroll at 360 px with `largest`. (R4.1, R1.9)
- [x] 7.4 Preview error screen shows the 1930 bar. (R6.1)
  - Existing e2e helpers may gain steps; no assertion is removed.

## Wave 8: records (Phase C)

- [x] 8.1 Owner-run list: the existing tests likely to need an owner look (counts of buttons or links in
  `hero-app.test.tsx`, `app.test.ts`, `shell.spec.ts`).
- [x] 8.2 `docs/ACCESSIBILITY.md`: status "Built" only for items with a test; braille text; honest limits.
- [x] 8.3 `docs/RELIABILITY.md` rows for the three UI-state codes.
- [x] 8.4 D116, AFTER_HACKATHON (sign language), TODO rows, journal, KIRO_USAGE, FRICTION_LOG, each with "Model: ...".

## Commands for the owner after each wave

`npm run format && npm run check`. After wave 7 also `npm run e2e` (or the project e2e command in `package.json`).
Report each failing test with its title; the root cause is found on the test side or the source side before any change.
