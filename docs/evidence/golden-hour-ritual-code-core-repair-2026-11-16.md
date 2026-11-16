# golden-hour-ritual: core code repair (pumpkin-smith), 16 Nov 2026

- Date: 2026-11-16
- Command: none run (D108 amendment: agents never run tests, lint or typecheck)
- Result: not applicable. Everything here is as read, not as run.
- Commit: unknown
- Branch: kiro/ritual-spec
- Author: pumpkin-smith (source file and this note only; no test file edited)

## File written

| File | Change |
| --- | --- |
| `packages/core/src/mask-sensitive.ts` | Rewritten to masking rules v2 (design.md V1 to V7, owner decision D-3). Same public API: `MASK_TOKEN`, `MaskResult`, `maskSensitive`. `index.ts` untouched. |

## Requirement IDs

golden-hour-ritual R2.4 (masking, P4), task 1.1; verdict findings 1 to 6 and 19.

## How it works

Three passes, each on the output of the one before, so the final text is a fixed point:
1. V1 and V2: digit groups (any Unicode `Nd` digit); a group of 7 or more digits ends a chain; groups of 1 to 6 digits join through a separator run of 1 to 3 characters from the V2 set; 13 or more digits in total become one token.
2. V3 and V4: secret words, then filler skipping, then the secret (digit-holding tokens after a numeric word, the next token after a password word).
3. V5 and V6: a 4 to 8 digit code up to three words before a secret word; a 9 to 18 digit number up to three words after an account marker.

All scans index into `Int32Array` tables. The only regular expressions test one code point (`/^\p{Nd}$/u`, `/^[\p{L}\p{M}]$/u`). No recursion, no `Date`, no `Math.random`, no imports.

## Choices for points the design leaves open

1. Hindi cvv term is सीवीवी (U+0938 U+0940 U+0935 U+0940 U+0935 U+0940, Hindi letters only).
2. "one time password" and "one-time password" are numeric words. The word `password` inside them is not scanned on its own.
3. A filler word may carry trailing punctuation ("me:"). A filler word must end at a non-letter, non-digit, non-slash character.
4. Latin account markers (account, acct, acc, a/c, "ac no", "acc no", "savings ac") are case-insensitive whole words. Telugu and Hindi markers match as substrings.
5. A multi-token numeric run (up to 8 white-space tokens joined by single spaces) becomes one mask token. A token is whatever sits between white space, so "12-34-56" is one token.
6. A seventh filler word after a secret word is treated as the token (not skipped). This keeps the output stable under a second pass.
7. An ending attached to a Telugu or Hindi secret word (letters and marks) belongs to the word.
8. A Latin keyword needs a non-letter before it and a non-letter after it. A digit may touch either side, so `otp123456` masks the digits and keeps `otp`.
9. V5 counts white-space separated words between the digit run and the first word of the secret phrase (so "security code" counts as starting at "security"). V6 counts from the last word of the marker.
10. A secret word that is itself masked by an earlier secret word (for example "pwd otp 123") is gone before pass 3, so it gives no V5 context.

## Known limits (report only, not pinned by tests)

- V2 does not join groups through a gap of 4 or more characters, so a card padded with wide gaps is not a chain.
- V6 masks "account debited UTR 412345678901" (the tests pin this).
- A numeric run stops after 8 tokens, and a 7th filler word ends the search for a numeric secret; later digits stay.
- Memory is about 20 bytes per code point in the worst case (several typed arrays). A multi-million character paste is limited by the 2,000 character cut in the AI port (design.md), not by this file.

## Not verified

No test, lint or typecheck was run. Idempotence and the fixed examples were traced by hand against the test file only. The owner runs `npm install`, then `npm run check`.
