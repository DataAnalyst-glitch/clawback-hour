# Requirements Document

## Introduction

Seal crack is a small scope-lock exception recorded in D143 (owner decision, 25 Nov 2026, under D102 and D140). It makes a failed seal check visible: a thin crack line across the seal and a red "BROKEN" stamp. It adds an optional wax-crack sound that is off by default. It also moves the text size and language controls to the start screen only. It adds no fact, no pack data and no AI use.

Requirement IDs are written `seal-crack R<x.y>`. Tone, victim-safety, i18n, design and testing rules are in `.kiro/steering/tone.md`, `safety.md`, `i18n.md`, `design-system.md` and `testing.md`. They are not repeated here.

Files in scope: `apps/web/src/case/seal-view.ts`, `apps/web/src/case/seal-screen.tsx`, `apps/web/src/judge/judge-seal.tsx`, `apps/web/src/case/paper.css`, the new `apps/web/src/case/seal-mark.tsx` and `apps/web/src/case/wax-crack.ts`, `packages/ui-kit/src/tokens.css` and `packages/ui-kit/src/token-pairs.ts` (for `--seal-red` and its contrast pair, decision c4), `apps/web/src/app.tsx`, `apps/web/locales/en.json` and `te.json`, and `apps/web/src/preferences/preferences.ts` (read only; the saved choice already exists).

## Glossary

- **Seal_Screen**: the case seal screen in `apps/web/src/case/seal-screen.tsx`, which also shows the seal and packet view.
- **Judge_Seal**: the seal section of the `/judge` screen in `apps/web/src/judge/judge-seal.tsx`.
- **Seal_Check**: the existing check that verifies the case log hash chain (`verifyChain`, shown through `sealView`).
- **Failed_Check**: a Seal_Check whose result code is `E-CHAIN-BROKEN` or `E-EVENT-INVALID`, or, on Judge_Seal, a tampered copy that fails the check.
- **Crack_Line**: one thin line drawn across the seal.
- **Broken_Stamp**: a red stamp with the text "BROKEN" (English) or its Telugu string, tilted slightly like a rubber stamp.
- **Seal_Announcer**: the `aria-live` region that announces seal state to assistive technology.
- **Sound_Toggle**: a visible on/off control next to the seal that enables the wax-crack sound.
- **Wax_Crack_Sound**: a short sound made with the Web Audio API, with no audio files.
- **Display_Controls**: the text size controls (A, A+, A++) and the language controls (English, Telugu).
- **Start_Screen**: the first screen of the app.
- **Other_Screens**: every screen except the Start_Screen, including `/judge`.
- **App**: the Clawback Hour web app in `apps/web`.

## Requirements

### Requirement 1: Broken seal is visible

**User Story:** As a person checking my case seal, I want a clear sign when the seal is broken, so that I understand the case record was changed.

#### Acceptance Criteria

1. WHEN a Failed_Check occurs on the Seal_Screen, THE Seal_Screen SHALL show one Crack_Line across the seal and the Broken_Stamp.
2. WHEN a Failed_Check occurs on the Judge_Seal, THE Judge_Seal SHALL show one Crack_Line across the seal and the Broken_Stamp.
3. WHILE the Seal_Check passes, THE Seal_Screen SHALL show neither the Crack_Line nor the Broken_Stamp.
4. THE Seal_Screen and THE Judge_Seal SHALL show the Crack_Line and the Broken_Stamp only from the seal check result, and SHALL show no event contents.
5. THE Crack_Line and THE Broken_Stamp SHALL appear on the Seal_Screen and the Judge_Seal and on no other screen.

### Requirement 2: Calm stamp motion and look

**User Story:** As a person under stress, I want the broken sign to look calm, so that it informs me without frightening me.

#### Acceptance Criteria

1. WHEN the Broken_Stamp appears, THE Broken_Stamp SHALL land with an animation that lasts 0.6 seconds.
2. THE Broken_Stamp SHALL be tilted by a fixed angle between 2 and 8 degrees.
3. THE Crack_Line and THE Broken_Stamp SHALL use only styles defined in `paper.css`, with one red colour for the stamp and no other new colour value.
4. THE Broken_Stamp text SHALL meet the 4.5:1 contrast ratio against its background.

### Requirement 3: Reduced motion

**User Story:** As a person who prefers less motion, I want the stamp without animation, so that the screen stays still.

#### Acceptance Criteria

1. WHILE the `prefers-reduced-motion: reduce` setting is active, THE Seal_Screen and THE Judge_Seal SHALL show the Broken_Stamp in its final position with no animation.
2. WHILE the `prefers-reduced-motion: reduce` setting is active, THE Seal_Screen and THE Judge_Seal SHALL show the Crack_Line with no animation.

