# Design Document: Golden Hour Ritual

Status (16 Nov 2026): written, not reviewed. Nothing here was run. Reads with `requirements.md` (reconcile notes C1 to C18,
owner decisions O-1 to O-8). Design basis: the built `foundation` and `country-packs` specs, steering, D1 to D111.

## Overview

The ritual guides a victim from "I lost money" to a bound case, one calm step per screen. The step order, the critical
steps and the helpline come from the active country pack. The case is the foundation's hash-chained event log. The app
adds three things on top: pure ritual logic, an AI port with manual entry as the fallback, and thin React screens.

Out of scope here: panic triage, the Pause Gate and the not-paid-yet branch (O-6); evidence reading and the grounding
check (evidence-extractor spec and the AI adapter, 19 Nov); voice input (deferred, `docs/AFTER_HACKATHON.md`); the live
family link (R5, OPEN); read aloud (D86c, Tier 1.5); the Case Board and the Case Seal screens.

## Architecture

```text
packages/core (pure, no I/O)          apps/web/src/ritual (pure TS, no DOM)        apps/web/src (React, thin)
  maskSensitive                         amount-range, details, confirm-field         screens: Start, Step, Details,
  nextStep, isBound, ritualProgress     fact-drafts (persist policy)                  Teleprompter, Ack, Finale
  ritualTimer                           extraction-port + fake + runExtraction        sticky helpline button, timer candle
  (existing) applyAction, reduceCase,   teleprompter, contact-action, portal-fields  progress counter, error banner
  selectHelpline, validateRef, ...      session (reducer over commands), case-store   i18n: apps/web/locales/{en,te}.json
packages/packs (data)                  apps/web/src/ai (19 Nov, other spec) implements the port
  getPack, listCountries, toMachineConfig, contactViews, deadlineViews, formatMessage
```

Rules kept: core imports nothing from `apps/*`; the ritual modules import core and packs only; time (`now`), ids and
storage are arguments, never read inside a function; no module calls an AI service or the network; no module submits
anything anywhere (R7.1).

## Decisions made here

| Item | Choice | Reason |
| --- | --- | --- |
| Where `maskSensitive` lives | `packages/core/src/mask-sensitive.ts` | `structure.md` lists redaction in core; one shared function for text, AI input and logs (C10) |
| Where the ritual logic lives | `apps/web/src/ritual/*.ts`, pure, no React | `web` Vitest project has no DOM library (C15); logic is testable without one |
| Case vs session | The case is the event log. Values with no fact key stay in memory for the session (C2) | `safety.md` rule 1; foundation R8.1 |
| Persisted facts | `utr`, `incident_date`, `amount_range`, `ack_ref`, `bank_ref` only | the only fact keys that exist |
| Fact event ids | `fact-<key>-<first 8 hex of sha256Hex(value)>` | same value twice gives the same id (idempotent); an edited value gets a new id, no E-EVENT-CONFLICT |
| Step screens | App table `STEP_SCREENS` keyed by step id; unknown ids use the generic screen | pack gives no screen kind (C1, O-4) |
| Step reasons | `ritual.step.<id>.why` in the app catalogs, generic fallback `ritual.step.generic.why` | pack has no reason key (C13, O-5) |
| AI | A port interface, a fake for tests, manual entry as the fallback | no AI call now (C12, C16) |
| Finale | Calm text, key `ritual.finale.title` | `safety.md` rule 3 (C5) |
| Timer | 15 minutes, derived from `openedAt` and `now`; never stored | core takes time as an argument; deadlines never move backwards |
| New dependencies | none | owner rule; React component tests are not possible without one (O-7) |
| `apps/web` imports `@clawback/core` and `@clawback/packs` | through the workspace links; the `package.json` of `apps/web` does not list them yet | listing them changes `package.json` and the lockfile: owner decision O-9 |

## Data flow: "I lost money" to bound

1. Start screen shows the required notice "We never ask for your OTP, PIN or password" and one button (R1.1).
2. `listCountries()` gives the ready countries (IN today). `getPack(code)` then `toMachineConfig(pack)` give the
   `MachineConfig`. A failure maps to a calm message and the helpline stays visible (R1.3).
