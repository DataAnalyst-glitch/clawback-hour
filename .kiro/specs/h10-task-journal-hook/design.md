# Design: h10-task-journal-hook

## Overview

H10 appends one line to the Journal after each completed spec task. The default Journal path is `docs/kiro-journal.md`, which the optional environment variable H10_JOURNAL_PATH can override (R10.4). It is a command hook that runs a plain Node ESM script. It starts no agent turn, makes no model call, makes no network call and runs no git command (R1.4, R6.4).

The script has pure functions for parsing, redaction, line building and the duplicate check. A thin I/O layer reads stdin and the journal and appends one line. A probe version comes first, so the real STDIN field names are seen before the final script is written (R8).

Status: Design only. Nothing is built. The trigger name is verified in docs, not yet in the live IDE. Other unverified items are listed at the end.

## Architecture

Two layers. A pure core (section 2) takes every input as an argument. A thin I/O layer (section 3) reads and writes files, stdin and the clock. `main` wires them together. The step order is in section 4.

## 1. Files

| Path | Kind | Notes |
| --- | --- | --- |
| `scripts/hooks/h10-journal-line.mjs` | new script | Plain Node ESM, no dependencies. Same style as `scripts/hooks/block-env-writes.mjs`: header comment with hook id and decision id, pure exports, a CLI guarded by an `import.meta.url` check (`import.meta.url === pathToFileURL(process.argv[1]).href`, as in `scripts/hygiene.mjs`), fixed stderr text, `process.exitCode`. |
| `scripts/hooks/h10-journal-line.test.ts` | new test | Beside the source, same style as the other hook tests. |
| `.kiro/hooks/h10-task-journal.json` | new hook file | Shape below. Created only by the `createHook` tool or the owner's Kiro hook UI (section 8). |
| `docs/kiro-journal.md` | existing journal (default path) | Written by the script only, by append. Never edited by hand. H10_JOURNAL_PATH can override the path (R10.4). |

Hook file shape (placeholders in angle brackets, no secrets):

```
{
  "version": "v1",
  "hooks": [
    {
      "name": "<hook name>",
      "trigger": "PostTaskExec",
      "description": "<one sentence>",
      "action": {
        "type": "command",
        "command": "node scripts/hooks/h10-journal-line.mjs",
        "timeout": 10
      }
    }
  ]
}
```

The `PostTaskExec` trigger name is verified in Kiro's hook docs, not yet in the live IDE. The hook cannot block the task it follows, so the script always exits 0.

No `matcher` field is used (R1.1). The probe version adds ` --probe` to the end of the command (section 5).

## Components and Interfaces

### 2. Pure functions

None of these functions reads a file, the clock, the environment or stdin. Each takes every input as an argument.

`HookInput` is a placeholder type. Its field names (`specSlug`, `taskId`, `status`, `agentName`, `changedFiles`, `model`) are not verified. No Kiro doc lists the STDIN field names for PostTaskExec. The probe (R8) is the only source, and the names stay unverified until the probe confirms them (R8.4).

