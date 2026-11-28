# Requirements Document: Family Safe Word

Status (27 Nov 2026): not built; moved to docs/ROADMAP.md (D115).

## Introduction

Voice-cloning makes "family emergency" calls convincing ("It's me, I've had an accident,
send money now"). A family safe word, agreed in advance, lets anyone verify a caller.
PRD module M3.

## Glossary

- **Circle**: a group of family members or friends who share a safe word.
- **Safe word**: a secret word or phrase agreed by the circle.

## Requirements

### Requirement 1: Set up a circle (M3.1)

**User Story:** As a family member, I want to set a safe word with my family, so that we can
verify each other in an emergency call.

#### Acceptance Criteria

1. WHEN a user creates a circle and enters a safe word THEN THE SYSTEM SHALL store only a
   salted hash of it, never the word itself.
2. WHEN the user invites members THEN THE SYSTEM SHALL let them join with an invite link.
3. THE SYSTEM SHALL suggest that the word be agreed in person or by phone, not typed into chats.

### Requirement 2: Verify a caller (M3.2)

**User Story:** As someone getting an urgent "family emergency" call, I want to check the
caller, so that I do not send money to a voice clone.

#### Acceptance Criteria

1. WHEN the user taps "Verify a family call" THEN THE SYSTEM SHALL prompt them to ask the
   caller for the safe word and type what the caller says.
2. WHEN the typed word matches the stored hash THEN THE SYSTEM SHALL show "Verified".
3. WHEN it does not match THEN THE SYSTEM SHALL show "Not verified — hang up and call them
   back on their usual number", without revealing the real word.
4. THE SYSTEM SHALL compare words ignoring case and surrounding spaces.

## Correctness properties

- P1 (Req 1.1): for any word and salt, the stored hash does not contain the word.
- P2 (Req 2.2): for any word, verifying the same word (any case, trimmed) succeeds.
- P3 (Req 2.3): for any two different normalised words, verification fails.
