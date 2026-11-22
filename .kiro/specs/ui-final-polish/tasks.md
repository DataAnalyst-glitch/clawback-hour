# Implementation Plan: ui-final-polish

## Overview

Nine changes on top of ui-calm-polish: top app bar (R1), country radio cards (R2), one filled button per screen (R3), palette guards (R4), logo, icons, share image and meta (R5), paper card and Seal_Stamp (R6), quality at 360 px (R7), view transitions and Install app (R8), code freeze records (R9). `packages/core` and the packs are not touched. No new dependency.

Method (factory-line, agent-team, testing steering):

- Tests first. `web-weaver` writes all tests in wave 0 and they start red. `pumpkin-smith` writes code in waves 1 to 5 and never edits a test file. `ghost-scribe` drafts the records in wave 6. No agent does two roles for one task.
- Agents run no commands and no git. Each task lists a Verify line that the OWNER runs with `npm.cmd` and `npx.cmd`. Nothing is passing until the owner pastes the output (no-spec-gaming rule 4).
- Test names carry the ID, for example `ui-final-polish R2.2: ...`. Property tests carry `Feature: ui-final-polish, Property <n>: <title>`, use `fcConfig()` from `test/fc`, no hard-coded seed, and include the factory-line edge values.
- Files that several tasks touch (`app.css`, `hero-app.tsx`, `en.json`, `te.json`) are edited in different waves, never in the same wave. New CSS goes in new files (`paper.css`, `view-transition.css`).
- Every new string is added to en and te only; no `hi.json` is created. Every new Telugu string is an AI draft; the owner reviews it (i18n rule 8). Every new en string passes `lint_copy`.
- Work happens on the branch `ui/final-polish`. The owner creates it and discards it to undo everything.
- This is a scope-lock exception under D102 (like D137 to D139), approved by the owner on 22 Nov 2026.

Kiro features used across the plan: spec task with requirement IDs; steering (tone, safety, i18n, testing, design-system, reliability, legal-safety); fast-check properties; custom agents `web-weaver`, `pumpkin-smith`, `ghost-scribe`; MCP `clawback-pack-validator` (`lint_copy`); skill `safety-review`; hooks H5 and H6 (already fired this session).

## Tasks

