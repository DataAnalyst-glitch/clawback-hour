# Design Document

## Overview

Seal crack makes a failed seal check visible with one Crack_Line and a red Broken_Stamp, adds an optional Web Audio wax-crack sound (off by default), and moves the text size and language controls to the Start_Screen only. It adds no fact, pack data or AI use. Scope exception D143 (under D102, D140). Language: TypeScript, React. Core is untouched.

Dated note (26 Nov 2026, Lighthouse CLS fix, owner approved): the controls show from the first paint on the start screen; a returning person may see them for one render before the resume screen. An empty screen id (not yet reported) counts as the start screen, so `showDisplayControls` returns true for `''` and `gate` on any path except `/judge`.

## Architecture

- `case/seal-view.ts` stays the single source of "failed". Add one pure helper `isBroken(view: SealView): boolean` (`code !== 'OK'`). Judge_Seal uses the same rule on `SampleTamper` (`kind === 'done' && !copyPasses`).
- New shared component `case/seal-mark.tsx` (not a new feature file in core): renders the Crack_Line (inline SVG, `aria-hidden`), the Broken_Stamp, and the Seal_Announcer. Used by `seal-screen.tsx` and `judge/judge-seal.tsx`, so the mark appears on those two screens only (R1.5).
- New `case/wax-crack.ts`: Web Audio port. `canPlay(win)` checks `AudioContext` exists. `playWaxCrack(win)` creates the context lazily, plays a noise burst with a fast gain decay of 0.5 s or less, then closes the context. It returns an error code or `null`.
- Sound state is `useState(false)` in each screen, never in preferences or storage (R5.2). The toggle renders only when `canPlay` is true (R6.4).
- `app.tsx`: render `TextSizeControl` and the `.lang` group only when `screenId === 'gate'` (the Start_Screen, from `useScreenId`) and not on `/judge`. Saved choices still apply everywhere through `usePreferences` (R7.3). The Home control is untouched (R7.4).

## Components and Interfaces

```ts
// seal-view.ts
export function isBroken(view: SealView): boolean;

// wax-crack.ts
export type WaxCrackCode = 'E-AUDIO-UNAVAILABLE' | 'E-AUDIO-FAILED';
export function canPlay(win: WindowWithAudio): boolean;
// WindowWithAudio = Window & { AudioContext?: typeof AudioContext }
export function playWaxCrack(win: WindowWithAudio): WaxCrackCode | null;

// seal-mark.tsx
export function SealMark(props: { t: Translate; broken: boolean; checkId: number;
  soundOn: boolean; onSound: (on: boolean) => void }): JSX.Element;
```

Behaviour of `SealMark`:
- Not broken: renders nothing for crack and stamp; the live region stays empty.
- Broken: renders Crack_Line and Broken_Stamp. A `useEffect` keyed on `checkId` (incremented on each check or tamper run) writes "Seal broken" into one `aria-live="polite"` region once per check, and calls `playWaxCrack` once when `soundOn` (R4.2, R6.1, R6.2).
- A returned error code is logged as the code only; the visuals are unaffected (R6.5).
- Sound toggle: `<button aria-pressed>` with a text label and on/off text.

## Data Models

No stored data. `SealView` is unchanged. Sound on/off and `checkId` (a counter) are in-memory component state only. `SampleTamper` is unchanged.

## CSS (`case/paper.css`)

- `.seal-crack`: thin line across the seal, using existing tokens.
- `.seal-broken-stamp`: uses `var(--seal-red)` only (decision c4, owner, Nov 2026). The value is defined in `packages/ui-kit/src/tokens.css` for both themes, not in `paper.css`. The light value is dark enough for 4.5:1 on the panel colour, and the pair is listed in `token-pairs.ts`. `text-transform: uppercase` shows the stamp text in capitals. `transform: rotate(-4deg)` (fixed, within 2 to 8), animation `seal-stamp 0.6s ease-out both` (scale 1.3 to 1, fade in).
- `@media (prefers-reduced-motion: reduce)`: `animation: none` for the stamp and the crack, so both sit in their final position (R3).

## Strings (`locales/en.json`, `te.json`)

Added together in the same change, calm wording, no "safe": `seal.broken.stamp` ("Broken", shown in capitals by CSS `text-transform` on `.seal-broken-stamp`, so the screen reads BROKEN), `seal.broken.announce` ("Seal broken"), `seal.sound.label`, `seal.sound.on`, `seal.sound.off`. Judge_Seal reuses the same keys. The Telugu strings need a native speaker check before demo (i18n rule 8).

## Error Handling

| Case | Result |
| --- | --- |
| No `AudioContext` | Toggle hidden; crack and stamp still show |
| Audio call throws | Code `E-AUDIO-FAILED` logged only; visuals stay |
| Storage | Not used for sound; nothing to fail |

Add both codes to `docs/RELIABILITY.md`.

## Testing Strategy

Test first, then code. Run with `npm.cmd` and `npx.cmd` only; no git. Owner runs `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`.

- Extend the existing seal tests (`seal-view`, Seal_Screen, Judge_Seal) with the broken state. Test names carry `seal-crack R<x.y>`.
- Sound unit test with a fake `AudioContext`: with the toggle off, the constructor is never called; once on, one play per check; missing API hides the toggle; a throw gives `E-AUDIO-FAILED` and the stamp stays. Time and the window are passed in.
- Fix old tests that expect the controls on other screens (in `app`, `inclusive.spec.ts`, `shell.spec.ts`): move the interaction to the Start_Screen, and assert absence elsewhere including `/judge`. No assertion weakened.
- One e2e test: tamper with a case, run the check, see the Broken_Stamp.
- axe-core on Seal_Screen and Judge_Seal, normal and broken.

## Correctness Properties

*A property is a behaviour that should hold across all valid executions.*

### Property 1: Mark follows the check result

For any case log, the Crack_Line and Broken_Stamp are shown if and only if `sealView(log).code !== 'OK'`, and the rendered mark contains no event contents.

**Validates: Requirements 1.1, 1.3, 1.4**

### Property 2: Tampered copy breaks the Judge seal

For any non-empty sample log with any one event changed, the Judge_Seal shows the mark, and the unchanged original shows none.

**Validates: Requirements 1.2, 1.3**

### Property 3: One announcement per check

For any sequence of N checks that each fail, the Seal_Announcer text is written exactly N times, and never for a passing check.

**Validates: Requirements 4.1, 4.2**

### Property 4: Silent until enabled

For any sequence of checks while the toggle is off, no audio context is created and no sound plays. For any sequence with the toggle on, each failed check plays exactly once.

**Validates: Requirements 5.3, 6.1, 6.2**

### Property 5: Audio failure never hides the mark

For any audio fault (missing API or a throw), the mark still shows when broken, and only an error code is logged.

**Validates: Requirements 6.4, 6.5**

### Property 6: Controls only on the start screen

For any screen id and path, the Display_Controls render if and only if the screen is the Start_Screen and the path is not `/judge`.

**Validates: Requirements 7.1, 7.2**

### Property 7: Locale parity

For all new keys, `en` and `te` both exist.

**Validates: Requirements 8.1, 8.3**
