# Requirements Document: Evidence Extractor (AI)

## Introduction

The extractor turns voice transcripts, typed stories and payment screenshots into proposed
case fields. It runs only in the client adapter `apps/web/src/ai/` (Firebase AI Logic, D100b); no server function calls AI. Updated 15 Nov 2026 (wave 12 CA12-21); this line used to say "server functions only". AI proposes; `core.extract` validators and
the user decide. Supports PRD M1.2–M1.4 and M7.7. Follows `ai-boundaries` steering.

Dated note, 25 Nov 2026 (owner decision D143 (a), F-071): the on-device path has its own time limit of 20 seconds, and the cloud path keeps 8 seconds. The on-device path is the request before consent and in on-device-only mode. While it waits, the screen shows "Reading your message on this device." (en) and the Telugu line (te, AI draft for the owner's review). The manual fields stay visible and usable. Code: `ON_DEVICE_EXTRACTION_TIMEOUT_MS` in `apps/web/src/ritual/extraction-port.ts`, passed by `apps/web/src/ritual/details-body.tsx`. Tests: `apps/web/src/ritual/extraction-timeout.test.ts`. The 8 second request limit in `apps/web/src/ai/firebase-runtime.ts` is not changed. Nothing here is run yet.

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
4. THE SYSTEM SHALL NOT store raw audio or raw screenshots beyond the request. No evidence vault exists in
   this build, so no exception applies (the vault was named in the original text and is not specified here).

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

1. THE Content-Security-Policy `trusted-types` list SHALL be exactly `clawback`, `firebase-js-sdk-policy`,
   `default` and `goog#html` (in this order in the header; changed from three names on 19 Nov 2026 by the owner's
   written yes, R20.4), SHALL hold no `*` and no `allow-duplicates`, and `require-trusted-types-for 'script'` SHALL
   stay on.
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

## Added 19 Nov 2026 (owner's live test on the dev deploy, 05:20 IST; Requirements 1 to 18 above are unchanged)

Status: written, not built. Nothing here was run by Kiro. Requirements 19 to 22 come from the owner's live test.
New task IDs: T-242 (R19), T-243 (R20), T-244 (R21), T-245 (R22). Each still needs a row in the planning list; the
owner or ghost-scribe adds them, and this change does not edit that file. Test titles start with
`evidence-extractor R<x.y>:`. Property tests follow D105 (edge values, a fixed examples list, no hard-coded seed,
`numRuns` never lowered, references written in the test). Every new English string goes through `lint_copy`, then
the `safety-review` skill, and every new key is added to `en` and `te` in the same change (i18n steering).

Facts from the live test (19 Nov 2026, owner's browser): the model `gemini-3.8-flash` did not answer within the
8 second limit, twice. The model `gemini-3.5-flash-lite` answered in 2.6 seconds with status 200. Remote Config
`ai_model_name` is now `gemini-3.5-flash-lite`. These are the owner's observations and are not re-measured here.

### Requirement 19: Cloud model default that answers in time (D100 m, D124 c, T-242)

Status: written, not built.

1. THE runtime SHALL hold the in-code default model name in one exported constant, `DEFAULT_MODEL_NAME`, and SHALL
   use that constant everywhere a default is needed.
2. THE value of `DEFAULT_MODEL_NAME` SHALL be `gemini-3.5-flash-lite`, the same value as Remote Config
   `ai_model_name`.
3. WHEN Remote Config cannot be read (first visit, offline, blocked or slow), THE runtime SHALL use
   `DEFAULT_MODEL_NAME` as the model name.
4. WHEN a model name fails the R14.4 rule, THE runtime SHALL return `DEFAULT_MODEL_NAME`.
5. THE test suite SHALL compare `DEFAULT_MODEL_NAME` with the value written in the documentation
   (D127 in `docs/DECISIONS.md`; `docs/facts.json` holds statistics only), so a change to one without the other fails a test.
6. WHEN the cloud model does not answer within 8 seconds, THE screen SHALL show the existing `E-AI-TIMEOUT` calm
   message and the manual path.

Dated note (19 Nov 2026, D124 c, T-242): this requirement supersedes the default model name `gemini-3.8-flash` in
R14.2 and in `design.md` (the Remote Config row and the "Parts" table). The old text is kept as the record of
what was true earlier on 19 Nov. R14.4 (which names are accepted) and R14.1 to R14.3 and R14.5 are unchanged.
`design.md` is not edited in this call; a later change updates it.

### Requirement 20: Trusted Types for reCAPTCHA Enterprise, narrowest safe rule (D89e, D124, T-074, T-243)

Status: written, not built. Open research step first.

Problem (owner's live test): reCAPTCHA Enterprise calls `createHTML`. The default policy of R16.2 makes `createHTML`
throw, and the browser reports "HTML from strings is not allowed". App Check without a debug token (the production
case) is therefore at risk. A debug token hides the problem on the dev machine.

Research step (open, T-243). Before any code, `crystal-ball` SHALL read the official reCAPTCHA Enterprise and
Firebase App Check documents and the Trusted Types specification, and SHALL draft its findings in
`docs/evidence/research/` only, with source URLs and the date read. The fix is chosen from those findings, not
from memory or from a forum answer. The owner picks the option.

Candidate options, with trade-offs:

| Option | What it does | Gain | Risk |
| --- | --- | --- | --- |
| A. Keep throwing | `createHTML` and `createScript` throw as today | Smallest attack surface | App Check may fail in production; the app falls to the manual path |
| B. Inert HTML for the exact call | `createHTML` returns an empty string, only for the exact input reCAPTCHA is shown to send (an exact match found by research), and throws for every other input | Narrow; no caller markup passes | Relies on the research finding the exact input; a vendor change can break it |
| C. Inert HTML for any input | `createHTML` returns an empty string whatever the input | Simple | Caller markup is dropped, not passed, but the policy then hides failures; weaker than B |
| D. Pass the string through | `createHTML` returns its input | Works with the widest set of vendor changes | Rejected: passes caller-supplied markup into the DOM |
| E. Add a new policy name to the CSP list | A named policy owned by us | Clear audit trail | Changes the CSP list; needs the owner's yes (security steering) |

Requirements:

1. THE default policy SHALL NOT return caller-supplied markup from `createHTML` for any input. Option D is not
   allowed.
2. THE default policy SHALL make `createScript` throw for every input.
3. THE default policy SHALL keep the script URL prefixes `https://www.google.com/recaptcha/` and
   `https://www.gstatic.com/recaptcha/` unchanged (R16.2, R16.4).
4. THE Content-Security-Policy `trusted-types` list SHALL hold no `*` and no `allow-duplicates`, and SHALL be
   exactly as R16.1 states: `clawback firebase-js-sdk-policy default goog#html`. Any further name needs the owner's
   written yes.
5. WHERE `createHTML` returns a value, THE value SHALL be a constant string, and a test SHALL call `createHTML` with two
   different inputs and check that both results are the same string and that the string holds neither input.
6. IF the research finds no narrow safe rule, THEN THE policy SHALL keep throwing (option A), THE port SHALL map
   the App Check failure to `E-KILL-SWITCH` and the manual path, and THE finding SHALL be recorded in
   `docs/FRICTION_LOG.md` and `docs/evidence/research/`.
7. WHEN the owner runs the browser check (T-240) in a build with no debug token, THE check SHALL show an App Check
   token issued and no Trusted Types error in the console. Until the owner shows that, this requirement is
   "implemented, awaiting owner check" and never "verified" (factory-line steering).

Dated note (19 Nov 2026, D89e, D124, T-243): R16.2 says `createHTML` and `createScript` throw for every input.
That stays as written: the default policy is unchanged and stays strict.

Dated note, owner pick changed (19 Nov 2026, T-240 console evidence): the owner changed the pick from option A to
the narrowest form of the "add a policy name" route (the list row E above, called option B in the task notes). The
owner's written yes (R20.4): add the single name `goog#html` to the CSP `trusted-types` list. The list is now
`clawback firebase-js-sdk-policy default goog#html`. No `*`, no `allow-duplicates`. `createHTML` and `createScript`
in the default policy still throw, and `recaptcha-trusted-types.ts` does not change. Console evidence from the owner:
"Creating a TrustedTypePolicy named 'goog#html' violates ... trusted-types clawback firebase-js-sdk-policy
default", after which the default policy refused `createHTML` from `recaptcha__en.js`. Research:
`docs/evidence/research/2026-11-21-recaptcha-goog-html.md`. R16.1 changed with this note.

### Requirement 21: Calm update prompt for a waiting service worker (D88a, T-244)

Status: written, not built.

Problem (owner's live test): after a new deploy, the new worker stays "waiting" and the open tab keeps the old
version, so a returning person could see an old build. D88a asks for an update prompt, never a silent reload.
`apps/web/vite.config.ts` sets `registerType: 'prompt'`, `skipWaiting: false` and `clientsClaim: false`; these
settings stay as they are.

1. WHEN a new worker is waiting, THE app SHALL show one calm update prompt in `en` or `te`, with a button to
   update and a way to dismiss it.
2. WHEN the person taps the update button, THE app SHALL tell the waiting worker to skip waiting, and SHALL reload
   the page once after the new worker takes control.
3. WHEN the person taps the update button more than once, THE app SHALL reload once only (idempotency, D79).
4. THE app SHALL NOT reload without the person's tap.
5. THE app SHALL save the case to device storage before the reload starts (reliability steering, autosave first),
   and the reload SHALL NOT lose any saved case data or text typed into a form.
6. WHILE a golden-hour step is open, THE app SHALL NOT reload without the tap, and SHALL show the prompt as a
   one-line notice that does not move focus and does not overlap the 1930 call button (the notice's box and the
   button's box do not intersect at a 360 px width).
7. THE 1930 call button and the first golden-hour steps SHALL stay reachable from the offline cache during and
   after the update.
8. WHEN the page loads, and WHEN the tab becomes visible again, THE app SHALL check for an update.
9. IF the update check fails or the device is offline, THEN THE app SHALL show nothing and keep the old version
   working. The failure SHALL write no raw error on screen and no log of text (reliability steering).
10. THE prompt, the update button and the dismiss button SHALL have keys in `en` and `te`. Each English sentence
    SHALL hold at most 10 words, and no text SHALL match the banned-word list `safe`, `guarantee`, `recover`,
    `100%` (whole words, case-insensitive, as in `error-labels.test.ts`), `urgent` or `hurry`. The prompt SHALL
    carry no Halloween-theme word or asset.
11. THE prompt SHALL NOT move focus unless the current screen is not a golden-hour step, and SHALL be exposed as a
    polite live region (`aria-live="polite"`) for screen readers.

Dated note (19 Nov 2026, D88a, T-244): R17 describes the SDK chunk and does not touch the worker. This requirement
adds no change to R17. The worker settings (`skipWaiting: false`, `clientsClaim: false`) stay; the skip-waiting
message is sent only after the tap. Where the app lives (a new screen file or an existing shell) is a design
choice for a later change.

### Requirement 22: On-device keyword mapping for "How you paid" and "Kind of scam" (golden-hour-ritual, T-245)

Status: written, not built.

Problem (owner's live test): the word "UPI" went into "Bank or app" instead of "How you paid", and "fake parcel
fee" left "Kind of scam" empty. R5 (16 Nov note) keeps `paymentMode` and `scamType` out of the model's six keys,
so the model cannot fill them. The fix is a deterministic mapper in the ritual, not in `apps/web/src/ai/` and not
in `packages/core`.

What the code shows (read 19 Nov 2026, files not changed): the ritual detail keys are `amount`, `incidentTime`,
`paymentMode`, `bankOrApp`, `beneficiary`, `scamType` and `reference` (`apps/web/src/ritual/details.ts`). The
English labels are "How you paid (for example UPI)", "Bank or app" and "Kind of scam"
(`apps/web/locales/en.json`). `paymentMode` and `scamType` are free-text fields today with no fixed option list.
`session.ts` lowercases `paymentMode` and passes it to `validateRef` as the `mode`, and `validateRef` finds the
reference format by an equal `mode` string from the pack. So the canonical `paymentMode` values are the `mode`
strings of the pack's reference formats. The design step SHALL read the India pack (`packages/packs`) and the
Telugu catalog to list the real values before any table is written; this requirement does not invent them.

1. THE mapper SHALL be a pure function in `apps/web/src/ritual/`. It SHALL take the masked text and the locale, and
   SHALL return proposals for `paymentMode` and `scamType` only. It SHALL do no I/O, read no clock and call no
   model.
2. THE mapper SHALL use a bounded, fixed table of words per language (`en` and `te`). The payment-mode words SHALL
   cover UPI, card, net banking, wallet, cash and bank transfer. The scam-type words SHALL cover parcel, courier,
   fake parcel fee, digital arrest, APK, KYC, job, loan and investment. The final list SHALL come from the pack and
   the catalog, and each entry SHALL have an official source or SHALL be dropped (cite-or-drop, legal-safety).
3. WHEN a table word occurs in the masked text, THE mapper SHALL propose the matching value, and the matched word
   SHALL be present in the masked text after the same normalising as R7.1 (cite-or-drop, D48).
4. WHEN the mapper proposes a value, THE ritual SHALL mark the field "proposed", and THE person SHALL confirm it.
   THE mapper SHALL NOT confirm a field and SHALL NOT overwrite a confirmed field (golden-hour-ritual R2.2, R3.1).
5. THE word "UPI" and every other payment-mode word SHALL NOT fill `bankOrApp`. THE field `bankOrApp` SHALL hold
   names of banks or apps only.
6. IF no table word occurs, or two words point to different values with no clear winner, THEN THE mapper SHALL
   leave the field empty and SHALL NOT guess.
7. THE mapper SHALL match whole words only, so that a word inside a longer word does not match. Matching SHALL
   ignore case and white space differences, and SHALL work on Telugu text.
8. THE mapper SHALL read the masked text only. It SHALL return no part of the text beyond a table value, and SHALL
   log and store nothing (safety steering rule 1).
9. THE mapper SHALL be idempotent (D79): the same text gives the same proposals every time.
10. WHEN the AI helper also proposes `bankOrApp`, THE mapper SHALL leave that proposal alone and SHALL NOT change
    it.
11. THE labels, the "proposed" wording and any new message SHALL have keys in `en` and `te`, and SHALL follow the
    copy rules: each message holds a next action, and no text matches the banned-word list `safe`, `guarantee`, `recover`, `100%` (whole words, case-insensitive).

Dated note (19 Nov 2026, T-245): R5 and R1.1 say `paymentMode` and `scamType` stay manual for the model. That
stays true. This requirement adds a rule-based path owned by the ritual, so "manual" now means "no model; the
person decides, and a keyword proposal may help". R5 is not changed. Because this touches
`apps/web/src/ritual/` and the golden-hour-ritual spec, the ritual spec needs a cross-reference line; this call
does not edit that spec.

## Correctness properties added 19 Nov 2026 (live test)

- P13 (R19.2, R19.5): `DEFAULT_MODEL_NAME` equals the documented value, and equals `gemini-3.5-flash-lite`.
- P14 (R19.3, R19.4): for any string as a model name or any failed Remote Config read (negative zero, NaN,
  Infinity, the empty string, `__proto__`, `constructor`, very long strings, unicode, emoji, empty and nested
  arrays as the raw value), the name in use is either an R14.4-valid name or `DEFAULT_MODEL_NAME`, and never
  another value.
- P15 (R20.1, R20.5): for any string given to the default policy's `createHTML`, the result is never equal to
  the input, never contains the input as a substring when the input is not empty, and never contains markup from
  the input (includes `<script>`, `__proto__`, very long strings, unicode and emoji). A test compares with a
  reference written in the test.
- P16 (R20.2): for any string, `createScript` throws.
- P17 (R20.3): for any string that does not start with an allowed script URL prefix, `createScriptURL` refuses it;
  this repeats P11 after the change, so the prefixes stay as they are.
- P18 (R20.4): the CSP `trusted-types` list parsed from the header equals the four names in R16.1
  (`clawback`, `firebase-js-sdk-policy`, `default`, `goog#html`), with no `*` and no
  `allow-duplicates`.
- P19 (R21.3, D79): for any number of taps from 1 to 50 on the update button, the page reloads once.
- P20 (R21.4, R21.6): for any sequence of events with no tap, the number of reloads is 0.
- P21 (R21.5): for any saved case and any form text, the case read after the reload equals the case before it
  (model-based test with a fake storage; compare with `structuredClone`, not a JSON round trip).
- P22 (R21.9): for any failure of the update check, the screen shows nothing and the old version keeps working.
- P23 (R22.3, R22.8): for any text, every value the mapper proposes comes with a table word that occurs in the
  normalised text, and the proposals hold no part of the text beyond table values.
- P24 (R22.5): for any text, `bankOrApp` is never among the mapper's output keys, and no payment-mode word
  fills `bankOrApp`.
- P25 (R22.6): for any text with no table word, the mapper returns no proposal. For a text that holds a word for
  two different values, it returns no proposal for that field.
- P26 (R22.7, R22.9): for any text, the result is the same when computed twice, and a table word inside a longer
  word does not match. Inputs include negative zero as text, the empty string, very long strings, unicode, emoji
  and Telugu digits.
- P27 (R22.4): for any session with a confirmed value in a field, the mapper's proposal does not change that
  field.

Fixed examples (D105, so a past counterexample cannot return): "I paid by UPI" gives `paymentMode` and nothing in
`bankOrApp`; "fake parcel fee" gives a parcel `scamType`; the empty string gives nothing; "upiX" does not match
"UPI".

## Added 25 Nov 2026 (D143 (a), F-071; Requirements 1 to 22 above are unchanged)

Status: the time limits are in code and tests (`ON_DEVICE_EXTRACTION_TIMEOUT_MS`, `EXTRACTION_TIMEOUT_MS`). Nothing here was run by Kiro. Requirement 23 numbers the dated note of 25 Nov 2026 so that its tests can cite it.

### Requirement 23: On-device time limit and the cloud limit (D143 (a), F-071)

#### Acceptance Criteria

1. THE on-device extraction path (before consent, and in on-device-only mode) SHALL end its wait after 20 seconds (`ON_DEVICE_EXTRACTION_TIMEOUT_MS`, 20000 ms), and the constants SHALL be 20 s on device and 8 s in the cloud.
2. THE cloud path SHALL keep its 8 second limit (`EXTRACTION_TIMEOUT_MS`, 8000 ms), and that limit SHALL be the default when no limit is given.
3. AN on-device answer that arrives before the 20 second limit SHALL be kept and shown as a proposal.
4. WITH no answer, THE 20 second on-device limit SHALL end the wait with the manual-path code `E-AI-TIMEOUT`, and the manual fields SHALL stay visible and usable.
5. WHILE the on-device path waits, THE screen SHALL show "Reading your message on this device." in `en`, and a Telugu line in `te` that differs from the English line. The Telugu wording is an AI draft for the owner's review.
6. WHILE the on-device path waits, A second status line SHALL say "This can take up to 20 seconds. The 1930 button stays ready." in `en`, and a Telugu line in `te` that differs from the English line (AI draft for the owner's review). THE cloud path SHALL NOT show this line.
7. WHEN a proposed answer is shown, THE details screen SHALL show the source as a visible badge with a decorative icon, using the keys `ritual.details.badge.device`, `ritual.details.badge.cloud` or `ritual.details.badge.unknown` with the measured seconds, and the badge SHALL carry the real `inferenceSource` value (device, cloud or unknown) in `data-source`. THE icon SHALL be hidden from screen readers (D147, 28 Nov 2026; tests `evidence-extractor R23.7`, task 5.6).

## Records and owner commands for Requirements 19 to 22

- Evidence this spec step produced: this file (`.kiro/specs/evidence-extractor/requirements.md`). No hook, agent,
  MCP or property test was added or run.
- Needed in the planning list (owner or ghost-scribe): rows T-242, T-243, T-244, T-245 (T-241 is the last one used).
- Needed in docs: a dated line in `docs/kiro-journal.md` and `docs/FRICTION_LOG.md` for the live-test findings;
  D127 in `docs/DECISIONS.md` as the documented default model name (R19.5).
- Open owner decisions: which Trusted Types option after the `crystal-ball` research (R20); whether the CSP list
  may change (R20.4, security steering); where the update prompt sits (R21).
- Next steps in order: `design.md` update (not in this call), `web-weaver` tests, `pumpkin-smith` code, owner runs
  `npm.cmd run format` and `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`, then the independent review and the
  browser check T-240.
