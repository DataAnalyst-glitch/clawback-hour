# Wave 7 verdict (grim-judge), 2026-11-14

Scope: foundation wave 7 (`packages/core`: append-event, validate-draft, verify-chain, reduce-case, decide, parse-log, read-event).
Reviewers had no shell. Nothing was run, by them or by me.

## 1. P20 ruling (count-architect)

- Ruling: YES. Draft 4 is valid input. `appendEvent` is stateless.
- Rule cited: `validate-draft.ts` L14, id `/^[A-Za-z0-9_-]{1,64}$/`, and design.md L122.
- Change by web-weaver: only line 173 of `packages/core/src/append-event.prop.test.ts`.
  - Before: `{ id: canary, type: 'TRACKING_STARTED', payload: {} }`
  - After: `{ id: canary + ' x', type: 'TRACKING_STARTED', payload: {} }`
- I read L173. The change is in place. A space is outside the id charset, so the draft is now rejected for a bad id.
- Status: **not re-run**. The test change is unverified until `npm run check` passes.

## 2. night-watch (safety): FAIL

- MEDIUM: `parseLog` is not total for Proxy, getter or sparse huge-length arrays (`read-event.ts` L11, L22, L24; `parse-log.ts` L13-14).
- MEDIUM: duplicate ids in `reduceCase` (`reduce-case.ts` L36-47). Fix in `verifyChain` with E-CHAIN-BROKEN plus the index, and add a property test.
- LOW: `validate-draft.ts` L74-75 reads `payload[key]` twice.
- LOW: `verify-chain.ts` L9-11 has no `Array.isArray` check.
- LOW/INFO: the unkeyed chain cannot detect tail truncation or a full recompute. The seal must cover this. `at` monotonicity is unverified.
- LOW (privacy): `FACT_CONFIRMED.value` is a free string up to 64 chars (`validate-draft.ts` L31, L37). Masking upstream is unverified.
- Not a problem: `classifyId` is not exported from `index.ts`.

## 3. count-architect (architecture): PASS

- Hash chain and domain tag OK. Core is pure. Errors are safe. `decide` covers R10.1-R10.8.
- LOW: `decide.ts` ~L33 uses an inherited-property lookup. Use `Object.hasOwn`.
- LOW: `applyAction` checks duplicates before the chain verify, which conflicts with design.md L207-211.
- MEDIUM (unverified): config changes may strand saved logs with E-TRANSITION-DENIED.
- LOW (unverified): getter and null-entry robustness.
- Duplicate ids: real, low.

## 4. My check of cited files

- Duplicate ids confirmed. `verifyChain` checks seq, prevHash and hash only. `reduceCase` replays through `decide` and never compares ids. `classifyId` is used only in `append-event.ts` and `apply-action.ts`. A validly chained imported log that repeats an id is accepted. That breaks idempotency (D79) and import safety (D82c, D89a). I agree with night-watch's MEDIUM rating, because import is a trust boundary.
- `verify-chain.ts` has no array check. It relies on `log.length` and `log[i]`, and `readEvent` handles each entry. Confirmed LOW.
- `validate-draft.ts` L74-75: `rule(payload[key])` then `copy[key] = payload[key]`. This is a double read. A getter is blocked by `isPlainObject` only for symbols and the prototype, not for accessor properties, so a getter could return a different value on the second read. Confirmed LOW, and cheap to fix by reading once.
- I did not re-read `read-event.ts` or `parse-log.ts`. The parseLog totality finding rests on night-watch's report.

## 5. Two-key result

The reports disagree: night-watch FAIL, count-architect PASS. The rule is that both must end in PASS. The duplicate-id gap is acknowledged by both and confirmed by me. The P20 test change has not been run.

## Verdict: FIX FIRST

Fix list, in order:

1. `verifyChain`: reject duplicate event ids with E-CHAIN-BROKEN and the index of the second occurrence. Add a property test with requirement ID.
2. `verifyChain`: add an `Array.isArray` guard that returns E-CHAIN-BROKEN. Make `readEvent` and `parseLog` total for Proxy, getter and sparse huge-length input (no throw, bounded work). Add tests.
3. `validate-draft.ts` L74-75: read each payload value once and validate the copy.
4. `decide.ts` ~L33: use `Object.hasOwn`.
5. Check the order of the `applyAction` duplicate check against design.md L207-211. Either fix the code or update design.md, and record which.
6. Add a test for saved logs and config changes (E-TRANSITION-DENIED). Decide how a stranded log is surfaced to the user.
7. Confirm upstream masking of `FACT_CONFIRMED.value`, or add a rule. Record the answer.
8. Write down in the seal spec that the seal must cover tail truncation and `at` order.
9. Run `npm run check` and show the output, including the changed P20 test.
10. Run night-watch and count-architect again in a clean context. For `packages/core`, use a different model from the builder. Send me both reports.

Items 1-4 and 9-10 block PASS. Items 5-8 may be logged as tasks with IDs if the reviewers agree.

FIX FIRST

Reasons:
- night-watch ended in FAIL. The two-key rule needs two PASS reports.
- Duplicate ids pass chain verification. I confirmed this in `verify-chain.ts` and `reduce-case.ts`.
- `parseLog` totality is not shown, and `verifyChain` has no array guard.
- The P20 test edit was never run.