- [x] 1. Wave 0: write the failing tests (agent `web-weaver`)
  - [x] 1.1 Top app bar tests (R1)
    - Create `apps/web/src/nav/top-bar-model.prop.test.ts`: **Property 1** (`barModel` is total over edge values; `showBack` false exactly for `gate` and `resume`; step label `1 <= current <= total`; label keys exist in en and te) and **Property 2** (model part: `homePlan(saved)` is `resume` iff saved).
    - Create `apps/web/src/nav/top-app-bar.test.tsx`: Back and Home have text names, Back hidden when `showBack` is false but a spacer keeps the label centred, the label is a `<p>` and not a heading, no hard-coded string.
    - Create `apps/web/src/hero-app.home.test.tsx` (real `HeroApp` in `ritual/mini-render.testkit.ts`, in-memory storage): **Property 2** (state part: Home, Back, Continue and popstate sequences leave the stored case text and log equal; zero `removeItem` and `setItem` calls on Home); Home with a saved case shows the Resume_Choice; Home with no case shows the Gate; a popstate view change clears the Home flag; Continue after Home returns to the screen the person left.
    - In `top-bar-model.prop.test.ts` also cover the `check` and `preview` kinds (Back shown, label keys exist in en and te).
    - In `hero-app.home.test.tsx` add **Property 10** (Back lands on the same view and history position as `history.back()` when an earlier entry exists; otherwise on the direct-handler screen) and **Property 11** (after every Home, Back and Phone_Back, `document.activeElement` is the new screen heading). The Check screen no longer renders `gate.check.back`.
    - Create the catalog test `apps/web/src/ui-final-polish-catalog.test.ts` (new): it checks en and te only. `nav.bar.*` (including `nav.bar.check` and `nav.bar.preview`), `install.*`, `seal.stamp.*` exist in both with equal placeholders; no `hi.json` is required or created; no new en or te value contains "safe", "must", "urgent" or "guarantee".
    - Files: `apps/web/src/nav/top-bar-model.prop.test.ts`, `apps/web/src/nav/top-app-bar.test.tsx`, `apps/web/src/hero-app.home.test.tsx`, `apps/web/src/ui-final-polish-catalog.test.ts`.
    - Agent: `web-weaver`. Verify (owner, expected red): `npx.cmd vitest run apps/web/src/nav apps/web/src/hero-app.home.test.tsx apps/web/src/ui-final-polish-catalog.test.ts`
    - _Requirements: ui-final-polish R1.1 to R1.6_

  - [x] 1.2 Country chooser and Tint tests (R2, R4.2)
    - Create `apps/web/src/country/country-picker.radio.test.tsx`: **Property 3** (one checked radio, one check icon, equal card classes), `role="radiogroup"` with a name from `picker-label`, one `input[type=radio]` per option with a shared `name`, `onChange` fires with the code, no `aria-pressed`.
    - Create `apps/web/src/tint-contrast.prop.test.ts`: **Property 4** (reads the percentage from `app.css`, mixes Flame over Panel in sRGB, checks Moon, Flame and Mist against `contrastRatio` at least 4.5; the rule uses token names only).
    - Edit the existing picker tests (`country-picker.test.tsx` and any `gate`, `country-preview` test that uses `aria-pressed` or `button` for a country) to the radio roles. Keep every old assertion about which country is chosen.
    - Files: `apps/web/src/country/country-picker.radio.test.tsx`, `apps/web/src/tint-contrast.prop.test.ts`, existing picker tests.
    - Agent: `web-weaver`. Verify (owner, expected red): `npx.cmd vitest run apps/web/src/country apps/web/src/tint-contrast.prop.test.ts apps/web/src/gate`
    - _Requirements: R2.1, R2.2, R2.3, R2.5, R4.2_

  - [x] 1.3 Button hierarchy tests (R3)
    - Create `apps/web/src/primary-button.test.tsx` (**Property 9**, example form): render each screen in C3 (Gate, Resume_Choice, a step, a reopened step, Finale, Case_Card, Packet, Seal, a country preview, the open New_Case_Dialog) and expect exactly one element with the primary class. Read the real primary labels from the render and write them in the test.
    - Create `apps/web/src/outline-button-css.test.ts`: the secondary button rule has `border` of at least 2px, a transparent background and the focus ring rule exists.
    - Files: `apps/web/src/primary-button.test.tsx`, `apps/web/src/outline-button-css.test.ts`.
    - Agent: `web-weaver`. Verify (owner, expected red): `npx.cmd vitest run apps/web/src/primary-button.test.tsx apps/web/src/outline-button-css.test.ts`
    - _Requirements: R3.1, R3.2, R3.3, R3.4_

  - [x] 1.4 Palette and accent guard tests (R4)
    - Create `packages/ui-kit/src/palette-unchanged.test.ts` (**Property 5**, guard): the seven light and seven night values equal literals copied from `design-system.md` (light: `#f3f8fd #ffffff #14283c #1a5a9e #b4531a #4a5d70 #1e6b3a`; night: `#0E1021 #1A1D36 #E8E6F2 #F2B84B #E07A3F #8C90B3 #6FCF97`), and `[data-theme='night']` still exists.
    - Create `scripts/accent-guard.test.ts`: `5b3fd1` (any case) appears only in the allowed files of design C4.
    - Files: `packages/ui-kit/src/palette-unchanged.test.ts`, `scripts/accent-guard.test.ts`.
    - Agent: `web-weaver`. Verify (owner; green already except the accent guard before wave 1): `npx.cmd vitest run packages/ui-kit/src/palette-unchanged.test.ts scripts/accent-guard.test.ts`
    - _Requirements: R4.1, R4.3, R4.4_

  - [x] 1.5 Brand tests (R5)
    - Create `scripts/brand-art.test.ts` (**Property 6**): `logoSvg()` has no `<text`, gradient, `<image`, hand or ray ids; exactly one `return-arrow` group with violet fill and an arc whose `sweep-flag` is 0; only `COLOURS` hex values; every stroke at least 2 px at 48 px (ids marked `edge` excluded); `maskableIconSvg` symbol scale at most 0.8; `brandPlan()` lists the eight files and sizes of design C5; `shareImageHtml()` holds the product name and the story line and no word from the promise list.
    - Create `apps/web/src/brand-files.test.ts`: each PNG in `brandPlan()` exists with the right width and height (read from the PNG header with `node:fs`); `index.html` has the favicon links and every Open Graph and Twitter tag of design C5 with 1200 and 630; the manifest in `vite.config.ts` lists 192 and 512 `any` and `maskable` icons; `share.png` is in `globIgnores`.
    - Add to `apps/web/vite-plugins.test.ts` (existing, edit only): `socialMetaPlugin` writes absolute `og:image` when `URL` is set and the relative path with one warning line when not.
    - Files: `scripts/brand-art.test.ts`, `apps/web/src/brand-files.test.ts`, `apps/web/vite-plugins.test.ts`.
    - Agent: `web-weaver`. Verify (owner, expected red until the owner has run `node scripts/make-brand.mjs`): `npx.cmd vitest run scripts/brand-art.test.ts apps/web/src/brand-files.test.ts apps/web/vite-plugins.test.ts`
    - _Requirements: R5.1 to R5.5_

  - [x] 1.6 Paper and stamp tests (R6)
    - Create `apps/web/src/case/paper.test.tsx`: Case_Card and Packet carry the `paper` class; the Seal screen shows the stamp with the label key text when the seal is valid and none when the tamper demo shows a mismatch; the stamp has no interactive role.
    - Create `apps/web/src/case/paper-css.test.ts`: reads `paper.css`; no raw hex, no `url(`, no `animation`; the `.seal-stamp` rule has a `double` border and no `text-transform` (the stamp text is "Sealed" in normal case); an `@media print` block hides `.top-bar`, `.helpline`, `.button`; the print stamp uses `border-color` and not `background`.
    - Files: `apps/web/src/case/paper.test.tsx`, `apps/web/src/case/paper-css.test.ts`.
    - Agent: `web-weaver`. Verify (owner, expected red): `npx.cmd vitest run apps/web/src/case/paper`
    - _Requirements: R6.1 to R6.4_

  - [x] 1.7 Transition and install tests (R8)
    - Create `apps/web/src/nav/view-transition.prop.test.ts` (**Property 7**): over all `(supported, reducedMotion)` pairs `shouldAnimate` is `supported && !reducedMotion`; `go` calls `update` exactly once and `startViewTransition` at most once; no `document` or `matchMedia` gives a plain call; a throwing `finished` promise is dropped.
    - Create `apps/web/src/nav/view-transition-css.test.ts`: `view-transition.css` has a `prefers-reduced-motion: reduce` block with `animation: none`.
    - Create `apps/web/src/use-install-prompt.prop.test.ts` (**Property 8**): event sequences over `offered`, `installed`, `prompted`, `dismissed`; `prompt` called at most once per offer; a second `install()` does nothing; the button model shows nothing when no event was offered or in standalone mode.
    - Create `apps/web/src/install-button.test.tsx`: no button on the Gate or on a ritual step even when an offer exists; it shows in the shell footer when offered and is an Outline_Button.
    - Files: `apps/web/src/nav/view-transition.prop.test.ts`, `view-transition-css.test.ts`, `apps/web/src/use-install-prompt.prop.test.ts`, `apps/web/src/install-button.test.tsx`.
    - Agent: `web-weaver`. Verify (owner, expected red): `npx.cmd vitest run apps/web/src/nav apps/web/src/use-install-prompt apps/web/src/install-button`
    - _Requirements: R8.1 to R8.5_

  - [x] 1.8 End-to-end tests (R1 to R8, R7)
    - Add `expectNoClippedText(page)` to `e2e/fixtures.ts` (design C7).
    - Create `e2e/ui-final-polish.spec.ts` (360 px): (R1) the bar is on every Main_Screen, on the Check screen and on a country preview, with Back, label, Home on one row at A++, no in-screen Back on Check, "Back to India" is the preview's primary button, focus lands on the new heading after Home, Back and `page.goBack()`, Back and Phone_Back give the same view and history position, each button at least 48 by 48 px, bar height at most 64 px, Back hidden on the Gate and the Resume_Choice, Home with a saved case shows the Resume_Choice and `localStorage` case text is equal before and after, Back equals `page.goBack()` on a step; (R2) three radio cards of equal width and height, the checked one shows the check icon and a 2 px border, arrow keys move the choice, the "Country" label has `scrollHeight <= clientHeight` in Telugu at A++; (R3) exactly one primary button per screen; (R4) `/judge` still has `data-theme="night"`; (R5) the page head has the icon and share meta, the manifest lists the icons; (R6) the Seal screen shows "Sealed", print emulation (`page.emulateMedia({ media: 'print' })`) hides the bars and buttons; (R8) with `reducedMotion: 'reduce'` a screen change calls no `startViewTransition` (spy through `addInitScript`), with a stub `beforeinstallprompt` the "Install app" button shows in the footer and hides after one tap, and it never shows on the Gate.
    - Matrix test: every Main_Screen plus one preview, in en and te, at A++: `expectNoClippedText` and `expectNoAxeViolations`.
    - Files: `e2e/fixtures.ts`, `e2e/ui-final-polish.spec.ts`.
    - Agent: `web-weaver`. Verify (owner, after wave 5; reading proof only until then): `npx.cmd playwright test e2e/ui-final-polish.spec.ts`
    - _Requirements: R1 to R8_

  - [x] 1.9 Update existing tests (R7.4)
    - Existing unit and e2e tests that look for the in-step Back button, a country button with `aria-pressed`, the old icon list, the old `index.html` links, or a `button` count are edited to the new behaviour. No test is deleted and no assertion is weakened. The list comes from the sweep in 5.3; any test file found there is fixed here in place.
    - Files: found by the sweep in 5.3 (likely `e2e/no-dead-ends.spec.ts`, `e2e/hero-path.spec.ts`, `e2e/inclusive.spec.ts`, `apps/web/src/ritual/step-screen.nav.test.tsx`, `apps/web/src/hero-app.resume.test.tsx`).
    - Agent: `web-weaver`. Verify (owner): `npx.cmd vitest run apps/web/src` then `npx.cmd playwright test`
    - _Requirements: R7.4_

