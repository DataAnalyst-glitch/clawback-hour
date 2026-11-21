# Design Document

## Overview

ui-calm-polish changes nine things on the victim screens of `apps/web`: a calm blue light theme, one fewer ritual step, a "Start a new case" action, a helpline bar that leaves room for content, a shorter 1930 script, a clear UTR format message, a compact text-size control, correct input attributes, and smooth navigation with no dead ends (Component 9, added 21 Nov 2026).

The design keeps the existing architecture. `packages/core` is not touched. All new logic is small pure functions in `apps/web/src/ritual/` and `apps/web/src/`, so fast-check properties can run on them with no I/O. No new dependency is added. No file outside the ones listed in "File map" is changed.

Four decisions the requirements left open, settled here:

| Question | Decision | Section |
| --- | --- | --- |
| (a) Which `inputmode` per field | `amount` is `numeric`; `reference` is `numeric` only when its pack format is digit-only; every other field is `text` | Component 8 |
| (b) Where the UTR check lives | Existing `validateRef` plus the pack `refFormats`, called from one new pure function `referenceHint` in `apps/web/src/ritual/field-input.ts` | Component 6 |
| (c) Light and dark theme | Light values in `:root`; the existing dark values move to a `[data-theme='night']` block in the same file; `App` sets that attribute on `html` for `/judge` | Component 1 |
| (d) Helpline bar height | A `ResizeObserver` writes one CSS custom property; `main` padding reads it; one `data-input-focus` attribute on `html` shrinks the bar | Component 4 |

Open points the owner must answer are in "Open points" at the end.

## Architecture

```mermaid
flowchart TD
  tokens["ui-kit tokens.css<br/>:root = light<br/>[data-theme='night'] = dark"] --> css["app.css (tokens only)"]
  app["app.tsx<br/>sets data-theme, data-input-focus"] --> tokens
  hero["hero-app.tsx<br/>handleNewCase"] --> useSession["use-session.ts<br/>startNew + clearCase"]
  useSession --> store["case-store.ts<br/>clearCase(storage)"]
  hero --> ritual["ritual-app.tsx<br/>finale button"]
  hero --> card["case-card-screen.tsx<br/>card button"]
  ritual --> ncc["new-case-control.tsx"]
  card --> ncc
  step["step-screen.tsx"] --> details["details-body.tsx<br/>one merged screen"]
  details --> fi["field-input.ts<br/>referenceHint, inputModeOf"]
  fi --> core["@clawback/core validateRef"]
  bar["helpline-bar.tsx"] --> hb["use-bar-height.ts<br/>bar-height.ts"]
  tele["teleprompter.ts"] --> body["teleprompter-body.tsx"]
```

Data flow for the merged step: the person types, `details-body.tsx` sends `enterField`, the reducer in `session.ts` edits and confirms the value when it passes (D132, unchanged). The inline UTR message is derived from the current value on every render, so it needs no state and disappears by itself when the value becomes valid.

## Components and Interfaces

### Component 1: Light theme and the /judge night theme (R1)

**Mechanism.** CSS custom properties inherit. `tokens.css` holds two blocks:

```css
:root { /* light: the default for every victim screen */ }
[data-theme='night'] { /* the current dark values, unchanged */ }
```

The night block comes after `:root`, because both selectors match `html` with equal specificity and the later one wins. `app.css` keeps using the existing `--color-*` names and needs no colour edits. The names are roles, not hues: `ink` is the page background, `panel` the card and input background, `moon` the text colour, `flame` the accent, `mist` the quiet text and border, `calm` the confirmed text, `ember` the notice border. In the light block, `ink` is a light colour and `moon` a dark one. Every existing pair (for example "Ink text on a Flame button") therefore keeps its meaning.

**Palette.** The values below are hand-computed estimates. `contrast.ts` and the tests in Property 1 are the authority, and the builder adjusts a hex value if a pair fails.

| Token | Light | Night (unchanged) | Role | Est. light ratios |
| --- | --- | --- | --- | --- |
| `--color-ink` | `#F3F8FD` | `#0E1021` | Page background, text on a Flame button | |
| `--color-panel` | `#FFFFFF` | `#1A1D36` | Input and card background | |
| `--color-moon` | `#14283C` | `#E8E6F2` | Body text, focus ring | 14 on Ink, 15 on Panel |
| `--color-flame` | `#1A5A9E` | `#F2B84B` | Accent, links, primary button | 6.5 on Ink, 7.0 on Panel |
| `--color-ember` | `#B4531A` | `#E07A3F` | Notice border (needs 3) | 4.7 on Ink |
| `--color-mist` | `#4A5D70` | `#8C90B3` | Hint text, input border | 6.3 on Ink, 6.8 on Panel |
| `--color-calm` | `#1E6B3A` | `#6FCF97` | Confirmed text | 6.1 on Ink, 6.5 on Panel |

`html[data-theme]` also sets `color-scheme`: `app.css` changes `html { color-scheme: dark; }` to `light`, and adds `[data-theme='night'] { color-scheme: dark; }`.

**Selecting the theme.** A pure function `themeFor(pathname: string): 'light' | 'night'` in `apps/web/src/theme.ts` returns `'night'` when `isJudgePath(pathname)` is true. `App` runs a `useLayoutEffect` that sets `data-theme` on `document.documentElement` (through `setAttribute`, no style write) and removes it on cleanup. `useLayoutEffect` runs before paint on mount, so the board does not flash light once the script has run. Before the script loads, `/judge` shows the light background, because the CSP forbids an inline script that could set the attribute earlier.

**Token pairs.** `token-pairs.ts` is restructured so both themes share one list of roles:

```ts
export interface Palette { ink: string; panel: string; moon: string; flame: string; ember: string; mist: string; calm: string }
export const NIGHT_PALETTE: Palette;   // today's constants
export const LIGHT_PALETTE: Palette;
export function pairsFor(palette: Palette): readonly TokenPair[];       // the 15 pairs, by role
export function forbiddenFor(palette: Palette): readonly TokenPair[];   // Mist on Flame
export const TOKEN_PAIRS = pairsFor(NIGHT_PALETTE);                      // unchanged export and values
export const FORBIDDEN_PAIRS = forbiddenFor(NIGHT_PALETTE);              // unchanged export and values
export const LIGHT_TOKEN_PAIRS = pairsFor(LIGHT_PALETTE);
export const LIGHT_FORBIDDEN_PAIRS = forbiddenFor(LIGHT_PALETTE);
```

Existing exports keep their values, so existing consumers and tests stay valid.

**Raw colour values outside `tokens.css`.** Two build constants repeat the page background: `meta name="theme-color"` in `apps/web/index.html` and `INK` in `apps/web/vite.config.ts` (manifest `theme_color` and `background_color`). Both change to the light `ink` value. A guard test checks that they equal `LIGHT_PALETTE.ink` and the `:root` block in `tokens.css`, so they cannot drift. The PNG icons keep their dark art (no regeneration, no new asset).

### Component 2: Merged details screen (R2)

**Pack change.** In `packages/packs/in.json`, the step `confirm` is removed and `call-1930` gets `"requires": ["evidence"]`. The IN order becomes `tell`, `evidence`, `call-1930`, `save-ack`, `bank-block`, `portal-complaint` (6 steps; `portal-complaint` stays optional). The app still reads only the order and `requires` from the pack. `us.json` and `gb.json` are not changed: they are data-only previews and the ritual does not run on them. The message keys `ritual.step.confirm.title` in the IN pack and `ritual.step.confirm.why` in the catalogs stay as unused keys, so no text is deleted.

**Screen table.** `step-screens.ts` drops `'confirm'` from `SCREEN_KINDS` and from `TABLE`. An unknown id (including `confirm`) maps to `generic`, which the existing property test already covers.

**`details-body.tsx`.** The `mode` prop is removed. The screen is the union of the two old modes:

- Always shown: the describe box with "Fill the fields from my message", the cloud consent panel, the AI badge, and all seven fields in `DETAIL_KEYS` order.
- Per field: label, input (attributes from Component 8), the rupee line for a plain-number amount (was confirm-only), "Suggested. Please check it." and the unverified note when they apply, a "This is correct" button only when `status === 'proposed'`, and "Confirmed" when `status === 'confirmed'`.
- The empty-state text `ritual.confirm.empty` is no longer shown, because all fields always show. The key stays in the catalogs.

