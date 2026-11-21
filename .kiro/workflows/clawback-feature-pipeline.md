Status: validated by scripts/kiro-config.test.ts in npm run check (structure and paths only; no run of the recipe yet). Converting to a Kiro Crew workflow is tracked in T-128.

# Workflow recipe: clawback-feature-pipeline

Written 16 Nov 2026 (T-128, extends T-054; D104, D103, D108, D109). This is a plain reading guide. Kiro does not load or run this file. Nothing here has been run. The first real run is planned for 18 Nov and is recorded only after it happens.

## Purpose

Run one task of one feature spec through five roles, each in a fresh context, so the agent that wrote a change never approves it (two-key rule, `.kiro/steering/agent-team.md`). Then draft the records.

Review timing (D112, owner approved 16 Nov 2026): the independent review steps (3 to 5) run once after the 22 Nov integration, not once per spec. The `safety-review` skill, the masking code and tests, and pack contact details keep their review before merge. CI and `npm run check` stay mandatory for every spec. Until the owner edits `.kiro/steering/factory-line.md` (T-158), read the per-spec review wording in that file with this paragraph in mind. The recipe adds no feature and no scope. It writes down the factory line (`.kiro/steering/factory-line.md`) in a form that can later become a Crew workflow.

## Inputs

| Input | Example | Notes |
| --- | --- | --- |
| `spec_slug` | `golden-hour-ritual` | A folder in `.kiro/specs/` |
| `task_id` | `2.1` | An ID from that spec's `tasks.md` |
| `date` | `2026-11-18` | `YYYY-MM-DD`, passed to every agent |
| `change_slug` | `golden-hour-ritual-2-1` | Used in file names below (proposed, not yet fixed by any steering file) |

Every agent starts by reading D100 to D109 and the latest entries in `docs/DECISIONS.md` (the planning list that held the calendar was removed at closeout), and ends its answer with the Gate check block (factory-line.md, D107).

## Roles in order

Step order note: the owner's list named pumpkin-smith first. The steps below put web-weaver first, because `testing.md`, `agent-team.md` and the pumpkin-smith prompt all say a failing test must exist before the builder starts. Swap steps 1 and 2 only if the owner says so.

### Step 1. web-weaver (test author)

- Reads: the spec's `requirements.md`, `design.md` and the task in `tasks.md`; steering; `docs/DECISIONS.md`.
- Writes: test files only (`*.test.ts`, `*.prop.test.ts`, `*.spec.ts`, `e2e/**`) and notes under `docs/evidence/`. Test names carry the requirement ID, for example `golden-hour-ritual R2.1`.
- Rules: failing tests first. Property tests include the edge values in factory-line.md section "Standing compliance gates", item 2. It may run only `npm test*`, `npm run test*`, `npx vitest*`, `git status` and `git diff*`.
- Hands over: the list of tests and the exact commands the owner can run.
- Evidence: `docs/evidence/<change_slug>-tests-<date>.md` (proposed name): date, command, result, commit hash or "uncommitted".

### Step 2. pumpkin-smith (implementer)

- Reads: the failing tests, the task, `design.md`, steering.
- Writes: the minimum source to pass the tests, only in `packages/`, `apps/`, `scripts/`, `mcp/`, `power/`, `demo/` (its agent file also lists netlify and integrations, which are not workspaces any more). It never touches a test file, `.kiro/**` or `.env`.
- Rules: `packages/core` stays free of I/O. It runs `npm run test` only (D108). Its agent file also allows `npm run check`; under D108(c) it does not use that allow, and T-152 asks the owner whether to remove it.
- Hands over: a short change note and the changed file list. It never approves its own change.
- Evidence: the source diff, plus a short note in `docs/kiro-journal.md` written by the owner or taken from ghost-scribe (step 6).

### Owner gate A (between steps 2 and 3)

The owner runs `npm run check` and pastes the output. Reviewers start only after this, or the review states plainly that no run exists. A passing review is "as read" only (factory-line.md, three proof layers).

### Step 3. night-watch (safety reviewer, independent)

