# Design Document

## Overview

ui-final-polish adds nine small changes on top of ui-calm-polish. It keeps the architecture: `HeroApp` owns the route, the View_Pointer and the Resume_Choice; `packages/core` is not touched; no pack, stored data or dependency changes.

Decisions the requirements left open, settled here:

| Question | Decision | Section |
| --- | --- | --- |
| Where does the Top_Bar live | One component drawn once by `HeroApp` above the screen, not inside each screen | C1 |
| What is a "start" screen | The Gate and the Resume_Choice. Back is hidden on both (owner confirmed) | C1 |
| Back on step 1 | Opens the start, like Home (owner confirmed) | C1 |
| How Back works | Back calls `history.back()` when the view has an earlier history entry, else the direct handler, so it matches Phone_Back | C1 |
| Focus after navigation | Every navigation (Home, Back, Phone_Back) moves focus to the new screen heading | C1 |
| Which screens get the bar | Main screens, the Check screen and the country previews. Error screens keep their own controls | C1 |
| How Home keeps the case | It only sets a web-state flag. It never calls `clearCase` or `saveCase` | C1 |
| Tint colour | `color-mix(in srgb, var(--color-flame) 10%, var(--color-panel))` in CSS. No new token | C2 |
| How PNG icons are made | A node script drives Chromium from `@playwright/test` (already a dev dependency) to draw the SVG | C5 |
| Where the new CSS goes | New small CSS files imported by the component that uses them, so waves never edit the same CSS file | File map |
| Seal_Stamp text | "Sealed" in normal case. No `text-transform` | C6 |
| New strings | en and te only. No Hindi catalog exists and no `hi.json` is created | C1 |

## Architecture

```mermaid
flowchart TD
  hero["hero-app.tsx<br/>route, pointer, homeOpen"] --> bar["nav/top-app-bar.tsx"]
  bar --> model["nav/top-bar-model.ts<br/>barModel, homePlan"]
  hero --> go["nav/view-transition.ts<br/>go(update)"]
  go --> flush["react-dom flushSync"]
  main["main.tsx"] --> cap["install-capture.ts"]
  cap --> hook["use-install-prompt.ts"]
  hook --> btn["install-button.tsx"]
  picker["country-picker.tsx<br/>radiogroup cards"] --> css["app.css"]
  brand["scripts/make-brand.mjs"] --> art["scripts/brand-art.mjs<br/>SVG text, plan"]
  brand --> out["public/icons, share.png"]
```

## Components and Interfaces

### C1: Top app bar (R1)

**Pure model, `apps/web/src/nav/top-bar-model.ts`** (no I/O):

```ts
export type BarScreen =
  | { kind: 'gate' } | { kind: 'resume' }
  | { kind: 'step'; index: number; total: number }
  | { kind: 'finale' } | { kind: 'card' } | { kind: 'packet' } | { kind: 'seal' }
  | { kind: 'check' } | { kind: 'preview' };
export interface BarModel {
  readonly labelKey: string;                       // catalog key
  readonly labelValues: { current?: number; total?: number };
  readonly showBack: boolean;
}
export function barModel(screen: BarScreen): BarModel;
export type HomeTarget = 'resume' | 'start';
export function homePlan(caseSaved: boolean): HomeTarget;   // saved -> 'resume', else 'start'
```

Rules: `showBack` is false for `gate` and `resume` and true for every other kind, including `check` and `preview`. For `step`, `current = clamp(floor(index) + 1, 1, max(total, 1))`, and `total = max(floor(total), 1)`. Non-finite and negative inputs give 1 of 1. The function is total, so `NaN`, `-0` and `Infinity` never throw.

**Component `TopAppBar`** (`apps/web/src/nav/top-app-bar.tsx`):

```tsx
export function TopAppBar(props: { t: Translate; model: BarModel; onBack: () => void; onHome: () => void }): JSX.Element;
```

