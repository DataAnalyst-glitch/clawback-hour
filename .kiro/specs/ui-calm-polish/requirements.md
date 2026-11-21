# Requirements Document

## Introduction

ui-calm-polish is a set of nine owner-walk fixes (T-202, T-203, T-204 and related items from D119(b)) to the Clawback Hour web app. They make the screens calmer and safer on a 360 px phone: a calm blue light theme, one fewer step, a way to start a new case, a helpline bar that does not cover content, a cleaner 1930 script, clearer reference errors, a text-size control that fits, correct input attributes, and smooth navigation with no dead ends (a Back button, a step stepper, the phone back button, a resume choice and a way back on every screen).

Criterion IDs are written `ui-calm-polish R<x>.<y>`, for example `ui-calm-polish R2.1`. Use them in test names.

Rules that apply and are not restated here:

- Tone and copy: `.kiro/steering/tone.md`.
- Victim safety, calm screens and never asking for OTP, PIN or password: `.kiro/steering/safety.md`.
- Strings, catalogs and text-length headroom: `.kiro/steering/i18n.md`.
- Colour tokens, minimum sizes and tap targets: `.kiro/steering/design-system.md`.
- Error codes, autosave and the offline helpline: `.kiro/steering/reliability-error-handling.md`.
- Mobile budgets: `.kiro/steering/tech.md`.

Scope notes:

- No new dependencies. The IN pack loses the `confirm` step by owner decision D138; its message keys stay.
- Item 2 follows D132 (a typed value is confirmed on entry).
- Item 9 (owner decision, 21 Nov 2026, a scope exception like D137 and D138) changes one existing behaviour: a reload with a saved case now shows a calm choice instead of jumping silently to the last step (R9.4). `packages/core` is not touched; the case log stays append-only and no step is ever un-completed.

## Glossary

- **Web_App**: the React and Vite PWA in `apps/web`.
- **Token_File**: `packages/ui-kit/src/tokens.css`, the only file with raw colour values.
- **Light_Theme**: the calm blue light colour scheme applied to the Web_App victim screens.
- **Judge_Board**: the board served at `/judge`.
- **Ritual**: the ordered Golden Hour steps defined in the India pack.
- **Details_Screen**: the single screen that replaces the former `evidence` and `confirm` screens.
- **AI_Suggestion**: a value proposed by the AI adapter and shown as Proposed until the person confirms it.
- **Typed_Value**: a value the person types into a case field.
- **Case**: the case log and facts held on the device.
- **Finale**: the last Ritual screen shown when no step is left.
- **Case_Card**: the screen that shows the case summary and next step.
- **New_Case_Dialog**: an in-app confirmation panel rendered by the Web_App, not a browser dialog.
- **Helpline_Bar**: the fixed bar with the 1930 call button and Report online link.
- **Script_1930**: the call script built by the teleprompter from the confirmed details.
- **Reference_Field**: the case field that holds a payment reference such as a UTR (a 12-digit bank transfer number).
- **Text_Size_Control**: the A, A+ and A++ button group in `packages/ui-kit`.
- **Case_Field**: any text input on the details, acknowledgement or portal screens that holds case data.
- **Narrow_Viewport**: a viewport 360 px wide.
- **Step_View**: the Ritual step screen that is on show. It is the current step or, after Back or a tap on the Step_Stepper, an earlier step that is already done.
- **View_Pointer**: web state that says which Ritual step screen is on show. It is not a case event and is not saved with the Case.
- **Back_Button**: the "Back" button on a Ritual step screen after the first.
- **Step_Stepper**: the row of one dot per Ritual step (6 for the India pack) with a name for screen readers.
- **Step_Dot**: one item of the Step_Stepper, in one state: done, current or not-yet.
- **Ritual_History_Entry**: one browser history entry (History API) that the Web_App adds for a Step_View or an after-steps screen.
- **Phone_Back**: the browser back button or the Android back button.
- **Saved_Case**: a Case found in device storage when the Web_App loads, with at least one event.
- **Resume_Choice**: the calm screen shown when the Web_App loads with a Saved_Case. It offers "Continue where you left off" and "Start a new case".
- **Back_To_Steps**: the "Back to your steps" button on the Case_Card, the Complaint_Packet, the Case_Seal and the Finale.
- **Complaint_Packet**: the screen that lists the details to copy into an official report.
- **Case_Seal**: the screen that shows the seal code of the Case and checks it.
- **Optional_Step**: a Ritual step whose pack entry has `critical` set to false. In the India pack this is `portal-complaint`, step 6, "file online".
- **Skip_Button**: the "Skip for now" button on the Optional_Step.
- **Helpline_Controls**: the "Call 1930" button and the "Report online" link of the Helpline_Bar.

## Requirements

### Requirement 1: Calm blue light theme

**User Story:** As a person under stress, I want a calm blue light screen, so that the app feels steady and is easy to read.

