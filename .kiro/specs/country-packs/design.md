# Design Document: Country Packs

## Overview

Country packs hold everything that differs between countries (steps, helplines, portals, reference formats,
deadlines, scam scripts, text). This spec gives the three starter JSON files a closed schema, a validator
that runs in tests and at load time, a mapper from a pack to the core `MachineConfig`, and pure core
functions for deadlines and reference checks. No UI is built here. Screens that show a pack belong to
`golden-hour-ritual` and later specs.

Principles carried from steering: core is pure (`tech.md`); tests first (`testing.md`); every fact has an
official source or is dropped (`pack-sources.md`, `legal-safety.md`); money and date maths only in pure core
(D92a); unknown is never zero (D92b); calm errors with codes (`reliability-error-handling.md`); no spec
gaming (`no-spec-gaming.md`); smallest change that meets the requirement (`credits-budget.md`).

Status of this file: written on 15 Nov 2026, step 1 of 2. Nothing was run. Requirements R7 to R12 below are
PROPOSED and wait for the owner (see "Proposed requirement additions").

## Reconcile findings (manual analysis, 15 Nov 2026)

The Kiro `/spec analyze_requirements` command was not run by this agent. This is a manual reading of
`requirements.md` against D1 to D103, `docs/facts.json`, the steering files, the three pack files and the
foundation code. It is not a Kiro result and nobody has verified it.

| # | Finding | Kind | Where handled |
| --- | --- | --- | --- |
| 1 | R5.1 requires `hi` for India; D8 and `i18n.md` rule 2 make Hindi optional until Tier 2 | Conflict (meaning) | Owner decision ND-2. Design default: IN requires `en`, `te`; `hi` is checked for parity only when present |
| 2 | R1.1 asks for `sourceUrl` on contacts and deadlines only; `pack-sources.md` asks for `source.url` and `source.asOf` on every contact, step and deadline, on an official domain | Gap (meaning) | Proposed R10, ND-1 |
| 3 | Every starter source is non-official (taxguru, telanganatoday, hdfc.bank.in, deccanherald, ageuk, cityoflondon, techuk, signaltools, zemplerbank, scamwarners, helpwithmybank). R1.1 passes them because it checks presence only | Conflict with `pack-sources.md` | Build and release modes (below), ND-3 |
| 4 | Pack step ids use underscores (`call_1930`, `save_ack`) and so do deadline ids; core accepts only `[a-z0-9.-]{1,48}` for step ids and deadline ids (`validate-draft.ts`, `machine-config.ts`). A pack step could never be completed | Conflict (data, no meaning change) | Task 6.1 renames to hyphens; validator rule PACK-STEP-1 |
| 5 | Core test titles must start with `foundation R<x.y>:`; `scripts/hygiene.mjs` `TITLE_ID` accepts only the word `foundation`. A `country-packs R1.1:` title would fail `hygiene` | Gap (tooling) | Task 1.1 generalises the pattern to `<spec-slug> R<x.y>` |
| 6 | Core bans the `Date` global (`eslint.config.mjs`), so date maths must be written by hand in core | Constraint | Design: `civil-date.ts` |
| 7 | Core fixes `country` to `IN`, `US`, `GB` (foundation design, `CASE_OPENED`). R6.1 "no other code change" cannot hold | Conflict (meaning) | ND-6 |
| 8 | R2.3 said "before binding"; no such term exists. Foundation has the phase `BOUND` | Wording | Fixed in requirements.md |
| 9 | R4.2 did not state the month-end rule that P3 assumes | Wording | Fixed in requirements.md |
| 10 | Property IDs lacked the spec slug | Wording | Fixed in requirements.md |
| 11 | Packs have no `requires` per step, but core `StepDef` needs it | Gap | Schema field `requires`, explicit in data |
| 12 | Core `Helpline` needs `label`, `number`, `sourceUrl`, `asOf`; packs have none of `asOf`, and US has no phone helpline with a verified official source | Gap | `meta.helplineContact`, rule PACK-META-5, ND-3 |
| 13 | Deadlines have no anchor. F5 counts from the bank's message, F15 from the claim, others from the payment. R4 says "event date" only | Gap (meaning) | Proposed R11, ND-7 |
| 14 | No time zone. Core has no `Date`, so day boundaries need an explicit offset | Gap | `meta.utcOffsetMinutes`, ND-7 |
| 15 | `holidays` is empty in all three packs. The RBI definition of "working day" is not in `facts.json` (F5 does not define it) | Unknown | Deadline result carries "check with your bank" (D99e); no list is invented; ND-7 |
| 16 | `effectiveFrom` (`pack-sources.md`, D6) has no requirement | Gap | Proposed R11 |
| 17 | Reference formats have no source. The `card` (6 to 24 characters), wire, p2p and Faster Payments formats accept a 16-digit number, against `safety.md` rule 1 and `pack-sources.md` "never put an OTP, card or account pattern in a pack" | Conflict with safety | Proposed R7, ND-5 |
| 18 | R3.2 accepts any non-empty input for an unknown mode. Foundation fact values are single-line and at most 64 characters | Gap | Length and line rule in `validateRef`; masking stays upstream (T-070c, T-076) |
| 19 | `titleKey` values (`ritual.step.*.title`) are not in any pack `messages`; R5.1 "every message key" is undefined | Gap | Proposed R12: every referenced key exists in every required locale |
| 20 | Messages hard-code `1930`, `3 working days`, `13 months` in all languages, against `i18n.md` rule 3 and "code never hard-codes values" | Conflict (data) | Proposed R12, rule PACK-MSG-4; task 6.x |
| 21 | R5.2 is true by construction: contact `name` and `value` are single strings, not per locale | Testability | Tested through `contactViews` (R5.2, R1.3) |
| 22 | R1.3 is a UI statement and cannot be tested inside a data package | Testability | Tested as a view-model rule (`contactViews`, `deadlineViews`); UI wiring belongs to `golden-hour-ritual` |
| 23 | R2.1 and R6.1 ("without code changes") are not observable | Testability | Replaced in tests by registry conformance (P15) |
| 24 | R3.2 "unverified format" has no defined value | Testability | `status: 'unverified-format'` |
| 25 | Error behaviour and error codes are missing | Gap | Error table below; proposed R12 |
| 26 | Some message text conflicts with `tone.md` and `legal-safety.md`: "This protects your rights", "Recovery is far more likely in the first hours", "A recall works best within hours" (unsourced probability or legal claims), the imperative "Claim reimbursement within 13 months", and `fact.investment` "is a sign of a scam" against T-100 "never says this is a scam" | Content conflict | Task 6.x copy edits and night-watch gate; ND-10 |
| 27 | `scamScripts` fact cards state claims (for example F12 "digital arrest", `needs-official-url`) with no source | Gap (cite-or-drop) | Proposed R10 gives every script a `source`; unsourced items cannot ship |
| 28 | `packetFields` hold NCRP portal field labels with no source; no complaint-packet spec exists yet | Gap | Shape check only; ND-11 |
| 29 | D77 content (AI impersonation, fake government APK scam types), D86 (Tele-MANAS, UPI dispute contacts, CEIR), T-100 demo case have no home in the requirements | Gap | ND-11; only items with a `verified-official` fact are added in tasks |
| 30 | A pack has no link to `docs/facts.json`; nothing checks that a pack line rests on a verified fact | Gap | Source mapping table below; the check itself is T-011 and T-052 (later) |