**`step-screen.tsx`.** The hold logic (`unconfirmedOf`, "Confirm all", "Go on without them") keys on `screenKindOf(step.id) === 'details'` instead of `'confirm'`. Behaviour is unchanged. Typed values that fail their check stay `edited`, so they are caught by this hold.

**Copy.** To keep the reason text of both old screens (R2.2), `ritual.step.evidence.why` becomes, in en, "These details help the helpline find your payment. Check each one before you say it aloud." and the te value joins the two existing Telugu sentences. The result stays under 40 words (ux-stress rule 4).

### Component 3: Start a new case (R3)

**Storage.** `case-store.ts` adds `removeItem(key: string): void` to `KeyValueStorage` and a function:

```ts
export function clearCase(storage: KeyValueStorage): Result<true, StorageError>;
// removeItem(CASE_STORAGE_KEY); a throw maps to { code: 'E-STORAGE' }
```

`browser-storage.ts` adds `removeItem` to its `Pick<Storage, ...>` and body. Every in-memory fake of `KeyValueStorage` in tests gets a `removeItem`. The TypeScript compiler lists them, so none is missed.

**Session.** In `use-session.ts`, `startNew` calls `clearCase(storage)` before it resets the session. If the removal fails, the in-memory reset still happens and `storageIssue` becomes true, so the existing E-STORAGE notice appears. The restore-failed notice uses the same `startNew`, so it now also removes the unreadable text, which matches its wording ("You can start a new case").

**Dialog.** A new component `NewCaseControl` in `apps/web/src/ritual/new-case-control.tsx`:

```tsx
export function NewCaseControl(props: { t: Translate; onConfirm: () => void }): JSX.Element;
```

It holds one `useState<boolean>` for open or closed. Closed: a secondary button "Start a new case". Open: an in-page `section.notice-box` (the same pattern as the cloud consent panel, not `window.confirm`) with a focused heading, one plain sentence, a primary-looking confirm button and a cancel button. Cancel closes the panel and returns focus to the opening button. Confirm calls `onConfirm`. No storage call happens on open or cancel.

New catalog keys (en and te): `ritual.newCase.cta` "Start a new case", `ritual.newCase.title` "Start a new case?", `ritual.newCase.body` "This clears the case saved on this device. You cannot undo it.", `ritual.newCase.confirm` "Clear it and start again", `ritual.newCase.cancel` "No, keep my case". The Telugu text is an AI draft, native review pending (i18n rule 8).

**Placement.** `ritual-app.tsx` shows `NewCaseControl` in the finale section after the card button, through a new optional prop `onStartNew`. `case-card-screen.tsx` shows it after the seal button through a new prop `onStartNew`. `after-gate-screens.tsx` passes the prop through `CardRoute`.

**Reset.** `hero-app.tsx` defines `handleNewCase`: call `controller.startNew()`, then set `route` to `'gate'` and clear `ticked`, `result`, `copied`, `failed`, `checked` and `demo`. `chooseScreen` with `opened === false` and route `'gate'` then draws the start screen, and `useScreenFocus` moves focus to its heading. Tapping confirm twice repeats the same reset with no extra effect (D79).

### Component 4: Helpline bar clears content (R4)

**Measuring.** A pure function in `apps/web/src/ritual/bar-height.ts`:

```ts
export function barHeightValue(px: number): string | null;
// null when px is not finite or is <= 0; otherwise `${Math.ceil(px)}px`
```

A hook `useBarHeight(ref)` in `use-bar-height.ts` observes the element with `ResizeObserver` and calls `document.documentElement.style.setProperty('--helpline-height', value)`. When `ResizeObserver` is missing (jsdom), it measures once with `offsetHeight`. On unmount it removes the property. A CSSOM write is allowed by the CSP (`style-src 'self'` blocks style attributes, not script writes to `element.style`), and the existing "no inline style" guards scan only for the JSX `style=` attribute and for the preferences files. `HelplineBar` attaches a `ref` to its fixed `.helpline` div. The `details.help-details` block is outside that div, in normal flow, and is not measured.

**Sharing.** `app.css` reads the property with a fallback equal to today's constant, so first paint and a failed measurement behave as now:

```css
main {
  padding: var(--space-5) var(--space-4)
    calc(var(--helpline-height, calc(var(--tap-min) * 3 + var(--space-6))) + var(--space-4));
}
```

The extra `--space-4` is a gap so the last control does not touch the bar. R4.1 says "equal to the current height"; the gap is the one deliberate addition (see Open points).

**Focus shrink.** A hook `useInputFocusFlag()` in `use-input-focus.ts`, called once from `App`, listens to `focusin` and `focusout` on `document`:

- `focusin` on an element matching `input:not([type=checkbox]):not([type=radio]):not([type=button]), textarea` sets `data-input-focus="true"` on `html`.
- `focusout` removes it unless `relatedTarget` is another such element, so moving between two fields does not flicker.

`app.css` then hides the bar label and the secondary link:

```css
html[data-input-focus] .helpline-name,
html[data-input-focus] .helpline .button-secondary { display: none; }
```

The call button stays (R4.5). The size change fires the `ResizeObserver`, so the padding follows the bar (R4.1) in both states.

### Component 5: Cleaner 1930 script (R5)

`teleprompter.ts` removes the entry `{ id: 'helpline', placeholder: 'helpline', source: { from: 'helpline' } }` from `LINES` and the `'helpline'` variant of `Source`, together with both `case 'helpline'` branches. The `helpline` parameter is no longer used by either builder, so it is removed from both input types and from the call in `teleprompter-body.tsx`. `plainTeleprompterLines` loses its helpline line too, so ids and order still match `buildTeleprompter`. The key `ritual.teleprompter.helpline` ("I am calling {helpline}.") is deleted from `en.json` and `te.json`. The `intro` line ("Hello. I was targeted by an online scam. I want to report it.") stays.

The requirements are inconsistent on this point (see Open points). This design follows the quoted text of R5.1, which is the `helpline` line.

### Component 6: Reference format message (R6)

New file `apps/web/src/ritual/field-input.ts`, pure, no I/O:

```ts
import { validateRef, type RefFormat } from '@clawback/core';

export type ReferenceHint = { readonly kind: 'none' } | { readonly kind: 'format'; readonly digits: number };

/** The pack format for this payment mode when it is a fixed-length, digits-only format; otherwise null. */
function digitFormat(mode: string, formats: readonly RefFormat[]): RefFormat | null;

export function referenceHint(mode: string, value: string, formats: readonly RefFormat[]): ReferenceHint;
```

Rules for `referenceHint`:

1. `value === ''` gives `none`. An empty field is untouched, not wrong.
2. No `digitFormat` for `mode` gives `none`. The app then cannot state an expected format, and the existing "unverified" note applies.
3. `validateRef(mode, value, formats)` returns `invalid` with reason `length` or `characters` gives `{ kind: 'format', digits: format.maxLen }`. Any other result gives `none`.

`digitFormat` accepts a format when `pattern` matches the fixed literal regex `/^\^\[0-9\]\{\d{1,4}(,\d{1,4})?\}\$$/` and `minLen === maxLen`. The regex is a constant in app code, not built from pack data. For the IN pack this covers `upi` and `imps` (12 digits). The check never echoes the typed value.

`details-body.tsx` calls `referenceHint(paymentModeOf(view.details), field.value, pack.refFormats)` for the `reference` field only. `paymentModeOf` is the existing private helper in `session.ts` (trim and lower-case); it is exported unchanged so both places normalise the mode the same way.

When the hint is `format`, the screen renders, under the input:

```tsx
<p id="field-reference-hint" className="hint field-error">
  {t('ritual.reference.format', { digits })} {t('ritual.reference.check', { digits })}
</p>
```

and sets `aria-invalid="true"` and `aria-describedby="field-reference-hint"` on the input. A `useEffect` keyed on the message text calls `useAnnounce()` with the text when the message appears or its text changes, and does nothing when it disappears.

Two catalog keys, so the placeholder is used once per sentence:

| Key | en | te (AI draft, review pending) |
| --- | --- | --- |
| `ritual.reference.format` | A UTR has {digits} digits. | UTR లో {digits} అంకెలు ఉంటాయి. |
| `ritual.reference.check` | Please check the {digits} digits. | దయచేసి ఆ {digits} అంకెలను చూడండి. |

