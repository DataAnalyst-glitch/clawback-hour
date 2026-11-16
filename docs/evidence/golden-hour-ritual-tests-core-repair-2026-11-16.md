# golden-hour-ritual: core test repair (web-weaver), 16 Nov 2026

- Date: 2026-11-16
- Command: none run (D108 amendment: agents never run tests)
- Result: not applicable. Everything here is as read, not as run.
- Commit: unknown
- Branch: kiro/ritual-spec
- Author: web-weaver (test files and this note only; no source edited)

## Files

| File | Change |
| --- | --- |
| `packages/core/src/mask-sensitive.prop.test.ts` | Rewritten from masking rules v2 (design.md V1 to V7), owner decision D-3, verdict findings 1 to 6 and 19. New independent oracle. |
| `packages/core/src/next-step.prop.test.ts` | Header line only (stale "does not exist yet" removed). No assertion changed. |
| `packages/core/src/is-bound.prop.test.ts` | Header line, and the title "(see the report)" now says what the test pins. No assertion changed. |
| `packages/core/src/ritual-progress.prop.test.ts` | Header line only. No assertion changed. |
| `packages/core/src/ritual-timer.prop.test.ts` | Header line, plus the line "D-1 (16 Nov 2026): ritualTimer is kept and tested; no victim screen shows it." No assertion changed. |

## Requirement IDs

golden-hour-ritual R2.4 (masking, P4), R1.2, R6.1, R6.2, R6.3 (headers only), R1.1 and R1.4 (header only). Tasks 1.1, 1.2, 1.3.

## The three owner-decision changes to old expectations (D-3)

1. Old test: "Arabic-Indic digits are not digits, so a long run of them is kept". It is replaced by "ALL Unicode decimal digits count, so a run of 13 or more in any script is masked and 12 is kept". It covers Arabic-Indic, Extended Arabic-Indic, Devanagari, Bengali, Telugu, Thai, full-width and mathematical digits.
2. Old M2 tests masked any alphanumeric word after otp, pin, cvv, cvc, password or passcode. Now after a numeric secret word only a digit-holding token is masked (a next token with no digit masks nothing), and after password, passcode, pwd (and the Telugu and Hindi forms) the next token is masked with or without digits.
3. Old chain generators used groups of 1 to 9 digits and a single space or hyphen. Now chains use groups of 1 to 6 digits and separator runs of 1 to 3 characters from the V2 set. A group of 7 or more digits never joins a chain; unbroken runs have their own tests.

Old assertions kept: shape `{text, maskedCount}`, count is 0 exactly when the text is unchanged, idempotence, never throws, the 100,000-character inputs, 12-digit run kept, 1 to 12 digit runs kept, mask token not masked again, keyword with nothing after it, M3 range (4 to 8 digits, three words, 3 and 9 to 12 digits kept), M4 range (9 and up, 8 kept), the fixed examples.

## Assumptions

- V4 multi-token run ("OTP 12 34 56"): the tests accept one mask token for the run or one per word. They only pin that nothing from the run is left and that only mask tokens and single spaces or hyphens sit between head and tail.
- A glued digit run ("otp123456") is masked and the keyword stays: `otp` + mask token.
- V6 "within three words": the digits may be the first, second or third word after the marker (0 to 2 filler words tested). 4 filler words (digits are the fifth word) must stay. 3 filler words are not tested (see ambiguities).
- "account debited UTR 412345678901": the digits are the third word after "account", so V6 masks the UTR: `account debited UTR ••••`, count 1. V7 keeps a 12-digit run only when none of V3 to V6 applies.
- Tests do not pin that a seventh filler word or a ninth token stays unmasked. That would pin a gap in a safety rule.
- Character classes use `\p{Nd}` in the oracle and a nine-script table in the generators.
- Telugu and Hindi secret words are AI drafts; native review is pending (T-020).
- Separator-run property tests include `\u200B` to `\u200F`, `\u202A` to `\u202E`, `\u2060`, `\uFEFF`, no-break space, tab, new line, dot, slash, hyphen and `\u2010` to `\u2015`, `\u2212`.

## Ambiguities in design.md (reported, not decided; those cases are not tested)

1. V3 Hindi cvv term is written two ways: "सीवీవी" (mixes Hindi and Telugu letters) and "(written सीवीवी)". The Hindi cvv term is not in the tests.
2. "one time password" and "one-time password" end in the word "password". A next token with no digit is masked if the password rule applies and not masked if the numeric rule applies. Tests use only digit tokens after these two phrases.
3. V6 "within three words": it is not clear whether three filler words are allowed before the digits. Not tested.
4. V4 "brackets" as filler: a closing bracket glued to a token ("OTP (123456)") has no token rule. Not tested. Also "OTPs" (plural, from finding 1) is not a listed secret word. Not tested.
5. V4 does not say whether "me:" (word with a colon) is the filler word "me". The review's own example "OTP sent to me: 482913" is in the tests, so the implementation has to accept it.
6. V6 does not say if the markers are case-insensitive or whole-word. Only lowercase markers are tested.

## Design weaknesses seen while writing (report only)

- V2 joins groups only through a separator run of 1 to 3 characters. A card typed with four or more padding characters ("1234    5678    9012    3456") is not a chain and not masked. No test pins this.
- V6 masks "account debited UTR 412345678901" (verdict finding 6 asked for a UTR to be kept after "account"). V6 has no exception for a UTR marker.
- A 7th filler word after a numeric secret word ends the search ("OTP is the number sent to me for your 123456"). Not pinned.

## Format

The long single-line objects in the fixed list may not match Prettier output. The owner runs `npx prettier --write packages/core/src/mask-sensitive.prop.test.ts` before `npm run check` if the format stage fails. Not run by the agent.

## Lint

The old spread of a string near line 42 (`[...word]`, `@typescript-eslint/no-misused-spread`) is gone. Strings are now iterated with `Array.from`.
