# Wave 7 re-review verdict (2026-11-14)

## Scope

- Re-review of the changed files only.
- The reviewers had no shell. Nothing was run: no tests, no `npm run check`.
- Inputs: the night-watch (safety) report and the count-architect (architecture) report. Both end in PASS.

## The five items

| # | Item | Status | Evidence |
| --- | --- | --- | --- |
| 1 | Duplicate event ids | FIXED in code. Test run unverified. | `verify-chain.ts` ~L28-30 returns `E-EVENT-INVALID` at the index of the second occurrence. Tests are in `verify-chain.dup.test.ts`. |
| 2 | `applyAction` order | FIXED | `apply-action.ts` L20-32. `design.md` L207-211 is now out of date (logged as T-070e). |
| 3 | Non-array input | FIXED | `verify-chain.ts` L11-12. |
| 4 | Single read | FIXED | `validate-draft.ts` ~L73-77. |
| 5 | `Object.hasOwn` | FIXED | `decide.ts` ~L33-38. |

Notes on item 1:

- The original wave-7 verdict named `E-CHAIN-BROKEN` for this case.
- `design.md` does not specify the code. The lead chose `E-EVENT-INVALID`, as instructed.
- The reviewers did not read `parse-log.ts`, so routing of this error through `parseLog` is unverified.

## New findings

- LOW: four new test files still carry stale "Expected to FAIL" header comments.
- LOW: `decide.ts` has a line of about 105 characters. Prettier may flag it.
- INFO: `verifyChain` runs twice per `applyAction`. This affects performance only.
- INFO: `appendEvent` on its own does not verify the chain.
- Unverified: nothing was executed. The human must run `npm run check`.
- Still open: totality of `read-event` and `parseLog`. This is the second half of original fix-list item 2, logged as T-070a.
- Deferred items T-070b to T-070d are in `docs/TODO.md`.

## Verdict

FIXED in code, unverified by execution. PASS is conditional on the human's `npm run check` output.

PASS

Reasons:
- Both reviewer reports exist, come from the two required agents, and end in PASS.
- All five items are fixed in code, with file and line citations.
- Only LOW and INFO findings were raised.
- Nothing was run, so the PASS holds only if `npm run check` is green.
