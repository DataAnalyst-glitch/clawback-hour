# Wave 8 review, 2026-11-14

Scope: foundation tasks 6.3 (decide example tests) and 3.3 (check:ci registry tests).
Author of fixes: web-weaver. Reviewers: night-watch (safety), count-architect (architecture). Verdict by grim-judge.

## Disclosures

- **No test was run.** Red was never observed, and green is not shown. Every status below is from reading files only.
- **Task 6.3 is characterisation, not test-first.** `decide.ts` already existed. The tests in `packages/core/src/decide.test.ts` describe current behaviour. They do not prove a failing test came first.
- Both reviewers returned their reports inline (no shell, no file write). Both ended FAIL on the first pass. Their reports are not stored as files under `docs/evidence/reviews/`. This review rests on the findings as relayed by the lead, and I did not see the original report text.
- Requirement IDs were checked against `design.md` only (R10.2 duplicate no-op at line 209; R10.9 denial at line 211; R10.3 to R10.9 in the error table at line 339). I did not find a `requirements.md` match for R10.x, so the R10.3 vs R10.4 split is **unverified** against the requirement text.

## Findings

| # | Sev | File | Line | Status | Evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | major | decide.test.ts | 233 | fixed | Denial-shape test is now `R10.9`. Matches design.md line 211. No `R10.10` remains in the file (grep). |
| 2 | major | decide.test.ts | 107-113 | fixed | Unknown and already-completed step tests are `R10.3`. Their requirement text is unverified. |
| 3 | minor | decide.test.ts | 126, 133, 147 | fixed | Last-critical, not-last and BOUND-stays tests are `R10.4`. Line 140 (non-critical step) stays `R10.3`. |
| 4 | minor | check-ci.test.ts | 61 | fixed | GATE-USAGE test is `R4.4`. The ordering property test and the first registry tests are `R4.3`. R4.5 now appears only in the header comment (line 1), with no test tagged R4.5. |
| 5 | minor | check-ci.test.ts | n/a | fixed | `toHaveLength` is gone (grep: no match). The unique-id test compares `Set.size` to the id count. |
| 6 | minor | decide.test.ts | n/a | open | No property test for `decide` in this file. Task 6.2 (wave 7) is unchecked in tasks.md. Carry forward. |
| 7 | minor | decide.test.ts | 155-192 | fixed | Gap tests added: CASE_OPENED denied in BOUND and TRACKING (156-162), STEP_COMPLETED in TRACKING (163), DEADLINE_SET in BOUND and TRACKING (170-179), FACT_CONFIRMED in 3 phases (182). |
| 8 | minor | 6.3 overall | n/a | open | Not test-first. Disclosed above. Not fixable after the fact. |
| 9 | info | check-ci.test.ts | vitest.config.ts | closed | The lead verified that the tooling project includes `scripts/**/*.test.ts`. I did not re-read the config. |
| 10 | minor | scripts/check.test.ts | unverified | open | R4.5 line format and exit code are covered only there. I did not read it. |
| 11 | minor | check-ci.test.ts | ~38-43 | open | The "check keeps its stages" test hard-codes `['format','lint','typecheck','hygiene','unit']`. It will break when later specs add stages. |
| 12 | info | package.json | 26-29, 31, 34 | verified | `build`, `budgets`, `e2e`, `lhci`, `check` and `check:ci` exist. Their values match the registry in `check-stages.mjs` lines 15-23 and the R4.6 test. |

## Not re-reviewed

- R4.2 items: typecheck workspaces and the hygiene network check (unverified).
- The night-watch clean items (no secrets, no network, synthetic fixtures, core pure, no weakened tests). I saw nothing contrary in the two test files read, but I did not audit imports outside them.

## Verdict

No blocker or major finding is open. Disclosures are present. All of this rests on file reads, not on test runs.

**PASS**

## Open items for TODO row T-071

1. Add a property test for `decide` in wave 7 (task 6.2), with requirement IDs.
2. Run the wave 8 tests and record the output. Red was never observed.
3. Replace the hard-coded check stage list in check-ci.test.ts (~38-43) with a derived assertion.
4. Confirm the R10.3 and R10.4 wording in `requirements.md`, and re-tag if needed.
5. Re-read `scripts/check.test.ts` for R4.5 line format and exit code coverage.
6. Verify the R4.2 items (typecheck workspaces, hygiene network).
7. Log the 6.3 characterisation-only note in `docs/kiro-journal.md`.
8. Save the two reviewer reports as files once an agent that can write is available.

PASS

Reasons:
- Findings 1 to 5 and 7 are fixed in the current files (line numbers above).
- No blocker or major is open, and the disclosures are present.
- Remaining items are minor and are carried to T-071.
