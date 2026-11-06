# Requirements Document: Golden Hour Ritual

## Introduction

The Golden Hour Ritual guides a scam victim through the first minutes after money is
lost, one calm step at a time, so they reach the right helpline with every detail ready.
It is the hero feature of Clawback Hour (PRD module M1). Step order and helplines come
from the active country pack (see the `country-packs` spec). All text follows the
`tone`, `legal-safety` and `i18n` steering files.

## Glossary

- **Ritual**: the guided sequence of steps for one case.
- **Case**: one incident of money lost, with its fields, steps and evidence.
- **Pack**: the versioned country data file (steps, contacts, formats, deadlines).
- **Critical step**: a step the pack marks as required before the case is "bound".
- **Bound**: the state where every critical step is done.
- **Guardian**: a family member who views the same case through a share link.

## Requirements

### Requirement 1: Start the ritual (M1.1)

**User Story:** As a victim who just lost money, I want one clear starting point, so that I
can act immediately without thinking about what to do first.

#### Acceptance Criteria

1. WHEN the user taps "I lost money" THEN THE SYSTEM SHALL create a case for the active
   country and start a 15-minute ritual timer.
2. WHEN the ritual is active THEN THE SYSTEM SHALL show exactly one step at a time, in the
   order defined by the active pack.
3. THE SYSTEM SHALL show the pack's primary helpline as a sticky one-tap button on every
   ritual screen.
4. WHEN the timer reaches zero THEN THE SYSTEM SHALL keep the ritual running and show the
   message that reporting is still worthwhile, without alarming language.

### Requirement 2: Tell what happened (M1.2)

**User Story:** As a victim, I want to speak or type what happened in my own language, so
that I do not have to fill in a form while panicking.

#### Acceptance Criteria

1. WHEN the user speaks or types the incident in English, Telugu or Hindi (including mixed
   language) THEN THE SYSTEM SHALL propose values for amount, date-time, payment mode,
   bank or app, beneficiary identifier and scam type.
2. THE SYSTEM SHALL show every proposed value as editable and unconfirmed.
3. IF extraction fails or takes longer than 8 seconds THEN THE SYSTEM SHALL switch to
   manual entry and keep the helpline button visible.
4. THE SYSTEM SHALL mask OTPs, PINs, CVVs, passwords and full card or account numbers
   before any value is stored or logged.

### Requirement 3: Read the payment screenshot (M1.3, M1.4)

**User Story:** As a victim, I want the app to read my payment screenshot, so that I do not
have to hunt for the transaction reference under stress.

#### Acceptance Criteria

1. WHEN the user uploads a payment screenshot THEN THE SYSTEM SHALL propose transaction
   reference, amount, timestamp and beneficiary.
2. IF a proposed transaction reference does not match the pack's format for its payment
   mode THEN THE SYSTEM SHALL flag it and SHALL NOT allow it to be confirmed until it is
   corrected.
3. WHEN a value is valid and the user confirms it THEN THE SYSTEM SHALL mark it confirmed.
4. THE SYSTEM SHALL save only confirmed values to the case.

### Requirement 4: Call the helpline with a teleprompter (M1.5)

**User Story:** As a victim on the phone with a helpline, I want to see exactly what to
say, so that I give every detail correctly the first time.

#### Acceptance Criteria

1. WHEN the reporting step begins THEN THE SYSTEM SHALL show a teleprompter script in the
   user's language, filled with the confirmed details.
2. THE SYSTEM SHALL insert helpline numbers, references and amounts without translating
   or altering them.
3. WHEN the user taps the helpline number THEN THE SYSTEM SHALL open the phone dialer with
   that number.

### Requirement 5: Bring in the family (M1.6)

**User Story:** As a victim, I want a family member to see my progress and help, so that I
am not alone.

#### Acceptance Criteria

1. WHEN the user taps "Call my family" THEN THE SYSTEM SHALL create an expiring share link
   for the case.
2. WHEN a guardian opens the link THEN THE SYSTEM SHALL show the same checklist, updating
   live as steps are completed.
3. THE SYSTEM SHALL let the guardian use a different language from the victim.
4. WHEN the victim revokes the link THEN THE SYSTEM SHALL block further access immediately.

### Requirement 6: Bind the case (M1.7)

**User Story:** As a victim, I want a clear sign that I have done everything urgent, so
that I can breathe.

#### Acceptance Criteria

1. WHEN the user completes a step THEN THE SYSTEM SHALL record it and light one ward.
2. WHEN every critical step for the pack is done THEN THE SYSTEM SHALL mark the case
   "bound" and show the "Demon bound" finale.
3. THE SYSTEM SHALL mark the case bound only when every critical step is done.
4. WHEN the user enters an acknowledgement number THEN THE SYSTEM SHALL store it on the
   case exactly as entered.

### Requirement 7: Never submit on the user's behalf (M1.8)

**User Story:** As a victim, I want to stay in control of official reports, so that nothing
is sent in my name without me.

#### Acceptance Criteria

1. THE SYSTEM SHALL NOT submit any form or data to any government, police, bank, payment
   or telecom system.
2. THE SYSTEM SHALL present portal fields as copy-ready values for the user to submit.

## Correctness properties (for property-based tests)

- P1 (Req 1.2, 6.3): for any case and pack, `nextStep` returns steps in pack order, and
  `isBound` is true only when every critical step is in `doneSteps`.
- P2 (Req 3.2): for any string that fails the pack format, `validateRef` returns not ok.
- P3 (Req 3.2): for any 12-digit numeric string, the India UPI validator returns ok.
- P4 (Req 2.4): for any input text, `maskSensitive` output contains no 16-digit card
  pattern and no OTP-like code next to the word OTP/PIN/CVV.
- P5 (Req 4.2): for any confirmed values, the teleprompter output contains each proper
  value unchanged, in every locale.
- P6 (Req 7.1): no module under `functions/` or `apps/` contains an HTTP POST to a
  government, police or bank domain (static test).
