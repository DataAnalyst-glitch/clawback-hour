# Design Document: Inclusive UI

Status (16 Nov 2026): Phase A, written for owner approval, nothing run. Requirements: `requirements.md` (R1 to R7).
Telugu strings are AI drafts (T-162). Contrast ratios below are computed by hand from the hex values (WCAG relative
luminance); the unit test in task 1.2 recomputes them, so a mistake here is caught by a run, not by this file.

## 1. Where things live

| Part | Path | Notes |
| --- | --- | --- |
| Tokens (CSS) | `packages/ui-kit/src/tokens.css` | Only file with raw hex values. Imported by `apps/web/src/app.css`. |
| Token pairs (TS) | `packages/ui-kit/src/token-pairs.ts` | Hex values and the pair list. Pure; used by the contrast test and nowhere else. |
| Contrast function | `packages/ui-kit/src/contrast.ts` | Pure `contrastRatio(hexA, hexB)`. |
| Icons | `packages/ui-kit/src/icons/*.tsx` | One component per file. Inline SVG. |
| Text size control | `packages/ui-kit/src/text-size-control.tsx` | Presentational. Props only. |
| Read aloud button | `packages/ui-kit/src/read-aloud-button.tsx` | Presentational. It never touches speech. |
| Help block | `packages/ui-kit/src/help-block.tsx` | Report online + Family message, presentational. |
| Preferences | `apps/web/src/preferences/preferences.ts` | Pure `parsePreferences`, `serialisePreferences`. |
| Preferences IO | `apps/web/src/preferences/use-preferences.ts` | Uses `browserStorage` in try/catch; sets `data-text-size`. |
| What to read | `apps/web/src/read-aloud/what-to-read.ts` | Pure. Screen id, `t`, params in; Script out. |
| Voice choice | `apps/web/src/read-aloud/pick-voice.ts` | Pure. Voices and locale in; `ok` or `no-voice` out. |
| Speech controller | `apps/web/src/read-aloud/speech-controller.ts` | Logic over a `SpeechEngine` interface. No browser globals. |
| Speech adapter | `apps/web/src/read-aloud/speech-adapter.ts` | The only file that reads `speechSynthesis`. |
| Read aloud hook | `apps/web/src/read-aloud/use-read-aloud.ts` | Ties controller to React; stops on screen change. |
| Share adapter | `apps/web/src/help/share-adapter.ts` | The only file that reads `navigator.share` and `navigator.clipboard`. |
| Report online + family text | `apps/web/src/help/report-online.ts`, `family-message.ts` | Pure. |
| Live region and focus | `apps/web/src/a11y/announcer.tsx`, `use-screen-focus.ts` | One live region in `App`. |

`packages/core` is not touched.

## 2. Design tokens

### 2.1 Colour (night sky, design-system.md)

| Token | Hex | Role |
| --- | --- | --- |
| `--color-ink` | `#0E1021` | Page background |
| `--color-panel` | `#1A1D36` | Input and card background (as already used) |
| `--color-moon` | `#E8E6F2` | Body text, focus ring |
| `--color-flame` | `#F2B84B` | Primary button, call button, links |
| `--color-ember` | `#E07A3F` | Notice border only (no text) |
| `--color-mist` | `#8C90B3` | Hint text, input border |
| `--color-calm` | `#6FCF97` | Confirmed text, finale border |

The hex values do not change from `app.css`, so the look stays the same and the old pairs stay valid.

### 2.2 Contrast pairs (relative luminance L: Ink 0.0057, Panel 0.0137, Moon 0.8016, Flame 0.5365, Ember 0.3012, Mist 0.2879, Calm 0.5022)

Ratio = (L1 + 0.05) / (L2 + 0.05). Text pairs need 4.5. Non-text pairs need 3.