| Function | Signature | What it decides |
| --- | --- | --- |
| `parseHookInput` | `(stdinText: string) => { ok: true, input: HookInput } \| { ok: false, code: "E-HOOK-INPUT" }` | Parses the JSON. Fails on invalid JSON (R6.1). Does not check slug or task presence; that is done in `buildLine` and `planWrite` (R4.4). |
| `redactValue` | `(text: string) => string` | Replaces each match of pattern (a), a run of 9 or more digits after spaces and hyphens are removed, and pattern (b), any token containing `@`, with `[redacted]` (R7.3, R7.2). |
| `buildLine` | `(fields: LineFields, localDate: string) => { ok: true, line: string } \| { ok: false, missing: string[] }` | Builds the R3 line. Returns the missing names when Spec_Slug or Task_Id is absent (R4.4). Writes `unknown` or `not shown` for absent fields (R4.1 to R4.3). Redacts every free-text field (R7.3). Removes line breaks (R2.4). Passes Spec_Slug and Task_Id through `normaliseKey`. |
| `findDuplicate` | `(journalText: string, localDate: string, specSlug: string, taskId: string) => string \| null` | Passes Spec_Slug and Task_Id through `normaliseKey`, then scans every line for the prefix `- <date>, <slug> task <id> (`. The closing space and parenthesis stop task `2.1` from matching `2.10` (R5.1, R5.3). Returns the matching line or null. |
| `planWrite` | `(input: HookInput, journalText: string \| null, localDate: string) => { action: "append", line: string } \| { action: "skip", match: string \| null, reason?: string } \| { action: "fail", code: string, reason: string }` | Decides the outcome. Fails on missing slug or task (E-HOOK-INPUT) or on a null journal (E-STORAGE). Skips when the status is not `complete` (R2.1) or a duplicate exists (R5.1, R5.2). Otherwise appends. |
| `isSwitchedOff` | `(env: { H10_JOURNAL?: string }) => boolean` | True only when `H10_JOURNAL` is exactly `off` (R10.2). |
| `buildProbeReport` | `(input: unknown) => { fieldNames: string[], text: string }` | Lists top-level field names (R8.4) and the text to print to stdout (R8.2). Field values are never part of the text. |
| `normaliseKey` | `(value: string) => string` | Applies the R7.3 redaction patterns, removes line breaks, then trims. `buildLine` and `findDuplicate` both call it on Spec_Slug and Task_Id, so the written line and the duplicate key use the same rule (R5.1). A Spec_Slug with a run of 9 or more digits is redacted in both places, so it still de-duplicates. |
| `buildAppendText` | `(journalText: string \| null, line: string) => string` | Returns the exact text to append. Adds a leading newline when `journalText` is non-empty and does not end with a newline, so the new line never joins the last existing line (R2.2). Always ends the returned text with a single newline (R3.1). A null or empty `journalText` adds no leading newline. |

### 3. Thin I/O functions

| Function | Signature | What it does |
| --- | --- | --- |
| `readStdin` | `() => Promise<string>` | Reads all stdin as UTF-8 text. Returns an empty string for an unreadable chunk, so the caller fails closed, as `block-env-writes.mjs` does. |
| `readJournal` | `(path: string) => Promise<string \| null>` | Reads the journal. Returns null when the file does not exist (R2.3). The path arrives as an argument. `main` chooses it: the `H10_JOURNAL_PATH` value if set (trimmed; empty or whitespace-only means unset), else `docs/kiro-journal.md`. A relative path resolves from the project root (R10.4). |
| `appendJournalLine` | `(path: string, journalText: string \| null, line: string) => Promise<void>` | Calls `buildAppendText` on the journal text that `readJournal` returned and the line. Appends the result with flag `"a"` only (R2.2). Reads nothing else. Never truncates or rewrites. Not locked (see section 4). The path arrives as an argument, chosen by `main` as for `readJournal`: `H10_JOURNAL_PATH` trimmed, empty or whitespace-only means unset, a relative path resolves from the project root (R10.4). |
| `localCalendarDay` | `(now: Date) => string` | Formats the local calendar day as `YYYY-MM-DD` (R3.5). `main` is the only caller and the only place that creates the current time. |
| `writeProbeFile` | `(dirOfTmp: string, text: string) => Promise<string>` | Writes the probe file under the temp directory passed in, with mode `0o600` on POSIX (R8.3). Returns the path. Prints the Windows notice and the reminder to delete the file (R8.3). |
| `main` | `(argv: string[], env: NodeJS.ProcessEnv) => Promise<void>` | Wires the steps in section 4. Sets `process.exitCode` to 0 on every path (R6.1, R6.2). Chooses the Journal path: the `H10_JOURNAL_PATH` value when set (trimmed; empty or whitespace-only means unset), else `docs/kiro-journal.md`. A relative path resolves from the project root. It passes that path to `readJournal` and `appendJournalLine` (R10.4). `main` runs only when the script is the entry file, that is when `import.meta.url === pathToFileURL(process.argv[1]).href`, as in `scripts/hygiene.mjs`. Importing the module never reads stdin, so tests can import the pure functions. This is the closest fit to R9.1 and R9.2 (pure functions testable; I/O in one thin function). It has no requirement ID of its own. On an unexpected error, `main` prints one fixed line `H10-ERR <code>` to stderr, where `<code>` is a short fixed error code. It never prints a value, a path or any part of the Hook_Input, and it still exits 0, because the hook must not block Kiro. |

