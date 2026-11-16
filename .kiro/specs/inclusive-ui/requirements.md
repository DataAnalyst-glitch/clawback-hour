# Requirements Document: Inclusive UI

Status (16 Nov 2026): Phase A written for owner approval. Not reviewed, nothing run. Telugu strings are AI drafts (T-162).
Owner decision D116 (16 Nov 2026): "Inclusive by default. The victim app must be usable by an older adult, a person
who cannot read, a blind person using a screen reader or braille display, and a deaf person." Tier 1, because the
video shows it (D115).

## Introduction

This spec adds no new product feature. It makes the hero-path and golden-hour screens usable by more people. Five
groups: older adults (R1), people who cannot read (R2), blind people (R3), deaf people or people who cannot speak (R4).
R5 holds the design tokens that R1 to R4 depend on. R6 closes a safety gap found in hero-path (no helpline on the
country preview error screen).

Requirement IDs are `inclusive-ui R<x.y>`. Test titles start with `inclusive-ui R<x.y>:` (hygiene GATE-TITLE).

## Glossary

- **Victim screens**: Gate, Check (with its Stop and None results), country picker and Preview, ritual start, every
  ritual step screen, and the finale.
- **Text size**: one of three levels. `normal` (A), `large` (A+), `largest` (A++).
- **Read aloud**: the button that speaks the screen with the browser `speechSynthesis` on the device.
- **Script**: the three pieces read for a screen: title, one instruction, main button label.
- **No-voice path**: what the person sees when the device has no local voice for the current language.
- **Call action**: any link or button that starts a phone call (1930 for India, the pack helpline for the UK).
- **Report-online link**: the official online reporting portal taken from the same country pack.
- **Family message**: a ready short text the person can share or copy. The person sends it (D35).
- **Token**: a CSS custom property in `packages/ui-kit` for colour, type, spacing, radius, focus or motion.

## Requirements

### Requirement 1: Older adults (D116a, D88)

**User Story:** As an older adult, I want large text, large buttons and one clear action, so that I can use the app
without help and without hurry.

#### Acceptance Criteria

