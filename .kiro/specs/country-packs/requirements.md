# Requirements Document: Country Packs

## Introduction

Country packs hold everything that differs between countries: ritual step order,
helplines, reporting portals, transaction-reference formats, deadlines, scam scripts and
country-specific text. Code never hard-codes these values. Launch packs: India (`IN`,
full), United States (`US`) and United Kingdom (`GB`). PRD module M9.

## Glossary

- **Pack**: one JSON file per country in `packages/packs/`.
- **Source URL**: the official page (government, regulator, police or bank-of-record domain, see
  `pack-sources.md` and D35) a value was verified against.
- **Deadline rule**: `{ "workingDays": n }`, `{ "months": n }` or `"asap"`.

## Requirements

### Requirement 1: Every fact has a source

**User Story:** As a victim, I want every number and deadline to be correct, so that I do
not waste the golden minutes on a wrong helpline.

#### Acceptance Criteria

1. THE SYSTEM SHALL reject a pack at build time IF any contact or deadline lacks a
   `sourceUrl`.
2. THE SYSTEM SHALL reject a pack at build time IF `meta.lastVerified` is missing or not
   a valid date.
3. THE SYSTEM SHALL show the source link next to every helpline and deadline in the UI.

### Requirement 2: Pack-driven ritual

**User Story:** As a user in any supported country, I want the steps in the right order for
my country, so that I contact the right place first.

#### Acceptance Criteria

1. WHEN the active country changes THEN THE SYSTEM SHALL load that country's steps,
   contacts, deadlines and formats without code changes.
2. THE SYSTEM SHALL order ritual steps exactly as listed in the pack.
3. WHERE the pack marks a step `critical`, THE SYSTEM SHALL require it before the case can reach
   `BOUND` (foundation R10.10: `BOUND` is reached exactly when every critical step is done).

### Requirement 3: Reference validation

**User Story:** As a victim, I want typos in transaction references caught, so that my
report is not rejected.

#### Acceptance Criteria

1. WHEN validating a reference THEN THE SYSTEM SHALL use the pack's pattern and length
   for that payment mode.
2. IF no format exists for the payment mode THEN THE SYSTEM SHALL accept non-empty input
   and mark it "unverified format".

### Requirement 4: Deadlines

**User Story:** As a victim, I want to know my reporting deadlines, so that I do not lose
rights by waiting.

#### Acceptance Criteria

1. WHEN a rule is `workingDays` THEN THE SYSTEM SHALL count only working days, skipping
   weekends and the pack's listed holidays, excluding the event day.
2. WHEN a rule is `months` THEN THE SYSTEM SHALL add calendar months to the event date, using the
   last day of the target month when that month is shorter than the event day.
3. WHEN a rule is `asap` THEN THE SYSTEM SHALL show an "act as soon as possible" message
   and no date.
4. THE SYSTEM SHALL always compute a due time later than the event time.

### Requirement 5: Languages in packs

**User Story:** As a Telugu or Hindi speaker in India, I want pack text in my language.

#### Acceptance Criteria

1. THE SYSTEM SHALL require `en` and `te` text for every message key in the India
   pack, and `en` for US and UK packs. WHERE an India pack also holds `hi` text, THE SYSTEM SHALL
   require every message key in it (D8, `i18n.md` rule 2).
2. THE SYSTEM SHALL keep contact values (numbers, URLs) identical across languages.

### Requirement 6: Adding a country

**User Story:** As the builder, I want adding a country to be a repeatable workflow, so the
product can scale.

#### Acceptance Criteria

1. WHEN a new pack file passes schema and conformance tests THEN THE SYSTEM SHALL make the
   country selectable once the pack file and its registry entry exist, with no other code change
   (the country list in core stays `IN`, `US`, `GB` for now).
2. THE SYSTEM SHALL fail a test IF a pack file in `packages/packs` has no registry entry, or a
   registry entry has no pack file.
3. WHERE a pack is marked `draft`, THE SYSTEM SHALL NOT list its country as selectable and SHALL
   fail the release check.

### Requirement 7: No identifier shapes in packs

**User Story:** As a victim, I want packs never to hold or ask for card, account or OTP-like data.

#### Acceptance Criteria

1. THE SYSTEM SHALL reject a pack IF any text in it contains a run of 13 or more digits (spaces
   and hyphens ignored).
2. THE SYSTEM SHALL reject a reference format that can accept a run of 13 to 19 digits.

### Requirement 8: Reference length

**User Story:** As a victim, I want a pasted reference kept short and on one line.