## Data Models

- `HookInput`: the parsed STDIN object. Placeholder fields listed in section 2. Field sources are not verified until the probe (R8) confirms them. Missing fields are `undefined`, never guessed (R4.5).
- `LineFields`: the values `buildLine` needs. Free-text fields are redacted before they are written (R7.3).
- `planWrite` result: a tagged union with `action` set to `append`, `skip` or `fail`. The caller acts only on that tag.
- Journal line: one line in the R3 format. No line breaks (R2.4).
- Duplicate key: Spec_Slug and Task_Id after `normaliseKey`. The same key is used in the written line and in `findDuplicate`, so a redacted slug still matches itself. `normaliseKey` has no requirement ID of its own. It applies the R7.3 redaction and serves the R5.1 match.

## 4. Data flow

1. Kiro fires the PostTaskExec trigger after a spec task finishes. Verified in docs, not yet in the live IDE. The trigger cannot block the task, so the script always exits 0.
2. Kiro runs `node scripts/hooks/h10-journal-line.mjs` from the project root (R1.2).
3. Kiro passes the session JSON on stdin (R1.3). The field names are not verified. The probe (R8) is the only source.
4. `main` calls `isSwitchedOff`. If the switch is on, it prints the off state to stdout, exits 0 and writes nothing (R10.2, R10.3).
5. `readStdin`, then `parseHookInput`. On failure, it prints E-HOOK-INPUT to stderr and exits 0 (R6.1).
6. `localCalendarDay` gives the local date (R3.5).
7. `readJournal`. A null result goes to `planWrite` as a missing journal (R2.3).
8. `planWrite` returns append, skip or fail.
9. `appendJournalLine` runs only for the append action. It writes the text from `buildAppendText` with flag `"a"` (R2.2, R3.1).
10. `main` prints one status line to stdout and exits 0 (see Output rule). No network, git command or child process is used (R6.4).

The append in step 9 is not locked. If two spec tasks finish at the same moment, their writes can race. This accepted race is listed in section 9 and in Not verified. The design does not handle it.

When `--probe` is in argv, steps 5 to 9 are replaced by `writeProbeFile` and `buildProbeReport` (section 5).

## 5. Probe and the final script

- The probe is switched on by `--probe` in the hook command. The probe command is `node scripts/hooks/h10-journal-line.mjs --probe`.
- The probe path calls `writeProbeFile` and `buildProbeReport`. It never reaches `appendJournalLine` (R8.2).
- The owner runs one real spec task. The owner reads the printed field names and the probe file, then deletes the probe file (R8.3, R8.4).
- No Kiro doc lists the STDIN field names for PostTaskExec. The probe (R8) is the only source.
- **Stop rule:** if the probe shows no completion field, the final script is not written and the owner is told (R2.1).
- **Probe removal:** once the owner approves the final script, the probe branch and the `--probe` argument are removed from the script and from the hook command. This is a separate spec step, not part of this build. Removal is not verified until a run proves it.
- Until the owner approves, the probe branch stays in the script, so the repo holds one script file at each step.

## Correctness Properties

