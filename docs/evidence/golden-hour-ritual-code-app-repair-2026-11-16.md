# golden-hour-ritual: app code repair, pumpkin-smith note

- Date: 2026-11-16 (repair wave)
- Command: none run (agents do not run tests, D108 amendment)
- Result: not applicable. Nothing was run. Every statement is "as read".
- Commit: unknown
- Spec and branch: golden-hour-ritual, kiro/ritual-spec
- Requirement IDs: golden-hour-ritual R2.4, R3.2, R3.4, R4.1, R4.3, R6.4 (owner decisions D-4, D-6)

## Files written (apps/web/src/ritual)

- `separator-char.ts` (new): `isSeparatorCodePoint`, the V2 separator list, shared by the two modules below.
- `card-like.ts` (new): `isCardLike`.
- `sensitive-value.ts` (new): `isSensitiveValue`.
- `confirm-field.ts`: refuses `reference` and `incidentTime` when `isSensitiveValue`.
- `fact-drafts.ts`: new signature `(details, ackRef, counter)`, ids `fact-<n>`, D-4 refusals, sha256Hex code removed.
- `contact-action.ts`: phone values lose spaces, hyphens, dots and round brackets before the dial check.
- `teleprompter.ts`: `plainTeleprompterLines` added; `buildTeleprompter` unchanged.

No caller of `factDrafts` exists outside its test file.

## Assumptions

- Overflow check (counter plus drafts minus 1 past MAX_SAFE_INTEGER) runs after the detail and ackRef checks, because it needs the draft count.
- `isCardLike` stops reading once it has seen more than 19 digits (result is the same, false).
- Extra file `separator-char.ts` keeps the separator list in one place.
- Nothing was run: no test, lint, typecheck or format. Prettier may need a pass.
