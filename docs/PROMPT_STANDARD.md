# Prompt standard v2

Owner approved 16 Nov 2026 (D110). Process only. It adds no feature and no scope (D102 stays).
Recorded by ghost-scribe from the owner's statement. Nothing here was run by Kiro.

## (a) Shape of every Kiro prompt

- Every Kiro prompt is written in English.
- It is labelled "Kiro chat".
- It has these sections, in this order: Role, Context, Task, Rules, Output.

## (b) Before every prompt

The author checks, before writing the prompt:
1. `docs/TODO.md` (calendar, master plan, open T-IDs).
2. `docs/DECISIONS.md` (D1 to D111).
3. This file.

## (c) One prompt at a time

- One prompt at a time.
- The next prompt goes out only after the owner pastes the result of the last one.

## (d) What every prompt contains

- The files to read first, named one by one.
- Which tools may be used: edit tools only, unless the prompt states otherwise.
- A ban on git, commits and pushes by agents.
- A ban on a shell batch replace (F-024). Files are changed with the edit tools.
- A rule never to weaken an assertion and never to lower `numRuns`.
- The 8-line Gate check block at the end of the answer (`.kiro/steering/factory-line.md`, D107).
- The closing line: "STOP: owner runs npm run check".

## (e) Agents do not run tests

- Agents do not run `npm run test`, `npm test`, `npx vitest` or `npm run check` (D108 amendment, 16 Nov 2026).
- The owner runs `npm run test` and `npm run check` and pastes the output.
- Reason: the sandbox blocked the agent's run (F-026).

## (f) The owner's commit command

- One line, in the cmd window, joined with `&&`. In cmd `&&` works and `;` does not. In PowerShell it is the opposite.
- The first line of the commit message is at most 72 characters.
- For `test`, `feat`, `fix` and `refactor`, the message ends with `(spec <slug>, task <id>)`. The `<id>` is the task number from that spec's `tasks.md` (for example 7.3). It is never a TODO id such as T-136.
- For `docs` commits the form is `docs(<scope>): <subject>`.
- The PR title is set before the first push, because the title check reads the title at the time of the event.
- Source: CI lessons from PR 39, as stated by the owner (F-028).

Template with placeholders only:

    git add <file> <file> && git commit -m "<type>(<scope>): <subject> (spec <slug>, task <id>)" && git push

## (g) What a claim may say

- A claim is "as read" only for what an agent read in a file.
- A claim is "as run" only for what the owner ran and pasted.
- Nothing is called passing, verified or proven without a pasted run or a CI result.
- Never claim a screenshot or a run that was not seen.

## (h) Hackathon guard

- New ideas go to `docs/AFTER_HACKATHON.md` (D102). They do not enter the plan.
- The Gate check block names the Kiroween requirement and judging criterion that the step helps.
- The Gate check block also names the Hybrid AI track link (a T-ID, or "none").

## (i) Pass-by-reading checklist (permanent, D117)

Agents cannot run the gates (D108). Read every change against this list before handing it over.

- `tsc` strict, including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- No TS2556 spreads (a spread into a call needs a tuple type).
- No casts from an interface to `Record`.
- ESLint `strict-type-checked` rules, including `no-unnecessary-condition`, `no-unnecessary-type-assertion`, `no-unnecessary-type-conversion`, `no-useless-escape`, `no-dynamic-delete`, `no-misused-spread` and `restrict-template-expressions`.
- Prettier width 100.
- Hygiene `GATE-TITLE`: a test title starts with `<spec-slug> R<x.y>:`. Hygiene `GATE-WORDS`: no planning wording about other entries or reviews.
- A new React package needs `@types/react` and the node types.
- axe: colour contrast and label-in-name.
- A test with a 100,000-character input gets a 60_000 ms timeout.
- Targeted sandbox runs miss repo-wide guard tests. Whenever a screen, locale or `app.css` file changes, the targeted run also includes `apps/web/src/i18n/catalogs.test.ts` and `apps/web/src/ritual/screens-hygiene.test.ts`. They scan every `.tsx` file in `apps/web/src/ritual/`, test files included.

Commit subject lines are counted by a tool before they are given, at most 72 characters.