A property is a statement that should hold for every valid input. Each property below has a "for all" statement, a requirement reference, and a reference check. The reference check is written from the spec, not copied from the implementation.

### Prework: which criteria are properties

The 42 acceptance criteria (R1.1 to R10.3) were classified as follows. Only the criteria that are universal over inputs are listed.

| Criterion | Classification | Where it is covered |
| --- | --- | --- |
| R2.4 | property | Property test in the test plan (candidate). Not written as P1 or P2 in this pass. |
| R4.5 | property | Property test in the test plan (candidate). Not written as P1 or P2 in this pass. |
| R5.1 | property | P1 |
| R5.3 | property | P1 (every line is scanned, so any position counts) |
| R7.2 | property | P2 for phone-like and account-like values. Pasted text is an example test. |
| R7.3 | property | P2 |

The other 36 criteria are examples, config checks or manual checks, as listed in the test plan.

### Property 1: Duplicate check (P1)

**Validates: Requirements 5.1, 5.3**

For any Journal text made of any number of lines, and for any date, Spec_Slug and Task_Id, `planWrite` returns a skip because of a duplicate exactly when some line of the Journal starts with `- <date>, <slug> task <id> (`. The position of that line does not matter.

Input conditions: the status is `complete`, and the Spec_Slug and Task_Id are present. A duplicate is then the only reason for a skip.

Reference: an independent check written in the test. Before it builds the expression, the check applies the same normalisation rule as `normaliseKey` to the Spec_Slug and Task_Id: redaction (R7.3 patterns), then line-break removal, then trim. It then builds a multi-line regular expression from the three values, with each value escaped for regex use, and tests the Journal text with it. The test does not call `normaliseKey`, `findDuplicate` or `planWrite` to get the expected answer.

Edge values:
- An empty Journal text, which must give no skip.
- A Spec_Slug containing a run of 9 or more digits. The key is redacted in both the written line and the duplicate key, so a second append with the same slug is skipped.
- A very long Spec_Slug.
- A Spec_Slug with unicode and emoji.
- A `__proto__` key used as a field name in the input object. It must be read as data, not as a prototype.
- Task id `2.1` in a Journal that holds only a `2.10` line. That request must not skip.

### Property 2: Redaction in built lines (P2)

**Validates: Requirements 7.3, 7.2**

For any Hook_Input whose free-text fields hold any strings, the Journal_Line returned by `buildLine` has no run of 9 or more digits, after spaces and hyphens are removed from that free-text value, and no token that contains `@`.

Reference: an independent check on the built line. The digit check runs on each free-text value as it appears in the line, not on the whole line. This keeps the date (8 digits once hyphens are removed) and the fixed fields from triggering it. The `@` check runs on every token of the line. The fixed fields contain no `@`.

Edge values:
- An empty string.
- Emoji.
- Very long strings.
- A field holding a deeply nested array of strings. The implementation may redact the strings or replace the field with `unknown`. The check holds either way.
- A `__proto__` key in the input object.

Both properties are tested with fast-check 4.10.2. Each test title follows the required pattern and is listed in the test plan under R5.1 and R7.3.

No seed is hard-coded. `numRuns` is not lowered. A fixed examples list keeps past counterexamples.

## Error Handling

### 6. Error codes

| Code | When raised | What the owner sees | Exit code | Log content |
| --- | --- | --- | --- | --- |
| E-HOOK-INPUT | Stdin is not valid JSON (R6.1). Spec_Slug or Task_Id is missing (R4.4). | Stderr: the code. For a missing field, the field name only. | 0 | The code and, for a missing field, the field name. Never the Hook_Input text or any part of it (R6.3). |
| E-STORAGE | Journal file is missing (R2.3). A write fails (R6.2). | Stderr: the code and a calm one-line reason. | 0 | Code only. No retry loop. |

These two codes are approved by the owner on 20 Nov 2026. See Resolved in section 9.