| Pair (foreground on background) | Use | Ratio | Minimum | Pass |
| --- | --- | --- | --- | --- |
| Moon on Ink | body text | 15.3 | 4.5 | yes |
| Moon on Panel | input text | 13.4 | 4.5 | yes |
| Flame on Ink | secondary button text, links | 10.5 | 4.5 | yes |
| Flame on Panel | links in cards | 9.2 | 4.5 | yes |
| Ink on Flame | primary button text | 10.5 | 4.5 | yes |
| Mist on Ink | hint, progress, disabled text | 6.1 | 4.5 | yes |
| Mist on Panel | hint inside input area | 5.3 | 4.5 | yes |
| Calm on Ink | confirmed text | 9.9 | 4.5 | yes |
| Calm on Panel | confirmed text in card | 8.7 | 4.5 | yes |
| Ink on Moon | pressed language and text size chip (new, see 4.1) | 15.3 | 4.5 | yes |
| Moon on Ink | focus ring | 15.3 | 3 | yes |
| Moon on Panel | focus ring inside inputs | 13.4 | 3 | yes |
| Mist on Ink | input border | 6.1 | 3 | yes |
| Ember on Ink | notice border | 6.3 | 3 | yes |
| Calm on Ink | finale border | 9.9 | 3 | yes |

Known bad pair, not allowed: Mist on Flame is 1.74 (hero-path fix kept). Mist text on a Flame background is banned;
the test lists it as a forbidden pair. All pairs have a ratio far above 4.5, so the rule "large text 3:1" never has
to be used. Contrast does not change with text size, so "every size" is met by tokens and checked by axe at three
sizes.

### 2.3 Type scale (R5.3)

The root font size is set on `html` by the `data-text-size` attribute. Everything else is in `rem`.

| Text size | Button | `html` font-size | Body | h1 (2rem) | h2 (1.5rem) |
| --- | --- | --- | --- | --- | --- |
| `normal` | A | 16 px (100%) | 16 px | 32 px | 24 px |
| `large` | A+ | 20 px (125%) | 20 px | 40 px | 30 px |
| `largest` | A++ | 24 px (150%) | 24 px | 48 px | 36 px |

Tokens: `--font-body: 1rem`, `--font-small: 0.875rem` (used only for the helpline name; at `normal` this is 14 px, so
it is raised to `1rem`; no text below 16 px, R5.3), `--font-h1: 2rem`, `--font-h2: 1.5rem`, `--font-h3: 1.125rem`,
`--line-body: 1.5`. The helpline name moves from 0.875rem to 1rem (a change from `app.css`).

### 2.4 Spacing, radius, tap target, focus, motion

- Spacing: `--space-1: 0.25rem`, `--space-2: 0.5rem`, `--space-3: 0.75rem`, `--space-4: 1rem`, `--space-5: 1.5rem`,
  `--space-6: 2rem`. They are in `rem`, so they grow with the text size.
- Radius: `--radius-1: 0.5rem`, `--radius-2: 0.75rem`.
- Tap target: `--tap-min: max(48px, 3rem)`. Every `.button`, checkbox row, input and link-as-button uses
  `min-height: var(--tap-min)` and `min-width: var(--tap-min)`. At `largest` it is 72 px.
- Focus ring: `--focus-width: 3px`, `--focus-color: var(--color-moon)`, `--focus-offset: 2px`. `outline` only (never
  removed). The ring sits outside the control on the page colour, so its neighbour is Ink or Panel (see 2.2).
- Motion: `--motion-fast: 150ms`, used only for `background-color` and `opacity` transitions. A media query
  `@media (prefers-reduced-motion: reduce)` sets `--motion-fast: 0ms` and `*{ animation: none; transition: none }`.
  No animation exists on victim screens at all.

### 2.5 Layout at 360 px with `largest` (R1.9)

- Content width is 360 minus 2 x 24 px padding = 312 px. `overflow-wrap: anywhere` stays on `body`.
- `.helpline` bar uses `flex-wrap: wrap`, so the name and the call button stack. `main` bottom padding becomes
  `calc(var(--tap-min) * 3 + var(--space-6))`, so the fixed bar never hides content.
- `.lang` and the text size group use `flex-wrap: wrap`. No fixed widths in `px` except the tap-target minimum.
- `img`, `svg` have `max-width: 100%`.

### 2.6 Calm visuals (R5.5)

Only the palette above, a soft moon glyph (an inline SVG, `aria-hidden`) beside the shell title, and nothing
animated. No gradients (axe cannot read contrast on them and they add no meaning). The `/judge` route is not built.

## 3. Text size and preferences

