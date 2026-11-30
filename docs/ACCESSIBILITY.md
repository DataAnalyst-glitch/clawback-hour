# Accessibility statement

Target: WCAG 2.2 level AA on every victim screen, for older adults, people who cannot read, blind people and deaf people. Specs: `.kiro/specs/inclusive-ui/`, `.kiro/specs/ui-calm-polish/`, `.kiro/specs/ui-final-polish/`.

Status words (truth pass, 22 Nov 2026):
- **Verified (CI)**: the named test exists and runs in the CI gate. CI run 46165256364 on PR #74 passed 3307 tests in 269 files and 174 e2e tests (owner report, 28 Nov 2026). No Lighthouse score is claimed.
- **Planned**: not built, or no test exists.

Automated checks do not replace a person using the app. A first manual TalkBack pass was done on 30 Nov 2026 (owner report, Android Chrome): headings and every button were read by name. It was not a full audit.

| Item | Status | Test |
| --- | --- | --- |
| Top bar on every main screen: Back, a label, Home, in one row, at most 64 px high. It is sticky at normal and large text. At the largest text size (A++) it is static and scrolls away, so it never covers a control that has focus (owner accepted, 22 Nov 2026) | Verified (CI) | `apps/web/src/nav/top-app-bar.test.tsx`, `e2e/ui-final-polish.spec.ts` (R1) |
| Country choice as radio cards: one checked card, a check icon as well as colour, arrow keys move the choice | Verified (CI) | `apps/web/src/country/country-picker.radio.test.tsx`, `e2e/ui-final-polish.spec.ts` (R2) |
| Tap targets at least 48 by 48 px, including the top bar buttons, at every text size | Verified (CI) | `e2e/inclusive.spec.ts` (R1.5), `e2e/ui-final-polish.spec.ts` (R1.4) |
| Text size A, A+, A++, saved with the language; no clipped text and no horizontal scroll at 360 px with A++, in English and Telugu | Verified (CI) | `apps/web/src/preferences/preferences.prop.test.ts`, `e2e/inclusive.spec.ts`, `e2e/ui-final-polish.spec.ts` (clipped-text and axe matrix) |
| Telugu: every screen checked at 360 px and A++ for clipped text. The Telugu strings were first drafted with AI and reviewed by the owner as a native speaker on 22 Nov 2026 (the seal-crack strings were approved on 25 Nov 2026) | Verified (CI) for layout; strings reviewed 22 Nov 2026 | `e2e/ui-final-polish.spec.ts` |
| Focus is not obscured: a focused control is kept clear of the top bar and the fixed helpline bar by scroll padding. An axe recheck scrolls a partly covered control to the centre and tests it again, so a real size problem still fails | Verified (CI) | `e2e/fixtures.ts` (`expectNoAxeViolations`), `e2e/inclusive.spec.ts` (bar clearance) |
| Colour contrast at 4.5:1 for text and 3:1 for focus ring and borders; the tint behind the checked country card keeps text at 4.5:1 | Verified (CI) | `packages/ui-kit/src/contrast.test.ts`, `packages/ui-kit/src/token-pairs.prop.test.ts`, `apps/web/src/tint-contrast.prop.test.ts` |
| Reduced motion: screen changes animate only when the browser supports it and the person has not asked for less motion | Verified (CI) | `apps/web/src/nav/view-transition.prop.test.ts`, `apps/web/src/nav/view-transition-css.test.ts`, `e2e/ui-final-polish.spec.ts` (R8) |
| Read aloud on every victim screen, on the device only, never starts by itself | Verified (CI) | `apps/web/src/read-aloud/read-aloud.prop.test.ts`, `apps/web/src/read-aloud/speech-controller.test.ts`, `apps/web/src/read-aloud/what-to-read.prop.test.ts` |
| No-voice path with an English offer | Verified (CI) | `apps/web/src/read-aloud/pick-voice.prop.test.ts` |
| Icons beside main actions (decorative, the text label stays) | Verified (CI) | `packages/ui-kit/src/icons.test.tsx` |
| Cannot call? Report online, and a family message the person sends | Verified (CI) | `apps/web/src/help/report-online.test.ts`, `apps/web/src/help/family-message.prop.test.ts`, `apps/web/src/help/share-adapter.test.ts`, `e2e/inclusive.spec.ts` |
| Screen reader: labels, one live region, focus moves to the new heading after Home, Back and the phone back button | Verified (CI) | `apps/web/src/a11y/announcer.test.tsx`, `apps/web/src/a11y/use-screen-focus.test.tsx`, `e2e/ui-final-polish.spec.ts` |
| Keyboard-only walk of the hero path | Verified (CI) | `e2e/inclusive.spec.ts` (R3.4) |
| Helpline on the country preview error screen | Verified (CI) | `apps/web/src/preview-error.test.tsx` |
| Manual screen-reader pass: TalkBack, first pass | Done once (owner report, 30 Nov 2026) | Android Chrome. Headings and every button were read by name. Not a full audit. Record: `docs/evidence/2026-11-30-owner-checks.md` |
| Manual screen-reader audit (full TalkBack walk and NVDA) | Planned | None yet. The owner records the result here |
| Sign-language videos | Planned | See `docs/ROADMAP.md` |

## Braille displays

Braille displays work through the screen reader. A braille display shows what the screen reader sends it, so semantic HTML and labels on every control are the support. The app does not render braille itself.

## Honest limits

- Read aloud uses only voices that run on the device. Some phones have no Telugu voice. The screen then says so and offers English. We do not use cloud voices, because they would send text to a server.
- Telugu was first drafted with AI. The owner, a native speaker, reviewed it on 22 Nov 2026. A Telugu walk of the case screens, which the automatic test does not cover, is still open.
- Voice input is not built (`docs/ROADMAP.md`).
- Victim screens are calm. The Halloween theme appears only on the separate judge route.

Found a barrier? Open an issue (no personal data, please).
