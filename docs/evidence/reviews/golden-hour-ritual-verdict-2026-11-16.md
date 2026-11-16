# grim-judge verdict: golden-hour-ritual (branch kiro/ritual-spec)

Date: 2026-11-16. Command: none run. Commit: unknown. Written by grim-judge. Every statement here is as read, not run.

## Verdict: FAIL

Rule applied: PASS only if the night-watch report and the count-architect report both exist, were written by those agents and not by the change author, and both end in PASS.

| Report | File | Exists | Author per file | Ends |
| --- | --- | --- | --- | --- |
| night-watch (safety) | docs/evidence/reviews/golden-hour-ritual-night-watch-2026-11-16.md | yes | night-watch (relayed copy) | FAIL |
| count-architect (architecture) | docs/evidence/reviews/golden-hour-ritual-count-architect-2026-11-16.md | yes | count-architect (relayed copy) | FAIL |
| safety-review skill (extra) | docs/evidence/reviews/golden-hour-ritual-safety-review-2026-11-16.md | yes | safety-reviewer agent (relayed copy) | FAIL |

Checks on the reports:
- Each file's first line says it is an unedited relayed copy because the reviewer has no write tool (F-023). I cannot verify authorship beyond that line. Nothing in the files points to the change author (pumpkin-smith or web-weaver).
- All three reports name the changed files (spec files, `mask-sensitive.ts`, `fact-drafts.ts`, `contact-action.ts`, `teleprompter.ts`, `no-submit.test.ts` and others). They address this change.
- Both required reports end in FAIL. The extra safety-review report also ends in FAIL and agrees on the main findings. The FAIL stands. It is not softened.

## Blocking findings (merged, de-duplicated)

Source key: NW = night-watch, CA = count-architect, SR = safety-review skill. Numbers are each report's own finding numbers. SR has no numbers, so I name its section.

