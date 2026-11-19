# Requirements Document: Golden Hour Ritual

Status (16 Nov 2026): reconciled, written, not reviewed. Nothing here was run. Original draft of 14 to 15 Nov;
the reconcile table is at the end. Requirement numbers are unchanged.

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
   country. (Repair wave D-1, 16 Nov 2026: no 15-minute timer is shown or started on a victim screen.)
2. WHEN the ritual is active THEN THE SYSTEM SHALL show exactly one step at a time, in the
   order defined by the active pack.
3. THE SYSTEM SHALL show the pack's primary helpline as a sticky one-tap button on every
   ritual screen.
4. THE SYSTEM SHALL show no countdown, no timer and no time-pressure wording on any ritual
   screen, and the ritual SHALL never end or lock because time has passed. (Repair wave D-1: replaces
   the earlier "timer reaches zero" criterion. Checkable form: no message key named `ritual.timer.*`
   exists, and no ritual text contains a word from the pressure list in the reconcile table.)

### Requirement 2: Tell what happened (M1.2)

**User Story:** As a victim, I want to speak or type what happened in my own language, so
that I do not have to fill in a form while panicking.

#### Acceptance Criteria

1. WHEN the user types the incident in English, Telugu or Hindi (including mixed
   language) THEN THE SYSTEM SHALL propose values for amount, date-time, payment mode,
   bank or app, beneficiary identifier and scam type. (Reconcile C3: speaking is not
   available while the Permissions-Policy turns the microphone off; the device keyboard's
   own dictation still types into the field.)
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

> OPEN (reconcile C6, 16 Nov 2026). Criteria 2 and 4 ask for a live link and instant revoke, which need a
> server; `security.md` and `tech.md` allow only a read-only snapshot in the URL fragment with no server state.
> Designed in `design.md`, not built, waiting for an owner decision. Do not write code for this requirement yet.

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
   "bound" and show a calm finale in plain words. (Reconcile C5: the name "Demon bound" and any spooky
   element may appear only after the golden-hour flow ends, because `safety.md` rule 3 forbids the spooky
   theme on golden-hour screens.)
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

## Reconcile notes 16 Nov 2026 (T-102; written, not reviewed; manual reading, `/spec analyze_requirements` was not run)

Compared with the built `packages/core` and `packages/packs` (exports read), the IN pack (`in.json` fields read), the steering files and D1 to D111.
Requirement numbers are unchanged. Owner decisions of 16 Nov 2026 are marked [owner].