## Architecture

```text
packages/core/src/                 (pure, no I/O, no Date)
  civil-date.ts                    CivilDate, parseIsoDate, formatIsoDate, dayNumber, fromDayNumber, weekday, addMonths
  deadline-rule.ts                 DeadlineRule, validateDeadlineRule
  compute-deadline.ts              computeDeadline, DeadlineOutcome, DeadlineContext
  validate-ref.ts                  RefFormat, RefCheck, validateRef
packages/packs/                    (data and pure TS; imports @clawback/core only)
  in.json  us.json  gb.json
  src/pack-types.ts                Pack, PackIssue, Source, and the field types
  src/validate-source.ts           source checks (shape, https, asOf, official-domain list)
  src/official-domains.ts          OFFICIAL_DOMAINS (data, with a reason per entry)
  src/validate-meta.ts             meta, locales, helpline contact
  src/validate-steps.ts            steps, contacts, deadlines, holidays
  src/validate-text.ts             refFormats, messages, locales, PII scan, scam scripts, packet fields
  src/validate-pack.ts             validatePack(input, options)
  src/to-machine-config.ts         toMachineConfig
  src/format-message.ts            formatMessage
  src/pack-view.ts                 contactViews, deadlineViews
  src/pack-freshness.ts            isPackStale
  src/active-deadlines.ts          activeDeadlines
  src/registry.ts                  PACKS, listCountries, getPack
```

`packages/core` imports nothing. `packages/packs` imports `@clawback/core` and nothing else. `apps/web` may
import both. The `packs` to `core` link is new (see "Decisions made here" and ND-9). `docs/ARCHITECTURE.md`
gets one edge (task 7.2).

```mermaid
flowchart LR
  JSON[in.json / us.json / gb.json] --> V[validatePack]
  V -->|issues: GATE-PACK| T[tests and npm run check]
  V -->|ok| M[toMachineConfig]
  M --> C[core validateMachineConfig]
  V -->|ok| VW[contactViews / deadlineViews / formatMessage]
  R[ritual state: anchor time] --> D[core computeDeadline]
  JSON -.rule, holidays, offset.-> D
```

