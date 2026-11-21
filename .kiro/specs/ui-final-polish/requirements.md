# Requirements Document

## Introduction

ui-final-polish is the last code work before the code freeze (owner decision, 22 Nov 2026). It builds on ui-calm-polish (light theme, Back and stepper, Resume_Choice) and changes nine things in `apps/web` and `packages/ui-kit`: a top app bar on every main screen, a country chooser of three radio cards, one filled button per screen, an unchanged palette with one guarded accent, a redrawn logo with icons and a share image, a paper-style case card with a calm stamp, quality checks at 360 px, smooth screen changes with an install button, and the freeze itself.

Criterion IDs are written `ui-final-polish R<x>.<y>`. Use them in test names.

Rules that apply and are not restated here:

- Tone and copy: `.kiro/steering/tone.md`. Victim safety and calm screens: `safety.md`. Legal limits and branding: `legal-safety.md`.
- Strings and catalogs (en and te required): `i18n.md`. Colours, sizes and tap targets: `design-system.md`.
- Error codes, autosave and the offline helpline: `reliability-error-handling.md`. Mobile budgets: `tech.md`.

Scope notes:

- New strings are written in en and te only. No Hindi catalog exists and none is created here.
- No new dependency. Image files are made by a script that uses packages already in the repo.
- `packages/core` is not touched. No pack changes. No stored data changes.
- This is a scope-lock exception under D102, like D137 to D139. Fictional data only.

## Glossary

- **Web_App**: the React and Vite PWA in `apps/web`.
- **Top_Bar**: the row at the top of a screen with Back, the screen label and Home.
- **Start_Screen**: the Pause Gate or the Resume_Choice.
- **Resume_Choice**: the calm screen from ui-calm-polish R9 that offers "Continue where you left off" and "Start a new case".
- **Main_Screen**: a Start_Screen, a ritual step, the Finale, the Case_Card, the Complaint_Packet or the Case_Seal.
- **Phone_Back**: the browser back button or the Android back button.
- **Country_Chooser**: the control that picks India, United States or United Kingdom on the Gate and on a country preview.
- **Country_Card**: one option of the Country_Chooser.
- **Primary_Button**: the one filled button of a screen. **Outline_Button**: every other button.
- **Tint**: the light blue fill of a selected Country_Card.
- **Violet_Accent**: the colour `#5B3FD1`.
- **Logo**: the redrawn flat symbol: stopwatch, gold rupee coin and one return arrow.
- **Share_Image**: the 1200 by 630 picture used for link previews.
- **Paper_Card**: the paper-style look of the Case_Card and the Complaint_Packet.
- **Seal_Stamp**: the CSS-only "Sealed" mark on the Case_Seal.
- **A_PlusPlus**: the largest text size (A++). **Narrow_Viewport**: 360 px wide.
- **Install_Prompt**: the browser's own offer to install the app (`beforeinstallprompt`).
- **Freeze**: the code freeze that starts when this spec is done.

## Requirements

### Requirement 1: Top app bar

**User Story:** As a person under stress, I want the same Back and Home buttons at the top of every main screen, so that I always know how to go back or start again.

#### Acceptance Criteria

1. THE Web_App SHALL show one Top_Bar above the content of every Main_Screen, of the Check screen and of every country preview.
2. THE Top_Bar SHALL hold Back on the left, the screen label in the middle and Home on the right; WHILE a Start_Screen is on show, THE Top_Bar SHALL hide Back and keep the label and Home.
3. WHEN the person taps Home, THE Web_App SHALL go to the start: the Resume_Choice when a case is saved on the device, otherwise the Gate; THE Web_App SHALL NOT delete, change or write the case.
4. THE Top_Bar SHALL show Back and Home each as an icon with a visible text name, at least 48 px by 48 px, on one row at a Narrow_Viewport with A_PlusPlus, and SHALL be at most 64 px tall.
5. WHEN the person taps Back, THE Web_App SHALL do what Phone_Back does on that screen, and every navigation (Home, Back, Phone_Back) SHALL move focus to the heading of the new screen; Phone_Back SHALL keep working as before.
6. THE en and te catalogs SHALL each hold every Top_Bar string, with no hard-coded text; every new string in this spec needs en and te only, and no `hi.json` is created.

### Requirement 2: Country chooser

**User Story:** As a person choosing a country, I want three large clear cards, so that I can see which one is chosen without guessing.

#### Acceptance Criteria

1. THE Country_Chooser SHALL show three Country_Cards, each full width and of equal size.
2. THE Country_Chooser SHALL use radiogroup semantics: a named group, one radio per Country_Card, exactly one checked, and arrow keys move the choice.
3. THE selected Country_Card SHALL show a check icon, a 2 px accent border and the Tint, so that selection never relies on colour alone.
4. THE "Country" label SHALL never be clipped at a Narrow_Viewport, in Telugu, at A_PlusPlus.
5. WHEN the person picks a country, THE Web_App SHALL keep the timer, steps and inputs unchanged.

