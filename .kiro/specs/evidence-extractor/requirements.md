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

## Added 19 Nov 2026 (D124, built on dev and feat/hybrid-consent; Requirements 1 to 10 above are unchanged)

Status: built and unit-tested with fakes. Not yet verified in a browser (T-240). Requirements 11 to 18 describe the
real Firebase AI Logic hybrid port (D100, D124) and the screens around it. Tests cite the old IDs R9.1, R9.2, R9.4
and R9.5; the mapping and the titles that now point at the wrong requirement are in `design.md`, section
"Test-title mapping (19 Nov 2026)".

Dated note on R9 (19 Nov 2026, D124): R9.1 says the third port "is not wired and imports no Firebase package", and
R9.4 says no file in this build imports a Firebase package. Both were true on 16 Nov 2026 and are kept as written.
Today `firebase-port.ts` is wired (`FIREBASE_PORT_WIRED` is true) and imports no Firebase package itself;
`firebase-runtime.ts` is the only file that imports the SDK (`firebase` 13.4.0), and it is reached only through
`import()`. Requirement 17 states the current rule.

### Requirement 11: On-device availability gate, English in and out (D124, T-074)

1. WHEN a request starts, THE port SHALL read the on-device model state (`available`, `downloadable`,
   `downloading`, `unavailable` or `missing`) before any model call, and SHALL read it again on every request.