- A duplicate skip is not an error. It prints a status line with the matching date, slug and task (R5.2) and exits 0.
- An unexpected exception in the I/O layer is reported as E-STORAGE and exits 0 (R1.5). This mapping is a design choice, not verified.

### Output rule

What the script prints, and what the agent can see:

- On the final script, stdout holds at most one short status line, for example `H10: appended` or `H10: skipped, duplicate`. It holds no slug text beyond the fixed fields in R3.
- On the final script, the off state prints one line to stdout, for example `H10: off` (R10.3).
- The final script never prints the Hook_Input or any part of it. Stderr carries only the fixed error codes and, for E-HOOK-INPUT with a missing field, the field name only (R6.3).
- The probe is different. It prints the probe file path and the top-level field names (R8.2, R8.4). It never prints field values. The raw values stay in the temp file (R8.1). So the probe output reaches the agent context as names and a path only.
- Stated in Kiro's hooks docs (kiro.dev/docs/hooks/actions): stdout of a command that exits 0 is added to the agent context; not yet observed in this IDE.
- Whether stderr reaches the agent context: not verified.

## Testing Strategy

### 7. Test plan

Test file: `scripts/hooks/h10-journal-line.test.ts`. Titles follow `h10-task-journal-hook R<x.y>: <behaviour>` (R9.3). Tests use a temp copy of the journal, never `docs/kiro-journal.md` (R9.5). They use no network and no git.

Edge values for every property test: `-0`, `NaN`, `Infinity`, `-Infinity`, the empty string, objects with an empty key, a `__proto__` key, a `constructor` key, very long strings, unicode and emoji, empty arrays and deeply nested arrays. Copies use `structuredClone`, not a JSON round trip. No seed is hard-coded. The `numRuns` value is not lowered.