Packs are static files bundled into the web build. They need no network, AI or server, so the helpline and
first steps work offline (`reliability-error-handling.md` rule 1). Packs tests run with the network blocked.

## Decisions made here

| Item | Choice | Reason |
| --- | --- | --- |
| Where deadline maths lives | `packages/core` (D92a, `structure.md` lists "deadlines" in core) | Pure code with property tests; the UI and AI never compute dates |
| Date arithmetic | Hand-written civil-date functions (days since 1970-01-01, proleptic Gregorian) | Core bans `Date`; no new dependency |
| Time zone | `meta.utcOffsetMinutes` (integer, -720 to 840) per pack. A due date is a civil date in that offset; `dueAt` is the last millisecond of that day | Core has no `Intl` or clock. Known limit: GB and US observe daylight saving, so `dueAt` can be one hour out near a change; the UI shows the date and "check with your bank or the official page" (D99e). ND-7 |
| Pack to config | Packs depend on core (workspace link, no third-party dependency); `toMachineConfig` returns a plain object that core `validateMachineConfig` accepts | One mapping, one place; core never reads packs (foundation R10.11) |
| `requires` per step | Explicit in data; each id must name an EARLIER step in the list | List order is then a valid order (R2.2) and no hidden default |
| Helpline | `meta.helplineContact` names a contact of type `phone` that has a source | Core `Helpline` needs a number, a source URL and a date |
| Schema | `schemaVersion: 1`; closed keys; every `source` is `{ url, asOf, status? }`; `status: 'needs-official-url'` marks a source not yet found, and then `url` may be absent | Keeps the marker the owner asked for |
| Build mode and release mode | `validatePack(input, { mode: 'build' })` (default) checks shape, https, valid dates and allows `needs-official-url` markers. `{ mode: 'release', now }` also requires official domains, no markers, `lastVerified` within 90 days of `now`, and no draft version | Lets the starter packs be migrated and tested now while still failing the release gate (`pack-sources.md`). Wiring a release script into `npm run check` stays T-117 |
| Reference formats | `pattern` must have the form `^[CLASS]{min,max}$` or `^[CLASS]{n}$` with `CLASS` made of `0-9`, `A-Z`, `a-z`, space and hyphen; `min`, `max` must equal `minLen`, `maxLen`; a format that can accept 13 to 19 digits is rejected | No pack-supplied regex can backtrack; no format can accept a card-length number |
| Placeholders | Simple `{name}` only. Contact purpose text may use `{value}`; deadline text may use `{count}`; titles and fact cards use none. No ICU plural syntax in packs | Keeps the parity check exact; numbers never sit in translated text (`i18n.md` rule 3) |
| Error codes | Build-time pack problems are `GATE-PACK` issues with a rule id and a path, never a value. Runtime failure to use a pack maps to the existing `E-CONFIG-INVALID`; a failed reference check maps to `E-VALIDATION` in the UI. No new core error code | Core code set is closed (foundation R14); ND-8 |
| Registry | A list in `registry.ts` plus a test that every pack file in the folder is registered and every entry has a file | Nearest testable form of R6.1; ND-6 |
| Telugu and Hindi text | AI-drafted text is marked draft in the journal; native review stays T-020 | `i18n.md` rule 8 |

## Pack schema (schemaVersion 1)

```ts
type Locale = 'en' | 'te' | 'hi';
interface Source { url?: string; asOf: string; status?: 'needs-official-url' }   // url required unless status is set

interface Pack {
  meta: {
    schemaVersion: 1;
    country: 'IN' | 'US' | 'GB';
    version: string;                // 1 to 32 characters (CASE_OPENED packVersion)
    lastVerified: string;           // YYYY-MM-DD, a real calendar date (R1.2)
    locales: Locale[];
    helplineContact: string;        // contact id, type 'phone'
    utcOffsetMinutes: number;
    note?: string;
  };
  steps: { id: string; titleKey: string; critical: boolean; requires: string[]; contactRef?: string; source: Source }[];
  contacts: { id: string; name: string; value: string; type: 'phone' | 'url' | 'instruction'; purposeKey: string; source: Source }[];
  deadlines: { id: string; rule: { workingDays: number } | { months: number } | 'asap';
               anchor: 'incident' | 'bank-notice' | 'claim'; messageKey: string; effectiveFrom?: string; source: Source }[];
  holidays: { dates: string[]; source?: Source };       // source required when dates is not empty
  refFormats: { mode: string; label: string; pattern: string; minLen: number; maxLen: number }[];
  scamScripts: { id: string; redFlags: Partial<Record<Locale, string[]>>; factCardKey: string; source: Source }[];
  packetFields: { portalField: string; caseField: string }[];
  messages: Partial<Record<Locale, Record<string, string>>>;
}
```

`id` values (steps, contacts, deadlines, scam scripts) match `[a-z0-9.-]{1,48}`. `holidays` changes from a list
to an object so it can carry a source. Unknown keys are rejected at every level.

