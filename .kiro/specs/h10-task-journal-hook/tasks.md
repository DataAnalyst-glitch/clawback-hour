Status: parked probe, disabled on 27 Nov 2026 (F-068). Kept as evidence of the experiment; not part of the release.

# Implementation Plan: h10-task-journal-hook

## Overview

H10 is a command hook on the PostTaskExec trigger. It runs `scripts/hooks/h10-journal-line.mjs` and appends one line to the Journal for each completed spec task. The default Journal path is `docs/kiro-journal.md`, which the optional environment variable H10_JOURNAL_PATH can override (R10.4).

The order is fixed by the design:

1. A probe version of the script records the real STDIN field names. It writes no journal line.
2. The owner runs one real task and reads the probe output.
3. Tests are written first, and they fail first.
4. The final script is built only if the probe showed a completion field.
5. The owner approves the script, the probe branch is removed, and the final hook form is set.

Agents cannot write `.kiro/**` by hand. The hook file is created with the `createHook` tool or in the Kiro hook UI, and only after the owner says yes. Nothing in this plan is passing until the owner pastes real output.

## Tasks

- [x] 1. (ticked 2 Dec 2026: 1.1 to 1.3 are ticked; the probe hook file exists and is disabled, per the header) Probe version of the script (R8, R1)
  - Build the probe first, so the real STDIN field names are seen before the final script is written.
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 1.1, 1.2, 1.3, 1.4_

  - [x] 1.1 Write probe tests (web-weaver)
    - Agent: web-weaver
    - Write the tests first in `scripts/hooks/h10-journal-line.test.ts`. They must fail before the probe branch exists.
    - Test titles:
      - `h10-task-journal-hook R8.1: the probe writes under os.tmpdir() and never inside the repo`
      - `h10-task-journal-hook R8.2: the probe prints the file path, writes no line and never calls appendJournalLine`
      - `h10-task-journal-hook R8.3: the probe file has mode 0o600 on POSIX and the Windows notice is printed` (the POSIX mode part is not verified on Windows)
      - `h10-task-journal-hook R8.4: the probe lists every top-level field name and no value`
      - `h10-task-journal-hook R1.2: the command runs the script by a path relative to the project root` (config check)
    - Use a temp copy of the journal, never the real `docs/kiro-journal.md`. No network, no git.
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 1.2_

  - [x] 1.2 Build the probe branch (pumpkin-smith)
    - Agent: pumpkin-smith
    - Write the minimum code that makes 1.1 pass, and do not edit the test file.
    - `writeProbeFile`: writes the raw Hook_Input to a file under `os.tmpdir()`, mode `0o600` on POSIX. On Windows, prints that file access is not restricted by this script and that the owner must delete the file after reading it.
    - `buildProbeReport`: lists top-level field names only. Field values never appear in the text.
    - Probe path, switched on by `--probe` in argv: calls `writeProbeFile` and `buildProbeReport`, and never calls `appendJournalLine`.
    - Entry-file guard: `main` runs only when the script is the entry file, that is when `import.meta.url === pathToFileURL(process.argv[1]).href`, as in `scripts/hygiene.mjs`. Importing the module never reads stdin. The guard is part of the probe build, so the tests of task 1.1 can import the module.
    - The implementation honours `H10_JOURNAL_PATH` for the journal path (R10.4): the value is trimmed, empty or whitespace-only means unset, and a relative path resolves from the project root. The probe writes no journal line, so this takes effect in the final script (task 4.2).
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 10.4_

  - [x] 1.3 Create the probe-form hook file (Owner yes required)
    - Agent: Owner
    - Only after the owner says yes, create `.kiro/hooks/h10-task-journal.json` with the `createHook` tool or in the Kiro hook UI.
    - Name: "H10 Journal line on task completion (probe)". Trigger: PostTaskExec. Command: `node scripts/hooks/h10-journal-line.mjs --probe`. Timeout: 10.
    - Agents do not write this file by hand, because `.kiro/**` is denied.
    - Not verified: the `createHook` behaviour, and whether the Kiro hook UI accepts the file as written.
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ] 2. Deferred after the hackathon: the probe was parked on 27 Nov 2026 (F-068) because spec tasks run in subagents. Owner runs one real task and reads the probe output (R8, R2)
  - _Requirements: 8.3, 8.4, 2.1_

  - [ ] 2.1 Deferred after the hackathon: parked (F-068). Owner reads the probe output (Owner)
    - Agent: Owner
    - Run one real spec task in Kiro with the probe-form hook on.
    - Read the printed top-level field names and the probe file path.
    - Read the probe file, then delete it. Windows does not restrict access to it, so the owner must delete it.
    - Tell the agent which field shows that the task finished (the completion field), and which fields hold the slug, task id, agent name, changed files and model.
    - Not verified: whether the trigger fires for a status set by the agent, by a human, or by both.
    - Stop rule: if no completion field is shown, do not run task 4 or later. Tell the owner, and do not write the final script.
    - _Requirements: 8.3, 8.4, 2.1_

