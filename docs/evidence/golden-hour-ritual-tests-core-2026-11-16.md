# golden-hour-ritual: core tests written first (tasks 1.1, 1.2, 1.3)

- Date: 2026-11-16
- Author: web-weaver (test author agent)
- Command: none run
- Result: not applicable. Nothing was run. No test was executed, type-checked, linted or formatted.
- Commit: unknown
- Branch named in the request: kiro/ritual-spec

These tests are written before the code (Red step). The modules `./mask-sensitive`, `./next-step`,
`./is-bound`, `./ritual-progress` and `./ritual-timer` do not exist yet, so every file below is
expected to fail until the builder adds them.

## Files

All files are in `packages/core/src/`.

| File | Task | Requirement IDs in test names | Property |
| --- | --- | --- | --- |
| `mask-sensitive.prop.test.ts` | 1.1 | golden-hour-ritual R2.4 | P4 |
| `next-step.prop.test.ts` | 1.2 | golden-hour-ritual R1.2 | P1 |
| `is-bound.prop.test.ts` | 1.2 | golden-hour-ritual R6.2, R6.3 | P1 |
| `ritual-progress.prop.test.ts` | 1.2 | golden-hour-ritual R6.1 | P1 |
| `ritual-timer.prop.test.ts` | 1.3 | golden-hour-ritual R1.1, R1.4 | P7 |

## What each file checks

- `mask-sensitive`: never throws and returns exactly `text` and `maskedCount`; idempotent; no 13 or
  more digit chain survives (oracle `longestDigitChain`); text with no rule hit is returned unchanged
  (oracle `mayHit`); M1 exact output for 13 to 19 digit cards with single spaces or hyphens; 20 or
  more digits; 12 digit and shorter runs kept; Arabic-Indic digits kept; M2 for six keywords in any
  letter case and nine fillers; no double masking of the token; M3 with 0 to 3 words, 4 words out of
  range, 3 and 9 to 12 digits out of range; M4 for four account words, 9 to 12 digits, 13 to 18
  digits, 8 digits out of range; a fixed examples list; 100,000 character hostile inputs.
- `next-step`: reference model from the design text, on valid DAG packs and on loose packs; a second
  independent oracle (first uncompleted step) on DAG packs; invariants (not completed, requires met,
  earlier steps completed or blocked); a drive loop that finishes every step once; order, duplicate
  and unknown-id insensitivity; frozen inputs plus `structuredClone` snapshots; fixed examples with
  `__proto__`, `constructor` and `toString` as step ids.
- `is-bound`: reference model; all steps done binds; dropping any one critical step unbinds; empty
  and optional-only do not bind; critical-only binds; monotone; set insensitivity; no mutation;
  fixed examples.
- `ritual-progress`: reference model; shape and bounds; empty gives 0 of total; all done gives
  total; `done === total` only when every id is completed; set insensitivity; unknown ids ignored;
  one more id raises `done` by 0 or 1; no mutation; fixed examples including prototype names.
- `ritual-timer`: arithmetic oracle; remaining plus min(elapsed, duration) equals duration; expired
  iff elapsed >= duration; monotone in `now`; clock going backwards; exact boundary at 899999,
  900000 and 900001 ms for any start; default duration; E-CONFIG-INVALID with path `now`,
  `openedAt` or `durationMs` for NaN, infinities, negatives, fractions and values of 2**53 or more;
  `-0` counts as 0 and never appears in the output; fixed examples.

## Standing rules applied (factory-line gate 2, D105)

Edge values, fixed examples list, `structuredClone` snapshots, no hard-coded seed, `numRuns` taken
from `fcConfig()` and not lowered, no substring search of generated text (results are compared with
exact strings built in the test), no `as any`, no `@ts-ignore`, no skip, no `.only`.
Not applicable to these functions: objects with an empty key, deeply nested arrays (the inputs are
strings, string arrays and numbers).

## Owner commands (nothing was run by the author)

1. `npm run format` (the test files were formatted by hand; prettier was not run)
2. `npm run check`
3. Expected before the builder runs: the five files fail to import.
4. Report each failing test with its output; the cause is then found on the test side or the source
   side with evidence before anything is changed.