### Validation rules

Each rule has an id used in `PackIssue.rule` and in test titles. `PackIssue = { code: 'GATE-PACK'; rule: string; path: string }`.
An issue never contains a value from the pack.

| Rule | Checks | Requirement |
| --- | --- | --- |
| PACK-SHAPE-1 | Closed keys and types at every level; input is a plain object | R1, R5 |
| PACK-META-1 | `country` is one of the registered codes and equals the file code | R6.1 |
| PACK-META-2 | `version` is 1 to 32 characters | foundation R8.1 |
| PACK-META-3 | `lastVerified` is a real calendar date (leap years right; 30 Feb fails) | R1.2 |
| PACK-META-4 | `locales` contains every required locale (see below) | R5.1 |
| PACK-META-5 | `helplineContact` names an existing contact of type `phone` with a source | foundation R10.11 |
| PACK-META-6 | `utcOffsetMinutes` is an integer from -720 to 840 | R4 |
| PACK-SRC-1 | Every contact, step, deadline and scam script has a `source` with a valid `asOf`, and an `https` `url` unless `status` is `needs-official-url` | R1.1 |
| PACK-SRC-2 | Release mode only: the host of every `url` is in `OFFICIAL_DOMAINS`, and no `status` marker remains | `pack-sources.md` |
| PACK-STEP-1 | Step ids unique and slug-shaped; `requires` names earlier steps only; `contactRef` exists; at least one `critical` step | R2.2, R2.3 |
| PACK-DL-1 | `workingDays` and `months` are integers from 1 to 60; `asap` is the only string rule; `anchor` is in the enum; ids unique and slug-shaped; `effectiveFrom` is a valid date when present | R4 |
| PACK-HOL-1 | Dates valid, unique, sorted; a source when the list is not empty | R4.1 |
| PACK-REF-1 | `pattern` has the allowed form; `minLen`, `maxLen` match it | R3.1 |
| PACK-REF-2 | Modes unique | R3 |
| PACK-REF-3 | A format that can accept a run of 13 to 19 digits is rejected | safety.md rule 1 |
| PACK-MSG-1 | Every `titleKey`, `purposeKey`, `messageKey`, `factCardKey` exists in every required locale; a present non-required locale has no missing keys | R5.1 |
| PACK-MSG-2 | Placeholder names equal across locales for each key, and inside the allowed set for the key's role | R5.2, P4 |
| PACK-MSG-3 | No key that nothing references | R5 |
| PACK-MSG-4 | No message contains a phone contact value, or the number of a deadline rule, as literal text | `i18n.md` rule 3 |
| PACK-PII-1 | No string anywhere holds a run of 13 or more digits (spaces and hyphens ignored) | `pack-sources.md`, `safety.md` rule 1 |
| PACK-SCAM-1 | Script ids unique; at least one red flag in each required locale; `factCardKey` exists | R5 |
| PACK-PKT-1 | `portalField` and `caseField` non-empty; no duplicate `caseField` | shape only |

Required locales (policy data in `validate-meta.ts`, ND-2): IN `en`, `te`; US `en`; GB `en`. Hindi, when present
in the India pack, must have no missing keys.

Source mapping for the data tasks (from `docs/facts.json`; nothing else may be used as a source without an
owner-supplied official URL):

| Pack item | Fact | Status in facts.json | Use |
| --- | --- | --- | --- |
| IN `helpline-1930`, `ncrp-portal` | F1 (pib.gov.in) | verified-official | source |
| IN `bank-zero-liability` deadline, own bank step | F5 (rbi.org.in) | verified-official | source; anchor `bank-notice`; "working day" definition not in F5 |
| IN `chakshu` | F9 (sancharsaathi.gov.in) | verified-official | source |
| IN UPI dispute (D86) | F11 (npci.org.in) | verified-official | source, new contact |
| IN Tele-MANAS (D79, D86) | F6 (telemanas.mohfw.gov.in) | verified-official | source, new contact |
| IN `report-1930` deadline "as soon as possible" | F7 | needs-official-url | marker stays |
| IN `digital-arrest` card | F12 | needs-official-url | marker stays |
| IN other scam cards (task job, courier, KYC, investment) | none | none | marker stays |
| GB `report-fraud`, phone | F38 (reportfraud.police.uk) | verified-official | source |
| GB `bank-159` | F10, F39 (stopscamsuk.org.uk, industry body) | verified-official, owner decision open | ND-4 |
| GB 13-month claim | F15, F37 (psr.org.uk) | F15 verified-official, F37 needs-official-url | F15 only, anchor `incident` for the 13 months |
| GB `police-scotland` 101, `spam-7726` | none | none | marker stays; not shown in release |
| US `ic3` | F41, F42 (ic3.gov) | verified-official | source |
| US Regulation E deadlines | F16 (consumerfinance.gov), F40 (ecfr.gov) | verified-official | source; applies to unauthorised transfers only (F40 note) |
| US `ftc`, `identitytheft` | F13 (consumer.ftc.gov, no ReportFraud text), F33, F34 | F13 verified-official; F33, F34 needs-official-url | marker for the FTC contact lines |
| US phone helpline | F34 (FTC number) | needs-official-url | none yet, ND-3 |