- [ ] 3. Deferred after the hackathon: parked (F-068); the stop rule of task 2.1 applies. Write the tests for the pure functions and the I/O layer (web-weaver)
  - All tests in this task are written before task 4. They fail until task 4 is built.
  - Test file: `scripts/hooks/h10-journal-line.test.ts`. Titles use the pattern `h10-task-journal-hook R<x.y>: <behaviour>`.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.3, 7.4, 9.1, 9.2, 9.3, 9.5, 10.2, 10.3, 1.5_

  - [ ] 3.1 Deferred after the hackathon: parked (F-068). parseHookInput tests (web-weaver)
    - Agent: web-weaver
    - `h10-task-journal-hook R6.1: invalid JSON gives E-HOOK-INPUT`
    - `h10-task-journal-hook R6.3: the error result never contains the input text`
    - _Requirements: 6.1, 6.3_

  - [ ] 3.2 Deferred after the hackathon: parked (F-068). redactValue tests (web-weaver)
    - Agent: web-weaver
    - `h10-task-journal-hook R7.3: a run of 9 or more digits, with spaces or hyphens, is redacted`
    - `h10-task-journal-hook R7.3: a token containing @ is redacted`
    - `h10-task-journal-hook R7.2: pasted text is not written`
    - _Requirements: 7.2, 7.3_

  - [ ] 3.3 Deferred after the hackathon: parked (F-068). normaliseKey tests (web-weaver)
    - Agent: web-weaver
    - `h10-task-journal-hook R5.1: a slug with a 9-digit run is redacted the same way in the key`
    - `h10-task-journal-hook R5.1: line breaks are removed from the key`
    - `h10-task-journal-hook R4.5: the key is trimmed`
    - _Requirements: 5.1, 4.5_

  - [ ] 3.4 Deferred after the hackathon: parked (F-068). buildAppendText tests (web-weaver)
    - Agent: web-weaver
    - `h10-task-journal-hook R2.2: a journal with no final newline does not get its last line glued to the new line`
    - `h10-task-journal-hook R2.2: an empty or null journal adds no leading newline`
    - `h10-task-journal-hook R3.1: the appended text always ends with one newline`
    - _Requirements: 2.2, 3.1_

  - [ ] 3.5 Deferred after the hackathon: parked (F-068). buildLine tests (web-weaver)
    - Agent: web-weaver
    - `h10-task-journal-hook R3.1: each line starts with a dash, a space and the date`
    - `h10-task-journal-hook R3.2: slug, task id and agent name appear in the stated order`
    - `h10-task-journal-hook R3.3: an empty file list is written as files: none`
    - `h10-task-journal-hook R3.4: each line ends with the credits, task and model fields`
    - `h10-task-journal-hook R3.5: the date comes from the passed local day, not from the clock`
    - `h10-task-journal-hook R4.1: a missing agent name is written as unknown`
    - `h10-task-journal-hook R4.2: a missing model value is written as not shown`
    - `h10-task-journal-hook R4.3: a missing file field is written as files: unknown`
    - `h10-task-journal-hook R4.4: a missing slug or task id writes no line and names the field`
    - `h10-task-journal-hook R2.4: a built line never contains a line break`
    - `h10-task-journal-hook R7.1: a line holds only the fixed fields from R3`
    - _Requirements: 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 7.1_

  - [ ] 3.6 Deferred after the hackathon: parked (F-068). findDuplicate tests (web-weaver)
    - Agent: web-weaver
    - `h10-task-journal-hook R5.3: a duplicate on any line, not only the last, is found`
    - `h10-task-journal-hook R5.1: task 2.1 does not match a 2.10 line`
    - _Requirements: 5.1, 5.3_

  - [ ] 3.7 Deferred after the hackathon: parked (F-068). planWrite tests (web-weaver)
    - Agent: web-weaver
    - `h10-task-journal-hook R2.1: only a complete task with slug and task id appends a line`
    - `h10-task-journal-hook R4.4: a missing slug or task id writes no line and names the field`
    - `h10-task-journal-hook R5.1: a matching line makes planWrite skip`
    - `h10-task-journal-hook R5.2: a skip reports the matching date, slug and task id`
    - _Requirements: 2.1, 4.4, 5.1, 5.2_

  - [ ] 3.8 Deferred after the hackathon: parked (F-068). isSwitchedOff tests (web-weaver)
    - Agent: web-weaver
    - `h10-task-journal-hook R10.2: H10_JOURNAL set to off exits 0 and writes no line`
    - `h10-task-journal-hook R10.3: the off state is printed to stdout`
    - _Requirements: 10.2, 10.3_

  - [ ] 3.9 Deferred after the hackathon: parked (F-068). Property tests P1 and P2 (web-weaver)
    - Agent: web-weaver
    - Use fast-check 4.10.2, as in design.md "Correctness Properties".
    - P1 (duplicate check): `h10-task-journal-hook R5.1: a matching line makes planWrite skip for any extra lines around it` and `h10-task-journal-hook R5.3: a duplicate on any line is found`. The reference check builds its own regular expression. It does not call `findDuplicate` or `planWrite`.
    - P2 (redaction): `h10-task-journal-hook R7.3: built lines have no 9-digit run and no @ token in free-text fields`, and `h10-task-journal-hook R7.2: phone-like and account-like values are not written`.
    - Edge values: `-0`, `NaN`, `Infinity`, `-Infinity`, empty string, empty key, `__proto__`, `constructor`, very long strings, unicode and emoji, empty and deeply nested arrays. Use `structuredClone`, not a JSON round trip.
    - No hard-coded seed. Do not lower `numRuns`. Keep a fixed examples list for past counterexamples.
    - _Requirements: 5.1, 5.3, 7.2, 7.3_

  - [ ] 3.10 Deferred after the hackathon: parked (F-068). I/O and config tests (web-weaver)
    - Agent: web-weaver
    - Use a temp copy of the journal, never the real journal. No network, no git.
    - `h10-task-journal-hook R2.3: a missing journal writes nothing and reports E-STORAGE`
    - `h10-task-journal-hook R2.2: the journal is appended with flag a and existing lines are unchanged`
    - `h10-task-journal-hook R1.5: an I/O failure writes no line and reports the failure on stderr`
    - `h10-task-journal-hook R6.2: a failed write prints E-STORAGE, exits 0 and tries once`
    - `h10-task-journal-hook R6.4: the script imports only built-in modules and makes no network or child process call` (config check)
    - `h10-task-journal-hook R7.4: the script source never reads a .env or secret file` (config check)
    - `h10-task-journal-hook R9.1: the pure functions run with plain arguments and no I/O`
    - `h10-task-journal-hook R9.2: only the thin I/O functions touch files, stdin, the clock or the environment` (config check)
    - `h10-task-journal-hook R9.3: every test title follows the required pattern` (config check)
    - `h10-task-journal-hook R9.5: tests use a temp journal copy and make no network or git call`
    - `h10-task-journal-hook R10.4: H10_JOURNAL_PATH overrides the journal path; unset uses docs/kiro-journal.md`
      - The value is trimmed; empty or whitespace-only means unset. This test covers a whitespace-only value and a value with surrounding spaces.
      - A relative path resolves from the project root. This test covers a relative value.
    - _Requirements: 2.2, 2.3, 6.2, 6.4, 7.4, 9.1, 9.2, 9.3, 9.5, 10.4, 1.5_

  - [ ] 3.11 Deferred after the hackathon: parked (F-068). Output and exit tests (web-weaver)
    - Agent: web-weaver
    - `h10-task-journal-hook R6.1: invalid JSON writes no line, prints E-HOOK-INPUT and exits 0`
    - `h10-task-journal-hook R6.2: every path exits 0`
    - `h10-task-journal-hook R6.3: stdout and stderr never contain the input text`
    - `h10-task-journal-hook R10.3: the off state is printed to stdout`
    - `h10-task-journal-hook R1.5: an I/O failure is reported as E-STORAGE and exits 0`
    - _Requirements: 6.1, 6.2, 6.3, 10.3, 1.5_