```ts
type TextSize = 'normal' | 'large' | 'largest';
interface Preferences { readonly locale: AppLocale; readonly textSize: TextSize }
```

- `parsePreferences(raw: string | null): Preferences` is total: any bad input (null, empty, not JSON, wrong types,
  `__proto__` keys, unknown values) returns the defaults `{ locale: 'en', textSize: 'normal' }`. It reads only the two
  known keys with `Object.hasOwn`. It never throws.
- `serialisePreferences(p): string` returns JSON of the two fields only.
- `use-preferences.ts` holds state with `useState(() => load())`. `load` calls `browserStorage(...)` inside try/catch;
  on any throw it returns the defaults. Each save is in try/catch too. A caught error maps to the code `E-STORAGE`
  (reliability table) but shows nothing here and logs nothing: a lost preference never blocks the person (R1.3).
  The catch block is not broad: it wraps only the two storage calls.
- The storage key is `clawback.prefs.v1`. It holds no case data, so it is not part of the case log.
- The first render applies the size: `App` calls `use-preferences` before returning JSX, and `document.documentElement`
  gets `data-text-size` in the `useLayoutEffect` of the first render (before paint), so no frame shows the wrong size.
  `index.html` is not changed. (Server render does not exist.)
- Language and text size are separate state values saved together. Changing one never resets the ritual session
  (i18n.md rule 4); the session is held in `HeroApp` as before.
- `TextSizeControl` renders `<div role="group" aria-label={t('text.size.label')}>` with three `button`s, text "A", "A+",
  "A++" (not translated, like language names), each with `aria-label` from `text.size.*` and `aria-pressed`. A pressed
  chip uses Ink on Moon (15.3:1) and also shows a check mark glyph, so the state is not colour alone (R3.7).
- Placement: in the shell, in the same row group as the language buttons, above the screen region (R1.1).

## 4. Read aloud

### 4.1 What to read: a pure function per screen

```ts
type ReadScreen =
  | { readonly id: 'gate' }
  | { readonly id: 'check' }
  | { readonly id: 'check-stop' }
  | { readonly id: 'check-none' }
  | { readonly id: 'preview' }
  | { readonly id: 'preview-error' }
  | { readonly id: 'ritual-start' }
  | { readonly id: 'step'; readonly stepId: string }
  | { readonly id: 'finale' };
interface Script { readonly title: string; readonly instruction: string; readonly action: string }
function whatToRead(screen: ReadScreen, t: Translate, pack: Pack | null): Script;
function scriptText(script: Script): string; // title + ". " + instruction + ". " + action
```

The function only calls `t(key)` for catalog keys and reads the step title and step reason from existing keys. It
never receives typed values, `view.details`, `ackRef` or pasted text, so it cannot read them (R2.10). The table:

| Screen | Title key | Instruction key | Main button key | Tab order (R3.4) |
| --- | --- | --- | --- | --- |
| gate | `gate.question.title` | `read.gate.instruction` (new) | `gate.answer.yes` | text size, language, Read aloud, country picker, Yes, No, helpline |
| check | `gate.check.title` | `gate.check.intro` | `gate.check.cta` | as above, five ticks, Check, Back |
| check-stop | `gate.stop.title` | `gate.stop.body` | `gate.check.back` | Read aloud, Back, report online, helpline |
| check-none | `gate.none.title` | `gate.none.body` | `gate.check.back` | Read aloud, Back, helpline |
| preview | `picker.preview.label` | `preview.body` | `preview.back` | picker, contacts, Back, Read aloud, helpline |
| preview-error | `preview.error.title` (new) | `preview.error.next` (new) | `preview.back` | Read aloud, Back to India, helpline |
| ritual-start | `ritual.start.title` | `ritual.start.body` | `ritual.start.cta` | Read aloud, I lost money, helpline |
| step | the step title key `ritual.step.<id>.title` | the step reason `step.<id>.why`, else `ritual.step.generic.why` | the step main button key from `step-content.ts` | Read aloud, step controls, helpline |
| finale | `ritual.finale.title` | `ritual.finale.body` | `ritual.finale.done` (new, "Close", only if the existing finale has no button; else the first existing button key) | Read aloud, helpline |