- [x] 2. Checkpoint: tests are red for the right reasons
  - The owner expects failures only from missing code or missing files. `npm.cmd run typecheck` lists only missing exports and props. Ask the owner if anything else fails.
  - Status, 22 Nov 2026: closed as owner-done. No red-run output was recorded in this spec; the check is superseded by the green CI run of PR #62 (3125 unit, 161 e2e; owner report).

- [x] 3. Waves 1 to 5: write the code (agent `pumpkin-smith`, never edits a test file)
  - [x] 3.1 Top bar model, component and icon (R1), wave 1
    - New `apps/web/src/nav/top-bar-model.ts` (`barModel`, `homePlan`, total over edge values), `apps/web/src/nav/top-app-bar.tsx`, `packages/ui-kit/src/icons/home-icon.tsx` (copy the pattern of `arrow-left-icon.tsx`). Add `nav.bar.*` keys to `en.json` and `te.json` (en text as in design C1; te AI draft).
    - Agent: `pumpkin-smith`. Verify (owner): `npx.cmd vitest run apps/web/src/nav apps/web/src/ui-final-polish-catalog.test.ts`
    - _Requirements: R1.1, R1.2, R1.4, R1.6_

  - [x] 3.2 Brand art and script (R5), wave 1
    - New `scripts/brand-art.mjs` (pure SVG and HTML text, `brandPlan`, geometry of design C5; refine by eye and by the 2 px rule) and `scripts/make-brand.mjs` (Chromium through `@playwright/test`, writes the files of the plan; writes SVG files without a browser). Add `"brand": "node scripts/make-brand.mjs"` to the root `package.json` scripts. Write `apps/web/public/icons/logo.svg` and `favicon.svg` from `logoSvg()`.
    - Search for what runs `scripts/make-icons.mjs`; report any setup step that would overwrite the new PNGs. Do not edit `make-icons.mjs` or its test.
    - The PNG files and `share.png` are written when the owner runs the script. Agents cannot run it.
    - Files: `scripts/brand-art.mjs`, `scripts/make-brand.mjs`, `apps/web/public/icons/logo.svg`, `apps/web/public/icons/favicon.svg`, `package.json`.
    - Agent: `pumpkin-smith`. Verify (owner): `node scripts/make-brand.mjs` then `npx.cmd vitest run scripts/brand-art.test.ts scripts/accent-guard.test.ts`; then look at `icon-192.png` and `favicon-32.png` on a white and a dark background and say if the logo is clear.
    - _Requirements: R5.1 to R5.4, R4.3_

  - [x] 3.3 Wire the bar into `HeroApp` (R1), wave 2
    - `hero-app.tsx`: `homeOpen` state; draw `TopAppBar` above the screen for every Main_Screen, the Check screen and country previews (bar kinds `check` and `preview`); `handleHome`, `handleBack` per the table in design C1: Back calls `history.back()` when the view has an earlier entry, else the direct handler; check that focus reaches the new heading after Home, Back and Phone_Back; remove the Check screen's in-screen Back (`gate.check.back`) and keep "Back to India" as the preview primary; clear `homeOpen` on popstate view changes, Continue and a confirmed new case; Continue no longer resets the pointer or route. `step-screen.tsx`: remove the in-screen Back button. `app.css`: `.top-bar` layout (design C1). Keep the progress line.
    - Files: `apps/web/src/hero-app.tsx`, `apps/web/src/ritual/step-screen.tsx`, `apps/web/src/app.css`.
    - Agent: `pumpkin-smith`. Verify (owner): `npm.cmd run typecheck` then `npx.cmd vitest run apps/web/src/hero-app apps/web/src/nav apps/web/src/ritual`
    - _Requirements: R1.1 to R1.5_

  - [x] 3.4 Meta, manifest and service worker (R5), wave 2
    - `apps/web/index.html`: icon links and Open Graph and Twitter tags (design C5). `apps/web/vite.config.ts`: `socialMetaPlugin`, manifest icons (192 and 512 `any`, 192 and 512 `maskable`), `description`, `includeAssets` with `icons/*.svg`, `globIgnores` with `share.png`.
    - Files: `apps/web/index.html`, `apps/web/vite.config.ts`.
    - Agent: `pumpkin-smith`. Verify (owner): `npx.cmd vitest run apps/web/src/brand-files.test.ts apps/web/vite-plugins.test.ts`
    - _Requirements: R5.5_

  - [x] 3.5 Country radio cards and Tint (R2, R4.2), wave 3
    - `country-picker.tsx` to the radiogroup markup of design C2 (props unchanged). `app.css`: `.picker`, `.picker-card`, `.picker-input`, `.picker-label`, the Tint rule with the plain-background fallback. First read the existing `.picker` and `#picker-label` rules and remove any fixed height or `overflow` that clipped "Country".
    - Files: `apps/web/src/country/country-picker.tsx`, `apps/web/src/app.css`.
    - Agent: `pumpkin-smith`. Verify (owner): `npx.cmd vitest run apps/web/src/country apps/web/src/tint-contrast.prop.test.ts apps/web/src/gate`
    - _Requirements: R2.1 to R2.5, R4.2_

  - [x] 3.6 View transitions (R8.1, R8.2), wave 3
    - New `apps/web/src/nav/view-transition.ts` (`shouldAnimate`, `go`, local types) and `view-transition.css`. `hero-app.tsx`: wrap screen-changing handlers in `go` and import the CSS. Check that `useScreenFocus` still moves focus after the swap.
    - Files: `apps/web/src/nav/view-transition.ts`, `apps/web/src/nav/view-transition.css`, `apps/web/src/hero-app.tsx`.
    - Agent: `pumpkin-smith`. Verify (owner): `npx.cmd vitest run apps/web/src/nav apps/web/src/hero-app apps/web/src/a11y`
    - _Requirements: R8.1, R8.2_

  - [x] 3.7 One filled button per screen (R3), wave 4
    - Read `packages/ui-kit/src/button.tsx` and the `.button-*` rules. Make `secondary` the Outline_Button (design C3). Audit every `variant="primary"` in `apps/web/src` and set exactly one per screen; `NewCaseControl` confirm becomes `secondary`. List each screen changed in the task note.
    - Files: `packages/ui-kit/src/button.tsx` (if needed), `apps/web/src/app.css`, the screens the audit names.
    - Agent: `pumpkin-smith`. Verify (owner): `npx.cmd vitest run apps/web/src/primary-button.test.tsx apps/web/src/outline-button-css.test.ts packages/ui-kit`
    - _Requirements: R3.1 to R3.4_

  - [x] 3.8 Install app (R8.3 to R8.5), wave 4
    - New `apps/web/src/install-capture.ts` (imported first in `main.tsx`), `use-install-prompt.ts`, `install-button.tsx`; keys `install.cta` and `install.hint` in en and te. Read `app.tsx` and the shell to find the footer and draw the button there only. If no footer exists, stop and report.
    - Files: `apps/web/src/install-capture.ts`, `use-install-prompt.ts`, `install-button.tsx`, `apps/web/src/main.tsx`, the shell footer file, `apps/web/locales/en.json`, `apps/web/locales/te.json`.
    - Agent: `pumpkin-smith`. Verify (owner): `npx.cmd vitest run apps/web/src/use-install-prompt apps/web/src/install-button`
    - _Requirements: R8.3, R8.4, R8.5_

  - [x] 3.9 Paper card and Seal_Stamp (R6), wave 5
    - New `apps/web/src/case/paper.css` (design C6), imported by `case-card-screen.tsx`, `packet-screen.tsx`, `seal-screen.tsx`. Add the `paper` class and, when the seal check is valid, the stamp with `seal.stamp.label` and `seal.stamp.note`. Read `seal-screen.tsx` first to find the valid state. Add the two keys to en and te.
    - Files: `apps/web/src/case/paper.css`, `case-card-screen.tsx`, `packet-screen.tsx`, `seal-screen.tsx`, `apps/web/locales/en.json`, `apps/web/locales/te.json`.
    - Agent: `pumpkin-smith`. Verify (owner): `npx.cmd vitest run apps/web/src/case`
    - _Requirements: R6.1 to R6.4_