- [ ] 4. Deferred after the hackathon: parked (F-068); no completion field was ever read from the probe. Build the final script (pumpkin-smith)
  - Build only after task 3 tests exist and fail. Make the minimum code to pass them. Do not edit any test file.
  - The script keeps the probe branch until task 6.
  - Stop rule: do not write this task if task 2.1 showed no completion field. Tell the owner instead.
  - Final output rule: stdout holds at most one short status line. The script never prints the Hook_Input or any part of it.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 6.4, 7.1, 7.2, 7.3, 7.4, 9.1, 9.2, 10.2, 10.3, 1.3, 1.5_

  - [ ] 4.1 Deferred after the hackathon: parked (F-068). Pure functions (pumpkin-smith)
    - Agent: pumpkin-smith
    - Build `parseHookInput`, `redactValue`, `normaliseKey`, `buildLine`, `findDuplicate`, `planWrite`, `buildAppendText`, `buildProbeReport` (already in 1.2).
    - Stop rule: as in task 4.
    - _Requirements: 2.1, 2.2, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.3, 6.1, 6.3, 7.1, 7.2, 7.3, 9.1_

  - [ ] 4.2 Deferred after the hackathon: parked (F-068). Thin I/O and main (pumpkin-smith)
    - Agent: pumpkin-smith
    - Build `readStdin`, `readJournal`, `appendJournalLine` (flag `"a"` only), `localCalendarDay`, `main`.
    - Set `process.exitCode` to 0 on every path. A failed write is reported as E-STORAGE, with no retry loop.
    - On an unexpected error, `main` prints one fixed line `H10-ERR <code>` to stderr, never a value or a path, and still exits 0 (the hook must not block Kiro). The entry-file guard from task 1.2 uses the same line instead of an empty catch.
    - The final `main` and `appendJournalLine` use the Journal path chosen as in R10.4: `H10_JOURNAL_PATH` trimmed, non-empty means that path, else `docs/kiro-journal.md`. Empty or whitespace-only means unset. A relative path resolves from the project root.
    - Stop rule: as in task 4.
    - _Requirements: 1.3, 1.5, 2.2, 2.3, 6.2, 6.4, 7.4, 9.2, 10.4_

  - [ ] 4.3 Deferred after the hackathon: parked (F-068). Off switch and output rule (pumpkin-smith)
    - Agent: pumpkin-smith
    - Build `isSwitchedOff`: true only when `H10_JOURNAL` is exactly `off`. Print `H10: off` to stdout and write nothing.
    - Build the status line output and check that stderr carries only fixed codes.
    - Stop rule: as in task 4.
    - _Requirements: 6.3, 10.2, 10.3, 1.5_