### Requirement 4: Screen reader announcement

**User Story:** As a screen reader user, I want the broken seal announced, so that I get the same information as sighted users.

#### Acceptance Criteria

1. WHEN a Failed_Check occurs, THE Seal_Announcer SHALL announce "Seal broken" in English or the Telugu string for the active language.
2. WHEN a Failed_Check occurs, THE Seal_Announcer SHALL announce the text once per check.
3. THE Seal_Announcer SHALL carry `aria-live="polite"`.
4. THE Seal_Screen and THE Judge_Seal SHALL pass the axe-core check with the Crack_Line and the Broken_Stamp shown.

### Requirement 5: Sound is off by default

**User Story:** As a person who may be in a quiet place, I want sound off unless I turn it on, so that nothing plays by surprise.

#### Acceptance Criteria

1. WHEN the Seal_Screen or the Judge_Seal loads, THE Sound_Toggle SHALL be off.
2. THE Sound_Toggle SHALL keep its state in memory only, and SHALL write nothing to device storage, so that the Sound_Toggle is off on every visit.
3. WHILE the Sound_Toggle is off, THE Seal_Screen and THE Judge_Seal SHALL produce no Wax_Crack_Sound, and SHALL not create an audio context.
4. THE Sound_Toggle SHALL be visible next to the seal, with a text label and an on/off state exposed to assistive technology.

### Requirement 6: Wax-crack sound

**User Story:** As a person who turned sound on, I want a short wax-crack sound when the seal breaks, so that the change is easy to notice.

#### Acceptance Criteria

1. WHILE the Sound_Toggle is on, WHEN a Failed_Check occurs, THE Seal_Screen SHALL play the Wax_Crack_Sound once.
2. WHILE the Sound_Toggle is on, WHEN a Failed_Check occurs, THE Judge_Seal SHALL play the Wax_Crack_Sound once.
3. THE Wax_Crack_Sound SHALL be generated with the Web Audio API and SHALL last no more than 0.6 seconds.
4. IF the Web Audio API is not available, THEN THE Sound_Toggle SHALL be hidden and THE Seal_Screen and THE Judge_Seal SHALL continue to work with the Crack_Line and the Broken_Stamp.
5. IF the Web Audio API raises an error while playing, THEN THE Seal_Screen SHALL continue to show the Crack_Line and the Broken_Stamp and SHALL log only an error code.

### Requirement 7: Display controls on the start screen only

**User Story:** As a person in a calm flow, I want the text size and language controls only on the start screen, so that other screens stay simple.

#### Acceptance Criteria

1. THE Start_Screen SHALL show the Display_Controls.
2. THE Other_Screens SHALL show no Display_Controls, with no exception for `/judge`.
3. WHEN the person selects a Display_Controls value on the Start_Screen, THE App SHALL save the choice through `apps/web/src/preferences/preferences.ts` and apply it on every screen.
4. THE App SHALL keep the Home control on every screen.

### Requirement 8: English and Telugu strings

**User Story:** As a Telugu or English reader, I want all new text in my language, so that I understand the seal state.

#### Acceptance Criteria

1. THE App SHALL provide an `en` string and a `te` string for every new user-facing text in this feature, including "Broken" (shown in capitals by CSS `text-transform`, so the screen reads BROKEN), "Seal broken", the Sound_Toggle label and its on and off states.
2. THE new strings SHALL follow `.kiro/steering/tone.md`, with no blame, no fear language and no claim that anything is "safe".
3. THE new strings SHALL use keys named `<screen>.<element>.<purpose>` in `apps/web/locales/en.json` and `apps/web/locales/te.json`.

### Requirement 9: Tests

**User Story:** As the owner, I want tests that prove the behaviour, so that the claims in this spec are checked.

#### Acceptance Criteria

1. THE existing seal tests for `seal-view.ts`, the Seal_Screen and the Judge_Seal SHALL be extended with the broken state, with each test name carrying a `seal-crack R<x.y>` ID.
2. THE test suite SHALL include one unit test that shows the Wax_Crack_Sound is not played and no audio context is created until the Sound_Toggle is on.
3. THE test suite SHALL include one end-to-end test that tampers with a case, runs the check and sees the Broken_Stamp.
4. THE test suite SHALL check that the Display_Controls render on the Start_Screen and on no Other_Screen, with each test name carrying a `seal-crack R<x.y>` ID.
5. THE axe-core run SHALL report no violations on the Seal_Screen and the Judge_Seal in both the normal and the broken state.