1. THE SYSTEM SHALL show a text size control with three buttons labelled "A", "A+" and "A++" in the shell, above the
   screen region, on every victim screen (a test finds it before the screen's `h2` in DOM order). Each button SHALL have an accessible name in the current language and `aria-pressed`.
2. WHEN the person picks a text size, THE SYSTEM SHALL scale all text and tap targets within 150 ms without resetting
   the timer, steps, typed values or the language (i18n.md rule 4).
3. THE SYSTEM SHALL save the text size together with the language through `browser-storage`. WHEN the browser storage
   throws or is unavailable, THE SYSTEM SHALL keep the choice in memory, show no error, and log nothing.
4. WHEN the app starts and a saved text size exists, THE SYSTEM SHALL set `data-text-size` on `html` in the first
   render, so a test finds the attribute with the saved value on the first victim screen.
5. THE SYSTEM SHALL give every button, link, checkbox and input a tap target of at least 48 by 48 CSS px at every text
   size.
6. THE SYSTEM SHALL pass the axe colour-contrast rule on every victim screen at every text size.
7. THE SYSTEM SHALL show at most one primary button per screen. The helpline, language, text size, read aloud and Back
   controls are secondary.
8. THE SYSTEM SHALL use no timer, countdown or expiry on any victim screen, and SHALL NOT time out a screen.
9. WHEN the text size is `largest` and the viewport is 360 px wide, THE SYSTEM SHALL have no horizontal scroll on
   every victim screen.
10. THE new English victim strings SHALL have at most 12 words per sentence, and each SHALL pass the `lint_copy` MCP
    tool. A unit test SHALL split each new `en` value on sentence ends and fail on a sentence of 13 words or more.

### Requirement 2: People who cannot read (D116b, D86c)

**User Story:** As a person who cannot read well, I want to hear the screen and see simple pictures on the buttons,
so that I can act without reading.

#### Acceptance Criteria

1. THE SYSTEM SHALL show a "Read aloud" button on every victim screen.
2. WHEN the person presses "Read aloud", THE SYSTEM SHALL speak the Script of the current screen in the current
   language (`en` or `te`): the title, then the one instruction, then the main button label.
3. THE SYSTEM SHALL NOT start speech by itself. Speech starts only from a press on "Read aloud" (a click or key press
   on that button). Opening a screen, changing language or changing text size SHALL NOT start speech.
4. WHEN the screen changes, the language changes, the app goes to the background or the person presses "Stop reading",
   THE SYSTEM SHALL stop speech at once.
5. THE SYSTEM SHALL use only the browser `speechSynthesis` and only voices that run on the device
   (`localService` is true). It SHALL make no network call, use no AI and no cloud voice for speech.
6. IF the device has no local voice for the current language, THEN THE SYSTEM SHALL show the text "This phone has no
   voice for this language." with a "Read in English" button, and SHALL NOT speak in another language by itself.
7. IF the device has no `speechSynthesis` at all, THEN THE SYSTEM SHALL show "This phone cannot read aloud. The words
   are on the screen." and hide the "Read aloud" button.
8. THE SYSTEM SHALL render, beside the main action of every victim screen and beside the call, report-online, share,
   copy and read aloud actions, an inline SVG React component from `packages/ui-kit` with `aria-hidden="true"`. The
   visible text label SHALL stay, so the icon never carries the only meaning.
9. THE SYSTEM SHALL change a button to "Stop reading" while speech is playing, and SHALL announce "Reading now." once
   through the polite live region.
10. THE speech code SHALL read only text that the screen already shows from the translation catalog. It SHALL NOT
    read typed values, pasted text, reference numbers or details the person entered.

### Requirement 3: Blind and low-vision people, screen reader and braille display (D116c)

**User Story:** As a blind person using a screen reader or a braille display, I want every control labelled and the
focus to move with the screens, so that I always know where I am and what to do.

#### Acceptance Criteria

1. THE SYSTEM SHALL use semantic HTML: one `main`, one `h1` (foundation R13.1), screen headings as `h2`, lists as
   `ul` or `ol`, buttons as `button`, links as `a`. It SHALL NOT use `div` or `span` with click handlers.
2. THE SYSTEM SHALL give every control an accessible name in the current language. An icon-only control is not
   allowed on a victim screen.
3. WHEN a victim screen changes to a new step or screen, THE SYSTEM SHALL move keyboard focus to the new screen
   heading (`h2` with `tabindex="-1"`).
4. WHEN a keyboard-only user presses Tab through a victim screen, THE SYSTEM SHALL visit every control once, in DOM
   order, and that order SHALL match the order in the screen's table in `design.md`. No control SHALL use a positive
   `tabindex`.
5. THE SYSTEM SHALL show a visible focus ring of at least 3 px in the Moon colour. The R5.8 contrast test SHALL list
   Moon against Ink and Moon against the panel colour, each at least 3:1.
6. THE SYSTEM SHALL render exactly one element with `role="status"` and `aria-live="polite"` in the shell. WHEN the
   screen changes, its text SHALL become "Now showing: <screen title>". WHEN an error message appears, THE SYSTEM
   SHALL render it inside that region or inside a Notice (`role="status"` or `role="alert"`), and not in both.
7. THE SYSTEM SHALL give each state (done, chosen, error, stop) a text or glyph that is present in the accessibility
   tree, so no state depends on colour alone.
8. THE SYSTEM SHALL set the `lang` attribute on `html` and on any element whose language differs from the page.
9. `docs/ACCESSIBILITY.md` SHALL state that braille displays are supported through the screen reader, and that the app
   does not render braille itself.
10. THE SYSTEM SHALL honour `prefers-reduced-motion` and use no animation on victim screens (R5.7).

### Requirement 4: Deaf people and people who cannot speak (D116d, D35)

**User Story:** As a person who cannot make a voice call, I want another way to ask for help, so that a phone call is
never the only door.

#### Acceptance Criteria

1. WHEN a screen shows a call action (1930 for India; the pack helpline for the UK), THE SYSTEM SHALL also show
   "Cannot call? Report online" next to it, on the same screen, without extra taps.
2. THE Report-online link SHALL open the official portal of the same country pack (`cybercrime.gov.in` for India;
   Report Fraud for the UK) and SHALL show its source link and checked date as the Preview does.
3. IF the pack has no verified portal link, THEN THE SYSTEM SHALL NOT render the report-online link, and the call
   action and the family message (R4.4) SHALL remain on the screen.
4. THE SYSTEM SHALL show a ready Family message in the current language, which names the pack helpline and the
   report-online portal and contains no name, phone number, account, UPI, amount or other detail of the person.
5. THE SYSTEM SHALL offer "Share this message" when the browser share sheet exists, and otherwise "Copy this
   message". WHEN copy fails, THE SYSTEM SHALL show the message as plain text to select.
6. THE SYSTEM SHALL NOT send the message, open a messaging app with the message filled in automatically, or call
   anyone. The person sends it (D35, legal-safety rule 1).
7. THE SYSTEM SHALL keep the helpline call action always reachable offline, with no network, AI or server, and
   the report-online link SHALL also render offline (it only opens when the person taps it).
8. THE SYSTEM SHALL show no recovery promise and no "must" in the Family message (tone.md, legal-safety rule 2).

### Requirement 5: Design tokens, night-sky palette and calm visuals (D116f, D74, D88)

**User Story:** As any user in stress, I want a calm, readable screen that looks the same everywhere, so that I am
not distracted.

#### Acceptance Criteria

1. THE `packages/ui-kit` package SHALL export one token file with CSS custom properties for colour, type scale,
   spacing, radius, focus ring and motion. `apps/web/src/app.css` and every screen SHALL use tokens, not raw hex
   values, except the token file itself.
2. THE colour tokens SHALL be the design-system.md night-sky palette (Ink, Moon, Flame, Ember, Mist, Calm) plus one
   panel colour. Every text and background pair used SHALL meet 4.5:1 (normal text) at every text size. Every
   non-text boundary that carries meaning (input border, focus ring) SHALL meet 3:1.
3. THE type scale SHALL have three text sizes with a root size of 16 px, 20 px and 24 px. Body text SHALL never be
   below 16 px.
4. THE spacing, radius and tap-target tokens SHALL scale with the root size, with a floor of 48 px for the tap target.
5. THE victim screens SHALL NOT show ghosts, skulls, blood, countdowns, candles or spooky words (tone.md,
   design-system.md, safety rule 3, D113(a)). A hygiene test SHALL fail when the new `en` and `te` strings or the
   ui-kit icon names contain any of: ghost, skull, blood, candle, demon, spirit, seance, haunted, curse, witch,
   grave, tomb, dead, death, countdown, urgent. They MAY show a soft moon glyph and the night-sky colours.
6. THE full Halloween experience SHALL live only on the route `/judge` (D97h). This spec does not build that route.
7. WHEN `prefers-reduced-motion: reduce` is set, THE SYSTEM SHALL use no transition or animation. Without it, the
   only motion is a colour or opacity change of at most 150 ms.
8. THE token file SHALL list each text and background pair with its contrast ratio in a test (computed from the hex
   values), so a changed hex value that breaks 4.5:1 fails a unit test before axe runs.

### Requirement 6: Helpline on the country preview error screen (hero-path safety gap, D116g)

**User Story:** As a person on a screen that failed to load, I want the helpline in reach and one clear next step,
so that a failure never leaves me alone.

#### Acceptance Criteria

1. WHEN the country Preview cannot load its pack, THE SYSTEM SHALL show the India helpline bar (1930, from the India
   pack) on that screen.
2. THE error screen SHALL show a calm message and one next action: the existing "Back to India" button (hero-path
   R2.9). It SHALL NOT show a raw error.
3. IF the India pack itself cannot load, THEN THE SYSTEM SHALL show the calm message and the offline 1930 call link
   from the bundled fallback, never a blank screen.
4. THE error screen SHALL also have the Read aloud button, the text size control and the report-online link
   of R4 when a verified portal exists.

### Requirement 7: Shared rules

**User Story:** As the owner and as a judge, I want the same safety and privacy rules to hold for every new control,
so that making the app easier to use never makes it less safe.

#### Acceptance Criteria

1. THE SYSTEM SHALL make no network call from these changes, and SHALL NOT use AI here.
2. THE speech adapter SHALL be the only file that reads `speechSynthesis`. The share adapter SHALL be the only file
   that reads `navigator.share` or `navigator.clipboard`. `browser-storage` SHALL stay the only file that reads
   `localStorage`.
3. THE React code SHALL use no inline style, no `dangerouslySetInnerHTML`, no `<form>` and no `eval` (CSP, Trusted
   Types, foundation R12). Setting `data-text-size` on `html` uses `setAttribute`, which is allowed.
4. THE helpline call action SHALL remain on every ritual screen (golden-hour-ritual R1.3) and on the Preview for the
   UK (hero-path R2.5).
5. EVERY new string SHALL have an `en` and a `te` key in the same change (i18n.md rule 2), shown through `t()`.

## Correctness properties (for property-based tests)

- P1 (inclusive-ui R2.3): for any sequence of UI events that does not contain a press on "Read aloud", the fake speech
  engine records zero `speak` calls.
- P2 (inclusive-ui R2.4): for any sequence of screen changes after a `speak`, the fake engine records `cancel` at or
  before the change.
- P3 (inclusive-ui R2.2, R2.10): for any screen id and locale, the Script has a non-empty title, instruction and
  action, and every part is the value of a catalog key, never typed or pasted text.
- P4 (inclusive-ui R2.6): for any set of voices and any locale, the result is `no-voice` exactly when no voice with
  `localService` true has a `lang` equal to or starting with the locale code.
- P5 (inclusive-ui R1.3): for any storage that throws on read or write, `loadPreferences` returns the defaults and
  `savePreferences` returns without throwing.
- P6 (inclusive-ui R4.4): for any pack and locale, the Family message contains no digit sequence of 6 or more digits
  except the pack helpline number, and none of the canary strings in demo data.
- P7 (inclusive-ui R5.8): for every listed token pair, the computed contrast ratio is at least the stated minimum.
- Edge values (D105): include the empty string, very long strings, unicode and emoji, `__proto__` and `constructor`
  keys, and empty and deeply nested arrays in the arbitraries for P3, P5 and P6. Pin every shrunk failure as an
  example.

## Reconcile table (nothing is specified twice)

| Part | Refines | What stays in the other spec | Note |
| --- | --- | --- | --- |
| R1 Older adults | foundation R13.2 (360 px, no horizontal scroll); hero-path R6.4, R6.6 (ui-kit components, 48 px); design-system.md (16 px, 48 px) | The 360 px shell test and budgets stay in foundation R13 | R1.9 adds the same 360 px rule at `largest`. R1.5 repeats 48 px for every control and tests it at three sizes; hero-path keeps the 48 px rule for its own components. |
| R2 Read aloud | golden-hour-ritual C3 and R5 (voice deferred, in AFTER_HACKATHON); D86c (read aloud EN/TE, Tier 1.5) | Voice INPUT stays deferred; the Permissions-Policy stays as it is (speech output needs no permission) | D116 moves read aloud output to Tier 1. It is output only. It does not open the microphone. |
| R3 Blind | foundation R13.1 (one `main`, one `h1`); golden-hour-ritual R6.x (screen-boundary, error text); ux-stress.md; docs/ACCESSIBILITY.md | Error codes and messages stay in reliability and golden-hour-ritual | R3.6 adds the live region and focus move; it does not change error text. |
| R4 Deaf | golden-hour-ritual R1.3 (helpline bar); hero-path R2.5 (UK phone in the helpline bar), R4 (Complaint Packet, portal values); D35 | The portal step and its read-only field list stay in golden-hour-ritual R7 | The Report-online link reuses the pack contact; the Family message is new copy only. |
| R5 Tokens | design-system.md tokens; hero-path R6.4 (ui-kit); T-167 | Skins (diya, candle) stay in a later spec; the judge route is not built | `app.css` hex values are replaced by tokens with the same hex values, so the look does not change. |
| R6 Preview error | hero-path R2.9 (error screen with Back); golden-hour-ritual R1.3 | The Preview itself stays in hero-path | Closes the gap named in the owner's run text (item g). |
| Kiroween | D115: video shows the hero path; D116 | Judge route `/judge` | |

## Open questions for the owner (none block Phase B; defaults are used)

1. Telugu voice: many phones have no local Telugu voice. Default: show the no-voice path with the English offer
   (R2.6). OK?
2. Text size and language are saved in one `localStorage` key. Language was not saved before. Default: save it too
   ("kept with language"). OK?
3. The text size control sits in the existing language row (one extra group). Default: yes.
