Status: parked probe, disabled on 27 Nov 2026 (F-068). Kept as evidence of the experiment; not part of the release.

# Requirements Document

## Introduction

H10 is a command-action hook on Post Task Execution (D133(b), tracked as T-254 in the planning list). The hook runs `scripts/hooks/h10-journal-line.mjs` from the project root. The script reads the session context as JSON from STDIN and appends exactly one line to the Journal. The default Journal path is `docs/kiro-journal.md`, which the optional environment variable H10_JOURNAL_PATH can override (R10.4).

This is process only. It adds no product feature and no scope. The hook starts no agent turn, makes no model call, runs no git command and makes no network call.

Note: an agent action only injects a prompt into the current conversation and cannot pin a model. That is why this design replaces the earlier "prompt hook on Haiku" design. See Open items, item 1.

## Glossary

- **H10_Hook**: The command hook entry plus the script `scripts/hooks/h10-journal-line.mjs`.
- **Hook_Input**: The session context JSON that Kiro passes to the script on STDIN.
- **Journal**: The append-only dated record of the build. Its default path is `docs/kiro-journal.md`, which the optional environment variable H10_JOURNAL_PATH can override (R10.4).
- **Journal_Line**: One entry in the Journal, in the format set by Requirement 3.
- **Spec_Slug**: The kebab-case feature name of the spec that owns the task, for example `h10-task-journal-hook`.
- **Task_Id**: The task number from `tasks.md`, for example `2.1`.
- **Agent_Name**: The custom agent from `.kiro/agents/` that did the task.
- **Model_Value**: The model value that the Hook_Input carries, or `not shown`.
- **Changed_Files**: The file paths written or edited by the task, as a list.
- **Probe**: The first version of the script. It only records the Hook_Input and writes no Journal_Line.
- **Unknown_Value**: The text `unknown` or `not shown`.

## Requirements

### Requirement 1: Hook wiring

**User Story:** As the owner, I want the journal hook to run as a plain command, so that it adds no agent turn and no model cost.

#### Acceptance Criteria

1.1 THE H10_Hook SHALL use a command action on the Post Task Execution trigger.
1.2 THE H10_Hook SHALL run `scripts/hooks/h10-journal-line.mjs` from the project root.
1.3 THE H10_Hook SHALL pass the session context to the script as JSON on STDIN.
1.4 THE H10_Hook SHALL NOT start an agent turn or call any model.
1.5 IF the script cannot run, THEN THE H10_Hook SHALL write no Journal_Line and SHALL report the failure in the hook output.

### Requirement 2: Append one line per completed task

**User Story:** As the owner, I want one journal line per completed spec task, so that the build record stays complete without manual copying.

#### Acceptance Criteria

2.1 WHEN a Post Task Execution event fires with a Hook_Input whose task status is "complete" and whose Spec_Slug and Task_Id are present, THE script SHALL append exactly one Journal_Line to the Journal. IF the Hook_Input has no field that marks the task complete, THEN THE script SHALL write no Journal_Line and SHALL report the missing field.
2.2 THE script SHALL append with an append-only write and SHALL NOT truncate, rewrite or reorder the Journal.
2.3 IF the Journal does not exist, THEN THE script SHALL write no line and SHALL report that the Journal is missing.
2.4 THE script SHALL write each Journal_Line on one line with no embedded line breaks.

### Requirement 3: Line format

**User Story:** As the owner, I want every line to follow one fixed format, so that the blog post and the Kiro write-up can read the lines the same way.

#### Acceptance Criteria

3.1 THE script SHALL start each Journal_Line with "- " followed by the date in YYYY-MM-DD form and a comma.
3.2 THE script SHALL write the Spec_Slug and Task_Id as "<spec-slug> task <task-id>", then the Agent_Name in parentheses.
3.3 THE script SHALL write the Changed_Files as "files: <paths separated by commas>", or "files: none" when the Hook_Input holds an empty list.
3.4 THE script SHALL end each Journal_Line with "Credits: pending | Task: <spec-slug> <task-id> | Model: <Model_Value>".
3.5 THE script SHALL take the date from the local calendar day that the thin I/O function passes to the pure line-building function as an argument, and SHALL NOT read a date from the Hook_Input.