- [ ] 5. Deferred after the hackathon: parked (F-068). Owner runs the repo check (Owner)
  - [ ] 5.1 Deferred after the hackathon: parked (F-068). Run the full gate (Owner)
    - Agent: Owner
    - Run `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check` in a normal terminal, and paste the output into the session.
    - Nothing is passing until the pasted output shows it. The check output is the proof.
    - Not verified: that the tests pass under the check run.
    - _Requirements: 9.5_

- [ ] 6. Deferred after the hackathon: parked (F-068). Owner approves the final script, and the probe branch is removed (Owner, pumpkin-smith)
  - _Requirements: 8.2, 9.1_

  - [ ] 6.1 Deferred after the hackathon: parked (F-068); the probe is kept as evidence of the experiment. Remove the probe-only code and its tests (pumpkin-smith)
    - Agent: web-weaver removes the four probe tests first. pumpkin-smith then removes the probe code, after the owner's yes. Reviewers check both afterwards (two-key rule).
    - web-weaver writes this file. Before removing anything, save the probe's top-level field NAMES to docs/evidence/h10-probe-fields.md. Use the names printed by the owner's real probe run (task 2.1). Write names only, never field values, never the probe file contents, never the probe file path. Record in the file: the date of the owner's run, the command used (the probe-form hook command), the result (the list of names), and the commit hash, which the owner adds because agents do not run git. If the owner has not pasted the names, do not create the file and do not start this task (the same stop rule as task 2.1 applies). Existing evidence files are never edited; this file is new.
    - web-weaver removes these four tests from `scripts/hooks/h10-journal-line.test.ts` first, before any code is removed:
      - `h10-task-journal-hook R8.1: the probe writes under os.tmpdir() and never inside the repo`
      - `h10-task-journal-hook R8.2: the probe prints the file path, writes no line and never calls appendJournalLine`
      - `h10-task-journal-hook R8.3: the probe file has mode 0o600 on POSIX and the Windows notice is printed`
      - `h10-task-journal-hook R8.4: the probe lists every top-level field name and no value`
    - (pumpkin-smith) Remove the probe branch in `main`: the code path taken when `--probe` is in argv.
    - Remove the `--probe` argument from the script.
    - Remove `writeProbeFile` (thin I/O). It exists only for the probe.
    - Remove `buildProbeReport` (pure). It exists only for the probe. design.md section 2 gives its purpose as listing top-level field names (R8.4) and the probe text (R8.2), and design.md section 5 says the probe branch is removed after approval.
    - After the removal, mark R8 in the evidence file as 'verified by the probe run, code removed', and link the file in the status line. This status is written only after the owner's real probe run has produced the names. The R8 status line does not claim the removal is clean: that stays not verified until task 6.2 proves it. Link: docs/evidence/h10-probe-fields.md.
    - Keep, and do not remove or weaken: parseHookInput, redactValue, normaliseKey, buildLine, findDuplicate, planWrite, buildAppendText and isSwitchedOff; readStdin, readJournal, appendJournalLine, localCalendarDay and main (without the probe branch); every test for those functions, including tasks 3.1 to 3.11; and the R1.2 config test from task 1.1, because the final hook still uses that command path.
    - Do not delete any other test. If a test covers both kept and removed code, keep it and rewrite its assertion only with the owner's yes, and name it here. No such test is named in this task. web-weaver checks the test file before removing anything and stops to ask the owner if it finds a test that covers both kept and removed code.
    - Requirement IDs R8.1 to R8.4 have no surviving test after this task. The requirement text stays as it is in requirements.md. See Notes, open item 8.
    - Stop rule: do not start this task until the owner has approved the final script after task 5.1. If task 2.1 showed no completion field, do not start it.
    - Not verified: that the removal is clean, and that the remaining tests still pass. Task 6.2 gives the proof, after the removal.
    - _Requirements: 8.4, 9.1, 9.2, 1.3_

  - [ ] 6.2 Deferred after the hackathon: parked (F-068). Owner runs the full check after the probe removal (Owner)
    - Agent: Owner
    - Run `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check` in a normal terminal after task 6.1, and paste the output into the session.
    - This run is the proof that the probe removal is clean. Nothing is passing until the pasted output shows it.
    - Stop rule: if the run fails, task 7 does not start. Fix the cause with the owner before retrying.
    - Not verified: that the tests pass after the removal, until the pasted output shows it.
    - _Requirements: 9.5_

