# Accessibility statement

Target: WCAG 2.2 level AA on every victim screen, for older adults, people who cannot read, blind people and deaf
people (D116). Spec: `.kiro/specs/inclusive-ui/`. Nothing below is proven until the owner runs `npm run check` and
the e2e suite (factory-line). "Built" means code and a test exist; "awaiting owner run" means nobody has run them.

| Item | Status | Test |
| --- | --- | --- |
| Text size A, A+, A++, saved with the language | Built, awaiting owner run | `preferences.prop.test.ts`, `use-preferences.test.tsx`, `text-size-control.test.tsx` |
| Tap targets at least 48 px at every size | Built, awaiting owner run | `e2e/inclusive.spec.ts` (R1.5) |
| Colour contrast at 4.5:1 (text) and 3:1 (focus ring, borders) | Built, awaiting owner run | `contrast.test.ts`, `token-pairs.prop.test.ts`; axe at three sizes in `e2e/inclusive.spec.ts` |
| No horizontal scroll at 360 px with A++ | Built, awaiting owner run | `e2e/inclusive.spec.ts` (R1.9) |
| Read aloud on every victim screen, on the device only, never starts by itself | Built, awaiting owner run | `read-aloud.prop.test.ts`, `speech-controller.test.ts`, `what-to-read.prop.test.ts` |
| No-voice path with an English offer | Built, awaiting owner run | `pick-voice.prop.test.ts`, `speech-controller.test.ts` |
| Icons beside main actions (decorative, label stays) | Built, awaiting owner run | `icons.test.tsx` |
| Cannot call? Report online, and a family message the person sends | Built, awaiting owner run | `report-online.test.ts`, `family-message.prop.test.ts`, `share-adapter.test.ts`, `e2e/inclusive.spec.ts` |
| Screen reader: labels, one live region, focus to the new heading | Built, awaiting owner run | `announcer.test.tsx`, `use-screen-focus.test.tsx`, `e2e/inclusive.spec.ts` |
| Keyboard-only walk of the hero path | Built, awaiting owner run | `e2e/inclusive.spec.ts` (R3.4) |
| Helpline on the country preview error screen | Built, awaiting owner run | `preview-error.test.tsx` |
| Manual screen-reader pass (TalkBack and NVDA) | Planned | none yet; owner records the result here |
| Native review of the Telugu strings | Planned (T-020, T-162) | none |
| Sign-language videos | Not built | See `docs/AFTER_HACKATHON.md` (D116e) |

## Braille displays

Braille displays are supported through the screen reader. A braille display shows what the screen reader sends it, so
semantic HTML and labels on every control are the support. The app does not render braille itself.

## Honest limits

- Read aloud uses only voices that run on the device. Some phones have no Telugu voice. The screen then says so and
  offers English. We do not use cloud voices, because they would send text to a server.
- Telugu strings are AI drafts until a native speaker reads them.
- Voice input is not built (`docs/AFTER_HACKATHON.md`).
- Victim screens are calm. The full Halloween theme lives only on a separate judge route, built later.

Found a barrier? Open an issue (no personal data, please).