## Components and Interfaces

| File | Exports | Requirement |
| --- | --- | --- |
| `core/civil-date.ts` | `CivilDate`, `parseIsoDate`, `formatIsoDate`, `dayNumber`, `fromDayNumber`, `weekday`, `addMonths` | 4.1, 4.2 |
| `core/deadline-rule.ts` | `DeadlineRule`, `validateDeadlineRule` | 4 |
| `core/compute-deadline.ts` | `computeDeadline` | 4.1 to 4.4 |
| `core/validate-ref.ts` | `RefFormat`, `RefCheck`, `validateRef` | 3.1, 3.2 |
| `packs/pack-types.ts` | types above, `PackIssue` | 1, 5 |
| `packs/validate-source.ts`, `official-domains.ts` | `validateSource`, `OFFICIAL_DOMAINS` | 1.1 |
| `packs/validate-meta.ts` | `validateMeta`, `REQUIRED_LOCALES` | 1.2, 5.1 |
| `packs/validate-steps.ts` | `validateSteps`, `validateContacts`, `validateDeadlines`, `validateHolidays` | 1.1, 2.2, 2.3, 4 |
| `packs/validate-text.ts` | `validateRefFormats`, `validateMessages`, `scanForDigitRuns`, `validateScamScripts`, `validatePacketFields` | 3, 5 |
| `packs/validate-pack.ts` | `validatePack` | 1, 5, 6 |
| `packs/to-machine-config.ts` | `toMachineConfig` | 2.1 to 2.3 |
| `packs/format-message.ts` | `formatMessage` | 5.2 |
| `packs/pack-view.ts` | `contactViews`, `deadlineViews` | 1.3, 5.2 |
| `packs/pack-freshness.ts` | `isPackStale` | proposed R10.4 |
| `packs/active-deadlines.ts` | `activeDeadlines(pack, incidentDate)` | proposed R11.1 |
| `packs/registry.ts` | `PACKS`, `listCountries`, `getPack` | 2.1, 6.1 |

```ts
// core
export interface CivilDate { readonly year: number; readonly month: number; readonly day: number }
export function parseIsoDate(s: string): Result<CivilDate, CoreError>;       // real calendar dates only
export function formatIsoDate(d: CivilDate): string;
export function dayNumber(d: CivilDate): number;                              // days since 1970-01-01
export function fromDayNumber(n: number): CivilDate;
export function weekday(n: number): 0 | 1 | 2 | 3 | 4 | 5 | 6;                // 0 = Sunday
export function addMonths(d: CivilDate, months: number): CivilDate;          // clamps to month end

export type DeadlineRule = { readonly workingDays: number } | { readonly months: number } | 'asap';
export interface DeadlineContext { readonly utcOffsetMinutes: number; readonly holidays: readonly string[] }
export type DeadlineOutcome =
  | { readonly kind: 'unknown' }                                   // anchor not known yet (D92b)
  | { readonly kind: 'asap' }                                      // no date (R4.3)
  | { readonly kind: 'due'; readonly dueDate: string; readonly dueAt: number };
export function validateDeadlineRule(input: unknown): Result<DeadlineRule, CoreError>;
export function computeDeadline(rule: DeadlineRule, anchorAt: number | null, ctx: DeadlineContext): Result<DeadlineOutcome, CoreError>;

export interface RefFormat { readonly mode: string; readonly pattern: string; readonly minLen: number; readonly maxLen: number }
export type RefCheck =
  | { readonly status: 'valid' }
  | { readonly status: 'unverified-format' }                       // no format for the mode (R3.2)
  | { readonly status: 'invalid'; readonly reason: 'empty' | 'too-long' | 'multi-line' | 'length' | 'characters' };
export function validateRef(mode: string, input: string, formats: readonly RefFormat[]): RefCheck;

// packs
export function validatePack(input: unknown, opts?: { mode?: 'build' | 'release'; now?: number }): Result<Pack, readonly PackIssue[]>;
export function toMachineConfig(pack: Pack): { steps: { id: string; critical: boolean; requires: string[] }[]; helpline: { label: string; number: string; sourceUrl: string; asOf: string } };
export function formatMessage(template: string, params: Readonly<Record<string, string | number>>): Result<string, PackIssue>;
export function isPackStale(lastVerified: string, now: number, maxDays?: number): boolean;   // maxDays default 90
```

### Deadline algorithm

`computeDeadline(rule, anchorAt, ctx)`:

