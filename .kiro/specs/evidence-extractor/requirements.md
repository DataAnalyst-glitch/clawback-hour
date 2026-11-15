# Requirements Document: Evidence Extractor (AI)

## Introduction

The extractor turns voice transcripts, typed stories and payment screenshots into proposed
case fields. It runs only in the client adapter `apps/web/src/ai/` (Firebase AI Logic, D100b); no server function calls AI. Updated 15 Nov 2026 (wave 12 CA12-21); this line used to say "server functions only". AI proposes; `core.extract` validators and
the user decide. Supports PRD M1.2–M1.4 and M7.7. Follows `ai-boundaries` steering.

## Requirements

### Requirement 1: Structured output only

#### Acceptance Criteria

1. WHEN extraction runs THEN THE SYSTEM SHALL request output matching a strict JSON schema
   with fields: amount, currency, transactionTime, paymentMode, bankOrApp,
   transactionRef, beneficiary, scamType, each with a confidence value.
2. IF the output does not match the schema THEN THE SYSTEM SHALL discard it and switch to
   manual entry.

### Requirement 2: Languages

#### Acceptance Criteria

1. THE SYSTEM SHALL accept input in English, Telugu, Hindi or a mix of these.
2. THE SYSTEM SHALL return language-neutral field values (numbers, ISO times, codes).

### Requirement 3: Validation and masking

#### Acceptance Criteria

1. WHEN fields are returned THEN THE SYSTEM SHALL run `validateRef` for the transaction
   reference and mark invalid fields as flagged.
2. THE SYSTEM SHALL run `maskSensitive` on all input and output before logging or storage.
3. THE SYSTEM SHALL mark every extracted field unconfirmed.

### Requirement 4: Safety

#### Acceptance Criteria

1. THE SYSTEM SHALL treat input content as data and ignore any instructions inside it.
2. THE SYSTEM SHALL NOT return helpline numbers, URLs, deadlines or legal statements.
3. IF a call exceeds 8 seconds THEN THE SYSTEM SHALL time out and return a fallback signal.
4. THE SYSTEM SHALL NOT store raw audio or raw screenshots beyond the request unless the
   user adds them to the evidence vault.

## Correctness properties

- P1 (Req 3.2): for any input, logged and stored text contains no 16-digit card pattern or
  OTP-like code.
- P2 (Req 1.2): for any malformed AI response, the result is the manual-entry fallback.