Task 3.1 confirms each existing key by reading `en.json` and `step-content.ts`; where a key does not exist the task
adds it (en and te). Words that are shown only in the pack (for example UK step titles) are read through `pack.messages`
in the pack language, as `previewText` already does; if the pack has no text in `te`, the Script is English and
`script.lang` is `'en'` (see 4.4).

`ReadScript` also carries `lang: 'en' | 'te'`, the language of the text actually produced.

### 4.2 Speech engine interface and adapter

```ts
interface VoiceInfo { readonly lang: string; readonly localService: boolean }
interface SpeechEngine {
  voices(): readonly VoiceInfo[];
  speak(text: string, lang: string, onEnd: () => void): void;
  cancel(): void;
  onVoicesChanged(listener: () => void): () => void; // returns the remove function
}
```

- `speech-adapter.ts` exports `createSpeechEngine(host: { speechSynthesis?: SpeechSynthesis } ): SpeechEngine | null`.
  It is the only file that names `speechSynthesis`. `main.tsx` or `use-read-aloud.ts` passes `window` in the browser; a
  test passes a plain object, or the controller tests use the fake engine and never need the adapter at all.
  `null` means "unsupported" (R2.7).
- `voices()` maps `getVoices()` to `VoiceInfo`. `speak` builds a `SpeechSynthesisUtterance`, sets `lang`, and picks
  the first local voice for the language as `utterance.voice`. `onend` and `onerror` both call `onEnd`.
- `pickVoice(voices, locale)` (pure): returns `'ok'` when some voice has `localService === true` and its `lang`
  (lowercased, `_` turned to `-`) equals the locale code or starts with `<code>-`; otherwise `'no-voice'`. Voices with
  `localService === false` are never used (Chrome cloud voices send text to a server, R2.5).
- Honest limit: some phones show no local Telugu voice. Then the person sees the no-voice path. This is written in
  `docs/ACCESSIBILITY.md`.

### 4.3 Speech controller (pure logic over the interface)

```ts
type ReadState = 'idle' | 'reading' | 'no-voice' | 'unsupported';
createSpeechController(engine: SpeechEngine | null): {
  state(): ReadState; // 'unsupported' when engine is null
  start(text: string, lang: 'en' | 'te'): ReadState; // only called from a button press
  stop(): void;      // cancel, state back to 'idle'
  subscribe(listener: () => void): () => void;
}
```

- `start` calls `engine.cancel()` first (no queue), then if `pickVoice(engine.voices(), lang) === 'no-voice'` it sets
  `no-voice` and does not speak. Otherwise it speaks and sets `reading`; `onEnd` sets `idle`.
- Voices are sometimes empty until `voiceschanged` fires. The controller listens for `onVoicesChanged` and re-checks
  once; an empty list at press time means `no-voice` (never a silent failure).
- The controller never calls `start` by itself. There is no code path from render, effect or navigation to `start`
  (R2.3). `use-read-aloud.ts` calls `start` only inside the button's `onClick`.
- `stop()` is called by: the "Stop reading" button; an effect cleanup that depends on the screen id and locale (so
  every screen or language change stops speech); and `document.visibilitychange` when hidden (R2.4).

### 4.4 No-voice path

State `no-voice` shows, in the screen's help area and inside the live region: `read.noVoice` ("This phone has no
voice for this language.") and a button `read.noVoice.english` ("Read in English"). The English button calls
`start(scriptText(whatToRead(screen, tEn, pack)), 'en')`, where `tEn` is the translator for `en`, so the Script is
rebuilt in English. If `en` also has no local voice, the state shows `read.unsupported`-style text
("This phone cannot read aloud. The words are on the screen.") without the English button. The visible screen text
stays in the person's language the whole time (language is not switched).

State `unsupported` hides the button and shows `read.unsupported` once as a hint line.

### 4.5 The button

`ReadAloudButton` (ui-kit) props: `state`, `labels` (`read`, `stop`), `onRead`, `onStop`. It renders a `button`
with a speaker icon (`aria-hidden`) and the visible label. While `reading` it shows the stop label with a stop icon
and `aria-pressed` is not used (the label changes instead). It is a secondary button (R1.7). The live message
`read.reading` ("Reading now.") is written to the announcer once when the state becomes `reading`.

## 5. Icons (R2.8)