`app.css` adds `.field-error { color: var(--color-moon); font-weight: 600; }`, so the message is not carried by colour alone.

The typed value is not touched: `enterField` already keeps the edited value when the check fails (R6.3).

### Component 7: Compact text-size control (R7)

Only `app.css` changes. The root cause of the large control is that `--tap-min` is `max(48px, 3rem)`, so at A++ (root 150%) each button is 72 px tall, and `.lang` wraps and adds large margins.

```css
.text-size { flex-wrap: nowrap; gap: var(--space-1); margin: var(--space-1) 0; }
.text-size .button {
  min-width: 48px;
  min-height: 48px;           /* px, not rem: 48 px at every text size (R7.3) */
  padding: var(--space-1) var(--space-2);
}
```

At A++ the letters are 24 px with line height 1.5, so a button is about 48 px tall and the group about 60 px with margins, which is under 15% of a 640 px viewport (96 px). The three buttons use `flex: 1` from `.lang .button`, so they stay on one row at 360 px. `text-size-control.tsx` already carries the `text-size` class and is not changed. The accessible names and tick stay (R7.4). The size is one `data-text-size` attribute on `html`, so choosing a size cannot reset the timer, steps or inputs (R7.5).

### Component 8: Input attributes (R8)

**Field-to-inputmode table (R8.2).**

| Screen | Field (id) | Content | `inputmode` | `autocomplete` |
| --- | --- | --- | --- | --- |
| Details | `amount` (`field-amount`) | Rupee amount | `numeric` | `off` |
| Details | `incidentTime` (`field-incidentTime`) | Date and time with letters and colons | `text` | `off` |
| Details | `paymentMode` (`field-paymentMode`) | Word such as UPI | `text` | `off` |
| Details | `bankOrApp` (`field-bankOrApp`) | Name | `text` | `off` |
| Details | `beneficiary` (`field-beneficiary`) | Name | `text` | `off` |
| Details | `scamType` (`field-scamType`) | Words | `text` | `off` |
| Details | `reference` (`field-reference`) | UTR or similar | `numeric` when the matched pack format is digit-only, else `text` | `off` |
| Details | describe box (`describe`, a `textarea`) | Free text | `text` | `off` |
| Acknowledgement | `ack` | Mixed letters, digits and hyphens | `text` | `off` |
| Portal | none (a read-only list) | | | |

`amount` uses `numeric` because R8.2 allows only `numeric` or `text`. Typed amounts such as "5,000" have a comma that a numeric keypad cannot enter, but the field accepts plain digits (existing `toAmountRange`).

The mapping is one pure function in `field-input.ts`:

```ts
export function inputModeOf(key: DetailKey, paymentMode: string, formats: readonly RefFormat[]): 'numeric' | 'text';
// amount -> 'numeric'; reference -> 'numeric' iff digitFormat(paymentMode, formats) !== null; others -> 'text'
```

The `reference` mode is read per render from the typed payment mode, so it can change while the person fills the form.

**Components.** `ack-body.tsx` gets `inputMode="text"`. `details-body.tsx` gets `inputMode={inputModeOf(...)}` on the field inputs and `autoComplete="off"` with `inputMode="text"` on the textarea. The shared `Field` in `packages/ui-kit/src/field.tsx` always renders `autoComplete="off"` and takes an optional `inputMode` prop (default `'text'`), so any screen that uses it passes the guard.

**Guard (R8.4).** A new test `apps/web/src/input-attributes-hygiene.test.ts` exports a pure helper `findInputOffenders(source: string): string[]`. It scans each non-test `.tsx` file in `apps/web/src` and `packages/ui-kit/src`, finds every JSX `<input` and `<textarea` opening tag that is not a `checkbox`, `radio` or `button`, and reports a tag that lacks `autoComplete="off"` or lacks `inputMode`. It also reports any `type="password"` and any `id` or `name` matching `/otp|pin|cvv|passw/i`. A unit test feeds the helper a bad snippet and expects offenders, so the guard itself is tested.

### Component 9: No dead ends: smooth navigation (R9)

Added 21 Nov 2026 (owner decision, scope exception like D137 and D138). Everything here lives in `apps/web`. `packages/core` is not touched, and no pack changes.

**What the code does today (read before design).**

- `sessionView` (`session.ts`) gives `next = nextStep(completed, config)` and `bound = isBound(completed, config)`. `RitualApp` draws `view.next` as the step screen. There is no way to show another step.
- `bound` is true when every critical step is done. Then `RitualApp` draws the Finale section (title, body, "See your case card" button `card.open.cta`) and, while `view.next !== null`, the optional step under it on the same screen.
- In the IN pack the last step is `portal-complaint` with `critical: false` and `requires: ["save-ack"]`. So the premise of R9.6 matches the code: step 6 is optional, and the Finale already shows above it once the critical steps are done. When step 6 is done, `view.next` is `null` and only the Finale shows.
- `StepScreen` always sends `completeStep` from its one primary button. There is no Back, no Skip.
- `useSession` restores the saved case in a `useEffect` on mount. `HeroApp` then sees `view.opened === true` and draws the step or Finale at once. This is the silent restore that R9.4 replaces.
- `HelplineBar` is drawn by `RitualApp` (all pre-open and step screens), `case-card-screen.tsx`, `packet-screen.tsx`, `seal-screen.tsx`, `country-preview.tsx` and the preview error screen. `/judge` (`app.tsx`, `JudgeBoard`) has no `HelplineBar` and no 1930 link (a search of `apps/web/src/judge/*.tsx` found none). R9.8 therefore needs one change there.
- `useScreenFocus(screenId, t)` in `HeroApp` moves focus to the heading when `screenId` changes. It never scrolls. The step screen id is `step:<view.next.id>`.

**Rule 1: Back and reopen are a view pointer, not an event.** The case log is append-only and the state machine forbids un-completing a step. So Back and a tap on a done Step_Dot move only a View_Pointer: the index of the step whose screen is on show. It lives in web state (new hook `use-step-view.ts`, held by `HeroApp`), is never saved and is never a core event. No completion is undone and replaying the log is unchanged. Typed and confirmed values live in `session.details`, which Back does not touch, so they survive Back.

**Pure helpers (new file `apps/web/src/ritual/step-view.ts`, no I/O, no clock).**

```ts
export type StepState = 'done' | 'current' | 'not-yet';
export interface StepViewInput {
  readonly stepIds: readonly string[];          // pack order
  readonly completed: readonly string[];        // from sessionView
  readonly nextId: string | null;               // view.next?.id
}
/** Index of the first step that is not done and has its prerequisites met; stepIds.length when none. */
export function frontierIndex(input: StepViewInput): number;
/** Highest index that can be shown: min(frontier, last index). */
export function maxViewIndex(input: StepViewInput): number;
/** The index on show: the pointer clamped into [0, maxViewIndex]; null pointer means maxViewIndex. */
export function shownIndex(input: StepViewInput, pointer: number | null): number;
export function stepBack(input: StepViewInput, pointer: number | null): number;      // shown - 1, at least 0
export function stepForward(input: StepViewInput, pointer: number | null): number | null; // shown + 1; null when it reaches the frontier
export function reopen(input: StepViewInput, pointer: number | null, index: number): number | null; // index if done, else pointer unchanged
export function stepStates(input: StepViewInput, pointer: number | null): readonly StepState[];
```

Rules: a pointer of `null` means "follow the frontier" (the normal flow, so completing a step moves on by itself). `stepForward` returning `null` hands control back to the frontier. `reopen` accepts only an index whose step id is in `completed`. `stepStates`: the shown index is `current`; every other completed step is `done`; every other step is `not-yet`. Exactly one `current` when there is at least one step. Reordering and a changed pack are handled because the input is the pack order and the completed list, not a number.

**Reopened (done) step screen.** `StepScreen` gets a `reopened` flag (true when the shown step is in `completed`). A reopened screen shows the same body (so typed values show and stay editable) and its primary button is "Continue" (`ritual.nav.forward`), which calls `stepForward`. It never sends `completeStep` again (D79: core denies a repeated completion, and the person must not meet an error on a step they finished). A short line `ritual.nav.reopened` ("You finished this step. You can check it again.") shows under the heading. An edit made on a reopened screen is a normal `enterField` or `confirmField` command and appends a normal event. Whether the reducer accepts an edit after the step is done is not read in this design (see Open point R9-e); if it denies it, the field is shown read-only on a reopened screen.