| Requirement ID | Test title | Level |
| --- | --- | --- |
| R1.1 | h10-task-journal-hook R1.1: the hook uses a command action on PostTaskExec | config check. The trigger name is verified in docs, not yet in the live IDE. |
| R1.2 | h10-task-journal-hook R1.2: the command runs the script by a path relative to the project root | config check |
| R1.3 | h10-task-journal-hook R1.3: the session JSON is read from stdin | unit |
| R1.4 | h10-task-journal-hook R1.4: the hook entry has no agent action, matcher or model call | config check |
| R1.5 | h10-task-journal-hook R1.5: an I/O failure writes no line and reports the failure on stderr | unit |
| R2.1 | h10-task-journal-hook R2.1: only a complete task with slug and task id appends a line | unit |
| R2.2 | h10-task-journal-hook R2.2: the journal is appended with flag a and existing lines are unchanged; h10-task-journal-hook R2.2: a journal with no final newline does not get its last line glued to the new line | unit |
| R2.3 | h10-task-journal-hook R2.3: a missing journal writes nothing and reports E-STORAGE | unit |
| R2.4 | h10-task-journal-hook R2.4: a built line never contains a line break | property (candidate, see Prework) |
| R3.1 | h10-task-journal-hook R3.1: each line starts with a dash, a space and the date; h10-task-journal-hook R3.1: the appended text always ends with a newline and starts a new line | unit |
| R3.2 | h10-task-journal-hook R3.2: slug, task id and agent name appear in the stated order | unit |
| R3.3 | h10-task-journal-hook R3.3: an empty file list is written as files: none | unit |
| R3.4 | h10-task-journal-hook R3.4: each line ends with the credits, task and model fields | unit |
| R3.5 | h10-task-journal-hook R3.5: the date comes from the passed local day, not from the clock | unit |
| R4.1 | h10-task-journal-hook R4.1: a missing agent name is written as unknown | unit |
| R4.2 | h10-task-journal-hook R4.2: a missing model value is written as not shown | unit |
| R4.3 | h10-task-journal-hook R4.3: a missing file field is written as files: unknown | unit |
| R4.4 | h10-task-journal-hook R4.4: a missing slug or task id writes no line and names the field | unit |
| R4.5 | h10-task-journal-hook R4.5: every written value is from the input or is an unknown value | property (candidate, see Prework) |
| R5.1 | h10-task-journal-hook R5.1: a matching line makes planWrite skip for any extra lines around it | property, see P1 |
| R5.2 | h10-task-journal-hook R5.2: a skip reports the matching date, slug and task id | unit |
| R5.3 | h10-task-journal-hook R5.3: a duplicate on any line, not only the last, is found | property, see P1 |
| R6.1 | h10-task-journal-hook R6.1: invalid JSON writes no line, prints E-HOOK-INPUT and exits 0 | unit |
| R6.2 | h10-task-journal-hook R6.2: a failed write prints E-STORAGE, exits 0 and tries once | unit |
| R6.3 | h10-task-journal-hook R6.3: stdout and stderr never contain the input text | unit |
| R6.4 | h10-task-journal-hook R6.4: the script imports only built-in modules and no network or child process | config check |
| R7.1 | h10-task-journal-hook R7.1: a line holds only the fixed fields from R3 | unit |
| R7.2 | h10-task-journal-hook R7.2: pasted text is not written; phone-like and account-like values are covered by P2 | example (pasted text); property, see P2 |
| R7.3 | h10-task-journal-hook R7.3: a run of 9 or more digits, with spaces or hyphens, is redacted; h10-task-journal-hook R7.3: a token containing @ is redacted | property, see P2 |
| R7.4 | h10-task-journal-hook R7.4: the script source never reads a .env or secret file | config check |
| R8.1 | h10-task-journal-hook R8.1: the probe writes under os.tmpdir() and never inside the repo | unit |
| R8.2 | h10-task-journal-hook R8.2: the probe prints the file path, writes no line and never calls appendJournalLine | unit |
| R8.3 | h10-task-journal-hook R8.3: the probe file has mode 0o600 on POSIX and the Windows notice is printed | unit (POSIX mode part: not verified on Windows) |
| R8.4 | h10-task-journal-hook R8.4: the probe lists every top-level field name and no value | unit |
| R9.1 | h10-task-journal-hook R9.1: the pure functions run with plain arguments and no I/O | unit |
| R9.2 | h10-task-journal-hook R9.2: only the thin I/O functions touch files, stdin, the clock or the environment | config check |
| R9.3 | h10-task-journal-hook R9.3: every test title follows the required pattern | config check |
| R9.4 | h10-task-journal-hook R9.4: edge values (empty string, missing fields, very long slug, unicode, __proto__ key) are handled; plus P1 and P2 | property and unit |
| R9.5 | h10-task-journal-hook R9.5: tests use a temp journal copy and make no network or git call | unit |
| R10.1 | h10-task-journal-hook R10.1: the hook can be disabled in the Kiro hook settings without deleting the file | manual |
| R10.2 | h10-task-journal-hook R10.2: H10_JOURNAL set to off exits 0 and writes no line | unit |
| R10.3 | h10-task-journal-hook R10.3: the off state is printed to stdout | unit |
| R10.4 | h10-task-journal-hook R10.4: H10_JOURNAL_PATH (trimmed; empty or whitespace-only means unset) overrides the journal path, a relative path resolves from the project root; unset uses docs/kiro-journal.md | unit |

### Dependencies

fast-check 4.10.2 and Vitest 5.1.0 are declared in the root `package.json` devDependencies. fast-check 4.10.2 is also declared in `apps/web/package.json`. The parent chat checked these declarations in the root package.json and apps/web/package.json on 20 Nov 2026. A passing test run is not verified until the owner's `npm run check` output shows it.

## 8. Who does what