Markup: `<nav className="top-bar" aria-label={t('nav.bar.region')}>` holding a Back `Button` (outline, `ArrowLeftIcon`, text `ritual.nav.back`), a `<p className="top-bar-label">` and a Home `Button` (outline, new `HomeIcon`, text `nav.bar.home`). The label is a `<p>`, not a heading, so the heading order of each screen is unchanged. When `showBack` is false the Back slot renders an empty spacer of the same width, so the label stays centred.

**Layout.** A grid `auto 1fr auto`, `position: sticky; top: 0` at normal and large text, `min-height: 48px`, `max-height: 64px`. Dated note, 22 Nov 2026 (owner accepted; matches `apps/web/src/app.css`): at the largest text size (A++) the top bar is `position: static`, so it scrolls away with the page. Reason: at A++ on a 640 px phone the fixed helpline bar takes about a third of the screen, and a sticky top bar on top of it left controls half hidden while scrolling (the axe target-size check found a control with only 6.2 px visible). Only the helpline bar stays fixed at A++. The two buttons use `min-width: 48px; min-height: 48px`, an icon of 20 px and a text name at a fixed `1rem` capped through `font-size: min(1rem, 18px)` so A++ does not grow the buttons past the row. The label uses `font-size: min(1.25rem, 20px)`, `line-height: 1.2`, at most two lines (`-webkit-line-clamp` is not used, because clamping hides text: the cap on size keeps two lines inside 64 px instead). Telugu is about 40% longer, so the label wraps to two lines and the buttons keep their width. All colours come from tokens. The e2e test is the authority for the one-row and 64 px claims; if a Telugu name is wider than expected, the builder shortens the Home or Back catalog string, not the 48 px target.

**Wiring in `hero-app.tsx`.**

- New state `homeOpen: boolean`. The Resume_Choice shows when `resumePending || (homeOpen && controller.opened)`. When `homeOpen` is true and no case is saved, the route is the Gate and the Gate shows.
- `handleHome`: `homePlan(controller.opened)`; set `homeOpen` true; no storage call. `handleBack` depends on the screen:

| Screen | Back does |
| --- | --- |
| Step 2 and later | `stepBack` (the ui-calm-polish R9 View_Pointer move) |
| Step 1 | Same as Home |
| Finale | Reopen the last step (pointer to the last index) |
| Case_Card | `handleBackToSteps` (existing) |
| Packet, Seal | Back to the Case_Card (existing `onBack`) |
| Check | Back to the Gate |
| Country preview | Back to India (same handler as the preview's primary button) |

**Back matches Phone_Back.** `handleBack` first asks whether the current view has an earlier history entry (a `viewDepth` counter kept by `HeroApp`, bumped on each push and lowered on popstate). If it has, Back calls `history.back()`, so the popstate path runs exactly as for Phone_Back. If not (first entry after a reload or a deep link), Back calls the direct handler from the table. Either way the person lands on the same screen Phone_Back would give.

**Focus after navigation.** Home, Back and Phone_Back all end in a screen change, and `useScreenFocus` moves focus to the new screen heading after the swap. The builder checks that the popstate path and the `history.back()` path both reach it.

- Any popstate-driven view change, "Continue where you left off" and a confirmed new case clear `homeOpen`. "Continue" does not reset the View_Pointer or the route, so Home then Continue returns to the screen the person left. After a reload the pointer is already `null`, so the existing behaviour (the frontier step) is unchanged.
- The in-screen "Back" button of `StepScreen` (the `nav-row` Back from ui-calm-polish) is removed, because the Top_Bar now holds it. "Skip for now", "Continue" and the stepper stay. The "Back to your steps" and "Back to your case card" buttons stay and become Outline_Buttons (C3).
- The Top_Bar is drawn on the Check screen and on every country preview. It is not drawn on `/judge` or the error screens.
- The in-screen "Back" (`gate.check.back`) on the Check screen is removed, because the Top_Bar holds Back. The key stays in the catalogs only if another file uses it; the builder searches and removes it from en and te when unused. The preview keeps "Back to India" (`preview.back`) as its primary button.
- Phone_Back is untouched: the history rules of ui-calm-polish R9.3 and R9.11 stand. The bar's Back calls the same handlers, which push history entries as before.

**Copy (en; te is an AI draft, native review pending).** `nav.bar.region` "Screen controls", `nav.bar.home` "Home", `nav.bar.start` "Start", `nav.bar.resume` "Your saved case", `nav.bar.step` "Step {current} of {total}", `nav.bar.finale` "Steps done", `nav.bar.card` "Case card", `nav.bar.packet` "Complaint packet", `nav.bar.seal` "Case seal", `nav.bar.check` "Check before you pay", `nav.bar.preview` "Country preview". Back reuses `ritual.nav.back`. The existing "Step N of M" progress line (`ritual-progress`) stays so existing tests keep passing, so the number shows twice on a step screen (owner accepted).

### C2: Country chooser (R2) and the Tint (R4)

`CountryPicker` keeps its props (`t`, `value`, `options`, `onChange`) so both callers are unchanged. New markup:

```tsx
<div className="picker" role="radiogroup" aria-labelledby="picker-label">
  <p id="picker-label" className="picker-label">{t('picker.label')}</p>
  {options.map((o) => (
    <label key={o.code} className="picker-card">
      <input type="radio" name="country" value={o.code} checked={o.code === value}
             onChange={() => onChange(o.code)} className="picker-input" autoComplete="off" />
      <span className="picker-text">{t(`picker.country.${o.code}`)}
        <span className="picker-note">{o.full ? t('picker.full.label') : t('picker.preview.label')}</span></span>
      {o.code === value && <CheckIcon size={24} />}
    </label>
  ))}
</div>
```

Native radios give arrow-key movement and one checked value for free. The input is visually hidden (the `sr-only` pattern) but stays focusable; the card shows focus through `.picker-input:focus-visible + ...` or `:focus-within` on the label, with the existing focus-ring token. The check icon is decorative (`aria-hidden`), the checked state is spoken by the radio.

CSS (`app.css`, task 3.5): `.picker { display: grid; gap: var(--space-2); grid-auto-rows: 1fr; }`, `.picker-card { display: flex; align-items: center; justify-content: space-between; min-height: 48px; width: 100%; padding: var(--space-3); border: 2px solid var(--color-mist); border-radius: var(--radius); background: var(--color-panel); }`, `.picker-card:has(.picker-input:checked) { border-color: var(--color-flame); background: var(--color-panel); background: color-mix(in srgb, var(--color-flame) 10%, var(--color-panel)); }`. The plain `background` line is the fallback for a browser without `color-mix`. Unselected cards also keep a 2 px border (a mist one), so selecting never shifts the layout. `.picker-label { overflow: visible; white-space: normal; margin: 0 0 var(--space-1); line-height: 1.5; }` so "Country" never clips. The cause of the old clipping was not read in this session. The builder first reads the current `.picker` and `#picker-label` rules and removes whatever sets a fixed height or `overflow`.

`:has()` is supported by current Chrome, Safari and Firefox. If it is missing the card still shows the check icon and the radio, so selection is not lost. This is a stated fallback.

**Tint contrast.** The mix at 10% of Flame `#1a5a9e` over Panel `#ffffff` is about `#E8EEF5`. Moon, Flame and Mist text on it are estimated above 4.5:1. The test computes the mix itself (sRGB linear blend of the two hex values, the percentage read from `app.css`) and checks Moon, Flame and Mist against `contrastRatio`. If a pair fails, the percentage goes down in steps of 2.

### C3: One filled button per screen (R3)

The ui-kit `Button` already has `variant` `primary` and `secondary`. The builder reads `packages/ui-kit/src/button.tsx` and the `.button-*` rules in `app.css` first. The change:

- `secondary` becomes the Outline_Button: transparent background, 2 px `--color-flame` border, `--color-flame` text, the existing focus ring. The pressed state (country cards no longer use it) keeps its look.
- A screen audit (table below) sets exactly one `variant="primary"` per screen. Where two are found, the lower-priority one becomes `secondary`.

| Screen | Primary | Outline |
| --- | --- | --- |
| Gate | "Yes, I have" (`gate.answer.yes`) | "No, not yet" |
| Check screen | "Check" (`gate.check.cta`) | None (Back is in the Top_Bar) |
| Resume_Choice | "Continue where you left off" | "Start a new case" |
| Step | "Done, next step" (`ritual.step.done`; reopened step: "Continue") | Skip for now, copy and read-aloud buttons |
| Finale | "See your case card" (`card.open.cta`) | Back to your steps, Start a new case |
| Case_Card | "Open the complaint packet" (`card.packet.cta`) | "Open the case seal", Back to your steps, Start a new case |
| Packet | "Back to your case card" (`card.back`) | Copy buttons, all outline |
| Seal | "Check the seal" (`seal.check.cta`) | "Back to your case card" |
| Country preview | "Back to India" (`preview.back`) | Language and read-aloud |
| New-case panel open | Unchanged (the screen's own primary) | Both panel buttons |

`NewCaseControl` changes its confirm button from "primary-looking" to `secondary`. Labels come from `en.json`. The builder re-checks each screen in the audit and reports any screen whose real primary differs from this table.

### C4: Palette and accent guards (R4)

No colour value changes. Two guard tests: `palette-unchanged.test.ts` holds the seven light and seven night hex values as literals (copied from `design-system.md`) and compares them to `tokens.css`. `accent-guard.test.ts` scans text files under `apps`, `packages`, `scripts`, `e2e` and `docs` for `5b3fd1` (any case) and allows it only in `apps/web/public/icons/logo.svg`, `apps/web/public/icons/favicon.svg`, `scripts/brand-art.mjs`, `scripts/brand-art.test.ts`, this spec folder and test files that name the colour.

### C5: Logo, icons, share image, meta (R5)

**Single source.** `scripts/brand-art.mjs` exports pure functions that return SVG text, so tests can check them without a browser:

```js
export const COLOURS = { blue: '#1A5A9E', white: '#FFFFFF', gold: '#F2B84B', goldDark: '#B86E00', goldRing: '#D98E0B', violet: '#5B3FD1', paper: '#F3F8FD' };
export function logoInner();                 // the symbol, viewBox 0 0 512 512, no outer <svg>
export function logoSvg();                   // <svg viewBox="0 0 512 512"> + logoInner()
export function anyIconSvg(size);            // symbol at 92% scale on a transparent background
export function maskableIconSvg(size);       // paper background + symbol scaled 0.8 about the centre
export function shareImageHtml();            // 1200x630 page: logo, name, one line
export function brandPlan();                 // list of { file, width, height, source } to write
```

**Logo geometry (a starting point; the builder refines by eye and checks 48 px).** All shapes are flat fills or plain strokes, one `<g id="...">` per part:

```svg
<g id="stopwatch">
  <rect x="216" y="40" width="80" height="36" rx="10" fill="#1A5A9E"/>
  <rect x="244" y="76" width="24" height="36" fill="#1A5A9E"/>
  <circle cx="256" cy="290" r="190" fill="#1A5A9E" stroke="#FFFFFF" stroke-width="4"/>
  <circle cx="256" cy="290" r="156" fill="#FFFFFF"/>
  <g stroke="#1A5A9E" stroke-width="12" stroke-linecap="round">
    <line x1="120" y1="290" x2="148" y2="290"/>
    <line x1="364" y1="290" x2="392" y2="290"/>
    <line x1="256" y1="398" x2="256" y2="426"/>
  </g>
  <circle cx="256" cy="290" r="12" fill="#1A5A9E"/>
</g>
<g id="return-arrow">
  <path d="M333.8 367.8 A110 110 0 0 0 311 194.7" fill="none" stroke="#5B3FD1" stroke-width="22" stroke-linecap="round"/>
  <polygon points="326,168.7 296,220.7 281.6,177.7" fill="#5B3FD1"/>
</g>
<g id="coin">
  <circle cx="256" cy="134" r="62" fill="#F2B84B"/>
  <circle cx="256" cy="134" r="46" fill="none" stroke="#D98E0B" stroke-width="6"/>
  <path d="M234 116H278M234 134H278M240 116H252C270 116 270 148 252 148H240L272 176" fill="none" stroke="#B86E00" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
</g>
```

The arc runs counter-clockwise (SVG `sweep-flag` 0) from the lower right, up the right side, and its head points up and left toward the coin at 12. The coin is drawn last, so the head touches it. The white 4 px outline on the blue body keeps the edge visible on a dark background. The ring colour `#1A5A9E` against `#FFFFFF` is 6.5:1 and against `#0E1021`, with the white hairline in between, the outline test uses the white stroke (21:1). The rupee mark is drawn as a path, not a font glyph, so it renders the same everywhere. Every stroke is at least 6 units in 512, which is 0.56 px at 48 px for the finest detail (ticks are 12 units, 1.1 px); the rule R5.2 asks for 2 px at 48 px, so the builder raises the tick and coin-mark strokes to at least 22 units (2 px at 48) or drops them. The test measures every `stroke-width` times 48 / 512 and expects at least 2, so the check decides (the ring `stroke-width="4"` hairline is excluded by id `edge`).

**Files written by `scripts/make-brand.mjs`** (run by the owner: `node scripts/make-brand.mjs`; it launches Chromium through `import { chromium } from '@playwright/test'` and screenshots an SVG page, so there is no new dependency):

| File | Size | Notes |
| --- | --- | --- |
| `apps/web/public/icons/logo.svg` | vector | `logoSvg()` |
| `apps/web/public/icons/favicon.svg` | vector | same symbol, no extras |
| `apps/web/public/icons/favicon-32.png` | 32 | for browsers without SVG favicons |
| `apps/web/public/icons/icon-192.png`, `icon-512.png` | 192, 512 | purpose `any`, transparent |
| `apps/web/public/icons/icon-192-maskable.png`, `icon-512-maskable.png` | 192, 512 | paper background, symbol scaled 0.8 (the safe zone is a circle of 40% radius; the crown top is at distance 216 of 256, times 0.8 is 173, inside 205) |
| `apps/web/public/icons/apple-touch-icon.png` | 180 | paper background |
| `apps/web/public/share.png` | 1200 by 630 | logo, "Clawback Hour", one line |

The share line (English only): "Calm, step-by-step help for the first hour after a scam payment." It makes no recovery promise. Share-image text colours are Moon and Flame hex values copied into `brand-art.mjs` (an asset script, not CSS). The existing `scripts/make-icons.mjs` and its test stay unchanged; the builder searches for what runs it and reports if a setup step would overwrite the new icons with the old placeholder.

**Meta and manifest.** `index.html` gets `<link rel="icon" type="image/svg+xml" href="/icons/favicon.svg">`, the 32 px PNG link, the apple-touch icon, and `og:type`, `og:site_name`, `og:title`, `og:description`, `og:image`, `og:image:width` 1200, `og:image:height` 630, `og:image:alt`, `twitter:card` `summary_large_image`, `twitter:title`, `twitter:description`, `twitter:image`, `twitter:image:alt`. Link previews need an absolute image URL. A small build-only Vite plugin in `vite.config.ts` (`socialMetaPlugin`, `transformIndexHtml`) fills `og:image`, `twitter:image` and `og:url` from `process.env.URL` (set by Netlify at build) or `process.env.VITE_SITE_URL`; when neither is set it writes the relative path and the build prints one calm warning line (open point 7). The meta text is English only, for crawlers (i18n exception, open point 8). `vite.config.ts` manifest: icons list the six PNGs (any 192 and 512, maskable 192 and 512), plus `description`. `workbox.globIgnores` adds `share.png` so the 1200 by 630 file is not precached. `includeAssets` adds `icons/*.svg`.

### C6: Paper card and Seal_Stamp (R6)

New `apps/web/src/case/paper.css`, imported by `case-card-screen.tsx`, `packet-screen.tsx` and `seal-screen.tsx`:

- `.paper`: `background: var(--color-panel); border: 1px solid var(--color-mist); border-radius: 4px; padding: var(--space-4); box-shadow: 0 1px 2px color-mix(in srgb, var(--color-moon) 25%, transparent);` with a calm top band (`border-top: 4px solid var(--color-flame)`). Rows inside use `border-bottom: 1px dashed var(--color-mist)` to look like ruled lines.
- `.seal-stamp`: `display: inline-block; transform: rotate(-6deg); padding: var(--space-1) var(--space-3); border: 3px double var(--color-calm); color: var(--color-calm); letter-spacing: 0.08em; font-weight: 700; border-radius: 6px;` No `url()`, no animation, no raw colour. Calm on Panel is 6.5:1.
- `@media print`: `.top-bar, .helpline, .button, .step-stepper { display: none }`, `.paper` loses the shadow and gets `border: 1px solid CanvasText`, `.seal-stamp` gets `border-color: CanvasText; color: CanvasText; print-color-adjust: exact`. Black and white printing keeps the double border, so the stamp needs no background.

The stamp shows only when the Case_Seal check is valid. The builder reads `seal-screen.tsx` first to find the valid state, and shows no stamp for a tampered demo. The label key `seal.stamp.label` "Sealed" and the sentence key `seal.stamp.note` "Locked on this device. If anything changes, the check will show it." are new. The stamp shows "Sealed" in normal case and the CSS has no `text-transform`, in line with `tone.md` (no all-caps).

### C7: Quality at 360 px (R7)

A reusable e2e helper `expectNoClippedText(page)` (in `e2e/fixtures.ts`) checks every element in `main` and the Top_Bar: when its computed `overflow` is not `visible`, `scrollWidth <= clientWidth + 1` and `scrollHeight <= clientHeight + 1`; `text-overflow: ellipsis` is not allowed on a text element; and `document.documentElement.scrollWidth <= window.innerWidth`. A matrix test visits Gate, Resume_Choice, steps 1 to 6, Finale, Case_Card, Packet, Seal and one preview, in en and te, at A++, and runs the helper and axe on each. `e2e/ui-final-polish.spec.ts` holds the R1 to R8 journeys.

### C8: Smooth changes and Install app (R8)

**View transitions, `apps/web/src/nav/view-transition.ts`:**

```ts
export function shouldAnimate(input: { supported: boolean; reducedMotion: boolean }): boolean; // supported && !reducedMotion
export function go(update: () => void): void;
```

`go` reads `typeof document.startViewTransition === 'function'` and `matchMedia('(prefers-reduced-motion: reduce)').matches` (both guarded, so Node tests and old browsers get a plain call). When `shouldAnimate` is true it calls `document.startViewTransition(() => { flushSync(update); })`; otherwise it calls `update()` once. `update` runs exactly once in all four cases. The type of `startViewTransition` is declared locally, so the build does not depend on the TypeScript DOM lib version. `HeroApp` wraps its screen-changing handlers (route changes, View_Pointer moves, Home) in `go`. `flushSync` makes the DOM change inside the callback, as the API needs; the builder checks that `useScreenFocus` still moves focus after the swap (its effect runs after the flush).

`apps/web/src/nav/view-transition.css` (imported by `view-transition.ts`'s caller `hero-app.tsx`): `::view-transition-old(root), ::view-transition-new(root) { animation-duration: 150ms; }` and `@media (prefers-reduced-motion: reduce) { ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none; } }`. The JS check already skips the call, so the CSS is a second guard.

**Install app.**

- `apps/web/src/install-capture.ts`, imported first by `main.tsx`: adds a `beforeinstallprompt` listener that calls `preventDefault()` and keeps the event in a module variable, and an `appinstalled` listener that clears it. This catches an event that fires before React mounts.
- `use-install-prompt.ts`: pure model `installModel(state, event)` with events `offered`, `installed`, `prompted`, `dismissed`; and a hook returning `{ canInstall, install }`. `install()` calls `event.prompt()` once, then clears the saved event whatever the answer, so the button hides and a second tap does nothing (idempotent, D79).
- `install-button.tsx`: an Outline_Button "Install app" with the hint "Opens like a normal app and works offline." Rendered by the shell footer area only, never by the Gate or a step (R8.5; the builder reads `app.tsx` and the shell to find the footer, open point 9). It never shows when `display-mode: standalone` matches.
- Keys: `install.cta`, `install.hint`. The browser offers the prompt only on browsers that support it, so Safari shows no button by design.

## Data Models

No stored data changes. New types only: `BarScreen`, `BarModel`, `HomeTarget`, an `InstallState` (`{ offered: boolean }`) and a `BrandFile` plan entry.

## Error Handling

No new error code. Each case maps to an existing row of `reliability-error-handling.md`.

| Failure | Code | User sees | System does |
| --- | --- | --- | --- |
| Home with a saved case | none | The Resume_Choice | Case untouched. Storage is read-only here |
| Case cannot be read at Home | existing restore-failed path | "We could not open your saved case." with "Start a new case" | Unchanged from ui-calm-polish |
| View Transitions API missing or reduced motion set | none | Screen changes at once | `go` calls `update()` once |
| `startViewTransition` rejects its promise | none | Screen already changed | The rejection is caught on `finished` and `ready` and dropped; no log of content |
| Install prompt missing | none | No "Install app" button | Nothing shown |
| `color-mix` or `:has()` missing | none | Selected card keeps the check icon and the border colour | CSS fallbacks in C2 |
| Share image URL not absolute at build | none (build warning) | Link previews may lack the image | Plugin writes the relative path and prints one line |

The helpline bar and the 1930 button stay on every Main_Screen. The Top_Bar (sticky at normal and large text, static at A++, see C1) and the fixed helpline bar leave at least 640 minus 64 minus the bar height for content on a 360 by 640 phone; the existing `--helpline-height` padding is unchanged.

## File Map

**R1:** new `apps/web/src/nav/top-bar-model.ts`, `top-app-bar.tsx`, `packages/ui-kit/src/icons/home-icon.tsx`; changed `hero-app.tsx`, `apps/web/src/ritual/step-screen.tsx`, `apps/web/src/app.css`, `en.json`, `te.json`.
**R2, R4 tint:** `apps/web/src/country/country-picker.tsx`, `apps/web/src/app.css`.
**R3:** `packages/ui-kit/src/button.tsx` (if the variant look lives there), `apps/web/src/app.css`, and the screens the audit names.
**R5:** new `scripts/brand-art.mjs`, `scripts/make-brand.mjs`, `apps/web/public/icons/*`, `apps/web/public/share.png`, root `package.json` (one script entry `brand`), changed `apps/web/index.html`, `apps/web/vite.config.ts`.
**R6:** new `apps/web/src/case/paper.css`; changed `case-card-screen.tsx`, `packet-screen.tsx`, `seal-screen.tsx`, `en.json`, `te.json`.
**R8:** new `apps/web/src/nav/view-transition.ts`, `view-transition.css`, `apps/web/src/install-capture.ts`, `use-install-prompt.ts`, `install-button.tsx`; changed `main.tsx`, `hero-app.tsx`, the shell footer file, `en.json`, `te.json`.
**Tests to update, never delete:** tests that find the in-step Back button, the picker as pressed buttons (`aria-pressed`), the manifest icon list, the `index.html` link tags, and any test that counts buttons or checks the variant class. The sweep in task 5.3 lists them.

## Correctness Properties

*A property is a characteristic that should hold across all valid executions. Properties 1, 2, 3, 4, 7, 8, 10 and 11 are fast-check properties with the factory-line edge values (negative zero, NaN, infinities, empty string, `__proto__` and `constructor` keys, very long strings, unicode and emoji, empty and nested arrays) and fixed example lists. The others are example or guard tests.*

### Property 1: The bar model is total and hides Back only on the Start_Screens
For all `BarScreen` values, including steps with `index` and `total` of `NaN`, `-0`, `Infinity`, negatives and fractions, `barModel` returns a label key that exists in en and te, `showBack` is false exactly for `gate` and `resume`, and for a step `1 <= current <= total` with integers.
**Validates: R1.2, R1.6**

### Property 2: Home never touches the case
For all case states and all sequences of Home, Back, Continue and popstate, the stored case text and the log equal their start values, and `homePlan(saved)` is `resume` iff `saved`.
**Validates: R1.3**

### Property 3: Exactly one country is chosen
For all option lists drawn from the three countries and all chosen values, the rendered chooser has one `radio` checked, one check icon, and every card has the same class list except the selected marker.
**Validates: R2.2, R2.3**

### Property 4: Text on the Tint meets contrast
For all Tint percentages found in `app.css`, Moon, Flame and Mist on the mixed colour are at least 4.5:1, and the mix uses only token names.
**Validates: R4.2**

### Property 5: Palette values and the accent are guarded
Example and scan tests: the 14 token values equal the literals; the Violet_Accent appears only in the allowed files.
**Validates: R4.1, R4.3, R4.4**

### Property 6: The logo obeys its drawing rules
Example tests on `logoSvg()`: no `<text`, gradient, `<image` or hand and ray ids; exactly one `return-arrow` group with a counter-clockwise arc (`sweep-flag` 0) in violet; only colours from `COLOURS`; every stroke at least 2 px at 48 px; the maskable symbol scale is at most 0.8; the PNG files in `brandPlan()` have the stated sizes (read from the PNG header).
**Validates: R5.1, R5.2, R5.3, R5.4**

### Property 7: A transition runs only when allowed, and the update runs once
For all `(supported, reducedMotion)` pairs, `shouldAnimate` equals `supported && !reducedMotion`, and `go` calls `update` exactly once and `startViewTransition` at most once.
**Validates: R8.1, R8.2**

### Property 8: Install is offered once
For all event sequences of `offered`, `installed`, `prompted` and `dismissed`, `canInstall` is true only after an unconsumed `offered`, `install()` calls `prompt` at most once per offer, and a second call does nothing.
**Validates: R8.3, R8.4**

### Property 9: One filled button per screen
Example tests over the screens in C3: each has exactly one `button-primary`, with the New_Case_Dialog open too.
**Validates: R3.1, R3.2, R3.4**

### Property 10: Back matches Phone_Back
For all screens with an earlier history entry and all navigation sequences, tapping Back lands on the same view and the same history position as `history.back()`; without an earlier entry, Back lands on the direct-handler screen of the C1 table.
**Validates: R1.5**

### Property 11: Focus follows navigation
For all sequences of Home, Back and Phone_Back, after each navigation `document.activeElement` is the heading of the new screen.
**Validates: R1.5**

## Testing Strategy

Property tests use `fcConfig()` from `test/fc`, no hard-coded seed, at least 100 runs, test names `ui-final-polish R<x>.<y>: ...` and the tag `Feature: ui-final-polish, Property <n>: <title>`. Playwright runs at 360 px and A++, in en and te, with axe on each screen. Print rules are tested by reading `@media print` rules from the CSS text. Brand PNG checks read the PNG header with `node:fs`; the image look is checked by the owner's eyes at 48 px on light and dark (reading proof is not running proof).

Commands the owner runs (`npm.cmd` and `npx.cmd`): `node scripts/make-brand.mjs`, `npm.cmd run typecheck`, the targeted `npx.cmd vitest run ...` lines in `tasks.md`, `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`, then `npx.cmd playwright test e2e/ui-final-polish.spec.ts`. Nothing is passing until the owner pastes the output.

## Open points for the owner

Answered by the owner and moved into the design: Back hidden on both start screens, Back on step 1 opens the start, the stamp reads "Sealed" in normal case, the bar covers the Check screen and previews, the duplicate step number stays, and the clipping cause is read by the builder first.

Still open:

1. **Share image URL.** It needs an absolute address. Netlify sets `URL` at build; if you build elsewhere, set `VITE_SITE_URL`.
2. **Meta text is English only** (crawlers do not use the app catalogs). Say if you want an exception note in `i18n.md`.
3. **Install button place.** The shell footer file is not read yet. If there is no footer, the builder reports instead of choosing.
4. **Telugu.** Every new Telugu string is an AI draft. The native review is the owner's.

## Gate check

See the end of `tasks.md`.