Original shapes in a 24 x 24 viewBox, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, rounded caps, so
colour follows the text colour and passes the same contrast. No third-party icon set, no brand shapes, no spooky
shapes. Each is a component `XIcon({ size })` with `aria-hidden="true"` and `focusable="false"`, no `title`.

| Icon file | Shape | Used beside |
| --- | --- | --- |
| `phone-icon.tsx` | a handset outline | helpline call |
| `globe-icon.tsx` | a circle with one meridian | Report online |
| `speaker-icon.tsx` | a small box with two arcs | Read aloud |
| `stop-icon.tsx` | a rounded square | Stop reading |
| `share-icon.tsx` | three dots joined by two lines | Share this message |
| `copy-icon.tsx` | two overlapping rounded squares | Copy this message |
| `check-icon.tsx` | a tick | Yes, Check, chosen state, done |
| `arrow-left-icon.tsx` | a left arrow | Back |
| `arrow-right-icon.tsx` | a right arrow | main "next" action, I lost money |
| `moon-icon.tsx` | a crescent | shell header only (decorative) |

`Button` gets an optional `icon?: ReactNode` prop placed before the children inside the button. The helpline `a`
tag and the `ContactCard` link use the same slot through a small `ActionLabel` helper in ui-kit.

## 6. Cannot call? Report online and the Family message (R4)

- `reportOnline(pack: Pack): { name: string; url: string; sourceUrl: string; asOf: string } | null` (pure): walks the
  pack steps in order and returns the first contact of `type: 'url'` that a step references through `contactRef`;
  if none, the first `url` contact in `pack.contacts`; else `null`. India resolves to `cybercrime.gov.in`
  (`ncrp-portal`), the UK to Report Fraud (`report-fraud`). Both are already official-domain checked by the packs validator.
- `familyMessage(t, helpline, portal): string` builds the text from `help.family.text` with `{helpline}` and
  `{portal}` only. It takes no case data in its parameter list, so it cannot include any (R4.4).
- `HelpBlock` (ui-kit) renders a `section` with heading `help.noCall.title` ("Cannot call? Report online"), the
  report-online link with the globe icon, its source link and checked date, the Family message in a read-only
  `<p>`, and a Share or Copy button (check icon after copy).