| # | Finding (source) | Effect on the requirements | Status |
| --- | --- | --- | --- |
| C1 | The IN pack orders the steps `tell`, `evidence`, `confirm`, `call-1930`, `save-ack`, `bank-block` (all critical) and `portal-complaint` (not critical). `tell` means "tell someone you trust", not "tell the app". The app must not hard-code a ritual; only the order, `critical`, `requires` and `contactRef` come from the pack (country-packs design). | R1.2 and R6.2 hold as written. Screen kinds (generic, details, teleprompter, acknowledgement) are an app table keyed by step id with a generic fallback for any unknown id. A pack field for the screen kind is a later owner decision (O-4). | Resolved by design |
| C2 | The case log stores only the fact keys `ack_ref`, `utr`, `amount_range`, `incident_date`, `bank_ref`, each one line of at most 64 characters (foundation R8.1; `safety.md` rule 1: reference numbers, dates, step states and amount ranges only). Bank or app name, beneficiary, payment mode, scam type and the exact amount have no key. | R2.2 and R3.4 hold, with this reading: "the case" is the event log. The other confirmed values live in memory for the session only and feed the teleprompter; they are lost on reload (the teleprompter then shows only the stored facts). | Resolved by design; the owner may add fact keys later (O-3) |
| C3 | [owner] R2 voice input: the Permissions-Policy turns the microphone off (`tech.md`) and `security.md` wins. | R2.1 is typed input only in Tier 1. The voice part is **deferred** (recorded in `docs/AFTER_HACKATHON.md`). Number kept. | Decided |
| C4 | Hindi is Tier 2 (D8, `i18n.md`). The pack already carries `hi` texts. | R2.1 "Hindi" and mixed-language input stay as input the AI port may receive; Tier 1 screens and teleprompter are English and Telugu. Native review of Telugu text is T-020. | Resolved by design |
| C5 | [owner] `safety.md` rule 3 (spooky theme never on golden-hour screens) beats the "Demon bound" finale. | R6.2 already reworded: a calm finale. Checkable wording in the rewording table below. | Decided |
| C6 | [owner] R5 needs a server for a live link and instant revoke (R5.2, R5.4) and an expiring link (R5.1). `security.md` and `tech.md` allow only a read-only encrypted snapshot in the URL fragment, with no server state (D81c, D82b). | R5.1, R5.2 and R5.4 are **OPEN (C6)**: designed in `design.md`, nothing built. R5.3 (guardian language) is designed with the snapshot and is also not built. | OPEN, owner decision |
| C7 | R1.4 "without alarming language" has no check. | Reworded below. | Reworded |
| C8 | R6.1 "light one ward" has no observable result; the design system maps one candle to one step. | Reworded below. | Reworded |
| C9 | Names in the properties differ from the code: `nextStep` and `doneSteps` (core uses `completedSteps`); `validateRef` returns a `RefCheck` with `status` (`valid`, `invalid`, `unverified-format`), not "ok"; "`functions/`" is `netlify/functions/`. | P1 to P6 keep their numbers; wording is mapped in `design.md`. | Resolved by design |
| C10 | `maskSensitive` is named in `safety.md` and `tech.md` but does not exist in `packages/core`. A UPI reference (UTR) has 12 digits and must survive; a full card number has 13 to 19 digits. | New core function (task 1.1). Free text is always masked. A dedicated reference field is validated, not masked, so an acknowledgement number is stored "exactly as entered" (R6.4) unless it passes the card-number check, which gives an E-VALIDATION hint. | Resolved by design; the card check is O-2 |
| C11 | Only IN is `ready`; GB and US are `draft`, and `toMachineConfig` refuses a draft pack (PACK-META-5). | "The active country" (R1.1) is a country from `listCountries()`. Today that is IN only. | Resolved by design |
| C12 | Evidence reading (R3.1) and the grounding check belong to the evidence-extractor spec and the AI adapter (19 Nov, T-073 to T-076). | This spec builds the AI port, a fake, the Proposed-to-Confirmed gate (R3.2, R3.3, R3.4) and manual entry. It calls no AI service. A screenshot is never stored. | Resolved by design |
| C13 | `ux-stress.md` asks for a one-line reason per step (`step.<id>.why`) and a quiet door "My situation is different". The pack schema has no reason key, and pack content is not edited here. | App locale keys `ritual.step.<id>.why` for the IN step ids, with a generic reason as the fallback. A pack field is O-5. Park, undo toast and "ask a family member" are not in the requirements (see Proposed additions). | Open, owner decision O-5 |
| C14 | Panic triage (3 taps), the Pause Gate (D78) and the not-paid-yet branch are Tier 1 but have no spec in `.kiro/specs`. | Out of scope here. The ritual starts at "I lost money" (R1.1). The owner places them in a spec (O-6). | Open |
| C15 | The `web` Vitest project has no DOM library, and `@testing-library/react` and `jsdom` are not dependencies. A new dependency needs an owner decision. | Screen logic is written as pure view-model modules that need no DOM. React components stay thin and are covered by Playwright and axe e2e tests. No dependency is added. | Resolved by design; O-7 if component tests are wanted |
| C16 | AI calls live only in `apps/web/src/ai/` (D100b). | The port interface and the fake sit in `apps/web/src/ritual/`; the real adapter implements the port on 19 Nov. | Resolved by design |
| C17 | Offline helpline and autosave are non-negotiable (`reliability-error-handling.md`). The requirements do not say so. | Proposed additions R8 and R9 below; the design covers them already. | Proposed |
| C18 | `bank_ref` is a bank reference (for example the bank's complaint number), not the bank's name. | The bank or app name stays in memory (C2). | Resolved by design |

### Rewording of three criteria (from the H6 check; the criteria text above is kept and these are the checkable forms)

| Criterion | Checkable wording |
| --- | --- |
| R1.4 | WHEN the timer reaches zero THEN THE SYSTEM SHALL keep the ritual running and show the text of the message key `ritual.timer.expired`. In English and Telugu that text SHALL contain no all-capital word of 3 or more letters, no "!", and none of the words urgent, hurry, "too late", "last chance", "running out" (Telugu list: native review, T-020). |
| R6.1 | WHEN the user completes a step THEN THE SYSTEM SHALL append a STEP_COMPLETED event and show a progress counter with the test id `ritual-progress` that reads "<done> of <total>", with the same number of lit candle elements (test id `ritual-candle-lit`). |
| R6.2 | WHEN every critical step is done THEN THE SYSTEM SHALL set the phase to BOUND and show the finale whose title is the message key `ritual.finale.title`. The finale text in English and Telugu SHALL contain none of the spooky words demon, ghost, spirit, seance, haunted, curse, witch, grave, tomb, dead, death (Telugu list: native review). |

### Owner decisions open after this reconcile

O-1 R5 serverless snapshot link (C6). O-2 whether a 13 to 19 digit reference that passes the card-number check is refused in the acknowledgement field. O-3 more fact keys in core (C2). O-4 a pack field for the screen kind (C1). O-5 a pack field for the step reason (C13). O-6 where triage, the Pause Gate and not-paid-yet live (C14). O-7 component-test dependencies (C15). O-8 amount range bands (design, "Amount ranges").

### Proposed additions (not applied; they need owner approval)

- R8 (resilience): the helpline button and the first steps work offline; the case is saved after every step and restored on reload; a failure shows a calm message with a next action in English and Telugu (`reliability-error-handling.md`).
- R9 (calm one-step screens): one recommended action per screen, at most 40 words (`ux-stress.md` rules 1 and 4).
- R10 (control): park a step, undo toast, "ask a family member" (`ux-stress.md` rules 5 and 6).

### Repair wave 16 Nov 2026 (owner decisions D-1 to D-7; written, not reviewed)

| # | Finding or decision | Effect | Status |
| --- | --- | --- | --- |
| C19 | [owner D-1] Victim screens show no countdown. A calm static count "<done> of <total> done" and one candle per completed step, lit and kept lit. The Halloween theme stays elsewhere (landing, demo mode, finale visuals, branding) but never in the victim step texts. | R1.1 and R1.4 reworded above. R6.1 stays: the counter has the test id `ritual-progress` and reads "<done> of <total> done"; each completed step has one lit candle element (`ritual-candle-lit`); there is no unlit-candle countdown and no `ritual.timer.*` key. `ritualTimer` (task 1.3) stays built and tested but no victim screen uses it. | Decided |
| C20 | [owner D-3] Masking covers English, Telugu and Hindi OTP, PIN, CVV and password phrasing and all Unicode decimal digits. R2.4 is not narrowed. A bare account number with no marker word cannot be told from a 12-digit UTR, so free text with a bare 9 to 11 digit number is not masked; persisted fields are protected by validation instead (C21). | R2.4 wording kept. The limit is recorded in `design.md` and stays an open point (O-10). The Telugu and Hindi terms are AI drafts (T-020). | Decided, open point O-10 |
| C21 | [owner D-4] A card-like number entered as a reference or acknowledgement number is refused with a correct-it message. | R3.2, R3.4 and R6.4: `reference`, `incidentTime` and `ackRef` are refused when they are card-like or when masking would change them. O-2 is closed. | Decided |
| C22 | [owner D-5] Cite-or-drop lives in the AI adapter (`apps/web/src/ai`, 19 Nov). | An AI-proposed value without evidence is dropped before it becomes a draft; written in `design.md`. | Decided |
| C23 | [owner D-6] Fact ids use a per-case counter, not random hex. | `factDrafts(details, ackRef, counter)` gives ids `fact-<n>`; the session skips a fact whose value is already in the state. | Decided |
| C24 | [owner D-2] Root cause of the unresolved imports in `apps/web`: `packages/packs/package.json` has no `exports`, so `@clawback/packs` has no entry point (core has `"exports": { ".": "./src/index.ts" }`). Also `apps/web` declares no workspace package and no Node types. | Config changes listed in `design.md`; done by the orchestrator, not by a test or source agent. | Decided |
| C25 | [owner D-7] Building this spec on 16 Nov, two days early, is approved. | none | Decided |

Pressure-word list for the copy-lint (English; Telugu list needs native review, T-020): urgent, hurry, "too late", "last chance", "running out", "time is running", "act now", "countdown", "deadline". Promise-word list: safe, secured, protected, recovered, guarantee, "money back". Spooky-word list as before.

Cross-reference (19 Nov 2026): the on-device keyword mapper for evidence fields is evidence-extractor R22 (D130); this spec does not build it.