3. `applyAction(log, CASE_OPENED, now, config)` opens the case. The timer starts from `openedAt` (R1.1).
4. Each screen shows `nextStep(completedSteps, config)`: one step, from the pack, in order (R1.2). The sticky helpline
   button comes from `selectHelpline(state, config)` and is on every screen (R1.3).
5. Details (amount, time, payment mode, bank or app, beneficiary, scam type, reference): the user types text. Free text
   passes `maskSensitive` first (R2.4). `runExtraction` asks the port (a fake now), checks the answer against a strict
   schema, and returns Proposed fields or "manual" after 8 seconds (R2.1 to R2.3). Every value is editable and
   unconfirmed until the user confirms it (R2.2, R3.3).
6. `confirmField` checks a reference with `validateRef(mode, value, pack.refFormats)`. `invalid` cannot be confirmed
   (R3.2). `unverified-format` can, with a notice.
7. The reporting step shows the teleprompter, filled with confirmed details, unchanged (R4.1, R4.2). A phone contact
   opens the dialer with `tel:` (R4.3). A url contact opens the official page in the browser; the app sends nothing
   (R7.1). An `instruction` contact shows its text.
8. `factDrafts(details)` turns confirmed values into `FACT_CONFIRMED` drafts; the acknowledgement number becomes
   `ack_ref` exactly as entered (R6.4). Portal fields are shown as copy-ready values (R7.2).
9. Each completed step is a `STEP_COMPLETED` event, saved to the device after every step (R6.1). When every critical
   step is done, `reduceCase` gives phase BOUND and the finale shows (R6.2, R6.3). Optional steps stay open.

## Core additions (`packages/core/src`)

One exported concept per file, tests beside the source, exported from `index.ts`.

```ts
// mask-sensitive.ts
export const MASK_TOKEN = '\u2022\u2022\u2022\u2022';
export interface MaskResult { readonly text: string; readonly maskedCount: number }
export function maskSensitive(input: string): MaskResult;

// next-step.ts
export function nextStep(completed: readonly string[], config: MachineConfig): StepDef | null;
// is-bound.ts
export function isBound(completed: readonly string[], config: MachineConfig): boolean;
// ritual-progress.ts
export interface RitualProgress { readonly done: number; readonly total: number }
export function ritualProgress(completed: readonly string[], config: MachineConfig): RitualProgress;

// ritual-timer.ts
export const RITUAL_DURATION_MS = 900_000;
export interface RitualTimer { readonly elapsedMs: number; readonly remainingMs: number; readonly expired: boolean }
export function ritualTimer(openedAt: number | null, now: number, durationMs?: number): Result<RitualTimer, CoreError>;
```

### `maskSensitive` rules (linear time, no catastrophic backtracking, never throws)

- M1: a run of 13 to 19 digits, where single spaces or hyphens may sit between digits, becomes `MASK_TOKEN` (cards and
  long account numbers).
- M2: after one of the keywords OTP, PIN, CVV, CVC, password, passcode (case-insensitive; Telugu and Hindi terms are
  listed in one constant and need native review, T-020), optional filler (spaces, `:`, `=`, `-`, the word "is") may follow;
  the next word is replaced. A word equal to `MASK_TOKEN` is not replaced again.
- M3: a run of 4 to 8 digits followed by at most three words and then a keyword of M2 is replaced ("123456 is your OTP").
- M4: a run of 9 to 18 digits within three words after one of account, acct, a/c, "ac no" is replaced.
- A 12-digit run with none of these contexts is kept, so a UPI reference survives.
- `maskedCount` counts replacements. The output is idempotent: masking the output changes nothing and counts 0.
- A dedicated reference field is not free text: it is validated (single line, 1 to 64 characters) and stored as
  entered. If it is a Luhn-valid run of 13 to 19 digits it is refused with E-VALIDATION and a calm hint (O-2).

### `nextStep`, `isBound`, `ritualProgress`

`nextStep` returns the first step of `config.steps`, in order, that is not in `completed` and whose `requires` are all in
`completed`; `null` when none. `isBound` is true when every step with `critical: true` is in `completed`.
`ritualProgress.done` counts the distinct ids of `completed` that exist in `config.steps`; `total` is
`config.steps.length`. Unknown ids in `completed` are ignored.

### `ritualTimer`