- [ ] 7. Deferred after the hackathon: parked (F-068). Set the final hook file (Owner yes required)
    - Depends on task 6.2. Do not start until the owner has pasted a passing check output after the probe removal.
  - [ ] 7.1 Deferred after the hackathon: parked (F-068). Replace the probe-form hook with the final form (Owner)
    - Agent: Owner, after the owner's yes
    - Replace `.kiro/hooks/h10-task-journal.json` with the final form, created with `createHook` or in the Kiro hook UI.
    - Command: `node scripts/hooks/h10-journal-line.mjs`. No `--probe`.
    - Trigger: PostTaskExec. Timeout: 10. No matcher, no agent action.
    - Not verified: the `createHook` behaviour, and whether the hook UI accepts the file.
    - Stop rule: as in task 6.1.
    - _Requirements: 1.1, 1.2, 1.3, 10.1_

- [ ] 8. Deferred after the hackathon: parked (F-068). Owner manual checks (Owner)
  - [ ] 8.1 Deferred after the hackathon: parked (F-068). Disable and re-enable the hook (Owner)
    - Agent: Owner
    - In the Kiro hook settings, disable the hook, then enable it. Do not delete the file.
    - Not verified: that the Kiro hook settings offer this switch.
    - _Requirements: 10.1_

  - [ ] 8.2 Deferred after the hackathon: parked (F-068). Check the off switch on a copy of the journal (Owner)
    - Agent: Owner
    - Set `H10_JOURNAL=off`, then run one task on a copy of the journal, never the real journal.
    - Set `H10_JOURNAL_PATH` to the path of a temp copy of the journal (R10.4), so the check never touches `docs/kiro-journal.md`. The value is trimmed, and a relative path resolves from the project root.
    - Confirm that no line is written and that `H10: off` is printed.
    - _Requirements: 10.2, 10.4_