### Requirement 3: One filled button per screen

**User Story:** As a person who is stressed, I want one clear main button on each screen, so that I know the next step.

#### Acceptance Criteria

1. THE Web_App SHALL show exactly one Primary_Button on every Main_Screen and on every country preview.
2. THE Web_App SHALL show every other button as an Outline_Button.
3. THE Outline_Button SHALL keep a visible border of at least 2 px, text contrast of at least 4.5:1 and a visible focus ring.
4. WHILE the New_Case_Dialog is open, THE Web_App SHALL show its two buttons as Outline_Buttons, so the screen still has one Primary_Button.

### Requirement 4: Palette unchanged, accent guarded

**User Story:** As the owner, I want the calm blue palette kept, so that the app stays steady and readable.

#### Acceptance Criteria

1. THE Web_App SHALL keep every light token and every night token at its current value.
2. THE Tint SHALL be made only from existing tokens, and body text on the Tint SHALL meet 4.5:1.
3. THE Violet_Accent SHALL appear only in the Logo files and the Share_Image, and in no CSS, component or catalog.
4. THE Web_App SHALL keep the night theme on `/judge` unchanged.

### Requirement 5: Logo, icons, share image and meta

**User Story:** As the owner, I want an original, clear logo on every surface, so that the app is easy to recognise.

#### Acceptance Criteria

1. THE Logo SHALL be an original flat SVG with a stopwatch, a gold rupee coin and exactly one counter-clockwise return arrow in the Violet_Accent that pulls the coin back toward 12; THE Logo SHALL hold no hand, no sparkle rays, no gradient, no rounded-square frame and no text.
2. THE Logo SHALL draw every stroke at least 2 px wide when scaled to 48 px, and its stopwatch outline SHALL have at least 3:1 contrast against both `#FFFFFF` and `#0E1021`.
3. THE Web_App SHALL ship maskable PWA icons at 192 and 512 px with the symbol inside the 80% safe zone, the other icons, and a favicon.
4. THE Web_App SHALL ship a 1200 by 630 Share_Image with the Logo, the product name and one line of story, with no promise of recovery.
5. THE Web_App SHALL carry Open Graph and Twitter meta tags that name that image, and the manifest SHALL list the new icons.

### Requirement 6: Paper case card and Seal_Stamp

**User Story:** As a person who may print or share the case, I want the card and packet to look like calm paper, so that they feel orderly.

#### Acceptance Criteria

1. THE Case_Card and the Complaint_Packet SHALL use the Paper_Card style, made with tokens only.
2. WHEN the Case_Seal check is valid, THE Case_Seal screen SHALL show the Seal_Stamp with the plain label "Sealed" and one calm sentence.
3. THE Seal_Stamp SHALL be CSS only: no image, no animation and no raw colour.
4. WHEN the page is printed, THE print style SHALL hide the Top_Bar, the helpline bar and every button, and SHALL draw the Paper_Card and the Seal_Stamp with visible borders that need no background colour.

### Requirement 7: Quality at 360 px

**User Story:** As a person on a small phone, I want every screen to fit, so that I can read and tap everything.

#### Acceptance Criteria

1. THE Web_App SHALL show no clipped text and no horizontal scroll on every Main_Screen and country preview, at a Narrow_Viewport, in English and Telugu, at A_PlusPlus.
2. THE axe-core suite SHALL report no violation on each of those screens.
3. THE e2e suite SHALL cover R1 to R8 of this spec.
4. THE existing tests SHALL be updated where behaviour changed, and never deleted or weakened.

### Requirement 8: Smooth changes and Install app

**User Story:** As a person using the app, I want screens to change smoothly and a simple way to install it, so that it feels like a normal app.

#### Acceptance Criteria

1. WHEN the screen changes and the browser supports the View Transitions API and the person has not asked for reduced motion, THE Web_App SHALL change the screen with a view transition.
2. WHILE `prefers-reduced-motion` is set, or WHERE the browser has no View Transitions API, THE Web_App SHALL change the screen at once with no animation.
3. WHEN the browser offers the Install_Prompt, THE Web_App SHALL show an "Install app" Outline_Button; WHEN it does not, THE Web_App SHALL show no such button.
4. WHEN the person taps "Install app", THE Web_App SHALL open the browser's prompt once and then hide the button.
5. THE "Install app" button SHALL NOT appear on the Gate or on a ritual step.

### Requirement 9: Code freeze

**User Story:** As the owner, I want a clear end to code work, so that the final days go to checks, video and submission.

#### Acceptance Criteria

1. WHEN this spec is done, THE project SHALL record the Freeze as a new line in `docs/DECISIONS.md` and a note in the planning list.
2. WHILE the Freeze holds, THE project SHALL accept only a fix for a failing check, a failing test or a safety or legal finding, each with the owner's yes.