`openedAt === null` gives `{ elapsedMs: 0, remainingMs: durationMs, expired: false }`. Otherwise `elapsedMs` is
`max(0, now - openedAt)` (a clock that goes backwards never makes time negative), `remainingMs` is
`max(0, durationMs - elapsedMs)` and `expired` is `elapsedMs >= durationMs`. A `now`, `openedAt` or `durationMs` that is
not a safe integer >= 0 (NaN, infinity, -1, 1.5) gives `E-CONFIG-INVALID` with `path` `now`, `openedAt` or `durationMs`.
`-0` counts as 0. The timer never stops the ritual (R1.4).

## App modules (`apps/web/src/ritual`)

| File | Exports (all pure) | Requirement |
| --- | --- | --- |
| `ritual-error.ts` | `ValidationError { code: 'E-VALIDATION'; field }`, `validationError(field)` (the app's own error shape; the field name only, never a value) | R2.2, R3.3 |
| `amount-range.ts` | `AMOUNT_BANDS`, `toAmountRange(text)` | R3.4 |
| `details.ts` | `DetailKey`, `DetailField`, `Details`, `proposeFields`, `editField`, `confirmedValue` | R2.2, R3.3 |
| `confirm-field.ts` | `confirmField(details, key, value, ctx)` | R3.2, R3.3 |
| `fact-drafts.ts` | `factDrafts(details, ackRef)`: `Result<readonly EventDraft[], ValidationError>` | R3.4, R6.4 |
| `extraction-port.ts` | `ExtractionPort`, `parseProposal`, `runExtraction`, `createFakePort` | R2.1 to R2.4, R3.1 |
| `teleprompter.ts` | `buildTeleprompter(input)` | R4.1, R4.2 |
| `contact-action.ts` | `contactAction(view)`, `portalFields(pack, values)` | R1.3, R4.3, R7.1, R7.2 |
| `case-store.ts` | `saveCase`, `loadCase` over an injected `KeyValueStorage` | R6.1 (resilience R8) |
| `session.ts` | `startSession`, `step(session, command, now)` | R1.1, R1.2, R6.1 to R6.3 |

### Details and the proposal lifecycle

```ts
export type DetailKey = 'amount' | 'incidentTime' | 'paymentMode' | 'bankOrApp' | 'beneficiary' | 'scamType' | 'reference';
export type FieldStatus = 'proposed' | 'edited' | 'confirmed';
export interface DetailField { readonly value: string; readonly status: FieldStatus; readonly unverified?: true }
export type Details = Readonly<Partial<Record<DetailKey, DetailField>>>;
```

`proposeFields` makes every proposed field `proposed`. `editField` makes it `edited` (still unconfirmed). Only
`confirmField` makes a field `confirmed`; it returns `{ ok: false, error: { code: 'E-VALIDATION', field } }` and leaves the
details unchanged when `reference` fails `validateRef(paymentMode, value, formats)` with status `invalid`, when a value
is empty or longer than 64 characters or holds a line break, or when the value is not a known key. It never mutates its
input. `factDrafts` reads only `confirmed` fields (R3.4).

### Amount ranges (O-8, proposed bands)

`toAmountRange(text)` reads digits with optional commas, spaces and one decimal point (Indian or western grouping) and
returns one of the fixed band labels: `0-999`, `1000-9999`, `10000-99999`, `100000-999999`, `1000000+`. Anything else,
including an empty string, -0, NaN, infinity, a negative number and a text with letters, gives `E-VALIDATION`. The bands
are a design choice; the owner confirms them.

### AI port

```ts
export type Locale = 'en' | 'te' | 'hi';
export interface ExtractionRequest { readonly text: string; readonly locale: Locale } // text is already masked
export interface ExtractionPort { extract(request: ExtractionRequest, signal: AbortSignal): Promise<unknown> }
export interface Scheduler { after(ms: number, fn: () => void): () => void } // returns a cancel function
export type ManualCode = 'E-AI-TIMEOUT' | 'E-AI-INVALID' | 'E-RATE-LIMIT' | 'E-KILL-SWITCH' | 'E-OFFLINE';
export type ExtractionOutcome =
  | { readonly kind: 'proposed'; readonly fields: Details }
  | { readonly kind: 'manual'; readonly code: ManualCode };
export function runExtraction(port, text, locale, deps: { scheduler: Scheduler; timeoutMs?: number }): Promise<ExtractionOutcome>;
```

`runExtraction` masks the text first, calls the port with an `AbortSignal`, and aborts after `timeoutMs` (default 8000).
It checks the answer with `parseProposal` (strict object, known keys only, string values of 1 to 64 characters,
unknown keys or wrong types drop the whole answer) and returns `manual` with a code on timeout, a thrown error, an
invalid answer or a late answer. The text sent to the port never holds a value M1 to M4 would mask. The helpline never
depends on this call (R2.3). `createFakePort(script)` returns scripted answers, delays and errors for tests.

### Teleprompter

`buildTeleprompter({ catalog, helpline, details, ackRef })` returns `Result<readonly { id, text }[], CoreError>` (as built;
`catalog` is the flat key-to-template map of the active locale). Each line is a catalog
template with placeholders (`{amount}`, `{when}`, `{reference}`, `{bank}`, `{beneficiary}`, `{helpline}`). A line whose
value is missing is left out; the text never holds `undefined`. Values are inserted as they are, never translated,
trimmed or re-formatted (R4.2). It uses `formatMessage` from the packs package, so a stray brace is an error, not text.

### Contact actions and portal fields

`contactAction(view)` returns `{ kind: 'dial', href: 'tel:<value>' }` for a `phone` contact whose value holds only
digits and `+`, `{ kind: 'open', href }` for a `url` contact whose value starts with `https://`, and
`{ kind: 'text', text }` otherwise. A value that fails these checks gives `{ kind: 'text' }`, never a link.
`portalFields(packetFields, values)` (as built; the caller passes `pack.packetFields`) maps each `packetFields` entry to `{ portalField, value }` using the stored or confirmed
value for its `caseField`; an entry with no value is left out. Nothing submits (R7.1).

### Session (pure reducer)

`Session = { log, config, details, ackRef?, error? }`. Commands: `open`, `completeStep(stepId)`, `proposeFields`,
`editField`, `confirmField`, `enterAck(value)`, `dismissError`. `step(session, command, now)` returns a new session. It
calls `applyAction` for every event and never throws. A denied or invalid action leaves the log unchanged and sets
`error`. The same command twice does not add a second event (event ids are derived, see below). The view model fields
`helpline` (from `selectHelpline`), `next` (from `nextStep`), `progress` and `bound` are derived, never stored. `helpline`
is defined in every state.

Event ids: `open-1`; `step-<stepId>`; `fact-<key>-<8 hex>`; `ack-<8 hex>` where the 8 hex come from `sha256Hex` of the value.

### Case store

`KeyValueStorage = { getItem(key): string | null; setItem(key, value): void }` is injected. `saveCase` writes
`canonicalJson(log)` under one key after every step; a throw from `setItem` (full, private mode) returns
`E-STORAGE` and keeps the log in memory. `loadCase` runs `parseLog` on the stored text; a missing key gives an empty
log; a broken or tampered text gives `E-CHAIN-BROKEN` or `E-EVENT-INVALID` and the app offers a new case without
deleting the stored text. Nothing is logged with values (`reliability-error-handling.md` rule 6).

## Screens, text and accessibility (React, thin)

- One screen per phase, one recommended action each, at most 40 words (`ux-stress.md` rules 1 and 4). A quiet door
  "My situation is different" is a link, not a feature here.
- The sticky helpline button is on every screen, at least 48 px high, and the text of the step reason (`why`) is one line.
- All text is a key in `apps/web/locales/{en,te}.json` (`<screen>.<element>.<purpose>`) or a pack message. Hindi keys are
  optional (Tier 2). Keys the ritual needs: `ritual.start.*`, `ritual.timer.*` (including `ritual.timer.expired`),
  `ritual.helpline.call`, `ritual.step.next`, `ritual.step.done`, `ritual.step.generic.why`, `ritual.step.<id>.why`,
  `ritual.details.*`, `ritual.teleprompter.*`, `ritual.ack.*`, `ritual.progress`, `ritual.finale.*`, `ritual.error.*`,
  `ritual.notice.*` (the two required notices). Telugu text is an AI draft until a native speaker approves it (T-020).
- Copy-lint tests read the catalogs: `ritual.timer.expired` and `ritual.finale.*` contain no all-capital word of 3 or
  more letters, no "!", none of the pressure words, and none of the spooky words listed in the reconcile table.
- Timer: a candle that burns down in calm amber; the text equivalent is the remaining minutes. It changes at most once
  a minute for a screen reader and announces only the expiry through `aria-live="polite"`. `prefers-reduced-motion` stops
  the animation. At zero the text is the key `ritual.timer.expired` and nothing else changes.
- Progress: `ritual-progress` shows "<done> of <total>"; `ritual-candle-lit` elements equal `done`.
- Contrast and sizes follow `design-system.md` (tokens, 16 px body, 48 px targets, 360 px width). The spooky theme never
  appears on these screens (`safety.md` rule 3).
- Language switch keeps timer, step, and form values (`i18n.md` rule 4): locale is separate state.

## Offline and failure behaviour

| Code | When | The user sees (gist) | The system does | Covering test |
| --- | --- | --- | --- | --- |
| E-OFFLINE | no network | "You're offline. Your steps are saved. Call 1930 now." | packs are bundled, so steps and the helpline render from the cache | e2e offline |
| E-AI-TIMEOUT, E-AI-INVALID | port slow or wrong | "The helper is slow. Fill these fields yourself." | manual form, no retry loop | P9 |
| E-VALIDATION | a field fails a validator | a hint next to the field | keep the input, no reset | P2, P8 |
| E-STORAGE | storage full or private mode | "Saving is limited here. Download your case card." | keep the log in memory | store tests |
| E-CONFIG-INVALID | bad timer input | none; the timer hides | ritual continues | P7 |

The user texts are keys with a next action, in English and Telugu. Raw errors are never shown. A React error boundary
per screen has a "Continue safely" button that returns to the last saved step.

## Family link design (R5, OPEN, not built; O-1)

Fits `security.md`: no server state. Payload: `{ v: 1, packVersion, country, steps: [{ id, done }], facts: redacted,
expiresAt }` where facts hold only `amount_range` and `incident_date`. The snapshot is `canonicalJson`, encrypted in the
app layer with AES-GCM from WebCrypto (random key and IV), and carried in the fragment `#g1.<iv>.<ciphertext>.<key>` so
it never reaches a server. A guardian page decrypts, shows a read-only checklist in the guardian's language (R5.3) and
refuses an expired link (a soft check on the guardian's clock). The parent taps "Update family" to make a fresh link.
What the design cannot do: update live (R5.2), revoke an issued link (R5.4), or hide the link from the app that carries it
(a message app sees the whole URL). Owner decision O-1: accept this reduced form, or change the requirement.

## Correctness properties

Titles start with `golden-hour-ritual R<x.y>:`. Core properties are `*.prop.test.ts` in `packages/core/src`; app
properties are `*.test.ts` or `*.prop.test.ts` in `apps/web/src/ritual`. Every property includes the edge values of D105
(-0, NaN, infinities, empty and very long strings, unicode and emoji, `__proto__`, `constructor`, empty and nested
arrays), `structuredClone` snapshots, a fixed examples list, and never searches issue text for a generated string.

| ID | Property | Requirement |
| --- | --- | --- |
| P1 | `nextStep` follows config order; never returns a completed step or one with unmet `requires`; `isBound` is true iff every critical step is completed; `ritualProgress.done <= total` | R1.2, R6.2, R6.3 |
| P2 | for any string that fails the pack format, `confirmField` for `reference` fails and leaves details unchanged | R3.2 |
| P3 | for any 12-digit string, `validateRef('upi', s, IN formats)` is valid and `confirmField` confirms it | R3.2 |
| P4 | `maskSensitive` leaves no 13 to 19 digit run, no value after a keyword, is idempotent, never throws, keeps a 12-digit UTR with no context, and equals its input when no rule applies (reference scanner in the test) | R2.4 |
| P5 | the teleprompter contains each confirmed value unchanged, in `en` and `te`, and never the text `undefined` | R4.2 |
| P6 | static scan: no file under `apps/web/src` or `netlify/functions` posts to a host in `OFFICIAL_DOMAINS` | R7.1 |
| P7 | `ritualTimer`: `elapsed` is monotone in `now`; `remaining + min(elapsed, duration) = duration`; `expired` iff `elapsed >= duration`; invalid numbers give E-CONFIG-INVALID | R1.1, R1.4 |
| P8 | `factDrafts` reads only confirmed fields; ids are deterministic; the same input twice gives equal drafts; every value is one line of 1 to 64 characters | R3.3, R3.4 |
| P9 | `runExtraction` returns `manual` for a late, invalid or failing port and never returns an unconfirmed field as confirmed; with a fake scheduler the timeout fires at 8000 ms | R2.1 to R2.3 |
| P10 | model-based: for any command sequence the helpline is defined, no step is done before its prerequisite, the same command twice adds no event, replay gives the same state | R1.3, R1.2, R6.1 |
| P11 | `toAmountRange` is monotone over the bands and never longer than 64 characters; bad input gives E-VALIDATION | R3.4 |
| P12 | `enterAck` stores the value exactly as entered when it is a valid reference; a Luhn-valid 13 to 19 digit value is refused | R6.4 |
| P13 | `portalFields` values equal the stored or confirmed values for their case fields; no entry without a value | R7.2 |
| P14 | `contactAction` gives `dial` only for a digits-and-plus phone value, `open` only for an `https://` url; every other value is text | R4.3, R1.3 |
| P15 | `saveCase` then `loadCase` returns the same log; a storage that throws gives E-STORAGE and no throw | R6.1 |
| P16 | catalogs: `en` and `te` have the same keys; `ritual.timer.expired` and `ritual.finale.*` pass the copy-lint and spooky-word rules | R1.4, R6.2 |

Example and e2e tests: the hero flow on the IN pack with the helpline button on every screen, 360 px width, offline
helpline, slow 3G, axe, and one case each for AI down and offline (the Failure Drill).

## Risks and open points

- O-1 to O-9 are in the reconcile table and below the table. O-9: listing `@clawback/core` and `@clawback/packs` in the
  `package.json` of `apps/web`.
- The Telugu copy and the Telugu and Hindi masking keywords are AI drafts (T-020).
- The step reason and screen kind are app tables until the pack schema has fields for them (O-4, O-5).
- Component-level React tests need a new dependency (O-7); until then the screens are covered by e2e only.

## Review notes recorded after the 16 Nov verdict (written after the review, not re-reviewed)

The verdict is `docs/evidence/reviews/golden-hour-ritual-verdict-2026-11-16.md` (FAIL, as read). These notes close the
documentation items; code and test fixes are tasks 7.1 to 7.6 in `tasks.md`; owner decisions are D-1 to D-7 in the verdict.

- Masking claim (finding 1 to 6, D-3): `maskSensitive` is a best-effort guard for free text, not a proof. Until D-3 is decided, R2.4
  means "the rules M1 to M4 hold for ASCII digits and English keywords". Free text in Telugu or Hindi has no keyword masking and
  no non-ASCII digit masking. Therefore a value that is stored in the case log is never taken from free text: `reference`,
  `incidentTime` and `ackRef` are validated by shape and refused if `maskSensitive` would change them or a Luhn-valid 13 to 19
  digit run is found (task 7.2). The text sent to the AI port is masked in full first and then cut to at most 2,000 characters (proposed cap, O-8
  style owner choice) so that memory use stays bounded.
  Amended 18 Nov 2026 (F-043, F-044): order is mask first, then cut; the code and tests already follow it.
- Persisted facts (finding 7, 8): P12 is decided in the design (refuse a card-like `reference` and `ackRef`); the requirements list
  it as O-2. Until the owner answers, the refusal stays in the design and the test, and R6.4 reads: "stored exactly as entered when
  it is one line of 1 to 64 characters and is not card-like".
- Fact ids (finding 20, D-6): the 8-hex id from `sha256Hex(value)` is a 32-bit fingerprint. Ids must not be shown without the case
  that holds them (no logs, share cards or Spirit Pages carry event ids). The owner may replace the scheme with a counter.
- Candle and naming (finding 11, D-1): until the owner decides, golden-hour screens show progress as the plain text "<done> of
  <total>" with the test id `ritual-progress`; the candle elements are a decoration the owner may allow. The word "Ritual" is not
  used in any title on these screens.
- Footer notice (finding 12): every screen has a footer with the key `ritual.notice.footer` ("Clawback Hour is not a law firm or a
  bank. This is not legal advice."). The start screen also shows `ritual.notice.otp` ("We never ask for your OTP, PIN or
  password."). Task 3.1 tests that both keys exist in `en` and `te`.
- Copy-lint (finding 13): the word lists of R1.4 and R6.2 also include safe, secured, protected, recovered, guarantee and "money back".
  The finale text promises nothing.
- Contact actions (finding 14, task 7.3): a phone value with spaces, hyphens or brackets keeps its original text on screen and its
  `tel:` link uses the digits and a leading plus only. A link is opened only when its host is in `OFFICIAL_DOMAINS` or the pack
  marks it as the contact's own source host.
- Teleprompter failure (finding 15, task 7.4): on E-CONFIG-INVALID the screen shows the intro, the helpline and the confirmed values as
  plain lines from a fixed fallback key `ritual.teleprompter.fallback`, and the helpline button stays.
- Cite-or-drop (finding 10, D-5): `runExtraction` (task 2.4) must drop any proposed value whose text is not found in the masked
  input; the evidence-extractor spec (19 Nov) owns the grounding eval suite. Until the owner confirms, this note is the open item.
- `isBound` and `ritualProgress` (finding 21): `isBound` is true for a config with no critical step; the pack validator already
  rejects such a pack (PACK-STEP-1 for no critical step). `ritualProgress.done` counts config steps found in `completed`; the machine
  config validator rejects duplicate step ids, so this equals the distinct-id count.
- Static scan (finding 18): P6 scans `apps/web/src` and, once it exists, `netlify/functions`. It is a first guard, not proof of R7.1.
- Web tests and Node types (finding 9, D-2): the `web` test files use `node:fs` and `process.env`. `apps/web/tsconfig.json` lists only
  `vite/client` types. The owner decides whether to add `"node"` to `types` (the root already has `@types/node`).

## Repair wave decisions (16 Nov 2026; owner decisions D-1 to D-7; written, not reviewed; these override the text above where they differ)

### Workspace and typecheck set-up (D-2, C24)

Root cause found by reading: `packages/core/package.json` has `"exports": { ".": "./src/index.ts" }`, so `@clawback/core` resolves.
`packages/packs/package.json` has no `exports` or `main`, and the package has no `index` file at its root (its entry is `src/index.ts`),
so `@clawback/packs` has no entry point. Every file that imports `@clawback/packs` (`contact-action.ts`, `teleprompter.ts`,
`no-submit.test.ts` and the tests that import `getPack` or `contactViews`) gets an error type, which gives the `no-unsafe-*` and
`restrict-template-expressions` lint errors. Changes: (1) `packages/packs/package.json` gets `"exports": { ".": "./src/index.ts" }`, the same
form as core; (2) `apps/web/package.json` lists `@clawback/core` and `@clawback/packs` as `"0.0.0"` dependencies (the form `packages/packs`
uses for core) and `fast-check` as an exact-pinned dev dependency (already a root dev dependency, used by tests); (3)
`apps/web/tsconfig.json` adds `"node"` to `types` (`@types/node` is already a root dev dependency). No other dependency. The owner runs `npm install`.

### No countdown on victim screens (D-1)

The victim screens show "<done> of <total> done" (test id `ritual-progress`) and one lit candle per completed step (test id
`ritual-candle-lit`). The candles are lit and stay lit; there is no unlit countdown, no timer text, no `ritual.timer.*` key, no
alarm colour. Remove the timer bullet, the `ritual.timer.*` keys and the expiry message from "Screens, text and accessibility", and
the timer step from "Data flow". `ritualTimer` stays in core (built, tested) and is not used by a victim screen. The
Halloween theme stays on the landing page, demo mode, finale visuals and branding, never in a victim step text.

### Masking rules v2 (D-3; replace M1 to M4 where they differ)

- Digit means any Unicode decimal digit (category Nd): ASCII, Arabic-Indic, Devanagari, Telugu, full-width and others.
- V1: a contiguous run of 13 or more digits becomes one token.
- V2: a card-shaped chain becomes one token: groups of 1 to 6 digits joined by one separator run (1 to 3 characters from: space, tab, new line,
  no-break space, hyphen, dot, slash, the dash characters U+2010 to U+2015 and U+2212, zero-width and direction marks U+200B to U+200F,
  U+202A to U+202E, U+2060, U+FEFF) with 13 or more digits in total. A group of 7 or more digits is never part of a chain (it ends
  the chain), so a UTR (12 digits) followed by an amount or a date is not masked.
- V3: secret words (case-insensitive, whole words for Latin script): otp, pin, mpin, tpin, cvv, cvc, password, passcode, pwd, "security code",
  "verification code", "one time password", "one-time password". Telugu terms ఓటీపీ, పిన్, సీవీవీ, పాస్‌వర్డ్, పాస్వర్డ్ and Hindi terms ओटीपी, पिन,
  सीवీవी (written सीवीवी), पासवर्ड, पासकोड match as substrings, so an ending attached to the word still matches. These terms are AI drafts (T-020).
  A digit run may be glued to a Latin keyword ("otp123456").
- V4: after a secret word, skip filler (spaces, `:`, `=`, `-`, en and em dash, brackets, and at most 6 filler words from: is, was, are, were,
  code, number, no, sent, to, me, the, my, your, for, of, a). For a numeric word (every one above except password, passcode, pwd and their Telugu
  and Hindi forms) mask the longest run of tokens that each hold a digit, joined by single spaces or hyphens, at most 8 tokens; if the next token
  holds no digit, mask nothing. For a password word mask the next token, with or without digits. A mask token is never masked again.
- V5: a run of 4 to 8 digits followed by at most three words and then a secret word is masked ("123456 is your OTP").
- V6: a run of 9 to 18 digits within three words after an account marker (account, acct, acc, a/c, "ac no", "acc no", "savings ac", ఖాతా, खाता) is masked.
- V7: a 12-digit run with none of the contexts V3 to V6 is kept. A bare 9 to 11 digit number with no marker is not masked in free text (open point O-10,
  owner D-3 asks not to narrow R2.4; masking it would also hit a phone number or an amount typed in full).
- Never throws, one pass, output is idempotent (masking the output changes nothing and counts 0). The text sent to the AI port is cut to 2,000 characters first.

### Persisted facts (D-4, D-6)

`isCardLike(value)`: remove separator characters (the V2 set); what is left is 13 to 19 digits and nothing else; for ASCII digits (after NFKC) the
Luhn sum is valid; for other scripts any 13 to 19 digit string counts. `confirmField` refuses `reference` and `incidentTime`, and `factDrafts` refuses
`reference`, `incidentTime` and `ackRef`, with E-VALIDATION and the field name, when the value is card-like, or when it holds a letter or other
non-digit character and `maskSensitive(value).maskedCount > 0`. A value of digits and separators only is judged by `isCardLike` alone, so a 14-digit
acknowledgement number that is not card-like is stored exactly as entered. The screen text for the refusal is a correct-it message, never a blame.
`factDrafts(details, ackRef, counter)` takes the number of events already in the case log as `counter` (a safe integer >= 0; anything else gives
E-VALIDATION with field `counter`) and names the drafts `fact-<counter>`, `fact-<counter + 1>` and so on in the draft order (utr, incident_date,
amount_range, ack_ref). The session skips a draft whose key already holds the same value in the state, so a second tap adds no event.

### Contact actions and teleprompter fallback (review findings 14 and 15)

`contactAction` for a phone contact removes spaces, hyphens, dots and brackets from the value; if what is left is a leading plus and digits (at least
one digit) it returns `dial` with `tel:` and that text; the original value stays the text on screen. There is no host check for a url contact: the
value comes from a validated pack and a host allow-list would turn real official links into text (decision of this wave, owner may overrule).
`plainTeleprompterLines(input)` is the fallback when `buildTeleprompter` fails with E-CONFIG-INVALID: it returns one line per confirmed value and
the helpline, with the raw value as the text and the same ids (amount, when, reference, bank, beneficiary, ack, helpline), with no template.

### Cite-or-drop and the AI adapter (D-5)

The adapter in `apps/web/src/ai` (19 Nov) drops any proposed value whose evidence text is not found in the masked input before the value reaches
`parseProposal`. This spec's port only receives values that already have evidence. Until the adapter exists a proposed value stays Proposed
and is never saved (R3.4).

### Static scan and headers

`no-submit.test.ts` scans `apps/web/src` and `netlify/functions` (when it exists). It is a first guard, not proof of R7.1. Test headers that say a
module "does not exist yet" are removed.

### Superseded review notes

The notes above under "Review notes recorded after the 16 Nov verdict" for the candle (D-1), the masking claim (D-3), the fact id (D-6), contact
actions and the two open questions O-2 and D-5 are superseded by this section.