- [ ] 9. Deferred after the hackathon: parked (F-068). Confirm the design after the probe (Spec agent, owner yes required)
  - [ ] 9.1 Deferred after the hackathon: parked (F-068). Confirm or correct the Output rule in design.md (Spec agent)
    - Agent: Spec agent. Edit `design.md` only, and only after the owner's yes.
    - Check the Output rule sentence on what reaches the agent context, using the probe output from task 2.1.
    - Move "whether stdout reaches the agent context" out of Not verified only if the probe showed it.
    - _Requirements: 6.3, 8.2, 8.4_

## Notes

### Open items

1. Task order: confirmed by the owner on 20 Nov 2026. The probe-form hook (task 1.3) comes before the owner's real-task run (task 2.1). The probe only works once the hook runs.
2. Probe tests: under the owner's decision of 20 Nov 2026, tests that cover only removed probe code are removed together with that code (task 6.1). Tests of functions that stay are kept. The four probe tests for R8.1 to R8.4 are removed with the probe code. Removal of any test that covers both kept and removed code needs the owner's yes first.
3. The `createHook` tool behaviour is not verified.
4. The PostTaskExec trigger is verified in Kiro's docs, not yet in the live IDE.
5. The Model field in STDIN is not verified. Until the probe shows it, the script writes `not shown`. The journal line tail for task records uses "Model: Auto (underlying model not shown)" unless the IDE shows a model name. Never write a guessed name.
6. D133(b) in `docs/DECISIONS.md` still says "prompt hook on Haiku". It needs a Kiro records pass. This plan does not change that file.
7. Two spec tasks finishing at the same moment could race on the journal append. This is an accepted risk, and the design does not handle it.
8. buildProbeReport is removed with the probe under this plan. If the owner wants to keep it, for example to show the field names in a later check, the owner must say so before task 6.1 starts, and its tests (R8.4) are kept with it. Requirement IDs R8.1 to R8.4 have no tests after task 6.1 unless the owner keeps them.
9. The probe field names are saved to docs/evidence/h10-probe-fields.md before removal (task 6.1). The file holds names only, no values and no file path. The R8 status says 'verified by the probe run, code removed' only after the owner's run produced the names. Until then R8 is not verified.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3"] },
    { "id": 3, "tasks": ["2.1"] },
    { "id": 4, "tasks": ["3.1"] },
    { "id": 5, "tasks": ["3.2"] },
    { "id": 6, "tasks": ["3.3"] },
    { "id": 7, "tasks": ["3.4"] },
    { "id": 8, "tasks": ["3.5"] },
    { "id": 9, "tasks": ["3.6"] },
    { "id": 10, "tasks": ["3.7"] },
    { "id": 11, "tasks": ["3.8"] },
    { "id": 12, "tasks": ["3.9"] },
    { "id": 13, "tasks": ["3.10"] },
    { "id": 14, "tasks": ["3.11"] },
    { "id": 15, "tasks": ["4.1"] },
    { "id": 16, "tasks": ["4.2"] },
    { "id": 17, "tasks": ["4.3"] },
    { "id": 18, "tasks": ["5.1"] },
    { "id": 19, "tasks": ["6.1"] },
    { "id": 20, "tasks": ["6.2"] },
    { "id": 21, "tasks": ["7.1"] },
    { "id": 22, "tasks": ["8.1"] },
    { "id": 23, "tasks": ["8.2"] },
    { "id": 24, "tasks": ["9.1"] }
  ]
}
```

## Not verified

- The `createHook` tool behaviour, and whether the Kiro hook UI accepts the hook file as written (tasks 1.3, 7.1).
- The PostTaskExec trigger in the live Kiro IDE. Verified in docs only (tasks 1.3, 2.1).
- Whether the trigger fires for a status set by the agent, by a human, or by both (task 2.1).
- The STDIN field names for slug, task id, agent name, changed files, status and any date field (task 2.1).
- Whether the Model field is ever present in STDIN (tasks 2.1, 4.1).
- Whether the command runs under Node 24 in Windows PowerShell from the project root (task 5.1).
- The POSIX file mode 0o600 on Windows (task 1.1).
- That the probe branch is removed cleanly (tasks 6.1, 6.2).
- Whether the disable switch exists in the Kiro hook settings (task 8.1).
- Whether stdout and stderr reach the agent context (task 9.1).
- That the tests pass under the owner's check run (tasks 5.1, 6.2).
- Two spec tasks finishing at the same time could race on the append (accepted risk).