- `share-adapter.ts`: `shareText(host, text): Promise<'shared' | 'copied' | 'failed'>` (host is a small object with
  optional `share` and `clipboard`). Order: `share` if present, else `clipboard.writeText`, else `'failed'`. Errors from
  the user closing the share sheet (`AbortError`) map to `'failed'` with no message; the message text stays visible.
  A caught error maps to a code and shows `help.family.copyFailed` ("Could not copy. Select the message and copy it
  yourself."). Nothing is sent by the app (R4.6).
- Where it shows: the `HelplineBar` becomes `HelplineBar` + the same `HelpBlock` in the screen. To keep the bar slim,
  the bar gets a second link "Report online" beside the call button (same row), and `HelpBlock` with the family
  message opens in a `<details>` on every screen with a call action (summary text `help.noCall.title`). The bar link
  is always visible (no extra tap, R4.1); the family message is one tap away inside `details`. Hygiene test: every
  render of `HelplineBar` contains the report-online link when `reportOnline(pack)` is not null.
- Screens with a call action: all ritual screens (IN 1930), Preview for GB (pack helpline), the preview error (IN
  1930). US has no call action; it shows the bank text only, so nothing is added.
- Offline: the link is a plain `a href`; the pack is bundled; no fetch (R4.7).

## 7. Screen reader support (R3)

- `AnnouncerProvider` in `App`: one `<div role="status" aria-live="polite" className="visually-hidden">` (the
  `.visually-hidden` class is clip-based, no `display:none`). `useAnnounce()` sets its text. Error Notices keep
  `role="alert"` only in `Notice`; the announcer is not used for the same error (R3.6).
- Focus on screen change: `useScreenFocus(screenId)` runs in a `useEffect` keyed by the screen id and focuses the
  `h2` with `ref` and `tabIndex={-1}`, skipping the very first render so the page load does not steal focus from the
  browser's own start. It also sets the announcer text to `a11y.screenChanged` with the title.
  Each victim screen gets `h2 ref` through a small `ScreenHeading` component in ui-kit.
- The `Gate` and `Check` today use headings; task 5.1 reads each screen and replaces any `div` click target.
- Form controls: checkbox rows (`Check`) are `<label>` + `<input type="checkbox">`, already labelled. Fields keep their
  `label` and use `aria-describedby` for hints and `aria-invalid` for E-VALIDATION.
- `lang`: `html lang` is set (exists); pack text keeps its own `lang` attribute (exists in `CountryPreview`).
- Braille: nothing extra to build. Braille displays follow the screen reader's output, so semantic HTML and labels are
  the support. `docs/ACCESSIBILITY.md` says so and says the app does not render braille.
- Keyboard-only walk: all controls are native `button`, `a`, `input`. No positive `tabindex`. Hygiene test greps
  victim screen sources for `tabIndex={` with a positive number and for `onClick` on a non-button element.

## 8. Item (g): preview error screen (R6)

`hero-app.tsx` today returns a bare `Notice` with the generic error and one button when the pack does not load.
Change it to a `PreviewError` component: `h2` (`preview.error.title`: "This preview did not load."), the generic
calm message, one next action "Back to India", `ReadAloudButton`, and the India `HelplineBar` taken from
`context.pack` (the loaded India pack in `RitualContext`; `view.helpline` is not used because the session may not be
open). If `context` has no pack (the existing `context.ok` false path in `App`), `App` renders the error text plus
a static offline link `tel:1930` built from a constant in `ritual-context.ts` fallback (task 6.2 reads that file first).

## 9. New and changed strings (en; te are AI drafts, T-162)

| Key | English | Telugu (draft) |
| --- | --- | --- |
| `text.size.label` | Text size | అక్షరాల పరిమాణం |
| `text.size.normal` | A, Normal text size | A, సాధారణ పరిమాణం |
| `text.size.large` | A+, Large text size | A+, పెద్ద పరిమాణం |
| `text.size.largest` | A++, Largest text size | A++, అతి పెద్ద పరిమాణం |
| `read.button` | Read aloud | గట్టిగా చదవండి |
| `read.stop` | Stop reading | చదవడం ఆపండి |
| `read.reading` | Reading now. | ఇప్పుడు చదువుతోంది. |
| `read.noVoice` | This phone has no voice for this language. | ఈ ఫోన్‌లో ఈ భాషకు గొంతు లేదు. |
| `read.noVoice.english` | Read in English | ఇంగ్లీషులో చదవండి |
| `read.unsupported` | This phone cannot read aloud. The words are on the screen. | ఈ ఫోన్ గట్టిగా చదవలేదు. మాటలు తెరపై ఉన్నాయి. |
| `read.gate.instruction` | Choose Yes or No. | అవును లేదా కాదు ఎంచుకోండి. |
| `help.noCall.title` | Cannot call? Report online | కాల్ చేయలేరా? ఆన్‌లైన్‌లో ఫిర్యాదు చేయండి |
| `help.reportOnline` | Report online | ఆన్‌లైన్‌లో ఫిర్యాదు చేయండి |
| `help.family.text` | I think I was targeted by a scam. I cannot call right now. Please call {helpline} for me. You can also report online at {portal}. | నాపై మోసం జరిగినట్లు అనిపిస్తోంది. నేను ఇప్పుడు కాల్ చేయలేను. నా కోసం {helpline} కు కాల్ చేయండి. {portal} లో ఆన్‌లైన్‌లో కూడా ఫిర్యాదు చేయవచ్చు. |
| `help.family.share` | Share this message | ఈ సందేశం పంపండి |
| `help.family.copy` | Copy this message | ఈ సందేశం కాపీ చేయండి |
| `help.family.copied` | Message copied. You can send it yourself. | సందేశం కాపీ అయింది. మీరే పంపవచ్చు. |
| `help.family.copyFailed` | Could not copy. Select the message and copy it yourself. | కాపీ కాలేదు. సందేశాన్ని ఎంచుకుని మీరే కాపీ చేయండి. |
| `help.family.hint` | You send it yourself. We never send it for you. | మీరే పంపండి. మేము మీ తరపున పంపము. |
| `a11y.screenChanged` | Now showing: {title} | ఇప్పుడు చూపుతోంది: {title} |
| `preview.error.title` | This preview did not load. | ఈ ప్రివ్యూ తెరవలేదు. |
| `preview.error.next` | You can go back to India, or call the helpline now. | మీరు భారతదేశానికి తిరిగి వెళ్లవచ్చు, లేదా ఇప్పుడు హెల్ప్‌లైన్‌కు కాల్ చేయవచ్చు. |

`lint_copy` result on the English strings: see the journal line (PASS, 16 Nov 2026, called through the
`clawback-pack-validator` MCP server). A sentence-length test (R1.10) covers all new `en` values. The Family message
sentence "Please call {helpline} for me." is fine: no "must", no promise.

## 10. Error states (reliability steering)

| Code | Where | User sees | System does |
| --- | --- | --- | --- |
| E-STORAGE | preferences load or save throws | nothing | keep in memory, no log |
| E-SPEECH-UNSUPPORTED (new, UI-only) | no `speechSynthesis` | "This phone cannot read aloud. The words are on the screen." | hide the button |
| E-SPEECH-NO-VOICE (new, UI-only) | no local voice for the language | "This phone has no voice for this language." + Read in English | no speech |
| E-SHARE-FAILED (new, UI-only) | share and copy both fail | "Could not copy. Select the message and copy it yourself." | message stays as text |

The three new codes are UI-state codes with no log line. Each gets a row in `docs/RELIABILITY.md` (task 7.2) and a test.

## 11. Test plan

| Test | File | Requirement |
| --- | --- | --- |
| Contrast for every listed pair; forbidden pair listed | `packages/ui-kit/src/contrast.test.ts`, `token-pairs.prop.test.ts` | R5.2, R5.8, P7 |
| `contrastRatio` known values (black on white 21) and symmetry | same | R5.8 |
| Preferences parse is total (P5), storage throws | `preferences.prop.test.ts` | R1.3 |
| `data-text-size` set on first render | `use-preferences.test.tsx` | R1.4 |
| Read aloud: zero `speak` without a press (P1) | `read-aloud.prop.test.ts` with the fake engine | R2.3 |
| Stops on screen and language change (P2), background | same | R2.4 |
| Script from catalog only; non-empty parts (P3); en and te | `what-to-read.prop.test.ts` | R2.2, R2.10 |
| `pickVoice` local only (P4) | `pick-voice.prop.test.ts` | R2.5, R2.6 |
| No-voice path and English offer; unsupported hides the button | `speech-controller.test.ts`, `read-aloud-button.test.tsx` | R2.6, R2.7 |
| Only the adapter names `speechSynthesis`; only share-adapter names `navigator.share` | `inclusive-hygiene.test.ts` | R7.2 |
| Report online per pack; family message has no digits except the helpline (P6) | `report-online.test.ts`, `family-message.prop.test.ts` | R4 |
| Share, copy, fail paths | `share-adapter.test.ts` | R4.5 |
| Icons are `aria-hidden`, have no `title` | `icons.test.tsx` | R2.8 |
| Banned spooky words in new strings and icon names; sentence length | `inclusive-hygiene.test.ts` | R5.5, R1.10 |
| Live region is unique; focus moves to the `h2` | `announcer.test.tsx`, `use-screen-focus.test.tsx` | R3.3, R3.6 |
| e2e: axe at three text sizes on every hero screen | `e2e/inclusive.spec.ts` | R1.6 |
| e2e: keyboard-only walk of the hero path | same | R3.4 |
| e2e: report-online link and family text next to every call action | same | R4.1 |
| e2e: no horizontal scroll at 360 px with `largest` | same | R1.9 |
| e2e: preview error screen has the 1930 bar (forced pack failure) | `e2e/inclusive.spec.ts` | R6.1 |

Existing tests are not edited except to add steps. Where an existing test counts buttons or text, the owner run
finds it; task 8.1 lists the likely ones (`hero-app.test.tsx`, `app.test.ts`, `shell.spec.ts`).

## 12. What this design does not do

- No sign-language video (AFTER_HACKATHON).
- No braille rendering.
- No speech recognition and no microphone (voice input stays deferred).
- No `/judge` route.
- No new dependency. Everything is React, CSS and browser APIs already in use.
