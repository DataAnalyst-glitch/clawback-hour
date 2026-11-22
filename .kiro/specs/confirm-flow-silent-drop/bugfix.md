# Bugfix Requirements Document

## Introduction

On the golden-hour ritual, a value the person types in step 2 stays unconfirmed unless the person also taps "This is correct". The 1930 call script and the Complaint Packet use only confirmed values, so an untapped value disappears from both with no message. An outside reviewer reproduced this on the dev deploy on 19 Nov 2026, in one session with no reload. Every value worked once each one was tapped, so the data path is correct. The defect is the silent drop.

Decision D132 in `docs/DECISIONS.md` sets the fix. A typed value is confirmed by the typing. Only AI-suggested values need the "This is correct" tap. Step 3 warns about unconfirmed values before the person moves on. The amount on step 3 is shown with Indian digit grouping.

Requirement IDs for this spec:
- confirm-flow-silent-drop R1.1 is clause 2.1 (typed value is confirmed).
- confirm-flow-silent-drop R2.1 is clause 2.2 (AI-suggested value needs the tap).
- confirm-flow-silent-drop R3.1 is clause 2.3 (unconfirmed warning on step 3).
- confirm-flow-silent-drop R4.1 is clause 2.4 (going on without values is a visible choice).
- confirm-flow-silent-drop R5.1 is clause 2.5 (editing on step 3 confirms the value).
- confirm-flow-silent-drop R6.1 is clause 2.6 (amount display on step 3).

Each requirement has one criterion, so every ID ends in ".1". The ".1" form is what the GATE-TITLE check reads (`scripts/hygiene.mjs`).

Steering that applies and is not restated here: `.kiro/steering/ai-boundaries.md` (the model proposes, the code disposes), `.kiro/steering/safety.md` (calm screens, no secrets), `.kiro/steering/tone.md` (copy), `.kiro/steering/i18n.md` (catalog keys in en and te).

Out of scope, recorded as T-246 and T-247 in the planning list and not part of the criteria below:
- A reload loses the amount, bank and UPI values (T-246).
- The "Incident description" field has no Complaint Packet mapping (T-247).

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN the person types a value in step 2 and does not tap "This is correct" THEN the system keeps the value with status 'edited', `confirmedValue` returns nothing for it, and the 1930 call script and the Complaint Packet leave it out with no message.

1.2 WHEN the person presses "Done, next step" on step 3 while some values are still unconfirmed THEN the system moves on with no message, so those values are missing from the call script and the packet without the person knowing.

### Expected Behavior (Correct)

2.1 WHEN the person types a value in step 2 THEN the system SHALL treat the typed value as confirmed, after the same checks that "This is correct" applies (reference format, length, masking and amount range); WHEN a check fails THEN the system SHALL show the inline hint for that field and SHALL leave the value unconfirmed.

2.2 WHEN the system has suggested a value, shown as "Suggested. Please check it." THEN the system SHALL keep that value unconfirmed until the person taps "This is correct" on it.

2.3 WHEN the person presses "Done, next step" on step 3 and one or more values are unconfirmed THEN the system SHALL show one calm line that states how many values are unconfirmed, with two buttons: "Confirm all" and "Go on without them", and SHALL NOT move on until the person taps one of them.

2.4 WHEN the person taps "Go on without them" THEN the system SHALL move on, SHALL show each unconfirmed value as "To fill" in the Complaint Packet, and SHALL leave it out of the 1930 call script, so that no value is dropped without the person's choice.

2.5 WHEN the person edits a value on step 3 THEN the system SHALL keep every value visible and editable on step 3, SHALL store the edited value as the person's typed value (confirmed), and SHALL show the new value in the 1930 call script and the Complaint Packet.

2.6 WHEN the amount is shown on step 3 THEN the system SHALL show it with the rupee sign and Indian digit grouping (4500 shows as ₹4,500), formatted with `Intl.NumberFormat('en-IN')`, and the Complaint Packet copy button SHALL still copy the raw digits.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN the person taps "This is correct" on an AI-suggested value THEN the system SHALL CONTINUE TO save it as confirmed and show it in the 1930 call script and the Complaint Packet.

3.2 WHEN the person types a reference number in a format the pack does not know THEN the system SHALL CONTINUE TO save it as confirmed and flag it as unverified, as it does today.

3.3 WHEN the person types a value that fails a check, such as a reference in a format the pack rejects or a card-like number THEN the system SHALL CONTINUE TO refuse to confirm it and SHALL NOT store it as a fact.
