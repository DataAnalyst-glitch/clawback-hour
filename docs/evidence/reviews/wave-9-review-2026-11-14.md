# Wave 9 review, 2026-11-14

Scope: foundation tasks 5.5 (`reduceCase`, `applyAction`) and 8.1 (CI workflow and badge). Wave 10 was skipped (5 + 2 = 7 tasks, more than 6).
Reviewers: night-watch (safety), count-architect (architecture). Verdict by grim-judge.

## Disclosures

- **Nothing was run.** No vitest, eslint, prettier or tsc (the sandbox cannot). Every status below comes from reading files only.
- The two reviewer reports were returned inline (reviewers have no shell or file write). The lead relayed them to me. They are **not stored as files**, and I did not see the original text.
- `packages/core/src/apply-action.prop.test.ts` is **characterisation**, not red-first. `applyAction` already existed.
- `scripts/ci-workflow.test.ts` was written before `ci.yml` (expected red first). **Red was not observed.**
- Action SHAs were resolved by the lead through the GitHub API on 14 Nov 2026 (checkout v7.0.1 `3d3c42e5...`, setup-node v7.1.0 `949feb24...`, upload-artifact v7.0.2 `cf430e03...`). Neither reviewer could check SHA against tag. **I could not either.** I only confirmed that each is 40 hex characters.

## Reviewer reports (as relayed)

- night-watch: PASS. No blocker or major. Minor points are in the table.
- count-architect: FAIL on the first pass. `ci.yml` matches design L234, test IDs are exact, names pass hygiene. Finding 1 was HIGH, plus medium and low items. The lead then applied fixes (checked below).

## Findings

| # | Sev | File | Line | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | high | .kiro/specs/foundation/tasks.md | 164-167 | open, tracked (non-blocking) | Task 5.5 says "make 6.2 (P14 to P19) green" (line 167). No `case-machine.prop.test.ts` or `case-machine.model.prop.test.ts` exists, and R11.1 has no test. Task 5.5 is **unticked** (`- [ ]`, line 164). The note at line 165 says the 6.2 clause "cannot be met" and names T-072. docs/TODO.md line 106, T-072 item (1), covers writing the 6.2 tests and then closing 5.5. |
| 2 | medium | .kiro/specs/foundation/tasks.md | 157, 177 | open, tracked | 5.3 and 6.3 are still `- [ ]` although code exists. docs/TODO.md line 106, T-072 item (3): tick after a real run. |
| 3 | low | .kiro/specs/foundation/tasks.md | 216-218 | open, honest | 8.1 is unticked. The note at line 218 says no PR has run it and `ci-workflow.test.ts` has not been run. It also names the owner step "mark job `ci` as required". T-072 item (2) tracks it. |
| 4 | low | README.md | 5 | fixed | Line 5 is a real badge image to `actions/workflows/ci.yml/badge.svg`. The `CI: _(badge)_` placeholder is not in lines 1-30. This satisfies the R5.6 test (ci-workflow.test.ts, last describe). |
| 5 | low | .github/workflows/ci.yml | 19, 21, 44 | unverified | Pins are 40 hex with version comments. SHA vs tag is unverified (disclosed). T-072 item (2). |
| 6 | info | .github/workflows/ci.yml | 1-48 | verified by reading | Triggers on `pull_request` to `main` (4-6). `permissions: contents: read` only (8-9). Concurrency cancel (11-13). Job id `ci`, `ubuntu-latest`, 25 min (16-19). Node `'24'` (24). No `pull_request_target` or `secrets.`. `persist-credentials: false` (21). Playwright install (line 36) comes before `check:ci` (37). Upload step has `if: failure()` and `playwright-report/`, `test-results/`, `.lighthouseci/`, retention 7 (38-47). The PR title enters the shell only through `env: PR_TITLE` (29-33). This matches what ci-workflow.test.ts asserts. The test was not run. |
| 7 | minor | .github/workflows/ci.yml | 25 | open, accepted | `npm ci` runs install scripts on PR code. Risk is low: the token is read-only and there are no secrets. night-watch minor. |
| 8 | minor | .github/workflows/ci.yml | 27-33 | verified by lead, not by me | The lead states that `check-commit-message.mjs` `main()` supports `--title`, `--file` and `--range`, one flag per call, and ci.yml calls it twice. I did not read the script. |
| 9 | minor | packages/core/src/apply-action.prop.test.ts | 69 | open, tracked | `fc.pre(s.phase !== 'NOT_STARTED' && s.phase !== 'CLOSED')` in the R10.2 test could discard many cases. Not measured. T-072 item (6). |
| 10 | minor | packages/core/src/apply-action.prop.test.ts | 20, 45, 65 | verified by reading | Three tests, tagged `foundation R10.9` (x2) and `foundation R10.2`. They match task 5.5 requirements 10.2 and 10.9. Characterisation, disclosed. |
| 11 | minor | test/log-fixtures.ts, test/fc.ts | n/a | unverified | Not read by night-watch or me. T-072 item (7). |
| 12 | info | .github/workflows/codeql.yml | n/a | open, pre-existing, outside wave | Unpinned tags. T-072 item (4). |
| 13 | info | README.md | 16-17 | open, pre-existing, outside wave | Uses "must" for the RBI 3-working-day rule. legal-safety rule 2 allows "must" only when quoting an official source. T-072 item (5). |
| 14 | info | reduce-case.prop.test.ts | n/a | not checked | count-architect: R9.6 coverage sits there. `verifyChain` runs in both `reduceCase` and `applyAction`, which matches the design. I did not open the file. |

