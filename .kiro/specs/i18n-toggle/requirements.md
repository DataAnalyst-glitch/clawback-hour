# Requirements Document: Language Toggle (English / Telugu / Hindi)

Status (27 Nov 2026): English and Telugu shipped through later specs; Hindi is later (D8). Not tracked task by task.

## Introduction

Many victims think and speak in Telugu or Hindi, while official instructions are mostly
in English. Clawback Hour offers a one-tap language toggle on every screen that switches
instantly without losing any progress. PRD module M7.

## Glossary

- **Locale**: one of `en`, `te`, `hi`.
- **Proper value**: helpline numbers, portal names, URLs, references and acknowledgement
  numbers — never translated.
- **Ritual state**: case steps, timer and form inputs.

## Requirements

### Requirement 1: Toggle on every screen (M7.1)

**User Story:** As a user, I want to switch language from any screen, so that I can always
read in the language I understand best.

#### Acceptance Criteria

1. THE SYSTEM SHALL show a three-way segmented toggle (EN · తె · हि) in the header of
   every screen.
2. THE SYSTEM SHALL label each option in its own script so it is recognisable to speakers.
3. THE SYSTEM SHALL make the toggle reachable by keyboard and screen readers.

### Requirement 2: Instant switch without losing progress (M7.2)

**User Story:** As a victim in the middle of the ritual, I want to change language without
starting over, so that I do not lose precious minutes.

#### Acceptance Criteria

1. WHEN the user selects a locale THEN THE SYSTEM SHALL re-render the current screen in
   that locale without a page reload.
2. WHEN the locale changes THEN THE SYSTEM SHALL keep ritual state, timer and form inputs
   unchanged.
3. WHEN the locale changes THEN THE SYSTEM SHALL remember the choice for the next visit.

### Requirement 3: Everything speaks the chosen language (M7.3)

**User Story:** As a user, I want voice prompts, scripts and explanations in my language,
not just buttons.

#### Acceptance Criteria

1. THE SYSTEM SHALL use the active locale for UI text, teleprompter scripts, voice
   prompts, AI explanations, fact cards and WhatsApp replies.
2. WHEN a guardian views a shared case THEN THE SYSTEM SHALL use the guardian's own
   locale, independent of the victim's.

### Requirement 4: Proper values stay exact (M7.4)

#### Acceptance Criteria

1. THE SYSTEM SHALL insert proper values through placeholders and SHALL NOT translate,
   transliterate or reformat them.

### Requirement 5: First-run default (M7.5)

#### Acceptance Criteria

1. WHEN the app starts for the first time AND the device language is Telugu or Hindi THEN
   THE SYSTEM SHALL preselect that locale; otherwise English.

### Requirement 6: Locale formatting (M7.6)

#### Acceptance Criteria

1. THE SYSTEM SHALL format money per country and locale: ₹ with lakh grouping in India,
   $ in the US, £ in the UK.
2. THE SYSTEM SHALL format every date and time with the `Intl` formatter of the active
   locale (en-IN, te-IN, hi-IN, en-US or en-GB), so that for a fixed timestamp the output
   equals `Intl.DateTimeFormat` for that locale.

### Requirement 7: Mixed-language input (M7.7)

#### Acceptance Criteria

1. WHEN input mixes Telugu or Hindi with English words THEN THE SYSTEM SHALL return every
   field value that appears verbatim in the input, unchanged.

### Requirement 8: Completeness gate (M7.8)

#### Acceptance Criteria

1. THE SYSTEM SHALL fail the build IF any key in `en.json` is missing in `te.json` or
   `hi.json`.
2. THE SYSTEM SHALL fail the build IF a translated string drops a placeholder that exists
   in English.

## Correctness properties

- P1 (Req 2.2): for any ritual state and any sequence of locale switches, ritual state is
  unchanged.
- P2 (Req 4.1, 8.2): for any key, the set of placeholders is identical across locales.
- P3 (Req 6.1): for any amount in India, `formatMoney` uses lakh grouping
  (e.g. 480000 → "₹4,80,000").