1. `anchorAt === null` gives `{ kind: 'unknown' }`. A value that is not a safe integer at or above 0, or a bad rule
   or offset, gives `E-CONFIG-INVALID` with a `path`. Nothing is ever turned into 0 (D92b).
2. `'asap'` gives `{ kind: 'asap' }`, no date.
3. Local day = `floor((anchorAt + offset * 60000) / 86400000)`.
4. `workingDays: n`: step forward one day at a time from the local day, not counting the anchor day; a day counts when its `weekday`
   is not 0 or 6 and its ISO date is not in `ctx.holidays`; stop at the n-th counted day. Weekend days are Saturday and Sunday for
   every pack until a source says otherwise (ND-7).
5. `months: n`: `addMonths` on the local civil date, clamped to the last day of the target month.
6. `dueDate` is that civil date; `dueAt` is its last millisecond: `(day + 1) * 86400000 - 1 - offset * 60000`. Both rules
   give a day after the anchor day, so `dueAt` is later than `anchorAt` (R4.4).

The result is only a calculation. The UI says "check with your bank or the official page" beside it (D99e), and the
pack never says a deadline was met or missed.

### Reference check

`validateRef` uses only the format for `mode`. No format gives `unverified-format` for any input that is non-empty, single
line and at most 64 characters (foundation R9.3); otherwise `invalid`. With a format, length is checked against `minLen`
and `maxLen`, then the characters against the class in `pattern` (the class is parsed once from the allowed grammar, so no
regex engine runs a pack string). Masking of OTP, PIN and card numbers happens before this function (`safety.md`
rule 1, T-076); this function does not log or return the input.

## Error Handling

| Code | When | Raised by | User sees (gist) | System does | Covering test |
| --- | --- | --- | --- | --- | --- |
| GATE-PACK | A pack file breaks a rule above | `validatePack` (tests, `npm run check`) | n/a (developer): rule id and path | Fail the test; value never printed | `country-packs R1.1`, `R1.2`, `R2.2`, `R5.1`, `R7.x` |
| E-CONFIG-INVALID | The app cannot use a pack or a deadline input at run time | `toMachineConfig` then core `validateMachineConfig`; `computeDeadline`, `validateDeadlineRule` | "Country data could not be used. Using saved data." (text arrives with i18n-toggle) | Fall back to the last good pack (Tier 1.5); helpline stays reachable | `country-packs R2.1`, `R4.4`, `R9.2` |
| E-VALIDATION | A reference fails its format | UI, from `validateRef` result `invalid` | Inline hint, for example "This number looks short. Please check the 12 digits." | Keep the user's input; no reset | `country-packs R3.1`, `R3.2` |
| (none, by design) | Anchor time not known | `computeDeadline` returns `unknown` | "Not known yet" (D92b) | Blocks any step that needs the date | `country-packs R9.1` |

Not covered here: E-OFFLINE, E-STORAGE, E-AI-*, E-RATE-LIMIT, E-KILL-SWITCH. `GATE-PACK` gets a row in
`docs/RELIABILITY.md` (task 7.2). Whether to add dedicated core codes instead of reusing `E-CONFIG-INVALID` is ND-8.

## Correctness Properties

Property tests live in `packages/core/src/*.prop.test.ts` and `packages/packs/src/*.prop.test.ts`; titles start with
`country-packs R<x.y>:`. Generators and reference models sit in test files and do not call the code under test. Network is
blocked in both projects. P1 to P4 keep the numbers from `requirements.md`.

**P1 Every fact has a source.** For any valid pack and any single removal or corruption of one contact, step, deadline or script `source.url` or `source.asOf`, `validatePack` returns an issue with `PACK-SRC-1` at that path; the unchanged pack returns none. Validates: R1.1

**P2 Working days.** For any anchor time, offset and holiday list, a `workingDays: n` deadline (n from 1 to 10) equals the result of a day-by-day reference count (Zeller-style weekday, written in the test), falls on a counted day, and `dueAt` is later than `anchorAt`. Validates: R4.1, R4.4

**P3 Months.** For any anchor, a `months: n` deadline is n calendar months later with the day clamped to the month end; for example from 31 January with `months: 1` the date is 28 or 29 February by the leap rule written in the test. Validates: R4.2, R4.4

**P4 Placeholders match.** For any message key in any pack, the set of `{name}` placeholders is equal in every locale present. Removing or renaming one in one locale gives `PACK-MSG-2`. Validates: R5.2

**P5 Mapping keeps order and meaning.** For any valid pack, `toMachineConfig(pack).steps` has the same ids, the same `critical` flags and the same `requires` in the same order, and the helpline equals the contact named by `meta.helplineContact`. Validates: R2.1, R2.2

**P6 Critical steps bind.** For any valid pack, completing its steps in listed order through core `applyAction` leaves the phase before `BOUND` until the last critical step is done and at `BOUND` right after; a step whose `requires` is not done is denied. Validates: R2.2, R2.3