## Not re-reviewed

- Source of `reduce-case.ts`, `apply-action.ts` and `check-commit-message.mjs`. I did not read them.
- `test/log-fixtures.ts`, `test/fc.ts`, `codeql.yml`.
- Whether the 5.4 tests (P11, P12, P13) pass. No run exists.
- Whether `ci.yml` works on a real PR, and whether SHAs match tags.
- R10.x wording in `requirements.md`.

## Verdict

Lead's fixes checked:
- README placeholder is gone and the badge is at line 5.
- Task 5.5 is unticked, and its note honestly says the 6.2 clause cannot be met yet.
- Task 8.1 is unticked, with an honest note.
- T-072 exists at docs/TODO.md line 106 and covers the 6.2 gap (1), SHA and first CI run (2), stale boxes (3), `fc.pre` (6) and unread fixtures (7).

count-architect's HIGH meets the condition: 5.5 stays unticked, the note is honest, and the gap is in T-072. No blocker or major is open. All of this rests on file reads, not on runs. Nothing is claimed as green.

PASS

## Open items for TODO row T-072

1. Write task 6.2 tests (P14 to P19, R11.1 and R11.2): `case-machine.prop.test.ts` and `case-machine.model.prop.test.ts`. Show the red run, then close 5.5.
2. Run wave 9 tests and record the output: apply-action.prop.test.ts and ci-workflow.test.ts. Red was never observed.
3. Confirm the action SHAs against their version tags, and the first real PR run of `ci.yml`. Then tick 8.1 and mark job `ci` as required in GitHub.
4. Tick 5.3 and 6.3 only after a real run.
5. Check the discard rate of `fc.pre` in the R10.2 test.
6. Read `test/log-fixtures.ts` and `test/fc.ts`.
7. Pin `codeql.yml` actions to SHAs.
8. Reword README lines 16-17 ("must") unless it is a direct RBI quote.
9. Save the night-watch and count-architect reports as files once an agent that can write is available.
10. Log the characterisation-only note for 5.5 in `docs/kiro-journal.md`.

PASS

Reasons:
- No blocker or major is open after the lead's fixes.
- count-architect's HIGH (the missing 6.2 tests) is acceptable as non-blocking: 5.5 is unticked with an honest note, and T-072 tracks it.
- Disclosures are complete. Nothing was run, so no green is claimed.