- Reads: the change and what it touches, steering, `docs/DECISIONS.md`. It also uses the `safety-review` skill when the change touches packs, redaction, AI output, alert cards or share artifacts.
- Writes: nothing. It has no write, shell or web access. Its reply ends with a line that is exactly PASS or exactly FAIL and a "Reasons:" list.
- Must not have written the change. Fresh context.
- Evidence: its reply is saved word for word by the owner or the orchestrating session as `docs/evidence/reviews/<change_slug>-night-watch-<date>.md`. The first line of that file says it is a relayed copy (this was done on 16 Nov for country-packs, F-023).

### Step 4. count-architect (architecture reviewer, independent)

- Reads: the change, `design.md`, steering (`tech.md` and `structure.md` first), `docs/DECISIONS.md`.
- Writes: nothing. Same read-only limits and same PASS or FAIL ending.
- Runs in its own fresh context, not in the context of step 3. Steps 3 and 4 do not read each other's reply.
- For `packages/core` and the AI boundary, the owner picks a different model from the builder's model for steps 3 and 4.
- Evidence: relayed copy as `docs/evidence/reviews/<change_slug>-count-architect-<date>.md`.

### Step 5. grim-judge (verdict)

- Reads: both reports, from `docs/evidence/reviews/` or from text given to it, and enough of the change to check that the reports address it.
- Writes: only `docs/evidence/reviews/<date>-<change_slug>-verdict.md`.
- Rule: PASS only if both reports exist, came from night-watch and count-architect, and both end in PASS. A missing or unclear report is FAIL. It does not soften a FAIL.
- Evidence: the verdict file.

### Step 6. ghost-scribe (records)

- Reads: `git log`, `git status`, the docs and the verdict.
- Writes: only `docs/evidence/overnight/<date>-scribe.md`, with one heading each for `docs/kiro-journal.md`, `docs/FRICTION_LOG.md` and the credit log. It marks anything it cannot confirm as "unconfirmed". If the owner has not committed yet, the commit hash is "unconfirmed".
- It never edits the journal or any other doc. The owner pastes what is useful. Where ghost-scribe is not used, the implementing session writes the journal line, the friction line and the KIRO_USAGE row (factory-line.md, post-flight).

## Stop rules

1. The owner runs `npm run check`. No agent in this recipe runs it as proof.
2. Commit and push stay with the owner (D108(c)). No agent runs `git commit` or `git push`.
3. Reviewers (steps 3 and 4) read only. No write, shell or web.
4. Only grim-judge writes the verdict, and only under `docs/evidence/reviews/`.
5. Agents never write to `.kiro/**`, `.env` or `docs/evidence/permissions.yaml`.
6. Any step stops and asks the owner if the task is not the day's step, a decision or the D102 scope lock conflicts, a dependency is needed, or a steering file or agent file would change.
7. After step 6 the run STOPS. Nothing is called passing or verified until the owner has run the check and CI is green.
8. If grim-judge says FAIL, the run goes back to step 1 or 2 for the named problem. A shrunk property-test failure is pinned as a regression example test, never by weakening a test (no-spec-gaming.md).

## Evidence files

| Step | Path under `docs/evidence/` | Written by |
| --- | --- | --- |
| 1 | `<change_slug>-tests-<date>.md` | web-weaver |
| 3 | `reviews/<change_slug>-night-watch-<date>.md` (relayed copy) | owner or orchestrating session |
| 4 | `reviews/<change_slug>-count-architect-<date>.md` (relayed copy) | owner or orchestrating session |
| 5 | `reviews/<date>-<change_slug>-verdict.md` | grim-judge |
| 6 | `overnight/<date>-scribe.md` | ghost-scribe |

File names are proposed. New evidence files record date, command, result and commit hash. Existing evidence files are never edited (factory-line.md, item 5).

## Known gaps

- Not a Kiro Crew workflow. It has no step runner and no stop conditions. Only its structure is checked (`scripts/kiro-config.test.ts`).
- The reviewers cannot write files, so a person or the orchestrating session must save their replies.
- The hooks H1 to H7 and the agent permissions are as in `.kiro/`; this file does not change them.
- Custom agents run in the IDE or CLI, not in Kiro Web (D56).
