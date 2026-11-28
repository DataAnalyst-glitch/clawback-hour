# Requirements Document: Aftercare

Status (27 Nov 2026): not built; moved to docs/ROADMAP.md (D115).

## Introduction

After the golden hour, many victims abandon the follow-up: the full online complaint, the
bank's written complaint and police steps. Aftercare keeps them on track with a complaint
packet, deadline reminders and a tamper-evident evidence vault. PRD module M6. Deadlines
come from the country pack. The Kiro Crew Aftercare Agent (separate repo) sends reminders.

## Glossary

- **Complaint packet**: copy-ready values for every field the pack's portal asks for.
- **Evidence vault**: the case's files with SHA-256 hashes and timestamps.

## Requirements

### Requirement 1: Complaint packet (M6.1)

**User Story:** As a victim, I want every complaint field ready to copy, so that filing the
full complaint takes minutes.

#### Acceptance Criteria

1. WHEN a case is bound THEN THE SYSTEM SHALL build a packet with one entry per pack
   `packetFields` item, using confirmed case values.
2. THE SYSTEM SHALL show a one-tap copy button per field.
3. IF a field has no confirmed value THEN THE SYSTEM SHALL mark it "to fill" rather than
   inventing a value.

### Requirement 2: Deadlines and reminders (M6.2)

**User Story:** As a victim, I want to know and be reminded of deadlines, so that I do not
lose my rights.

#### Acceptance Criteria

1. WHEN a case is created THEN THE SYSTEM SHALL compute every pack deadline from the event
   time and show them on a timeline.
2. WHEN a deadline is within 24 hours and unmet THEN THE SYSTEM SHALL remind the user in
   their language through the app and, if enabled, the Crew agent.
3. WHEN the user marks a deadline done THEN THE SYSTEM SHALL stop reminders for it.

### Requirement 3: Evidence vault (M6.3)

**User Story:** As a victim, I want my evidence safe and provably unchanged, so that it
helps my case.

#### Acceptance Criteria

1. WHEN the user adds evidence THEN THE SYSTEM SHALL compute its SHA-256 hash and
   timestamp on the device before upload.
2. THE SYSTEM SHALL show a manifest (file, time, hash) that can be exported.
3. THE SYSTEM SHALL store evidence in encrypted storage accessible only to the case owner.

### Requirement 4: Delete everything (M6.4)

#### Acceptance Criteria

1. WHEN the user deletes a case THEN THE SYSTEM SHALL delete all its fields, steps,
   evidence files, deadlines and share links.

## Correctness properties

- P1 (Req 3.1): the same bytes always give the same hash; changing any byte changes it.
- P2 (Req 1.3): for any case, the packet never contains a value not present in confirmed
  case fields.
- P3 (Req 2.1): every computed due time is after the event time.