| # | Finding | Source | File | Fix owner |
| --- | --- | --- | --- | --- |
| 1 | A PIN or OTP survives in ordinary phrasing ("the OTP code is 481516", "OTP was 123456", "PIN number 4821", "OTP 12 34 56", `mpin`, `tpin`, `otps`, "security code 123"). Breaks safety.md rule 1 and R2.4. | NW 1 | packages/core/src/mask-sensitive.ts | pumpkin-smith (code), after web-weaver adds failing tests |
| 2 | A card number survives with other separators (" - ", double space, dot, slash, U+00A0, newline, zero-width or bidi marks). | NW 2 | packages/core/src/mask-sensitive.ts | pumpkin-smith, after web-weaver tests |
| 3 | Non-ASCII digits (Telugu, Devanagari, fullwidth) and Telugu or Hindi secret keywords are never masked. The prop test pins this as wanted behaviour. Conflicts with i18n.md. | NW 3; SR (mask-sensitive, SECRET_WORDS and isDigit) | packages/core/src/mask-sensitive.ts; mask-sensitive.prop.test.ts | owner (decision D-3), then web-weaver (tests), then pumpkin-smith (code) |
| 4 | The test oracle (`longestDigitChain`, `cleanArb`) copies the code's separator and digit rules, so P4 cannot find findings 1 to 3. Breaks no-spec-gaming rule 5. | NW 4 | packages/core/src/mask-sensitive.prop.test.ts | web-weaver |
| 5 | A bare account number survives ("acc no 123456789012", "transferred to 12345678901"). The claim in R2.4 is wider than the rule. | NW 5 | packages/core/src/mask-sensitive.ts; requirements.md R2.4 | owner (D-3, narrow the claim or extend the rule), then pumpkin-smith or orchestrator |
| 6 | A 12-digit UTR is falsely masked when digits follow it or "account" precedes it. R3.1 extraction then fails quietly. | NW 6 | packages/core/src/mask-sensitive.ts; its prop test | web-weaver (failing test), pumpkin-smith (code) |
| 7 | `utr`, `incident_date` and `ack_ref` reach the hash-chained log with only a length and single-line check. No `maskSensitive`. The Luhn card check runs on `ackRef` only. "OTP 123456" or a card number can be stored. The log is append-only, so it cannot be erased. | NW 9, 10; CA 2; SR (fact-drafts) | apps/web/src/ritual/fact-drafts.ts; confirm-field.ts | web-weaver (failing tests first), pumpkin-smith (code) |
| 8 | Requirements list the card refusal on `ack_ref` as open (O-2). Design treats it as decided (P12). R6.4 says "exactly as entered". The wording conflicts. | NW 10; CA 2 | requirements.md; design.md | owner (D-4), then orchestrator |
| 9 | `apps/web/tsconfig.json` has no Node types, but `no-submit.test.ts` imports `node:*` and the web tests use `process.env` (via test/fc.ts). `npm run typecheck` will probably fail. Needs a tsconfig or package change. | CA 1 | apps/web/tsconfig.json; apps/web/src/ritual/no-submit.test.ts | owner (D-2), then pumpkin-smith |
| 10 | The AI port design has no cite-or-drop check (D48). `parseProposal` checks schema only. The deferral to evidence-extractor (C12) has no task ID. | NW 16; SR (AI port) | design.md; requirements.md R2.1, R3.1 | owner (D-5), then orchestrator |
| 11 | The design shows a burning candle countdown and lit-candle progress on golden-hour screens, and "Ritual" in titles. safety.md rule 3 says the spooky theme never appears there. safety.md wins. | NW 20; SR (design Timer bullet) | design.md; requirements.md R6.1 | owner (D-1) |
| 12 | The footer notice "not a law firm or a bank. This is not legal advice." is only a key. No placement, requirement or test. | SR (footer notice) | design.md; requirements.md; tasks.md | orchestrator (docs), web-weaver (test of both notice keys in en and te) |
| 13 | The copy-lint lists (R1.4, R6.2) do not forbid "safe", "secured", "protected", "recovered", "guarantee" or "get your money back". No rule says the finale holds no promise. | NW 19 | requirements.md; design.md P16 | orchestrator (docs), web-weaver (lint test) |
| 14 | `contactAction` turns a formatted phone value ("+91 1930", "1800-123-456") into plain text, so the one-tap helpline degrades silently. The `https://` link has no host check against `OFFICIAL_DOMAINS`. | SR (contact-action); NW 14 | apps/web/src/ritual/contact-action.ts | web-weaver (failing tests), pumpkin-smith (code) |
| 15 | `buildTeleprompter` returns E-CONFIG-INVALID on a bad catalog. The failure table has no calm fallback or user message. Breaks reliability rule 3. | SR (offline table, teleprompter) | design.md; apps/web/src/ritual/teleprompter.ts | orchestrator (docs row), web-weaver (test), pumpkin-smith (code) |
| 16 | Design and code signatures differ: `translate` vs `catalog`, `portalFields(pack, values)` vs `packetFields`, `Result` return types, and `ritual-error.ts` is in no module table or task. Task 2.1 and the design table map `toAmountRange` to different requirements. | CA 3, 5 | design.md; tasks.md | orchestrator |
| 17 | `tasks.md` ends with "see the section below" and no build-status section follows. Nothing records which tasks were built (factory-line step 6, D105 gate 4). | CA 4; NW 24 | tasks.md | orchestrator |
| 18 | `no-submit.test.ts` scans `apps/web/src` only. Design P6 names `netlify/functions` too. It flags a POST only when a host appears in the same file. Its header is stale. The spec should not call it proof of R7.1. | NW 15; CA 6 | apps/web/src/ritual/no-submit.test.ts; design.md | web-weaver (test), orchestrator (design wording) |
| 19 | Stale headers: "does not exist yet" / "fails until" in the core prop tests and `mask-sensitive.prop.test.ts`. `is-bound.prop.test.ts` has a test titled "(see the report)" that points nowhere. `mask-sensitive.ts` says "never throws, linear time" with no run and no input cap (about 16 bytes per character, a large paste may throw `RangeError`). | NW 7, 24; CA 7 | the listed test files; packages/core/src/mask-sensitive.ts | web-weaver (test headers), pumpkin-smith (code comment, input cap), orchestrator (cap in design) |
| 20 | The fact id `fact-<key>-<8 hex of sha256(value)>` is an unsalted 32-bit fingerprint of a UTR or acknowledgement number. It can leak through any surface that shows ids without payloads. A collision is silently treated as a duplicate. tech.md and D68 say ids are passed in as arguments. | NW 11; CA 5 (note) | apps/web/src/ritual/fact-drafts.ts; design.md | owner (D-6), then pumpkin-smith and web-weaver |
| 21 | `isBound` is true for a config with no critical step. The design does not say the pack validator forbids this. `ritualProgress` counts per config step, while the design says "distinct ids", and no test ties the two. | NW 23; CA 8, 9 | is-bound.ts; ritual-progress.ts; design.md | orchestrator (design note), web-weaver (test) |
| 22 | The Telugu `TE` catalog in `teleprompter.test.ts` is not marked "AI draft, native review pending (T-020)". Minor, but SR marked it FAIL against i18n rule 8. | SR (teleprompter.test.ts) | apps/web/src/ritual/teleprompter.test.ts | web-weaver |
| 23 | Unverified by the reviewers (see "Not read"): D100 to D111, `docs/TODO.md` pre-flight, `core-error.ts` error codes. Under the "if unsure, FAIL" rule this counts against the verdict. | CA 10; NW and SR gate checks | none | orchestrator (a re-review that reads them) |