### Requirement 4: Never guess a field

**User Story:** As the owner, I want every field to be true or marked unknown, so that the journal never records a guess.

#### Acceptance Criteria

4.1 IF the Hook_Input does not carry the Agent_Name, THEN THE script SHALL write "unknown" for the Agent_Name.
4.2 IF the Hook_Input does not carry a model value, THEN THE script SHALL write "not shown" for the Model_Value.
4.3 IF the Hook_Input does not carry the Changed_Files field at all, THEN THE script SHALL write "files: unknown", not "files: none".
4.4 IF the Hook_Input does not carry the Spec_Slug or Task_Id, THEN THE script SHALL write no Journal_Line and SHALL report the missing field.
4.5 THE script SHALL write only values that the Hook_Input carries or Unknown_Values, never a value inferred from file names, the chat or memory.

### Requirement 5: No duplicate line

**User Story:** As the owner, I want a repeated trigger to add nothing new, so that the journal has no duplicate lines.

#### Acceptance Criteria

5.1 WHEN the Journal already holds a line with the same date, Spec_Slug and Task_Id, THE script SHALL skip the write.
5.2 WHEN the script skips a write, THE script SHALL report the skip and the matching date, Spec_Slug and Task_Id.
5.3 THE duplicate check SHALL scan every line of the Journal, not only the last line.

### Requirement 6: Input and failure handling

**User Story:** As the owner, I want a hook failure never to block a task, so that the build flow keeps moving.

#### Acceptance Criteria

6.1 IF the STDIN is not valid JSON, THEN THE script SHALL write no Journal_Line, SHALL print the error code E-HOOK-INPUT to stderr, and SHALL exit with code 0.
6.2 IF a write fails, THEN THE script SHALL print the error code E-STORAGE to stderr, SHALL exit with code 0, and SHALL NOT retry in a loop.
6.3 THE script SHALL log error codes, versions and counts only, never the Hook_Input text.
6.4 THE script SHALL make no network call, run no git command, run no test, and spawn no child process.

### Requirement 7: Privacy and safety

**User Story:** As a safety owner, I want the journal to hold no personal or victim data, so that the build record never leaks identifiers.

#### Acceptance Criteria

7.1 THE script SHALL write IDs and the fixed fields in Requirement 3 only.
7.2 THE script SHALL NOT write pasted text, phone numbers, UPI IDs, account numbers, card numbers, names, email addresses or secrets into the Journal.
7.3 IF a value in the Hook_Input matches one of these patterns, THEN THE script SHALL replace that value with "[redacted]" before the write: (a) a run of 9 or more digits, after removing spaces and hyphens; (b) any token that contains the "@" character.
7.4 THE script SHALL NOT read `.env` or any other secret file.

### Requirement 8: Probe version first

**User Story:** As the owner, I want to see the real STDIN field names before the final script is written, so that no field source is guessed.

#### Acceptance Criteria

8.1 THE Probe SHALL write the raw Hook_Input JSON to a temporary file outside the repository, using os.tmpdir().
8.2 THE Probe SHALL print the path of that temporary file to stdout and SHALL write no Journal_Line.
8.3 THE Probe SHALL create the temporary file with owner-only file permissions (mode 0600 on POSIX systems), and SHALL print a reminder that the owner must delete the file after reading it. On Windows, THE Probe SHALL print that file access is not restricted by this script, and that the owner must delete the file after reading it.
8.4 THE Probe SHALL print the name of every top-level field in the Hook_Input, so that the owner can confirm the real field names before the final script is written.