#### Acceptance Criteria

1. THE Web_App SHALL render the victim screens with the Light_Theme.
2. THE Token_File SHALL be the only file that holds raw colour values for the Light_Theme.
3. THE Web_App SHALL set every colour used by the Light_Theme through design-system colour tokens.
4. WHILE the Judge_Board is open, THE Web_App SHALL render it with the dark theme.
5. THE Web_App SHALL meet WCAG 2.1 AA contrast (4.5:1 for body text) for every token pair used by the Light_Theme.
6. WHEN the axe-core suite runs against the Light_Theme screens, THE Web_App SHALL report no AA violations.

### Requirement 2: Merged details screen

**User Story:** As a person entering payment details, I want one screen for entering and checking them, so that I take fewer steps.

#### Acceptance Criteria

1. THE Ritual SHALL contain 6 steps, with the former `evidence` and `confirm` steps merged into the Details_Screen.
2. THE Details_Screen SHALL keep every field, hint and reason text that the two former screens showed.
3. WHEN an AI_Suggestion is shown for a field, THE Details_Screen SHALL show a "This is correct" button for that value.
4. WHEN the person taps "This is correct" for an AI_Suggestion, THE Details_Screen SHALL mark that value confirmed.
5. WHEN the person enters a Typed_Value, THE Details_Screen SHALL mark that value confirmed on entry (D132).
6. WHEN the step count changes, THE Web_App SHALL show the new count in the progress text, the step counter, and every end-to-end test that asserts a step count.

### Requirement 3: Start a new case

**User Story:** As a person who wants to start over, I want a clear "Start a new case" option, so that I can clear the old case from my device.

#### Acceptance Criteria

1. THE Finale SHALL show a "Start a new case" button.
2. THE Case_Card SHALL show a "Start a new case" button.
3. WHEN the person taps "Start a new case", THE Web_App SHALL open the New_Case_Dialog.
4. THE New_Case_Dialog SHALL state in plain words that the case on this device will be cleared, and SHALL offer a confirm button and a cancel button.
5. WHEN the person confirms in the New_Case_Dialog, THE Web_App SHALL clear the Case from device storage and return to the start screen.
6. WHEN the person cancels in the New_Case_Dialog, THE Web_App SHALL keep the Case unchanged.

### Requirement 4: Helpline bar clears content

**User Story:** As a person on a small phone, I want the helpline bar to leave room for the content, so that I can read and tap everything.

#### Acceptance Criteria

1. THE Web_App SHALL set the bottom padding of the screen content equal to the current height of the Helpline_Bar plus one small gap (the `--space-4` token), so the last control does not touch the bar.
2. WHEN text size is A++ at a Narrow_Viewport, THE Web_App SHALL keep the last control on every Ritual screen fully visible and tappable above the Helpline_Bar.
3. WHILE a text input has focus, THE Helpline_Bar SHALL shrink to a single row with only the call button.
4. WHEN no text input has focus, THE Helpline_Bar SHALL return to its full size.
5. THE Helpline_Bar SHALL keep the 1930 call button reachable while a text input has focus.

### Requirement 5: Cleaner 1930 script

**User Story:** As a person reading the call script aloud, I want a script without a redundant line, so that I can start with my facts.

#### Acceptance Criteria

1. THE Script_1930 SHALL omit the helpline line "I am calling {helpline}." (for example "I am calling 1930.") in English and the matching Telugu line.
2. THE Script_1930 SHALL keep the intro line ("Hello. I was targeted by an online scam. I want to report it.") and the amount, time, reference, bank, beneficiary and acknowledgement lines, in the same order, each detail line shown only when its value is confirmed.
3. THE en and te catalogs SHALL no longer hold the removed helpline key `ritual.teleprompter.helpline`.
4. WHEN the script is built, THE Web_App SHALL return the same lines for the same confirmed details, apart from the removed helpline line.

### Requirement 6: Reference format message

**User Story:** As a person typing a payment reference, I want to be told the expected format, so that I can correct it myself.

#### Acceptance Criteria

1. IF a Reference_Field value fails its format check, THEN THE Web_App SHALL show an inline message that states the expected format, "A UTR has 12 digits" for a UTR.
2. THE inline message SHALL end with one action sentence, "Please check the 12 digits." for a UTR (tone.md).
3. WHEN the inline message is shown, THE Web_App SHALL keep the typed value in the Reference_Field unchanged.
4. WHEN the person corrects the value to a valid format, THE Web_App SHALL remove the inline message.
5. THE en and te catalogs SHALL each hold the message text, with the digit count as a placeholder.
6. WHEN the inline message appears, THE Web_App SHALL announce it through the shared announcer.

### Requirement 7: Compact text-size control

**User Story:** As a person who needs larger text, I want the A, A+ and A++ control to stay compact, so that it does not fill my screen.

#### Acceptance Criteria