**P7 Reference check follows the format.** For any generated format and any string, `validateRef` returns `valid` exactly when an independent matcher (length, then each character in the class) accepts it, and `invalid` otherwise. Validates: R3.1

**P8 Unknown mode.** For any mode with no format and any input, the result is `unverified-format` when the input is non-empty, single line and at most 64 characters, and `invalid` otherwise. It never throws and never returns the input. Validates: R3.2

**P9 As soon as possible has no date; unknown is not a number.** For any context, `asap` returns `kind: 'asap'` with no date field; `anchorAt === null` returns `kind: 'unknown'` for every rule; no outcome holds a number unless the anchor was a safe integer. Validates: R4.3, R9.1

**P10 Due time is after the event time.** For any valid rule, context and anchor, `kind: 'due'` implies `dueAt > anchorAt`. Validates: R4.4

**P11 Locale completeness.** For any valid pack and any single message key removed from a required locale, `validatePack` returns `PACK-MSG-1`; a key removed from `hi` when `hi` is present does too. Contact `name` and `value` are one string, so `contactViews` returns the same `name` and `value` in every locale. Validates: R5.1, R5.2

**P12 No identifier shapes in a pack.** For any valid pack and any string field set to a run of 13 to 19 digits (with optional spaces or hyphens), `validatePack` returns `PACK-PII-1`; for any reference format whose class includes digits and whose length range overlaps 13 to 19, it returns `PACK-REF-3`. Validates: R7.1, R7.2

**P13 Registry conformance.** Every pack file in `packages/packs` is in the registry and every registry entry has a file; each registered pack passes `validatePack` in build mode, maps to a config that core `validateMachineConfig` accepts, and can be completed to `BOUND` (P6). Validates: R6.1, R2.1

**P14 The validator is total and pure.** For any JSON-like value (objects, arrays, strings, numbers, null, nested to depth 8), `validatePack` does not throw, returns at most 200 issues, leaves its input deeply equal to a copy, and returns the same result twice. Validates: R9.3

**P15 Views carry sources.** For any valid pack and locale, every item from `contactViews` and `deadlineViews` has a `source` with a valid `asOf`; text comes from `formatMessage` with the contact value or rule number as the parameter; a missing key or unreplaced placeholder returns an error and never shows `undefined`. Validates: R1.3, R12.1

**P16 Release mode is stricter.** For any valid build-mode pack, adding one `needs-official-url` marker, one non-official host or a `lastVerified` older than 90 days (relative to a passed `now`) makes release mode fail with the matching rule and leaves build mode passing. Validates: R10.2, R10.4

**P17 Effective dates.** For any deadline with `effectiveFrom` and any incident date, `activeDeadlines` includes it exactly when the incident date is on or after `effectiveFrom`. Validates: R11.1

Example tests (not properties): the three starter packs, one case each for the leap day, the 31st-to-short-month clamp, a Monday-to-Friday span with a holiday, and a regression test for every shrunk failure (`testing.md`).

## Proposed requirement additions (not applied; need owner approval, ND-1)

These make existing rules from steering and decisions testable. They are NOT in `requirements.md`. After approval the
orchestrator copies them there and the tasks that cite R7 to R12 become valid; the tasks keep the numbers below.

| ID | Criterion (draft) | Source of the rule |
| --- | --- | --- |
| R7.1 | THE SYSTEM SHALL reject a pack IF any text in it contains a run of 13 or more digits. | `pack-sources.md`, `safety.md` rule 1 |
| R7.2 | THE SYSTEM SHALL reject a reference format that can accept a run of 13 to 19 digits. | `safety.md` rule 1 |
| R8.1 | WHEN a reference is checked THEN THE SYSTEM SHALL accept at most 64 characters on one line. | foundation R9.3 |
| R9.1 | IF the anchor time of a deadline is not known THEN THE SYSTEM SHALL return "unknown" and no date. | D92b |
| R9.2 | IF a deadline rule, offset or anchor time is invalid THEN THE SYSTEM SHALL return `E-CONFIG-INVALID` and no date. | `reliability-error-handling.md` |
| R9.3 | THE SYSTEM SHALL report each pack problem as a rule id and a path, never as a value from the pack. | `reliability-error-handling.md` rule 6 |
| R10.1 | THE SYSTEM SHALL require a `source` with `asOf` on every contact, step, deadline and scam script. | `pack-sources.md`, D35 |
| R10.2 | WHEN a pack is checked for release THEN THE SYSTEM SHALL reject any source host not on the official-domain list and any `needs-official-url` marker. | `pack-sources.md` |
| R10.3 | THE SYSTEM SHALL require the helpline contact to be a phone number with a source. | foundation R10.11 |
| R10.4 | WHEN a pack is checked for release THEN THE SYSTEM SHALL reject `lastVerified` older than 90 days. | `pack-sources.md`, D96e |
| R11.1 | WHERE a deadline has `effectiveFrom` THE SYSTEM SHALL apply it only to incidents on or after that date. | D6, `pack-sources.md` |
| R11.2 | THE SYSTEM SHALL record for each deadline which date it counts from (incident, bank notice or claim). | F5, F15 |
| R12.1 | THE SYSTEM SHALL reject a pack IF a referenced message key is missing in a required locale. | `i18n.md` |
| R12.2 | THE SYSTEM SHALL reject a message that contains a phone contact value or a deadline number as literal text. | `i18n.md` rule 3 |

