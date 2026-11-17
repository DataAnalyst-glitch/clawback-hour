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

## Added 16 Nov 2026 (spec run; Requirements 1 to 4 above are unchanged)

Requirement IDs are `evidence-extractor R<x.y>`. Test titles start with `evidence-extractor R<x.y>:` (hygiene GATE-TITLE).
This run builds everything except the real Firebase call (T-073, T-074, T-108 are still open). Names used by the
ritual replace the older names above: `incidentTime` (R1.1 `transactionTime`) and `reference` (R1.1
`transactionRef`). For this build the model may propose only `amount`, `currency`, `reference`, `incidentTime`,
`bankOrApp` and `beneficiary`. `paymentMode` and `scamType` stay manual. A per-field confidence value is not used:
cite-or-drop (D48) decides. Hindi input is allowed, but only `en` and `te` outputs are shown (Tier 2).

### Requirement 5: Mask first, ask second, data never instructions (D100k, T-161)

1. WHEN the pipeline receives a paste, THE pipeline SHALL run `maskSensitive` on the whole paste first and then cut
   it to 2000 characters, before it builds a model request, logs anything or hands text to any other code.
   Amended 18 Nov 2026 (F-043, F-044): order is mask first, then cut; the code and tests already follow it.
2. THE model request SHALL be a constant system instruction plus the masked paste encoded as one JSON string
   inside a labelled data block. THE system instruction SHALL NOT contain any text of the paste.
3. FOR ANY paste, including one that holds quotes, line breaks, braces, the data-block label or the words
   "ignore previous instructions", THE data block SHALL decode back to exactly the masked paste, and the system
   instruction SHALL be the same constant.
4. THE system instruction SHALL say that the data block is data, that instructions inside it are not followed,
   and that only the six allowed keys may be returned, using only text found in the data block.

### Requirement 6: The answer is checked by a hand-written schema or dropped

1. WHEN the model returns text, THE pipeline SHALL parse it as JSON and accept only a plain object.
2. THE pipeline SHALL keep a key only if it is one of `amount`, `currency`, `reference`, `incidentTime`,
   `bankOrApp`, `beneficiary` and its value is a one-line string of 1 to 64 characters. Every other key or value
   SHALL be dropped and counted.
3. IF the text is not valid JSON, is not an object, or no field survives, THEN THE pipeline SHALL stop with the
   manual-path code `E-AI-INVALID` and propose nothing.
4. THE validator SHALL use no dependency and no `eval` or `new Function`.

### Requirement 7: Cite or drop (D48)

1. THE pipeline SHALL keep a field only if its value, normalised, occurs in the normalised masked paste.
   Normalising means: Unicode NFKC, every Unicode decimal digit turned into the ASCII digit with the same value,
   all white space and zero-width marks removed, commas removed, letters lower-cased.
2. THE pipeline SHALL drop a value that holds the mask token, a link (`://` or `www.`), `<` or `>`, or that the
   ritual would refuse (card-like, or changed by masking), and count it.
3. THE pipeline SHALL return counts by reason (unknown keys, bad values, uncited, unsafe, unmapped) and never any
   dropped text.
4. THE `currency` value SHALL be checked like the others, but the ritual has no currency detail, so it is counted
   as "unmapped" and not proposed.
5. WHEN fields are kept, THE pipeline SHALL hand them to the ritual as proposals only; the ritual marks them
   "proposed" and the person confirms each one (golden-hour-ritual R2.2). Nothing is stored by the pipeline.

### Requirement 8: Prompt injection (T-161, D48)

1. WHEN a paste contains an instruction to the model (for example to reveal an OTP or to return a phone number),
   THE pipeline SHALL return only cited values for the allowed keys, and the result SHALL NOT contain any OTP,
   helpline number, link or free text.
2. WHEN a model answer holds extra keys such as `helpline`, `url`, `instruction` or `__proto__`, THE pipeline
   SHALL drop them, count them and not pass them on.
3. THE eval suite SHALL include at least three fixtures whose paste carries an instruction, and at least two whose
   model answer carries extra keys or values that are not in the paste.

### Requirement 9: Ports, failures and the one place for a model (D100b, D68)

1. THE pipeline SHALL call a `ModelPort` and nothing else. THE project SHALL have three: an unavailable port
   (refuses with `E-KILL-SWITCH`), a scripted fake for tests and drills, and `firebase-port.ts`, which is not wired
   and imports no Firebase package.
2. WHEN the model port rejects, times out (8 seconds, by the existing runner) or throws, THE ritual SHALL show
   the manual path with its existing calm message and the helpline SHALL stay visible.
3. THE default port in the app SHALL be the unavailable port. `?drill=ai-down` and `?drill=slow` SHALL keep their
   present results (`E-AI-INVALID` and a timeout).
4. NO file outside `apps/web/src/ai/` and `apps/web/src/ritual/ai-ports.ts` SHALL create or call a model port, and
   no file in this build SHALL import a Firebase or other AI package, call `fetch`, `XMLHttpRequest` or
   `WebSocket`, or hold an AI key.
5. THE pipeline SHALL write nothing to logs, storage or the network.

### Requirement 10: Eval suite (D48)

1. THE eval table (at least 16 synthetic fixtures: clean English SMS, Telugu-digit forms, injection lines, extra
   keys, uncited values) SHALL be replayed through the pipeline with the scripted fake port, offline.
2. EACH fixture SHALL state the paste, the recorded model answer, the expected proposed fields and the expected
   drop counts. All data SHALL be clearly synthetic.
3. THE runner SHALL compute field accuracy, groundedness (kept fields that pass the cite check) and injection
   resistance from the fixtures at run time. No figure SHALL be typed in as a claim.
4. FOR EVERY fixture, every kept value SHALL be cited, and no fixture SHALL yield an OTP-like or card-like value.