- [x] 4. Checkpoint: code complete
  - The owner runs `npm.cmd run typecheck`, `node scripts/make-brand.mjs` and the targeted vitest lines above before wave 6. Ask the user if questions arise.

- [x] 5. Wave 6: records and sweep
  - [x] 5.1 Copy check through the MCP server
    - Run `lint_copy` (clawback-pack-validator) on the new keys in `en.json` and `te.json` (`nav.bar.*`, `install.*`, `seal.stamp.*`). Report findings; fixes go back to `pumpkin-smith` as a small task, then `lint_copy` runs again.
    - Agent: the main Kiro session runs the MCP tool. Verify (owner): read the report.
    - _Requirements: R1.6, R6.2, R8.3_

  - [x] 5.2 Records draft (R9)
    - `ghost-scribe` writes one file, `docs/evidence/overnight/2026-11-22-scribe.md`, with ready-to-paste text for: (0) a list of every new `te` key (`nav.bar.*`, `install.*`, `seal.stamp.*` and any other added key), each marked "AI draft, owner review", for the owner's native review; (a) the next decision line for `docs/DECISIONS.md` (read its end for the next free number; the last one read this session is D139) recording that ui-final-polish is the last code work, a scope-lock exception under D102, and the Freeze rule of R9.2; (b) the note for the planning list; (c) a journal line, a friction-log line if something went wrong, and a `KIRO_USAGE` row, each ending with the "Model: ..." field and "Est. Credits Used: pending". The agent may write only that overnight file, so the main Kiro session or the owner pastes the text into `docs/DECISIONS.md`, the planning list and the other records with an edit tool (not a shell replace, F-024).
    - Files: `docs/evidence/overnight/2026-11-22-scribe.md`; then `docs/DECISIONS.md`, the planning list (pasted).
    - Agent: `ghost-scribe`. Verify (owner): `Select-String -Path docs/DECISIONS.md -Pattern "ui-final-polish"` and `Select-String -Path the planning list -Pattern "Freeze"`
    - _Requirements: R9.1, R9.2_

  - [x] 5.3 Final sweep
    - Search `e2e`, `apps` and `packages` for tests that rely on the in-step Back button, `aria-pressed` on a country, `icon-192`, `icon-512`, `rel="icon"`, and any count of `button` roles. Each hit is fixed by `web-weaver` in place (task 1.9) or listed as unaffected. A non-test hit goes to `pumpkin-smith`.
    - Agent: `web-weaver` for tests, `pumpkin-smith` for source. Verify (owner): `Select-String -Path e2e,apps,packages -Pattern "aria-pressed|icon-192|icon-512|rel=.icon" -Recurse -Exclude node_modules,dist` then `npm.cmd run typecheck` then `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`
    - _Requirements: R7.4_