## Out of scope for this spec

Screens, the ritual, copy review of Telugu and Hindi by a native speaker (T-020), the follow-up lane and Money Restoration
(`follow-up-tracker`, T-067), signed packs and SBOM (Tier 1.5, D89c), the release-mode script in `npm run check`
(T-117), fact checks against `docs/facts.json` (T-011, T-052), the Pack Watcher (D84), the demo case for T-100
(demo-mode spec), and any state packs (Tier 2).

## Owner decisions 15 Nov 2026 (step 2 of 2; these override the defaults above where they differ)

Numbers are the owner's numbers from the step 1 list. Nothing here changes a D decision or a fact.

| # | Decision | Effect on this design |
| --- | --- | --- |
| 1 | R7 to R12 approved | Moved into `requirements.md`. The "Proposed" heading above is now history; the IDs stay |
| 2 | Hindi optional | `REQUIRED_LOCALES`: IN `en`, `te`; US `en`; GB `en`. `hi` in the India pack is checked for missing keys only when present (PACK-MSG-1) |
| 3 | Unsourced items stay `needs-official-url`; no US phone helpline, no FTC contact lines until verified (T-065) | The US pack has no `helplineContact` and no `ftc` or `identitytheft` contact; it is `meta.status: 'draft'` (see "Consequences" below) |
| 4 | Industry-body hosts only as a labelled secondary source | New optional field `secondary: { url, asOf, label: 'industry-body' }[]` on contacts, steps, deadlines and scam scripts. `OFFICIAL_DOMAINS` is unchanged; `INDUSTRY_DOMAINS` (stopscamsuk.org.uk, takefive-stopfraud.org.uk) is a second list. Rule PACK-SRC-4: in any mode a `secondary` entry must have `label: 'industry-body'` and a host in `INDUSTRY_DOMAINS`; a primary `source` on an industry host is rejected in release mode (PACK-SRC-2) and an item whose primary is only a marker still carries the marker. The view model returns the label with the link |
| 5 | Remove card, wire, p2p, faster_payments formats | Only `upi` and `imps` 12-digit formats stay (they stay unsourced; marked in the journal as needing a source) |
| 6 | R6.1 reworded | Registry list plus folder comparison test (R6.2). Country list in core stays `IN`, `US`, `GB` |
| 7 | Offsets and weekends | `utcOffsetMinutes`: IN 330, GB 0, US -300. Approximate: GB daylight saving and US other zones are not modelled. Saturday and Sunday are weekends; holidays are empty. The view model sets `checkWithBank: true` for every `due` outcome |
| 8 | `E-CONFIG-INVALID` reused; `GATE-PACK` developer only | As designed |
| 9 | `packs` links to `core` | `"@clawback/core": "workspace:*"` in `packages/packs/package.json` |
| 10 | Copy | No unsourced or legal-sounding claims; numbers only through `{value}` and `{count}`; `fact.investment` neutral ("These signs can point to an investment scam. Check before you pay.") |
| 11 | Content with no home spec is not built | Listed with a home spec in the planning list. `packetFields` kept, each entry gets no source field in the schema, so the pack carries `packetFieldsSource: Source` with `status: 'needs-official-url'` |

Consequences the owner did not spell out (the build used these defaults; they need a yes or no):

- **Draft marker.** With no US phone helpline, core cannot get a `Helpline` for the US. `meta.status` is `'ready'` or `'draft'`. A draft pack may omit `helplineContact`, is not listed by `listCountries`, is not mapped to a core config, and fails release mode (R6.3, R10.3).
- **GB helpline.** The only GB phone with a verified official source is Report Fraud (F38, 0300 123 2040). `meta.helplineContact` for GB is `report-fraud-phone`. The 159 step stays critical, with the marker as its primary source and the Stop Scams UK page (F10, F39) as a labelled secondary source (decision 4).
- **Marker with no URL.** A primary `source` of `{ asOf, status: 'needs-official-url' }` has no `url`. Build mode accepts it; release mode rejects it (R10.2).

Needs owner decision: (a) the draft marker and the GB helpline choice above; (b) whether `upi` and `imps` formats (12 digits, no source) may stay as they are until an NPCI page is found.
