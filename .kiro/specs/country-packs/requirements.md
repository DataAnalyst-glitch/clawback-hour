# Requirements Document: Country Packs

## Introduction

Country packs hold everything that differs between countries: ritual step order,
helplines, reporting portals, transaction-reference formats, deadlines, scam scripts and
country-specific text. Code never hard-codes these values. Launch packs: India (`IN`,
full), United States (`US`) and United Kingdom (`GB`). PRD module M9.

## Glossary

- **Pack**: one JSON file per country in `packages/packs/`.
- **Source URL**: the official or reputable page a value was verified against.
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
3. WHERE the pack marks a step `critical`, THE SYSTEM SHALL require it before binding.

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
2. WHEN a rule is `months` THEN THE SYSTEM SHALL add calendar months to the event date.
3. WHEN a rule is `asap` THEN THE SYSTEM SHALL show an "act as soon as possible" message
   and no date.
4. THE SYSTEM SHALL always compute a due time later than the event time.

### Requirement 5: Languages in packs

**User Story:** As a Telugu or Hindi speaker in India, I want pack text in my language.

#### Acceptance Criteria

1. THE SYSTEM SHALL require `en`, `te` and `hi` text for every message key in the India
   pack, and `en` for US and UK packs.
2. THE SYSTEM SHALL keep contact values (numbers, URLs) identical across languages.

### Requirement 6: Adding a country

**User Story:** As the builder, I want adding a country to be a repeatable workflow, so the
product can scale.

#### Acceptance Criteria

1. WHEN a new pack file passes schema and conformance tests THEN THE SYSTEM SHALL make the
   country selectable with no other code change.

## Correctness properties

- P1 (Req 1.1): for any pack, every contact and deadline has a non-empty `sourceUrl`.
- P2 (Req 4.1): for any event time and holiday list, a `workingDays: 3` deadline lands
  on a working day that is not a listed holiday, and is after the event time.
- P3 (Req 4.2): for any event date, a `months: 13` deadline is 13 calendar months later
  (clamped to month end where needed).
- P4 (Req 5.2): for any message key, proper placeholders are identical across locales.