2. THE availability check and the on-device model SHALL both declare English (`en`) as the only expected input and
   output language. Reason (owner's live test, 19 Nov 2026): the on-device model's output languages are de, en, es,
   fr and ja, with no Telugu. The answer is JSON with values copied from the paste, so English output is right.
3. IF the state is not `available` and the person has not agreed to cloud help, THEN THE port SHALL reject with
   `E-AI-NO-DEVICE` and SHALL make no model call.
4. IF the state value is unknown, the API is absent or throws, THEN THE port SHALL treat it as not ready
   (`unavailable` or `missing`), and SHALL NOT throw out of the check.
5. WHEN the state is `downloadable` or `downloading` and the page has had a user interaction, THE port SHALL start
   the on-device download once, SHALL NOT wait for it, and SHALL NOT start it without a user interaction.

### Requirement 12: Consent gate before any cloud call (D124, D100 k, T-218)

1. UNTIL the person agrees, THE inference mode SHALL be `only_on_device`; AFTER the person agrees, it SHALL be
   `prefer_on_device` (the device first, the cloud as fallback). Consent lives in memory for the page only.
2. WHEN the device helper is not ready (`E-AI-NO-DEVICE`) or its answer fails the checks (`E-AI-INVALID` from the
   device), THE screen SHALL show a consent panel with the exact masked, cut text the helper would send.
3. THE preview SHALL equal `textForHelper(paste)` for any paste, and SHALL NOT hold a 13-digit number.
4. THE system SHALL make no cloud request before the person taps "Use cloud help for this message"; declining
   SHALL keep manual entry and send nothing.
5. WHEN the person agrees, THE retry SHALL send the same text the panel showed, and a later extract SHALL skip the
   panel.
6. IF the consent code cannot load, THEN THE screen SHALL show `E-KILL-SWITCH` and send nothing.
7. WHEN the person taps the cloud button twice, THE system SHALL record one consent and send one request.
8. FOR any other failure code (`E-AI-TIMEOUT`, `E-OFFLINE`, `E-RATE-LIMIT`, `E-KILL-SWITCH`), or a cloud
   `E-AI-INVALID`, THE screen SHALL show that code's calm message and SHALL NOT open the panel.
9. WHEN the person has agreed and the device is not ready, THE port SHALL obtain an App Check token before the
   cloud request; IF that fails, THEN THE port SHALL end with a manual code and send nothing.
10. THE panel SHALL move focus to its heading when it opens, and no panel or badge text in `en` or `te` SHALL match
    the banned-word list `safe`, `guarantee`, `recover`, `100%` (whole words, case-insensitive; the list used by
    `error-labels.test.ts`).

### Requirement 13: Source badge with measured time (D124, T-220)

1. WHEN a proposed answer is shown, THE screen SHALL show one line that says where it was made (on-device, cloud
   with masked text, or plain "AI" when the SDK does not say) and the seconds taken, with one decimal.
2. THE source SHALL come from the SDK's `inferenceSource` and the seconds from the difference of two `now()` values,
   never below 0.
3. THE badge SHALL be cleared when a new extract starts, and SHALL NOT show after a failed extract.
4. THE badge text SHALL exist in `en` and `te` with one `{seconds}` placeholder each.

### Requirement 14: Remote Config kill switch and model name (D100 m, D124, T-219)

1. WHEN the Firebase runtime starts, THE runtime SHALL begin one Remote Config read, bounded to 3 seconds in total,
   and SHALL use that one result for the life of the runtime.
2. IF the read fails, is blocked or times out, THEN THE runtime SHALL use the defaults in code: kill switch off and
   model name `gemini-3.8-flash`.
3. IF the kill switch is on, THEN THE port SHALL reject with `E-KILL-SWITCH` and SHALL call no model, no download
   and no App Check step; this SHALL win over `E-AI-NO-DEVICE` and over being offline.
4. THE model name SHALL be used only when it starts with `gemini-`, holds only a-z, 0-9, dots and dashes, and does
   not end in `-latest`; any other value SHALL give the default.
5. EACH setup step (runtime load, settings, App Check) SHALL end within 3.5 seconds with `E-KILL-SWITCH`, so only
   a real model wait can end in `E-AI-TIMEOUT`.

### Requirement 15: App Check and the debug token (D100 a, T-074, T-108)

1. WHEN the runtime starts, THE runtime SHALL start App Check with the reCAPTCHA Enterprise provider, the public
   site key and automatic token refresh, once per app.
2. THE runtime SHALL start the Firebase app from four public values only (API key, auth domain, project id, app id).
   IF any of the five public client values is missing or blank, THEN THE port SHALL be the unavailable port.
3. WHERE a debug token is given, THE runtime SHALL set it on the SDK's global before App Check starts; WHERE none is
   given, THE runtime SHALL leave that global untouched.
4. THE debug token name SHALL appear (outside comments) only in `dev-debug-token.ts`, which SHALL be reached only
   through `import()` behind `import.meta.env.DEV`, and a build-only Vite plugin SHALL define the name as
   `undefined`, so the token never reaches a build.

### Requirement 16: Trusted Types for reCAPTCHA (T-074, D89e)

1. THE Content-Security-Policy `trusted-types` list SHALL be exactly `clawback`, `firebase-js-sdk-policy` and
   `default`, SHALL hold no `*` and no `allow-duplicates`, and `require-trusted-types-for 'script'` SHALL stay on.
2. THE default policy SHALL accept a script URL only when it starts with `https://www.google.com/recaptcha/` or
   `https://www.gstatic.com/recaptcha/` (checked on the text and on the parsed URL), and SHALL make `createHTML`
   and `createScript` throw for every input.
3. THE default policy SHALL be created once, before App Check starts, only when the browser has Trusted Types and
   no default policy exists; it SHALL do nothing and not throw when `trustedTypes` is absent or unusable.
4. THE two script prefixes in the policy SHALL equal the two reCAPTCHA hosts in `script-src`.

### Requirement 17: Lazy SDK, one door (D124 e, D120)

1. THE Firebase SDK (`firebase` 13.4.0, exact pin, in the web app's dependencies) SHALL be imported only by
   `apps/web/src/ai/firebase-runtime.ts`, which SHALL be reached only through `import()` on the first request.
2. `firebase-port.ts` and `ai-ports.ts` SHALL import no Firebase package (checked by reading source).
   Browser check, not yet verified (T-240): the entry chunk holds no Firebase code, and the SDK chunk loads only
   after the person taps the helper button.
3. IF the AI code or the runtime fails to load, THEN THE screen SHALL show the manual path with `E-KILL-SWITCH`, and
   the next request SHALL try to load again.

### Requirement 18: Calm messages for the new codes (D68, D124)

1. THE code `E-AI-NO-DEVICE` SHALL have its own message key in `en` and `te`, different from the `E-KILL-SWITCH`
   and `E-AI-TIMEOUT` messages. The English `E-AI-NO-DEVICE` and `E-KILL-SWITCH` messages SHALL contain the
   phrase "fill these fields yourself" (the next action), and the three texts SHALL differ from each other in `en`
   and in `te`.
2. THE consent panel and the badge keys SHALL exist in `en` and `te`.
3. THE system SHALL map every Firebase failure to one of the existing manual codes and SHALL NOT throw an unmapped
   value; WHEN the device is offline, THE code SHALL be `E-OFFLINE`.

## Correctness properties added 19 Nov 2026

- P8 (R12.3): for any message with a 13-digit number, the consent preview holds no 13-digit run.
- P9 (R13.2): for any two clock values, the latency is the difference or 0, and the shown seconds have one decimal.
- P10 (R14.4): a name that does not start with `gemini-`, or holds a character outside a-z 0-9 . -, gives the default.
- P11 (R16.2): any string that does not start with an allowed prefix is refused by the default policy, and
  `createHTML` and `createScript` throw for any string.
- P12 (R18.3): for any rejection value, `mapFirebaseError` gives exactly one manual code.