- [x] 6. Wave 7: final review and the Freeze
  - [x] 6.1 Safety review
    - Run the `safety-review` skill on the new copy, `top-app-bar.tsx`, `install-button.tsx`, the Seal_Stamp copy and the share-image story line: no blame, no fear, no promise of recovery, no "safe", Home never deletes, the helpline stays reachable with the Top_Bar present, no identifier on the share image. End with PASS or FAIL.
    - Agent: skill `safety-review` (a reviewer, not the builder). Verify (owner): read the verdict, then `npm.cmd run check:ci`.
    - _Requirements: R1.3, R5.4, R6.2_

  - [x] 6.2 Start the Freeze
    - The owner runs `npm.cmd run check:ci`, pastes the output, commits and pushes. From then on only a fix for a failing check, a failing test or a safety or legal finding is accepted, each with the owner's yes (R9.2).
    - Agent: none (owner). Verify (owner): the CI run is green.
    - Status, 22 Nov 2026: done by the owner. PR #62 merged to dev, CI green (3125 unit tests, 161 e2e tests; owner report). The Freeze holds from 22 Nov 2026 (D140). Two fixes came after the first CI runs, in vibe chats (PR #61 and PR #62), see `docs/kiro-journal.md` "Spec-driven vs vibe coding".
    - _Requirements: R9.1, R9.2_

## Notes

- Properties 1 to 11 are placed in tasks 1.1 to 1.7: 1, 2, 10 and 11 in 1.1, 3 in 1.2, 4 in 1.2, 5 in 1.4, 6 in 1.5, 7 and 8 in 1.7, 9 in 1.3.
- No agent runs git. The owner commits once per wave with a message such as `feat(web): top app bar (spec ui-final-polish, task 3.3)`.
- Credits: `Credits: pending | Task: ui-final-polish spec | Model: Auto (underlying model not shown)`

## Undo

The branch `ui/final-polish` is the undo. No stored data, event or pack changes, so no data step is needed.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "1.5", "1.6", "1.7", "1.8", "1.9"] },
    { "id": 1, "tasks": ["3.1", "3.2"] },
    { "id": 2, "tasks": ["3.3", "3.4"] },
    { "id": 3, "tasks": ["3.5", "3.6"] },
    { "id": 4, "tasks": ["3.7", "3.8"] },
    { "id": 5, "tasks": ["3.9"] },
    { "id": 6, "tasks": ["5.1", "5.2", "5.3"] },
    { "id": 7, "tasks": ["6.1", "6.2"] }
  ]
}
```
