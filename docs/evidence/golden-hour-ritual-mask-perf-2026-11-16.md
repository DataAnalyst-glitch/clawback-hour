# golden-hour-ritual: maskSensitive 100,000 character test timeout

- Date: 2026-11-16
- Spec and task: golden-hour-ritual, task 1.1 (R2.4)
- Command run by the owner before this fix: `npm run test` (1098 pass, 1 fail)
- Failing test: `mask-sensitive.prop.test.ts`, "very long hostile inputs of 100,000 characters finish and stay safe", "Test timed out in 10000ms"
- Result after fix: pending, the owner runs `npm run check`. Commit hash: pending.
- Written by reading only. No command was run by the agent.

## Cause (by reading)

No pass is quadratic on the 18 hostile inputs. The test helpers (`maxCardDigits`, `digitGroups`, `expectShape`, `isMaskRun`) are linear too.
The cost was a large constant in `findTerms` (`mask-sensitive.ts`): at every code point it called `matchPattern` for all 23 secret patterns,
and in pass 3 also for all 9 marker patterns, so about 55 calls per character, per call of `maskSensitive`. Over 18 inputs of
100,000 characters, with two `maskSensitive` calls each, that is about 200 million calls, which is slow under v8 coverage with the 10 s test timeout.

A second, real quadratic path existed outside the hostile list: for an account marker in Telugu or Hindi, `matchAt` walked the attached letters
to the end of the letter run, and a text such as the same marker repeated with no gap re-walked the run for each marker.

## Fix (same output)

1. `indexByFirst`: patterns are grouped by first code point (ASCII lower-cased), original order kept. `findTerms` tries only the
   patterns that can start at the current code point. `matchPattern` still checks the first character, so the result is identical.
2. `letterRunEnds`: built once, only when a Telugu or Hindi term matches its body, so the attached-ending walk is one look-up.

## Why each hostile input is linear now

| Input | Reason |
| --- | --- |
| `a` x 100000 | `findTerms` looks up `a` (marker group of 4), each rejected at once by the previous-letter check; other passes do O(1) per code point |
| space x 100000 | no digit and no pattern group; skipped in O(1) per code point |
| `1` x 100000 | one digit group, one mark, one region |
| `1 `, `1-`, `1 - `, `1` + U+200B repeats | one chain, joins checked with a 3 character bound, one region |
| U+0661 x 100000, U+0C66 + space repeats | one digit regex test per code point per decode; one group or chain |
| `123456 word `, `123456 ` repeats | digit groups of 6, no keyword, pass 3 returns early or does O(1) per group |
| `OTP `, `otp 1 `, `password `, `account ` repeats | one keyword per word; the secret start is bounded (6 filler words, 8 tokens); token end and digit counts are precomputed arrays |
| `a/c 12345678 ` repeats | marker ends and `markerWord` are precomputed prefix arrays; one look-up per digit group |
| `1 ` x 12 + `x` repeats | groups of 1 digit, chain broken by `x`; linear chain pass |
| U+1F600 x 50000 | one first-code-point look-up miss per code point |

Public API and outputs are unchanged. No test, timeout, input size or number of runs was changed.
