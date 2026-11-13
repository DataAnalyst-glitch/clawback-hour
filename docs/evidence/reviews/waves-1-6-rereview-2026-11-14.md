# Waves 1-6 re-review verdict (grim-judge)

Date: 2026-11-14
Change: commit 819f180 on branch kiro/foundation. Original findings: `docs/evidence/reviews/waves-1-6-review-2026-11-14.md`.

## Method

The two reports below came back as agent output, not files. I treat them as the two keys: night-watch (safety) and count-architect (architecture). Both end in FAIL. Neither could run tests, git or lint (no shell). I did not re-review the code beyond reading the cited lines (read-only) to check that the reports address the change.

## Original findings

| ID | Verdict | Evidence |
| --- | --- | --- |
| F1 canonical-json depth | FIXED | `packages/core/src/canonical-json.ts:17` `MAX_DEPTH = 128`; throw at `:34` (`ancestors.size >= MAX_DEPTH`) becomes E-EVENT-INVALID from a constant (`:6`); `finally` at `:54` removes ancestors. Depth 100,000 prop tests pass. Core stays pure. |
| F2 .lighthouseci tracked | unverified | `.gitignore:30` ignores `.lighthouseci/`, but ignoring does not untrack. The 7 files are still on disk. Needs `git ls-files .lighthouseci`, then `git rm --cached -r .lighthouseci`, by the human. |
| F3 transcript redaction | PARTLY FIXED | `scripts/transcripts.mjs` now covers IN/US/UK phones, UPI, UTR and long digit runs (about 40 new cases, tests pass). Names, PAN, IFSC and landlines are not redacted. |
| F6 Trusted Types guard | FIXED | `apps/web/src/main.tsx:9-17` `safeInstall()` try/catch logs only `E-TRUSTED-TYPES`, returns null, and the app still renders. Test passes. The 1930 button is not proven by a test because `app.tsx` has no button yet. |

## New findings

Merged across both reports. Higher severity kept where they differ.

1. MED. `scripts/transcripts.mjs:294-296`. The catch prints `e.message.split(':')[0]` as a "code". A JSON.parse SyntaxError could print file content. Print only messages matching `^E-[A-Z0-9-]+`, else `E-UNKNOWN`. (night-watch MED, count-architect N3 LOW.)
2. MED. `.gitignore:22-24`. `docs/evidence/transcripts/*` also ignores the redacted `.md` transcripts that D93b and D97(c) expect committed. They now need `git add -f`. Ignore only `raw/*`, or record a decision. (count-architect N1.)
3. LOW. `scripts/transcripts.mjs:261`. The file name comes from `slugify(name)` of the unredacted session name; it also reaches the console. (night-watch LOW, count-architect N2.)
4. LOW. `scripts/transcripts.mjs:175` (also 160-char cut near `:184`). Text is truncated to 120/160 characters before redaction (`:260`), so a partial token can survive.
5. LOW. `scripts/transcripts.mjs:37-41,54-59`. Uncovered formats: IN landline `040-23456789`, UK landline, 4-3-3 grouping, PAN, IFSC, names.
6. LOW. `docs/RELIABILITY.md` and `design.md` error table have no row for E-TRUSTED-TYPES or E-SW-REGISTER (I searched; neither code appears there). Breaks the reliability rule that every failure path gets a row and a covering test.
7. LOW. `apps/web/src/register-worker.ts:16-17`. With a null policy it registers a plain string, which CSP likely blocks. `createScriptURL` throwing is outside the try (pre-existing).
8. LOW. `apps/web/src/main.test.ts` (third test). The regex matches any `E-` code; it should assert `E-TRUSTED-TYPES` exactly. (count-architect N5.)
9. LOW. Spec gap: the depth cap 128 is in neither `requirements.md` nor `design.md` (R7.5 / P3), and there is no boundary test at 128/129. (count-architect N6, night-watch INFO.)
10. LOW. `scripts/transcripts.mjs` over-redaction (password-line rule, `pkg@latest`, 13-digit timestamps). Fails safe; only reduces readability.
11. INFO. `scripts/transcripts.test.ts` titles use `D93b`, not the `<spec-slug> R<x.y>` format. No test for the `main()` catch path.
12. INFO. `console.error` at `apps/web/src/main.tsx:13`. Whether ESLint `no-console` allows it was not checked.

Count: 0 HIGH, 2 MED, 8 LOW, 2 INFO (12 total).

## Test evidence (human run, outside the sandbox)

- vitest: 165 passed, 41 failed.
- All 41 failures are in the four wave 7 files (append-event, parse-log, reduce-case, verify-chain), all "not implemented". This is the intended red state.
- The F1, F3 and F6 tests pass.

## Could not be verified

- F2: git tracking state of `.lighthouseci` (no git or shell).
- Lint, typecheck and `npm run check` results for 819f180.
- Whether the 1930 helpline renders when Trusted Types fails (no button in `app.tsx` yet).
- ESLint `no-console` behaviour for `main.tsx:13`.
- Reports' line numbers for `transcripts.mjs:37-59` and `:260` were not individually re-counted; `:175` and the catch block were checked by reading.

## Deny-rule events

- Reviewers: none reported.
- grim-judge: none. Reads and this file write only.

## Reasoning

Both reports end in FAIL, so the two-key rule gives FAIL. F1 and F6 are fixed. F2 is still unproven and F3 is only partly fixed. Two new MED items (a content-leaking error print and a .gitignore rule that hides the redacted transcripts) need fixing, then both reviewers should run again in a clean context.

VERDICT: FAIL