1. WHILE the viewport is a Narrow_Viewport, THE Text_Size_Control SHALL render its three buttons on one row without wrapping.
2. WHILE text size is A++ at a Narrow_Viewport, THE Text_Size_Control SHALL take at most 15% of the viewport height.
3. THE Text_Size_Control SHALL keep each button at least 48 px by 48 px.
4. THE Text_Size_Control SHALL keep the accessible names and the tick on the chosen size.
5. WHEN the person picks a size, THE Web_App SHALL apply it without resetting the timer, steps or form inputs.

### Requirement 8: Correct input attributes

**User Story:** As a person typing case details, I want the phone to offer the right keyboard and no autofill, so that my details stay private and quick to type.

#### Acceptance Criteria

1. THE Web_App SHALL set `autocomplete="off"` on every Case_Field.
2. THE Web_App SHALL set `inputmode` on each Case_Field to match its content: `numeric` for amounts and digit-only references, `text` otherwise.
3. THE Web_App SHALL render no input of type `password` and no field for an OTP, PIN or CVV on any screen (safety.md rule 1).
4. WHEN a repo guard test scans the Web_App screens, THE guard test SHALL fail if any text input lacks `autocomplete="off"` or lacks an `inputmode` attribute.
5. THE Web_App SHALL keep each Case_Field's existing label and hint text.

### Requirement 9: No dead ends: smooth navigation

**User Story:** As a person under stress, I want to go back, see where I am and always have a way forward, so that I never feel stuck or lose my place.

#### Acceptance Criteria

1. WHEN a Ritual step screen after the first is on show, THE Web_App SHALL show a Back_Button that returns to the previous Step_View and keeps every typed and confirmed value.
2. THE Step_Stepper SHALL show one Step_Dot per Ritual step in the state done, current or not-yet, with a name for screen readers that gives the step number, the step count and the state; WHEN the person taps a done Step_Dot, THE Web_App SHALL reopen that step; THE Web_App SHALL render each not-yet Step_Dot without a tap action.
3. WHEN the person presses Phone_Back inside the Ritual, THE Web_App SHALL move the View_Pointer one step back, using one Ritual_History_Entry per Step_View, and SHALL keep the person inside the Web_App.
4. WHEN the Web_App loads with a Saved_Case, THE Web_App SHALL show the Resume_Choice with the buttons "Continue where you left off" and "Start a new case" and SHALL show no later screen until the person picks one.
5. THE Case_Card, THE Complaint_Packet and THE Case_Seal SHALL each show a Back_To_Steps button; THE Finale SHALL show a "See your case card" button and a Back_To_Steps button.
6. WHEN the Optional_Step is on show, THE Web_App SHALL show a Skip_Button that opens the Case_Card.
7. WHEN the Step_View changes, THE Web_App SHALL move focus to the new step heading and scroll the page to the top.
8. THE Helpline_Controls SHALL be reachable on every screen of the Web_App, including the Judge_Board, the Case_Card and the Complaint_Packet.
9. WHEN the end-to-end "no dead ends" test visits every screen of the Web_App, THE Web_App SHALL show on each screen at least one forward or back control and the Helpline_Controls that the pack holds for that screen.
10. WHEN the person uses the Back_Button, the Step_Stepper, Phone_Back or the Skip_Button, THE Web_App SHALL append no event to the Case log and SHALL leave every completed step completed.
11. WHILE the first Ritual step or a screen before the Ritual is on show, WHEN the person presses Phone_Back, THE Web_App SHALL NOT intercept it and the browser SHALL behave normally.
12. WHEN the person picks "Continue where you left off", THE Web_App SHALL show the same step that was on show before the reload and SHALL append no event to the Case log.
13. WHEN the person picks "Start a new case" in the Resume_Choice, THE Web_App SHALL open the New_Case_Dialog of R3 and SHALL clear the Case only after the person confirms there.
14. WHILE the Resume_Choice is on show, THE Helpline_Bar SHALL be visible, and THE Web_App SHALL show the Resume_Choice with no network.
15. IF the Saved_Case cannot be opened, THEN THE Web_App SHALL show the existing "We could not open your saved case." screen and SHALL NOT show the Resume_Choice.
16. WHEN the person uses the Skip_Button, THE Web_App SHALL leave the Optional_Step not completed.
17. WHILE a Back_Button, a Step_Stepper, a Resume_Choice or a Back_To_Steps button is on show, THE Helpline_Bar SHALL keep the height and input-focus rules of R4.
18. THE Step_Dot buttons, Back_Button, Skip_Button and Back_To_Steps buttons SHALL each be at least 48 px by 48 px, and THE Step_Stepper SHALL fit one row at a Narrow_Viewport with text size A++.
19. THE en and te catalogs SHALL each hold every new navigation key (`ritual.nav.*` and `ritual.resume.*`) with the same placeholders, in calm words with no blame, no fear and no promise.