| Actor | Does | Does not |
| --- | --- | --- |
| Owner | Runs one real spec task in Kiro. Reads the probe output and deletes the probe file (R8.3). Approves the final script. Runs `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check` and pastes the output. Checks the disable switch in the Kiro hook settings (R10.1). Says yes before the hook file is created. | Nothing is treated as passing until the owner's output shows it. |
| Test author (web-weaver) | Writes `h10-journal-line.test.ts` first, so the tests fail before the script exists. | Does not edit the script. |
| Builder (pumpkin-smith) | Writes `h10-journal-line.mjs` to make the tests pass, including the probe branch. | Does not edit the test file or `.kiro/**`. |
| Reviewers (night-watch, count-architect, grim-judge) | Read the script, tests and hook JSON in fresh contexts. | Their PASS means "as read" only. |
| Agent (this design) | Writes the script, the test file and the hook JSON text. | Runs nothing. Does not create or edit `.kiro/hooks` files. |

The agent cannot write `.kiro/hooks/h10-task-journal.json` by hand, because `.kiro/**` is denied by agent-team. The owner's yes is needed, then the file is created with `createHook` or in the Kiro hook UI. The exact `createHook` behaviour is not verified.

## 9. Open items

1. Resolved. See the Resolved list below.
2. Probe branch: the probe branch is removed once the owner approves the final script. The removal steps are in section 5. Removal is not verified until a run proves it.
3. Trigger name: "PostTaskExec" is verified in Kiro's IDE hooks docs. It fires after a spec task finishes and cannot block the task. Status: verified in docs, not yet in the live IDE.
4. Dev dependencies: verified as declared (see Dependencies in section 7). Not yet proven by a run.
5. Correctness properties: P1 and P2 are written in the Correctness Properties section. The prework classification is in the same section. The other property candidates (R2.4, R4.5) are not written in this pass.
6. D133(b) still says "prompt hook on Haiku". This is pending through a Kiro records pass. This document does not change `docs/DECISIONS.md`.
7. Model field: the script copies a model value only if STDIN carries one. Otherwise `not shown` (R4.2). Presence in STDIN is not verified.
8. Accepted risk: two spec tasks finishing at the same time (parallel task execution) could race on the append. This is accepted for a build record. The design does not handle it. Not verified in the live IDE.

### Resolved

- Error codes (item 1 in the earlier draft): E-STORAGE for a missing journal and E-HOOK-INPUT for a missing slug or task id. Approved by the owner on 20 Nov 2026. Recorded in section 6.

## Not verified

The following items are not verified. Nothing in this spec claims them as true until the probe (R8) and a real run confirm them.

- The STDIN field names for Spec_Slug, Task_Id, Agent_Name, Changed_Files, status and any date field. No Kiro doc lists the STDIN field names for PostTaskExec. The probe (R8) is the only source.
- Whether PostTaskExec fires for a task status set by the agent, by a human, or by both.
- The `PostTaskExec` trigger in the live Kiro IDE. Verified in docs only, not yet in the live IDE.
- Whether the command runs under Node 24 in Windows PowerShell from the project root.
- Whether the Model field is ever present in STDIN.
- The exact behaviour of `createHook`, and whether the owner's Kiro hook UI accepts the file as written.
- The POSIX file mode 0o600 on Windows (R8.3).
- That the probe branch is removed cleanly after approval (section 5).
- Whether stderr reaches the agent context.
- Whether the probe output and the final script's stdout reach the agent context as described in the Output rule.
- Whether a command launched by a hook can append to `docs/kiro-journal.md` in the hook environment. The hook environment may differ from the owner's terminal. See `docs/FRICTION_LOG.md`, entry F-017, which concerns Kiro IDE hooks: it says vitest "failed to load 15 suites of the `tooling` project in the IDE hook environment".
- Two spec tasks finishing at the same time could race on the append (accepted risk; the design does not handle it; see section 9, item 8).
- Whether a hook launched by Kiro inherits H10_JOURNAL_PATH from the owner's environment. Not verified.
