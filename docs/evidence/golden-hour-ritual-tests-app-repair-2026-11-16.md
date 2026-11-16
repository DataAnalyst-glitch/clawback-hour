# golden-hour-ritual: app test repair, web-weaver note

- Date: 2026-11-16 (repair wave)
- Command: none run (agents do not run tests, D108 amendment)
- Result: not applicable. Nothing was run. Every statement is "as read".
- Commit: unknown
- Author: web-weaver (Kiro chat). Owner runs `npm install`, then `npm run check`.
- Spec and branch: golden-hour-ritual, kiro/ritual-spec
- Requirement IDs: golden-hour-ritual R2.4, R3.2, R3.3, R3.4, R4.1, R4.2, R4.3, R6.4, R7.1 (owner decisions D-4, D-6; review findings 7, 8, 14, 15, 18, 19, 20, 22)

## Files

| File | Change |
| --- | --- |
| `apps/web/src/ritual/card-like.test.ts` | New. Tests for `isCardLike` in the new module `card-like.ts`. |
| `apps/web/src/ritual/teleprompter.test.ts` | Lint repair, Telugu catalog label, new `plainTeleprompterLines` tests, neutral header. |
| `apps/web/src/ritual/confirm-field.test.ts` | D-4 cases added, neutral header, three generators filtered by the D-4 rule. |
| `apps/web/src/ritual/fact-drafts.test.ts` | Rewritten for the D-6 signature and ids and the D-4 refusals. |
| `apps/web/src/ritual/contact-action.test.ts` | Phone normalisation, `Object.hasOwn`, neutral header. |
| `apps/web/src/ritual/no-submit.test.ts` | Scans `netlify/functions` when it exists, header corrected. |
| `apps/web/src/ritual/amount-range.test.ts`, `details.test.ts` | Header line only. |

Source changes the tests need (owner or pumpkin-smith; web-weaver edits no source):
- new `apps/web/src/ritual/card-like.ts` exporting `isCardLike(value: string): boolean`;
- `teleprompter.ts` exports `plainTeleprompterLines`;
- `confirm-field.ts` applies the D-4 refusal to `reference` and `incidentTime`;
- `fact-drafts.ts` takes `(details, ackRef, counter)`, uses ids `fact-<n>` and the D-4 refusals;
- `contact-action.ts` normalises phone values.
These tests fail until then (red first). The `maskSensitive` rules v2 are used as they are in core; a change there can change the
precondition checks in `confirm-field.test.ts` and `fact-drafts.test.ts` (`maskedCount > 0` for "OTP 123456" and similar).

## Changed expectations (each with its reason)

Owner decision D-6 (fact-drafts.test.ts):
1. Signature `factDrafts(details, ackRef?)` is now `factDrafts(details, ackRef, counter)`. Every call was updated.
2. Ids were `fact-<key>-<8 hex>` and `ack-<8 hex>`. They are now `fact-<n>` with consecutive numbers from the counter, in draft order. The ack draft also gets `fact-<n>`. Reason: D-6.
3. Old test "the same value always gives the same id and a different field gives a different draft key" asserted `a[0].id !== asDate[0].id`. With counter ids the same counter gives the same id for any field. It is replaced by: same counter gives the same ids for any value, the payload key differs, and different counters give different ids.
4. New: a counter that is not a safe integer >= 0 gives E-VALIDATION with field `counter`, checked first; -0 gives `fact-0`.

Owner decision D-4 (fact-drafts.test.ts, confirm-field.test.ts):
5. fact-drafts: the old refusal oracle (`oracleRefused`: digits with single space or hyphen, Luhn, 13 to 19) is replaced by the D-4 rule (all V2 separators, any script, and the masking test for values with other characters). The old oracle would now disagree with the rule for strings such as "4111  1111  1111  1111" (double space). The Luhn generator test for ackRef stays.
6. fact-drafts: generators for reference, incident time and ackRef now skip values the D-4 rule refuses (`acceptedValue`). Random strings could otherwise hit the new refusal and fail for the right reason.
7. confirm-field: three existing properties got `fc.pre(!refusedByD4(value))` (reference without a pack format, reference with no formats, and the non-reference key property for `incidentTime`). No assertion was weakened; only values that D-4 now refuses are skipped, and they are covered by new tests.
8. No existing fixed example in confirm-field.test.ts is refused by D-4 as read (the fixed values hold no card number or secret word).