### Requirement 9: Unit-testable design

**User Story:** As the owner, I want the script logic tested apart from the file system, so that each rule can be checked on its own.

#### Acceptance Criteria

9.1 THE script SHALL keep parsing, line building and the duplicate check as pure functions that take the Hook_Input, the current date and the Journal text as arguments.
9.2 THE script SHALL keep file reads and appends in one thin I/O function, separate from the pure functions.
9.3 THE test suite SHALL cover each requirement ID with a test named "h10-task-journal-hook R<x.y>: <behaviour>".
9.4 THE test suite SHALL include one property test for the duplicate check (R5.1) and fixed example tests for the edge values: empty string, missing fields, very long slug, unicode and a "__proto__" key.
9.5 THE tests SHALL run without network and without git, and SHALL use a temporary Journal copy, never the real Journal.

Test hints for R7.3 and R9.4: one test named "h10-task-journal-hook R7.3: a run of 9 or more digits, with spaces or hyphens, is redacted" and one named "h10-task-journal-hook R7.3: a token containing @ is redacted". Both belong with the property test for R9.4.

### Requirement 10: Switch off and journal path

**User Story:** As the owner, I want to turn the journal hook off quickly, so that I can stop it without deleting code.

#### Acceptance Criteria

10.1 IF the H10_Hook entry is deleted, or its hook file sets "enabled": false, THEN THE H10_Hook SHALL run no script and write no Journal_Line.
10.2 WHERE the environment variable H10_JOURNAL is set to "off", THE script SHALL exit with code 0 and write no Journal_Line.
10.3 THE script SHALL report the off state in stdout so the owner can see the switch worked.
10.4 WHERE the environment variable H10_JOURNAL_PATH is set, THE script SHALL trim leading and trailing whitespace from its value, and WHEN the trimmed value is non-empty, THE script SHALL read and append Journal_Lines at that path instead of docs/kiro-journal.md. WHEN H10_JOURNAL_PATH is unset, empty or whitespace-only, THE script SHALL use docs/kiro-journal.md as the Journal path. THE script SHALL resolve a relative H10_JOURNAL_PATH from the project root. THE script SHALL keep the probe file location set by R8.1, whatever H10_JOURNAL_PATH holds.

## Switch off

To stop the journal hook at once, set `H10_JOURNAL=off` (R10.2), or disable the hook in the Kiro hook settings (R10.1). Either way, no Journal_Line is written.

## Not verified

The following items are not verified. Nothing in this spec claims them as true until the Probe (R8) and a real run confirm them. Each item below is not verified.

- Item 2: the STDIN field names for Spec_Slug, Task_Id, Agent_Name and Changed_Files.
- Item 3: whether Post Task Execution fires for a task status set by the agent, by a human, or by both.
- Item 4: whether the command runs with Node 24 under Windows PowerShell in the project root.
- Item 5: the Model field. The script can only copy a value that STDIN carries, so expect `not shown` until verified.
- Item 6: whether Kiro skips a hook file whose entry sets `"enabled": false` (R10.1).

## Open items

1. The wording of D133(b), "prompt hook on Haiku", is wrong for this design and must be corrected to a command hook on Post Task Execution. The correction is made by a Kiro records pass (a Kiro task that edits docs/DECISIONS.md under the records rules), not by the owner by hand. This spec does not change that file.
2. The STDIN fields for Spec_Slug, Task_Id, Agent_Name and Changed_Files are not verified. The Probe (R8) must confirm them.
3. Whether Post Task Execution fires for a task status set by the agent, a human, or both is not verified.
4. Whether the command runs with Node 24 under Windows PowerShell in the project root is not verified.
5. The script can only copy a Model_Value that STDIN carries. Expect `not shown` until verified.
6. Probe output may contain session text. The owner deletes the temporary file after reading it (R8.3).
7. The Credits value stays fixed at `pending` until the owner decides otherwise.
