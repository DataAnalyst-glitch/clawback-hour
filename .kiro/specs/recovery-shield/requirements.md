# Requirements Document: Recovery-Scam Shield

Status (27 Nov 2026): not built; moved to docs/ROADMAP.md (D115).

## Introduction

People who just lost money are prime targets for a second scam: fake "recovery agents",
fake lawyers or fake police who promise to get the money back for a fee. The Recovery-Scam
Shield warns every victim up front and checks any recovery offer they receive. PRD module
M2. Follows the `tone`, `legal-safety` and `i18n` steering files.

## Glossary

- **Recovery offer**: any message, call or ad offering to recover lost money.
- **Red flag**: a pattern typical of recovery scams (upfront fee, urgency, unofficial
  contact, request for OTP / remote access / crypto).
- **Official channel**: a contact listed in the active country pack.

## Requirements

### Requirement 1: Warn every victim (M2.1)

**User Story:** As someone who just lost money, I want to be warned about recovery scams,
so that I am not cheated twice.

#### Acceptance Criteria

1. WHEN a case is created THEN THE SYSTEM SHALL show a one-screen warning that genuine
   authorities never charge a fee to recover money.
2. THE SYSTEM SHALL state that Clawback Hour never calls the user and never asks for money.
3. THE SYSTEM SHALL repeat this warning in Aftercare reminders.

### Requirement 2: Check a recovery offer (M2.2)

**User Story:** As a victim who received a "we can get your money back" message, I want to
check it, so that I know whether to trust it.

#### Acceptance Criteria

1. WHEN the user shares a message, screenshot or call description about recovering money
   THEN THE SYSTEM SHALL check it for red flags and list each flag found in plain language.
2. THE SYSTEM SHALL check at least: upfront fee or "processing charge", urgency or
   deadlines, contact from personal numbers or messaging apps, requests for OTP / PIN /
   remote-access apps / crypto / gift cards, and claims of guaranteed recovery.
3. THE SYSTEM SHALL never declare an offer "safe"; the best result is "no known red flags
   — still verify through official channels".
4. WHEN any red flag is found THEN THE SYSTEM SHALL show the pack's official channels as
   the only legitimate follow-up paths.

### Requirement 3: Official channels only (M2.3)

#### Acceptance Criteria

1. THE SYSTEM SHALL show only pack contacts as follow-up paths, each with its source link.

## Correctness properties

- P1 (Req 2.3): for any input, the verdict is never "safe".
- P2 (Req 2.2): for any input containing a fee request together with a recovery promise,
  at least one red flag is returned.
- P3 (Req 2.1): every returned flag has a non-empty reason key that exists in all locales.