Owner decision, phone normalisation (contact-action.test.ts):
9. Oracle for `phone`: remove spaces, hyphens, dots and round brackets, then `/^\+?[0-9]+$/`. Edge examples that now dial: "19 30" (`tel:1930`), "1930 " (`tel:1930`), " 1930" (`tel:1930`), "+91-1930" (`tel:+911930`), "(080) 1234" (`tel:0801234`). They stay text: "1930\n", "++1930", "19+30", "tel:1930", "javascript:alert(1)".
10. By the same rule these old edge values change too: "-0" now dials `tel:0` (the hyphen is removed). "+" alone stays text (no digit). The old ambiguity of "+" is gone; only the url value "https://" stays unasserted.
11. The property "dial happens only for a digits-and-plus phone" now checks the digits after the removal, and `href` equals `tel:` plus that text.
12. The phone-like generator got `/^[0-9 ().+-]{1,20}$/` so formatted numbers are generated.

Other:
13. teleprompter.test.ts: two `delete catalog[...]` (lint `no-dynamic-delete`) replaced by `withoutKey`, which builds a new object with `Object.fromEntries` over `Object.entries`. Same assertions. `Object.values(r.error)` now casts to `Record<string, unknown>` (lint `no-unsafe-*` guard).
14. teleprompter.test.ts: the Telugu catalog is labelled "AI draft, native review pending (T-020)".
15. no-submit.test.ts: scans `netlify/functions` when `existsSync` says it exists; the extensions .js, .mjs, .cjs were added, node_modules and dist are skipped. Fixtures are unchanged. The header says the scan is a first guard and not proof of R7.1. Removed: "NOT RUN when written" and the wrong "test file is skipped" claim (the scan only leaves out its own file).
16. All six stale headers ("written before the code", "NOT RUN when written: expected RED", "does not exist yet") replaced by one neutral line. Assumption comments that are still true were kept.
17. contact-action.test.ts: `Object.prototype.hasOwnProperty.call` replaced by `Object.hasOwn` (lint risk, same assertion).

## New tests

- card-like.test.ts: fixed examples (well-known test number in every V2 separator, repeated and at the ends; 12-digit UTR; 14-digit non-Luhn; 13 and 19 digit limits inclusive, 12 and 20 outside; Telugu, Arabic-Indic, Eastern Arabic-Indic and Devanagari strings; full-width digits with Luhn; empty string, letters mixed in, "-0", "NaN", infinities, `__proto__`, `constructor`, emoji, a 100,000-digit string); properties against an in-file Luhn oracle and an in-file reference rule.
- teleprompter.test.ts: `plainTeleprompterLines` (full example, nothing confirmed, proposed and edited ignored, edge values unchanged including braces, `$&`, emoji and empty strings, property against a reference list, same ids as the templated lines without the intro, no mutation).
- confirm-field.test.ts: card-like refused for `reference` and `incidentTime`, secret phrases refused (with a precondition on `maskSensitive`), 14-digit non-Luhn accepted when the mode has no format, ordinary times accepted, property over the full rule.
- fact-drafts.test.ts: counter validity and order of checks, consecutive ids, `-0`, the safe-integer limit, refusals with field names, 14-digit non-Luhn ackRef stored as entered, ids hold no value character.

## Assumptions the owner may overrule

- "Consecutive over the drafts produced" for ids (D-6 text says "in draft order").
- Separators are removed before the digit check; NFKC only for Luhn (so U+3000 and the full-width hyphen are not separators).
- "Spaces" in the phone rule means U+0020 only.
- A confirmed empty string still gives a plain teleprompter line.
- Mixed ASCII and other-script digit strings are not asserted.

## Not run

No test, lint, typecheck or format run was made. Line widths were kept under 100 characters by hand; Prettier was not run, so the owner may need `npx prettier --write` on the touched test files.