**Stepper (new `step-stepper.tsx`).**

```tsx
export function StepStepper(props: {
  t: Translate;
  states: readonly StepState[];
  onOpen: (index: number) => void;
}): JSX.Element;
```

- An `<ol aria-label={t('ritual.nav.stepperLabel')}>` with one `<li>` per step. The count comes from `states.length` (6 for the IN pack after D138), never a literal 6.
- Name text for every dot: `t('ritual.nav.step', { current, total, state })`, for example "Step 2 of 6, done". It is visible-hidden text (class `sr-only`, an existing utility, else a one-line class in `app.css`) inside the dot, so it is read by screen readers and found by tests.
- `done`: a `<button type="button">` with the name and `onClick`. `current`: a non-button `<span aria-current="step">` with the name. `not-yet`: a `<span aria-disabled="true">`, no button, no `onClick`, not focusable.
- Each tap target is 48 px by 48 px in `px`, not `rem` (the R7 pattern), with a smaller visible dot inside. State shows by shape as well as colour (check mark for done, filled ring for current, empty ring for not-yet). Colours come only through tokens (`--color-calm`, `--color-flame`, `--color-mist`).
- Layout at 360 px and A++: `ol` is `display: flex; flex-wrap: nowrap; gap: var(--space-1); justify-content: space-between`. Six items of 48 px plus five gaps fit inside 360 px minus the screen padding. A pack with more steps would need wrapping; this spec only requires the 6-step IN pack, and the e2e test checks that all six share one `y`.
- The existing line `Step {current} of {total}` (`data-testid="ritual-progress"`) stays above the stepper, so existing tests that read it keep working.

**History (new `nav-history.ts` pure model and `use-ritual-history.ts` hook; no router, no dependency).**

Owner decision (21 Nov 2026): the app does not intercept Phone_Back on the first screen. The browser behaves normally there and may leave the app (R9.11).

The pure model is `historyPlan(state, event)`: it takes the current model state and an event (`view-changed`, `popped`) and returns the new state plus a list of effects. The effects are `replace` and `push` only. There is no `back` effect and no notice effect. The hook runs the effects with `window.history`. A fake `History` is not needed for the property test, because the model is pure.

State carried in `history.state`: `{ cb: 1, load: <id>, key: string }`. `load` is a per-load id passed in as an argument (no clock or randomness in the model). `key` names the view, for example `step:call-1930`, `finale`, `card`, `packet`, `seal`.

The exact rule, and why:

1. The app adds history entries only for step 2 and later and for the after-steps screens: the Finale, the Case_Card, the Complaint_Packet and the Case_Seal. The Gate, the Check, the start screen, the Resume_Choice and step 1 add no entry and are never intercepted. There is no `root` guard entry, no `base` push-back and no notice line.
2. Each such screen change pushes one entry with `pushState({cb:1, load, key})`. A forward move (the "Done" button, Continue, a card button) pushes. Back and a tapped done dot also push, so Phone_Back later steps back through where the person actually went. Before the first push of a load, the model emits one `replace` that tags the entry then on show with the key of the screen on show (step 1), so a pop back to it can show step 1. That adds no entry.
3. On `popstate` to an entry with the same `load`, the hook sets the View_Pointer or the route from the entry's `key`. A pop to a step key that is no longer reachable (not in `completed`, not the frontier) is clamped by `shownIndex` to the reachable range.
4. A pop to an entry from an earlier load is ignored by the app (the entry's `load` differs from the current id). The same holds for an entry with no app state. A pop that goes back past the first step entry simply lets the browser go where it goes.

Why this rule: the owner chose a normal browser back at the first screen over a one-press absorb. It needs no timer or notice, so it is no trap for keyboard and screen-reader users. A person who presses Phone_Back there by mistake can reopen the app and meet the Resume_Choice (R9.4), because the case is saved on the device. Open point R9-b records this as resolved by the owner.

**Resume_Choice (R9.4).** New `resume-choice.tsx` and a `restored` flag on `RitualController` (`use-session.ts`): `restored` is true when `loadCase` returned at least one event and `restoreSession` succeeded. A failed load keeps today's path: `restoreFailed` and the "We could not open your saved case." notice, and no Resume_Choice (R9.15).

- `HeroApp` holds `resumePending`, which is true while `controller.restored` is true and the person has not chosen. While it is true, `HeroApp` draws the `ResumeChoice` screen instead of the ritual, with `HelplineBar` below it (R9.14). It reads only device storage, so it works offline.
- `ResumeChoice` shows a heading (`ritual.resume.title`), one calm line (`ritual.resume.body`), a primary "Continue where you left off" button and the existing `NewCaseControl` (its label is already "Start a new case", R3) as the second action. "Continue" sets `resumePending` false; the View_Pointer is `null`, so the screen is the frontier, the same step as before the reload (R9.12, no event). "Start a new case" opens the R3 New_Case_Dialog; `onConfirm` is `handleNewCase` (it calls `clearCase`, resets the route to the gate and sets `resumePending` false). Cancel keeps the Resume_Choice (R9.13).
- Screen id for focus is `resume`.
- One frame of the Pause Gate can show before the load effect finishes. This is today's behaviour for the silent restore and is not made worse; Open point R9-d lists it.

**This changes existing behaviour (list of tests in "Tests that R9 changes").** hero-path R1.7 ("a reload with an opened case skips the Gate") said the person lands on the step. The new rule: the person lands on the Resume_Choice, the Gate is still skipped, and "Continue where you left off" shows the same step. Every test that relied on the silent restore is updated to click "Continue where you left off" and then assert exactly what it asserted before. No assertion is removed or weakened.

**Skip for now (R9.6, R9.16).** On the Optional_Step (`!step.critical`) `StepScreen` shows a secondary "Skip for now" button (`ritual.nav.skip`) next to "Done". It calls `onOpenCard` (the same `setRoute('card')` the Finale button uses) and sends no command, so the step is not completed. Back on the Case_Card ("Back to your steps") returns to the frontier, which is step 6 again. If the person did the step, "Done" completes it as now. The Finale section above step 6 already has "See your case card".

**Back to your steps (R9.5).**

- `case-card-screen.tsx`, `packet-screen.tsx`, `seal-screen.tsx`: a secondary "Back to your steps" button (`ritual.nav.backToSteps`) through a new optional prop `onBackToSteps`. The Packet and Seal screens already have a button back to the card (`onBack`, `card.back`: "Back to your case card"); it stays. The new button is the second way back.
- `HeroApp.handleBackToSteps` sets the route to `'gate'` (the ritual route; `chooseScreen` shows the ritual because the case is open) and sets the View_Pointer to `null`.
- Finale: when `view.next === null` (all steps done) the Finale has no step under it, so it shows "See your case card" and "Back to your steps". "Back to your steps" reopens the last step (pointer to the last index), so the person can look at or edit what they entered. When `view.next !== null` the step is already on the same screen, so "Back to your steps" is not repeated there (see Open point R9-c).

**Focus and scroll (R9.7).** `HeroApp` already calls `useScreenFocus(screenId, t)`. Its `screenId` for a step changes from `step:${view.next.id}` to `step:${shownStep.id}`, so Back, a dot tap and Continue change the id and move focus to the heading. `useScreenFocus` gets one addition: after `element.focus()` it calls `scrollToTop()`, a small exported function `window.scrollTo(0, 0)` guarded by `typeof window !== 'undefined' && typeof window.scrollTo === 'function'` (jsdom's `scrollTo` is not implemented and the web test project has no DOM), so it is a no-op in tests that have none. The first render still does not move focus or scroll. Reduced motion: `scrollTo(0, 0)` is instant (no `behavior: 'smooth'`).

**Helpline on every screen (R9.8).** Checked, by reading the code:

| Screen | Helpline_Controls today | Change |
| --- | --- | --- |
| Gate, Check, start screen, steps, Finale | `RitualApp` draws `HelplineBar` | none |
| Resume_Choice | new | drawn by `HeroApp` under `ResumeChoice` |
| Case_Card, Packet, Seal | each screen draws `HelplineBar` | none |
| GB and US previews | `country-preview.tsx` draws `HelplineBar` except where the bank text shows | none (the e2e test records which pack contact each preview shows) |
| New-case panel | inside `RitualApp` or the card, so the bar shows | none |
| `/judge` (Judge_Board) | none | `app.tsx` draws `HelplineBar` under the board, using the IN pack from `buildContext` (see Open point R9-a) |
| Boundary and load errors | `ScreenLoading`, `notReady` and the app error show a 1930 link | none |

Interaction with R4: `HelplineBar` is the same component, so `useBarHeight` and the input-focus shrink apply unchanged. The Resume_Choice and the stepper hold no text input, so the bar stays full size there. The stepper adds height above the heading, not below, so it does not touch the bar padding. On `/judge`, the dark board needs the same `main` bottom padding, which `app.css` already gives to `main`.

**Copy (tone.md, i18n.md).** New keys, en text (te is an AI draft, native review pending):

| Key | en |
| --- | --- |
| `ritual.nav.back` | Back |
| `ritual.nav.forward` | Continue |
| `ritual.nav.skip` | Skip for now |
| `ritual.nav.backToSteps` | Back to your steps |
| `ritual.nav.stepperLabel` | Your steps |
| `ritual.nav.step` | Step {current} of {total}, {state} |
| `ritual.nav.state.done` | done |
| `ritual.nav.state.current` | you are here |
| `ritual.nav.state.notYet` | not done yet |
| `ritual.nav.reopened` | You finished this step. You can check it again. |
| `ritual.resume.title` | Your case is saved on this device. |
| `ritual.resume.body` | You can carry on, or start again. |
| `ritual.resume.continue` | Continue where you left off |

"Start a new case" reuses `ritual.newCase.cta`. "See your case card" reuses `card.open.cta`. The words "safe", "must", "urgent" and any promise are not used. The state words are placed through a `{state}` placeholder filled from the three `ritual.nav.state.*` keys, so Telugu can order the words its own way. Telugu strings can be about 40% longer, so the stepper names are screen-reader text only and do not affect layout; the buttons use the existing `.button` wrapping.

**Palette and CSS.** `app.css` gets `.step-stepper` (flex row), `.step-dot` (48 px target, 16 px visible mark), `.step-dot[aria-current]` and the three state marks, and `.nav-row` (Back and Skip row). Colours only through tokens; no raw hex (R1.3 guard). The stepper is not drawn on the Gate, the Check, the Resume_Choice or the previews.

**Components touched.** New: `step-view.ts`, `nav-history.ts`, `use-step-view.ts`, `use-ritual-history.ts`, `step-stepper.tsx`, `resume-choice.tsx` (all in `apps/web/src/ritual/`). Changed: `step-screen.tsx`, `ritual-app.tsx`, `use-session.ts`, `hero-app.tsx`, `after-gate-screens.tsx`, `case-card-screen.tsx`, `packet-screen.tsx`, `seal-screen.tsx`, `use-screen-focus.ts`, `app.tsx`, `app.css`, `en.json`, `te.json`.

## Data Models

No stored data changes. `CaseLog` and `case-store` keys are unchanged. The only new types are:

```ts
type StepState = 'done' | 'current' | 'not-yet';   // R9, step-view.ts
type HistoryEntry = { cb: 1; load: string; key: string };   // R9, nav-history.ts (stored in history.state, not in the case)
type Theme = 'light' | 'night';
type ReferenceHint = { kind: 'none' } | { kind: 'format'; digits: number };
interface Palette { ink: string; panel: string; moon: string; flame: string; ember: string; mist: string; calm: string }
```

`KeyValueStorage` gains `removeItem`. `ScreenKind` loses `'confirm'`. The IN pack has 6 steps instead of 7.

## Error Handling

No new error code. Each failure uses an existing row of `reliability-error-handling.md`.

| Failure | Code | User sees | System does |
| --- | --- | --- | --- |
| Case removal throws on "Start a new case" | E-STORAGE | "Saving is limited here. Please keep this page open." | The in-memory case is reset anyway; the notice shows. A row is added to `docs/RELIABILITY.md` with a covering test |
| Reference fails its format | E-VALIDATION (inline, no session error) | "A UTR has 12 digits. Please check the 12 digits." | Value kept; no reset |
| Bar cannot be measured (no `ResizeObserver`, zero height) | none | Bar and padding use the old fixed fallback | `barHeightValue` returns `null` and the property is not set |
| Theme attribute missing | none | Light theme (the default) | None |
| Saved case cannot be opened at load (R9.15) | E-STORAGE or the existing restore-failed path | "We could not open your saved case." with "Start a new case"; no Resume_Choice | Unchanged from today |
| `history` or `scrollTo` missing (older browser, jsdom) | none | Back and the stepper still work on screen; Phone_Back behaves as the browser does | The hook and `scrollToTop` check for the API and do nothing when it is absent |
| Phone_Back on step 1 or a screen before the Ritual (R9.11) | none | The browser goes where it goes, possibly out of the app; the case is saved, so the Resume_Choice shows on return | The hook adds no entry there and never intercepts |
| A popped entry from an earlier load | none | The screen stays as it is | The model ignores an entry whose `load` differs from the current id |
| A popped history entry names a step that is not reachable | none | The nearest reachable step | `shownIndex` clamps the pointer; no event is sent |

Nothing logs a typed value. The 1930 call button stays in every state of the bar (reliability non-negotiable 1).

## File Map

**R1 Light theme:** `packages/ui-kit/src/tokens.css`, `packages/ui-kit/src/token-pairs.ts`, `packages/ui-kit/src/token-pairs.prop.test.ts` (its `PALETTE` map and the hex-to-CSS match now cover both blocks), new `packages/ui-kit/src/token-pairs.light.prop.test.ts`, `apps/web/src/app.css` (`color-scheme`), `apps/web/src/app.tsx` (theme effect), new `apps/web/src/theme.ts` and `theme.test.ts`, `apps/web/index.html`, `apps/web/vite.config.ts`, new colour-constants guard test, `apps/web/src/inclusive-hygiene.test.ts` only if its hex guard needs the light value, and axe runs in `e2e/inclusive.spec.ts`.

**R2 Merged screen:** `packages/packs/in.json`, `apps/web/src/ritual/step-screens.ts`, `step-screen.tsx`, `details-body.tsx`, `apps/web/locales/en.json` and `te.json` (`ritual.step.evidence.why`), and the tests in the next section.

**R3 New case:** `apps/web/src/ritual/case-store.ts`, `browser-storage.ts`, `use-session.ts`, new `new-case-control.tsx`, `ritual-app.tsx`, `apps/web/src/case/case-card-screen.tsx`, `apps/web/src/after-gate-screens.tsx`, `apps/web/src/hero-app.tsx`, `en.json`, `te.json`, `docs/RELIABILITY.md` (one row; done by the owner step, outside this spec folder), and every test fake of `KeyValueStorage`.

**R4 Helpline bar:** `apps/web/src/ritual/helpline-bar.tsx`, new `bar-height.ts`, `use-bar-height.ts`, `use-input-focus.ts`, `apps/web/src/app.tsx`, `apps/web/src/app.css`.

**R5 Script:** `apps/web/src/ritual/teleprompter.ts`, `teleprompter-body.tsx`, `teleprompter.test.ts`, `en.json`, `te.json`.

**R6 Reference message:** new `apps/web/src/ritual/field-input.ts`, `apps/web/src/ritual/session.ts` (export `paymentModeOf`, no behaviour change), `details-body.tsx`, `en.json`, `te.json`, `app.css` (`.field-error`).

**R7 Text size:** `apps/web/src/app.css` only.

**R8 Attributes:** `apps/web/src/ritual/details-body.tsx`, `ack-body.tsx`, `packages/ui-kit/src/field.tsx` and `field.test.tsx`, new `apps/web/src/input-attributes-hygiene.test.ts`.

**R9 Navigation:** new `apps/web/src/ritual/step-view.ts`, `nav-history.ts`, `use-step-view.ts`, `use-ritual-history.ts`, `step-stepper.tsx`, `resume-choice.tsx`; changed `step-screen.tsx`, `ritual-app.tsx`, `use-session.ts`, `apps/web/src/hero-app.tsx`, `after-gate-screens.tsx`, `apps/web/src/case/case-card-screen.tsx`, `packet-screen.tsx`, `seal-screen.tsx`, `apps/web/src/a11y/use-screen-focus.ts`, `apps/web/src/app.tsx` (helpline on `/judge`), `app.css`, `en.json`, `te.json`; new tests listed in tasks 1.8 to 1.10. No pack, no core, no dependency.

## Tests that count steps or use the removed step, and must be updated

These are the places found by reading the repository. The builder runs `Select-String -Path e2e,apps,packages -Pattern "of 7|'confirm'|evidence"` as a last sweep, because the first search output was truncated.

| File | Location | Change |
| --- | --- | --- |
| `e2e/ritual-failure.spec.ts` | lines 31, 110, 129 | "Step 3 of 7", "Step 2 of 7", "Step 1 of 7" become "of 6". Line 31 is the step after the details screen, which is now the call script (step 3 of 6); re-read the helper's intent |
| `e2e/inclusive.spec.ts` | lines 80, 217 | "Step 1 of 7" becomes "Step 1 of 6" |
| `e2e/hero-path.spec.ts` | lines 185, 187; `reachFinale` lines 277 to 290 | "of 7" becomes "of 6"; remove the second `next()` that passed the old confirm step; the `Confirmed` count of 3 is asserted on the details screen before the single `next()` |
| `e2e/ritual.spec.ts` | `expectStep(page, 3)` at line 75 and every later `expectStep` number; test at lines 116 to 133 | Numbers after the details step drop by 1 and totals become 6. The reference test used the old "This is correct: Reference number" button; it now types a bad reference, expects the inline message and the "not confirmed yet" hold, and still expects the field group to show no "Confirmed" |
| `e2e/confirm-flow.spec.ts` | two `next()` calls at lines 135 to 136 and 148 to 149; tests R5.1 and R6.1 ("step 3") | One `next()` to leave the details screen; "step 3" becomes the details step; the ₹ line is checked on the details screen |
| `apps/web/src/ritual/step-screens.test.ts` | line 12 | Remove `confirm: 'confirm'` from the expected table; add `'confirm'` to the ids that map to `generic` |
| `apps/web/src/ritual/session.test.ts` | `CHAIN` at line 34 | Remove `'confirm'`; the `progress.total` assertions use `CONFIG.steps.length` and follow the pack |
| `apps/web/src/ritual/session.model.prop.test.ts` | `CONFIG` use | Derived from the pack; re-run to confirm no literal step id is used |
| `apps/web/src/ritual/ritual-context.test.ts` | line 14 | Derived from the pack; no edit expected |
| `apps/web/src/ritual/details-body.consent.test.tsx`, `details-body.suggest.test.tsx` | `mode` prop | Drop `mode="details"`; the typecheck lists them |
| `apps/web/src/ritual/teleprompter.test.ts` | the `helpline` entries in the catalogs, the id lists at lines 203 and 466, and the plain-line tests at 487 to 504 | Remove `helpline` from the expected ids and catalogs; the "nothing confirmed" plain case becomes an empty list |
| `packages/packs` tests | any test that lists IN step ids | Updated if the sweep finds one; `pack-fixtures.ts` is a synthetic pack and stays |
| `apps/web/src/case/*.test.tsx`, `finale-card-button.test.tsx` | render props | Add `onStartNew` where the typecheck requires it |

## Tests that R9 changes (the resume choice replaces the silent restore)

Found by searching `e2e` for `reload`, `localStorage` and `addInitScript`, and `apps/web/src` for `restore`, `useSession`, `loadCase` and `restoreFailed`. The rule for every update: add the click on "Continue where you left off" (or the new check) and keep every old assertion as it was. No assertion is weakened. The builder re-runs the same search in task 5.3.

| File | Location | What depends on the silent restore | Update |
| --- | --- | --- | --- |
| `e2e/ritual.spec.ts` | test at lines 103 to 113 ("R6.1: the case is saved after each step and restored on reload") | After `page.reload()` it expects step 3 at once | After the reload, expect the Resume_Choice, click "Continue where you left off", then `expectStep(page, 3)` as before |
| `e2e/hero-path.spec.ts` | test "hero-path R1.7" at lines 180 to 190 | A reload with an opened case skips the Gate and shows "Step 1 of 6" | Keep the title; after the reload expect the Resume_Choice and no Gate text, click "Continue where you left off", then the same four assertions (progress "Step 1 of 6", no Gate question, no "Yes, I have", India helpline). The Gate is still skipped |
| `e2e/hero-path.spec.ts` | seal test at lines 459 to 463 ("After a reload the saved case is the same case") | After the reload `openCard` runs at once | Click "Continue where you left off" before `openCard`; the seal code assertion is unchanged |
| `e2e/hero-path.spec.ts` | lines 373 to 376 (reload after "Start a new case") | Case removed, so no Saved_Case | No change; it already expects the Gate. Add nothing |
| `e2e/ritual-failure.spec.ts` | test at lines 115 to 127 (broken saved text) | Seeds `clawback.case.v1` with unreadable text | No change. It must still show "We could not open your saved case." with no Resume_Choice (R9.15) |
| `e2e/ritual-failure.spec.ts`, `e2e/inclusive.spec.ts`, `e2e/ritual.spec.ts`, `e2e/shell.spec.ts` | the offline reloads (ritual-failure 82 to 88, inclusive 270 to 275, ritual 185 to 191, hero-path 200 to 207, shell 90 to 96) | Reload before any case exists | No change expected; the sweep confirms none has a Saved_Case |
| `e2e/hero-path.spec.ts`, `e2e/ritual.spec.ts`, `e2e/confirm-flow.spec.ts` | every step walk that reads "Step N of 6" after `done()` or `next()` | The shown step is still the frontier after a completion | No change; pointer `null` follows the frontier. Checked by the new e2e |
| `apps/web/src/hero-app.reset.test.tsx` | the stage helper (saved finished case) and the R3.4 test at line 98 | The restored finale shows straight after the restore | The stage clicks "Continue where you left off" in the mini-render before the finale assertions. Every test in this file that stages a saved case gets the same step. Assertions unchanged |
| `apps/web/src/case/finale-card-button.test.tsx` (lines 49 to 53), `apps/web/src/lazy-screens.test.tsx` (lines 190 to 194) | `RitualController` fakes | Fake controllers list every field | Add `restored: false` (the typecheck lists any other fake) |
| `apps/web/src/a11y/use-screen-focus.test.tsx` | focus tests | Focus moves on a screen id change | Keep; add a scroll assertion with a stand-in `window.scrollTo`, and a no-op case when `scrollTo` is missing |
| `apps/web/src/ritual/session.test.ts`, `session.model.prop.test.ts` (restore tests at lines 399 and 396) | `restoreSession` replay | Core-level replay | No change; R9 adds no event, so replay is unchanged. Property 12 adds a pointer-moves-do-not-change-the-log case |
| Any `StepScreen` or `RitualApp` render test | the single primary "Done" button, a missing Back, the progress line | The new nav row and stepper add elements | Found by the typecheck and the 5.3 sweep; counts of `button` roles are updated, not removed |

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Prework reflection: the contrast, palette and guard criteria (1.2, 1.3, 1.5) merge into one property. The three script criteria (5.1, 5.2, 5.4) merge into one. The UTR message (6.1, 6.4) merges into one property over valid and invalid values. Criteria 2.4, 2.5, 3.3, 3.4, 4.2, 4.3, 4.4, 4.5, 7.x and 8.1 to 8.5 are example, guard or browser tests and have no property. For R9, the criteria 9.1 and 9.10 and 9.16 merge into Property 12, 9.2 and 9.18 into Property 11, and 9.4 with 9.12 and 9.13 into Property 14. Criteria 9.5, 9.7, 9.8, 9.9, 9.14, 9.15, 9.17 and 9.19 are example, guard or browser tests and have no property. No property is added for `packages/core`, which this spec does not change. The property tests use the edge-value list of the factory-line gate: negative zero, NaN, infinities, the empty string, `__proto__` and `constructor` keys, very long strings, unicode and emoji, empty and nested arrays. Past counterexamples are pinned as fixed examples.

### Property 1: Every colour pair meets its contrast minimum in both themes

For all pairs in `LIGHT_TOKEN_PAIRS` and `TOKEN_PAIRS`, `contrastRatio(foreground, background)` is at least the pair's `minimum`. For all pairs in `LIGHT_FORBIDDEN_PAIRS` and `FORBIDDEN_PAIRS`, the ratio is below 4.5. For all seven token names, the hex value in the `:root` block of `tokens.css` equals `LIGHT_PALETTE`, and the hex value in the `[data-theme='night']` block equals `NIGHT_PALETTE`.

**Validates: Requirements 1.2, 1.3, 1.5**

### Property 2: The IN ritual runs in the 6-step order and denies out-of-order steps

For all prefixes of the IN step order `tell, evidence, call-1930, save-ack, bank-block, portal-complaint`, completing the next step in order is accepted, and completing any step whose prerequisite is missing is denied with `E-TRANSITION-DENIED`. `progress.total` equals 6, and replaying the saved log gives the same state.

**Validates: Requirements 2.1, 2.6**

### Property 3: "This is correct" shows exactly for suggested values

For all `Details` values, the number of "This is correct" buttons on the details screen equals the number of fields whose status is `proposed`, and no button shows for an `edited` or `confirmed` field.

**Validates: Requirements 2.3**

### Property 4: Clearing the case leaves an empty stored case, and clearing twice equals clearing once

For all valid case logs, after `saveCase(storage, log)` and `clearCase(storage)`, `loadCase(storage)` returns an empty log. For all storages, a second `clearCase` returns success and leaves the storage equal to the state after the first. For a storage whose `removeItem` throws, `clearCase` returns `E-STORAGE` and no other code.

**Validates: Requirements 3.5**

### Property 5: The bar height value is a safe pixel length or null

For all numbers `px` including `NaN`, `Infinity`, `-Infinity`, `-0`, negatives and very large values, `barHeightValue(px)` is `null` when `px` is not finite or is at most 0. Otherwise it matches `/^\d+px$/` and its number is an integer not below `px`.

**Validates: Requirements 4.1**

### Property 6: The 1930 script keeps the old lines, in order, minus the removed line

For all `Details` and acknowledgement values, the line ids from `buildTeleprompter` and from `plainTeleprompterLines` never contain `helpline`. They equal the reference list of ids `intro` (templated builder only), `amount`, `when`, `reference`, `bank`, `beneficiary`, `ack`, each present only when its source value is confirmed, in that order. Each line text equals the old text for the same inputs.

**Validates: Requirements 5.1, 5.2, 5.4**

### Property 7: The format message appears exactly for a wrong fixed-length digit reference

For all payment modes, reference strings and format lists, `referenceHint` returns `{ kind: 'format', digits }` if and only if the string is not empty, the mode has a fixed-length digits-only format, and `validateRef` returns `invalid` with reason `length` or `characters`; then `digits` equals that format's length. For every string that is valid for the mode, the result is `{ kind: 'none' }`.

**Validates: Requirements 6.1, 6.4**

### Property 8: A reference that fails its check is kept as typed

For all strings that fail the reference check for the active mode, after `enterField` the stored value equals the value the session keeps for an edit (cut to 64 characters and masked as `editField` defines), its status is not `confirmed`, and no field other than `reference` changes.

**Validates: Requirements 6.3**

### Property 9: Every field has exactly one allowed input mode

For all detail keys, payment modes and format lists, `inputModeOf` returns `numeric` or `text`. It returns `numeric` for `amount`, `text` for every key other than `amount` and `reference`, and for `reference` it returns `numeric` if and only if the matched format is fixed-length and digits-only.

**Validates: Requirements 8.2**

### Property 10: The shown step stays inside the reachable range

For all pack step orders, all completed sets that are valid for that order, and all sequences of `stepBack`, `stepForward` and `reopen(index)` (including indexes that are negative, `NaN`, `Infinity`, `-0`, fractional or beyond the end), `shownIndex` is an integer in `[0, maxViewIndex]`. `stepBack` at index 0 stays at 0. `stepForward` never gives an index above the frontier (it gives `null` when it reaches it). `reopen` of an index whose step is not completed leaves the pointer unchanged, so a not-yet step is never reachable.

**Validates: Requirements 9.1, 9.2, 9.17**

### Property 11: Stepper states are consistent with the case

For all pack step orders, completed sets and pointers, `stepStates` has one entry per step, exactly one entry is `current` (at the shown index), every other completed step is `done`, every other step is `not-yet`, and the rendered stepper has the same count of items, an accessible name "Step i of n, <state>" for every item, a button for every `done` item only, and no button and no `onClick` for `current` and `not-yet` items.

**Validates: Requirements 9.2, 9.18**

### Property 12: Navigation never changes the case

For all sessions reached by valid commands and all sequences of `stepBack`, `stepForward`, `reopen` and Skip, the session log (compared with `structuredClone`, not a JSON round trip) is equal before and after, every completed step is still completed, `session.details` is equal, and `restoreSession` on the log gives the same view as before.

**Validates: Requirements 9.1, 9.10, 9.16**

### Property 13: History adds entries only after step 1 and never intercepts the first screen

For all sequences of view changes (step 1 to n, Finale, Case_Card, Packet, Seal, and the screens before the Ritual) and `popped` events, the pure `historyPlan` model satisfies: its effects are only `replace` or `push`; a view change to step 1 or to a screen before the Ritual yields no effect; a view change to step 2 or later or to an after-steps screen yields exactly one `push`; at most one `replace` is yielded per load, and only before the first `push`; a `popped` event to an entry of the current load sets the view named by that entry, clamped to the reachable range; a `popped` event to an entry from an earlier load, or to an entry with no app state, yields no view change and no effect.

**Validates: Requirements 9.3, 9.11**

### Property 14: Continue restores the same step and adds no event

For all valid prefixes of the IN step order saved as a log, loading, restoring and choosing "Continue where you left off" shows the step that `nextStep` gave before the save, and the log is equal to the saved log. Choosing "Start a new case" and confirming gives an empty stored case; choosing it twice leaves the same state as once (D79).

**Validates: Requirements 9.4, 9.12, 9.13**

### Property 15: Skip never completes the optional step

For all sessions where the optional step is the next step, using Skip leaves the log unchanged, leaves the optional step out of `completedSteps`, and leaves `view.next` equal to that step. For all sessions where a critical step is next, no Skip button is shown.

**Validates: Requirements 9.6, 9.16**

## Testing Strategy

**Dual approach.** Property tests (fast-check, `*.prop.test.ts`, at least 100 runs, `fcConfig()` from `test/fc`, no hard-coded seed) cover Properties 1 to 15. Example tests cover rendering, the dialog, the catalogs and the guards. Playwright (360 px viewport, A++) covers the layout criteria. Test names carry the requirement ID in the form `ui-calm-polish R<x>.<y>`. Each property test carries the tag `Feature: ui-calm-polish, Property <n>: <title>`.

**Property tests.**

| Property | File | Notes |
| --- | --- | --- |
| 1 | `packages/ui-kit/src/token-pairs.light.prop.test.ts` | Reads `tokens.css` and parses both blocks; reuses `contrastRatio` |
| 2 | `apps/web/src/ritual/session.model.prop.test.ts` (extend) | Model-based over the IN config; adds an order assertion |
| 3 | `apps/web/src/ritual/details-body.prop.test.tsx` | Render with generated details; count buttons |
| 4 | `apps/web/src/ritual/case-store.prop.test.ts` | In-memory storage with `removeItem`; a throwing variant |
| 5 | `apps/web/src/ritual/bar-height.prop.test.ts` | Edge numbers listed above |
| 6 | `apps/web/src/ritual/teleprompter.test.ts` (extend) | Reference list is written in the test, not copied from the code |
| 7, 8, 9 | `apps/web/src/ritual/field-input.prop.test.ts` | Formats read from `getPack('IN')`, plus a synthetic non-digit format |
| 10, 11 | `apps/web/src/ritual/step-view.prop.test.ts` (11 also renders `StepStepper` through `mini-render.testkit.ts`) | Pack orders from `getPack('IN')` and generated orders; edge numbers for indexes |
| 12, 15 | `apps/web/src/ritual/step-nav.model.prop.test.ts` | Model-based over the real `step` reducer with the IN config; reference written in the test |
| 13 | `apps/web/src/ritual/nav-history.prop.test.ts` | Pure model; load ids passed in as arguments |
| 14 | `apps/web/src/hero-app.resume.test.tsx` (property over IN prefixes, real `HeroApp` in the mini-render) | In-memory `KeyValueStorage` with `removeItem` |

**Example and guard tests.**

- Colour constants guard: `index.html` `theme-color` and `vite.config.ts` `INK` equal the light Ink in `tokens.css`; no raw hex outside `tokens.css` in `app.css`, `apps/web/src` or `packages/ui-kit/src` (R1.2, R1.3).
- `theme.test.ts`: `themeFor('/judge')` is `night`, `themeFor('/')` is `light`; `App` sets and clears the attribute (R1.4).
- `NewCaseControl`: opens on tap, cancel makes zero `removeItem` calls, confirm calls `onConfirm` once, both buttons exist (R3.3 to R3.6). Finale and card each show the button (R3.1, R3.2).
- `use-input-focus`: focus on an input sets the attribute, blur removes it, moving between two inputs keeps it (R4.3, R4.4).
- Catalog tests: the removed `ritual.teleprompter.helpline` key is absent in en and te (R5.3); the two `ritual.reference.*` keys exist in en and te with one `{digits}` each (R6.2, R6.5); the new case keys have en and te parity.
- Announcer spy: the message text is announced once when it appears (R6.6).
- `input-attributes-hygiene.test.ts` and its bad-snippet unit test (R8.1, R8.3, R8.4).
- Existing `text-size-control.test.tsx` stays green (R7.4).
- R9 examples (node test style or `mini-render.testkit.ts`; the web test project has no DOM): Back button on steps 2 and later and absent on step 1 (R9.1); stepper markup, names and buttons (R9.2); `use-ritual-history` with a fake `History` and `popstate` source: no entry for step 1 or any screen before the Ritual, one push per later view, a pop sets the view from the key, a pop to an earlier-load entry is ignored (R9.3, R9.11); Resume_Choice and its two actions, helpline present, no storage write on open (R9.4, R9.12 to R9.14); a broken saved case shows the restore-failed notice and no Resume_Choice (R9.15); "Back to your steps" on card, packet, seal and Finale (R9.5); "Skip for now" only on the Optional_Step (R9.6); focus to heading and `scrollTo(0, 0)` once per change, none on the first render, no-op without `scrollTo` (R9.7); `HelplineBar` present on every screen kind, including `/judge` (R9.8); catalog parity and placeholders for `ritual.nav.*` and `ritual.resume.*` in en and te (R9.19).
- Playwright `e2e/no-dead-ends.spec.ts` (R9.9): every screen has a forward or back control and the helpline. Journeys at 360 px: Back keeps typed values; dot tap reopens a done step; not-yet dots have no button; `page.goBack()` inside the Ritual moves one step back and stays in the app, and at the first step the app does not intercept it; reload shows the Resume_Choice and "Continue where you left off" shows the same step; skip goes to the card and step 6 is not completed; axe on each new screen; stepper dots share one `y` and are at least 48 by 48 px at A++.

**Playwright (owner runs, reading proof only until then).**

- Axe on the gate, each ritual screen, the card, the packet and the seal in the light theme, and on `/judge` in the night theme (R1.4, R1.6).
- 360 px and A++: the last control on every ritual screen sits above the bar (`boundingBox().bottom <= bar.top`), and `main` padding-bottom is at least the bar height (R4.1, R4.2). With a text input focused the bar is one row and the call link is visible and clickable (R4.3, R4.5).
- Text-size group: three buttons share one `y`, each is at least 48 by 48 px at each size, and the group height including margins is at most 15% of the viewport height at A++. Typing a value, then picking a size, keeps the value (R7.1 to R7.3, R7.5).
- Journey: start, details (typed values show "Confirmed"), call script without "I am calling", finale, "Start a new case", confirm, back at the first screen with `localStorage` holding no case key (R3.5).

**Commands the owner runs** (`npm.cmd`, sandbox rule): `npm.cmd run typecheck`, then `npx.cmd vitest run packages/ui-kit apps/web/src/ritual apps/web/src/case apps/web/src/app.test.ts`, then `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`, then the e2e script. Nothing here is passing until the owner has run it.

## Open points for the owner

1. **R5 wording conflict.** R5.1 quotes the text "I am calling 1930.", which is the `helpline` line (`ritual.teleprompter.helpline`). R5.2 then says the script keeps "helpline lines", and R5.3 names "the removed intro key", but the `intro` line is "Hello. I was targeted by an online scam. I want to report it." This design removes the `helpline` line and keeps `intro`. If the owner meant to remove `intro`, Component 5 changes to that key. The requirements text should be amended either way.
2. **Pack edit vs the scope note.** The scope note says "No pack content is removed", but R2.1 needs the IN pack to lose the `confirm` step. The design removes only that step entry (and rewires `call-1930.requires`); the title and reason message keys stay. A new D-number or amendment may be needed (the factory line asks before changing a decision).
3. **Steering text.** `design-system.md` and `inclusive-ui/design.md` list the night hex values as "the tokens". After this change they describe the night theme only. This design does not edit steering; the owner decides on a dated note.
4. **R4.1 gap.** The padding is the bar height plus `--space-4`, so the last control does not touch the bar. If the owner wants exact equality, the gap is dropped.
5. **Layout shift on focus.** When the bar shrinks, the padding shrinks with it and content moves slightly while typing. This follows R4.1 and R4.3 as written.
6. **First paint on /judge.** The page is light for a moment before the script sets the night theme, because the CSP forbids an inline script.
7. **`numeric` for amount.** R8.2 allows only `numeric` or `text`; a numeric keypad cannot type the comma in "5,000". `decimal` would suit paise but is outside R8.2.

R9 points (added 21 Nov 2026, owner decides):

- **R9-f. Scope and records.** R9 is new scope after the freeze (D102). The owner approved it as an exception like D137 and D138. It needs its own D-number in `docs/DECISIONS.md` (task 5.6; the number is unknown until that file is read). Today's calendar day is the aftercare and i18n-toggle spec refine; this work is an owner-approved exception.
- **R9-g. Behaviour change.** R9.4 changes hero-path R1.7 ("a reload with an opened case skips the Gate") and golden-hour-ritual R6.1 ("restored on reload"). The Gate is still skipped; the person now meets the Resume_Choice first. The older spec texts are not edited here; the owner decides if they get a dated note. The tests are updated in tasks 1.8 and 1.10, not weakened.
- **R9-a. `/judge` has no helpline today. CONFIRMED by the owner (21 Nov 2026): `/judge` gets the helpline bar; the helpline-everywhere rule wins.** R9.8 asks for the helpline on `/judge`. The Judge_Board draws none (no `HelplineBar` and no `tel:` link in `apps/web/src/judge`). The design adds `HelplineBar` in `app.tsx` under the board. This touches the judge-board screen (not read in this session) and may conflict with its spec or with the dark theme's bottom padding; the builder checks the padding.
- **R9-b. Back at the first screen. RESOLVED by the owner (21 Nov 2026).** The app does not intercept Phone_Back on the first screen or before the Ritual. The browser behaves normally there and may leave the app. This changed rule 3 of the earlier design (one absorbed press and a notice). No notice line and no `ritual.nav.firstScreen` key exist.
- **R9-h. History beyond steps.** The owner wording says "history state per step". The design also gives one entry to the Finale, the Case_Card, the Packet and the Seal, so Phone_Back on those screens does not skip back past the whole ritual. This is a small extension of R9.3.
- **R9-c. Finale buttons.** The Finale shows above step 6 while step 6 is still open. There "Back to your steps" would point to the screen the person is already on, so it shows only when all steps are done (`view.next === null`). If the owner wants it in both cases, the condition is dropped.
- **R9-d. One frame of the Gate before the Resume_Choice.** The saved case loads in an effect, so the Gate can draw for one frame (today's behaviour for the silent restore). A lazy initial state would remove it but changes `useSession`; not done here.
- **R9-e. Editing a reopened step.** The design lets a reopened step show its fields. The reducer in `session.ts` was only searched, not read in full, so it is unknown whether `enterField` or `confirmField` is accepted after the step is done. If it is denied, the reopened screen shows the values read-only (the Back and Continue controls still work). The builder checks and reports.
- **R9-i. Reopened step button.** A reopened done step shows "Continue", not "Done", because completing a step twice is denied by core and would show an error on a finished step. This is a design choice the requirements did not state.
- **R9-j. Telugu.** Every key in `ritual.nav.*` and `ritual.resume.*` is an AI draft in te. A native speaker reviews them before the demo (i18n rule 8). The tone check `lint_copy` covers the same keys (task 5.1).