#### Acceptance Criteria

1. WHEN a reference is checked THEN THE SYSTEM SHALL accept at most 64 characters on one line
   (foundation R9.3).

### Requirement 9: Unknown input and errors

**User Story:** As a victim, I want a missing date to show as "not known yet" and never as zero.

#### Acceptance Criteria

1. IF the anchor time of a deadline is not known THEN THE SYSTEM SHALL return "unknown" and no date (D92b).
2. IF a deadline rule, offset or anchor time is invalid THEN THE SYSTEM SHALL return
   `E-CONFIG-INVALID` and no date.
3. THE SYSTEM SHALL report each pack problem as a rule id and a path, never as a value from the pack.

### Requirement 10: Sources, official domains, freshness

**User Story:** As a victim, I want every line to rest on an official source.

#### Acceptance Criteria

1. THE SYSTEM SHALL require a `source` with `asOf` on every contact, step, deadline and scam script.
2. WHEN a pack is checked for release THEN THE SYSTEM SHALL reject any primary source host not on the
   official-domain list and any `needs-official-url` marker.
3. THE SYSTEM SHALL require the helpline contact to be a phone number with a source, unless the pack
   is marked `draft`.
4. WHEN a pack is checked for release THEN THE SYSTEM SHALL reject `lastVerified` older than 90 days.
5. WHERE a source is from an industry body, THE SYSTEM SHALL accept it only as a secondary source that
   carries a visible label, and SHALL NOT accept it as the only source of a step or contact the user
   must act on.

### Requirement 11: Effective dates and anchors

**User Story:** As a victim, I want a deadline counted from the right day.

#### Acceptance Criteria

1. WHERE a deadline has `effectiveFrom`, THE SYSTEM SHALL apply it only to incidents on or after that date.
2. THE SYSTEM SHALL record for each deadline which date it counts from (incident, bank notice or claim).
3. THE SYSTEM SHALL show "check with your bank or the official page" next to every computed date.

### Requirement 12: Messages

**User Story:** As a Telugu speaker, I want every line present and no number typed into the text.

#### Acceptance Criteria

1. THE SYSTEM SHALL reject a pack IF a referenced message key is missing in a required locale.
2. THE SYSTEM SHALL reject a message that contains a phone contact value or a deadline number as
   literal text.

## Correctness properties

- P1 (country-packs R1.1): for any pack, every contact and deadline has a non-empty `sourceUrl`.
- P2 (country-packs R4.1): for any event time and holiday list, a `workingDays: 3` deadline lands
  on a working day that is not a listed holiday, and is after the event time.
- P3 (country-packs R4.2): for any event date, a `months: 13` deadline is 13 calendar months later
  (clamped to month end where needed).
- P4 (country-packs R5.2): for any message key, proper placeholders are identical across locales.

## Reconcile notes (15 Nov 2026, country-packs step 1 of 2)

Nothing was run. The Kiro `/spec analyze_requirements` command was not run by this agent (it is an IDE
or CLI command). A manual analysis is in `design.md` under "Reconcile findings".

Wording-only edits made above, nothing else changed: (1) Glossary "Source URL" said "official or
reputable page"; `pack-sources.md` and D35 allow official sources only. (2) R2.3 "before binding" now
points to `BOUND` (foundation R10.10). (3) R4.2 now states the month-end rule that P3 already assumed.
(4) Property IDs now use the `country-packs R<x.y>` form (`testing.md`, `structure.md`).

Needs owner decision at step 1 (answered on 15 Nov 2026, see below): R7 to R12, Hindi in R5.1, sources
and helplines, R6.1.

16 Nov 2026 (owner decision): R1.1 is met in build mode by an item that carries a needs-official-url marker with its asOf; the release check (R10.2) rejects every such marker. The release gate is T-147.

## Owner decisions, 15 Nov 2026 (step 2 of 2)

Applied above: (1) R7 to R12 moved in from `design.md` as drafted; R10.2 and the new R10.5, R11.3, R6.2
and R6.3 are wording that carries decisions 3, 4, 6 and 7. (2) R5.1: India requires `en` and `te`; `hi`
is checked only when present. (6) R6.1 reworded; R6.2 is the registry-versus-folder test. Decisions 3 to
5, 7 to 11 are recorded in `design.md` ("Owner decisions 15 Nov") and in the tasks. Two consequences the
owner did not spell out are marked "Needs owner decision" in `design.md`: the `draft` marker (R6.3) and the
GB helpline choice.