Not blocking, but to record (from the reports, not fixed by this verdict): `bank` and `beneficiary` need a "never in logs, snapshots or share artifacts" test (NW 13; SR PASS 6). The `bank-block` step requires `save-ack`, which may lock the bank step for a victim with no acknowledgement number (NW 21). Four pack steps in `in.json` carry `needs-official-url` (NW 22). These two are pack matters outside this diff.

## Owner decisions needed

- D-1: Candle and "Ritual" naming on golden-hour screens. Allow a calm candle or diya as a plain progress indicator and drop "Ritual" from titles, or use plain "<done> of <total>" on those screens (finding 11).
- D-2: Add Node types to `apps/web/tsconfig.json` (or move `no-submit.test.ts` outside `src`), and decide whether `@clawback/core`, `@clawback/packs` and `fast-check` are listed in `apps/web/package.json` (O-9). Dependency and config changes need the owner (factory-line guardrails) (finding 9).
- D-3: Masking scope before native review. Add non-ASCII digit handling and Telugu keywords now, or state that free text in Telugu has no keyword masking and the reference and date fields are validated instead. Also whether to narrow R2.4 for bare account numbers. Also whether the pinned "Arabic-Indic digits are kept" test may be rewritten, since it encodes a behaviour that conflicts with i18n.md (findings 3, 5).
- D-4: Is refusing a card-like `ack_ref` and `reference` decided (design P12) or open (requirements O-2)? (finding 8).
- D-5: Where cite-or-drop for proposed AI values lives: in this spec (add a requirement) or in the evidence-extractor spec (record the task ID) (finding 10).
- D-6: Fact id scheme: keep the 8-hex hash id, or use a counter or a caller-supplied id as tech.md and D68 say (finding 20).
- D-7: Calendar. The Locked calendar puts the golden-hour-ritual spec on 18 Nov. This change was built on 16 Nov, ahead of the day. The Master plan row for 16 Nov names country-packs finishing, and 17 Nov names C2 setup. Factory-line gate 1 says to stop and ask when the step is not today's step. I flag it and do not decide it.

## What the reviewers did not read

- night-watch: `docs/TODO.md`, `docs/DECISIONS.md`, the other `*.prop.test.ts` files beyond mask, next-step, is-bound, ritual-progress and ritual-timer, and the other `*.test.ts` files. Not built, so not reviewable: `extraction-port.ts`, `session.ts`, `case-store.ts`, `apps/web/locales/*.json`. English and Telugu catalog text, teleprompter templates and finale text were not reviewed.
- count-architect: `confirm-field.test.ts`, `details.test.ts`, the tails of the amount-range, fact-drafts, teleprompter and contact-action tests, `foundation/design.md`, `country-packs/design.md`, `docs/DECISIONS.md` (D48, D68, D89, D100 to D111), `docs/TODO.md`, `docs/AFTER_HACKATHON.md`. No `docs/` file at all.
- safety-review skill: `packages/packs/in.json`, `docs/TODO.md`, `docs/DECISIONS.md`, locale catalogs, `details.ts`, `amount-range.ts`, `ritual-error.ts`, `no-submit.test.ts`, the other `*.test.ts` files.
- grim-judge (me): the three reports; `docs/TODO.md` and `docs/DECISIONS.md` only by search (calendar, master plan, Hybrid AI heading, D100 to D105 entries); no code file beyond confirming that the reports name the changed files.
- Nobody ran anything. Tasks 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.5, 2.6 and 4.1 are "implemented, awaiting owner check". Tasks 2.4, 2.7, 2.8, 3.x, 4.2 and 4.3 are not built. 5.x is OPEN. 6.x is later.

## Next step

Fix owner by owner (web-weaver tests first, then pumpkin-smith code, then the orchestrator's docs), settle D-1 to D-7, then run night-watch and count-architect again in fresh contexts. A real PASS also needs the owner's `npm run check` output and a green CI run.

Every statement in this verdict is as read, not run.
