Relayed verbatim by the orchestrator (Kiro chat), 2026-11-15, from the night-watch subagent.

night-watch review, wave 11, foundation task 8.3 (safety focus). Branch kiro/foundation at 5c1d0a4.

**What I did and did not do**
- I read files only. I ran nothing. No shell, no check:ci, no build, no e2e, no Lighthouse.
- Owner-supplied result: `npm run check` green, "PASS unit 12254", coverage 95.97% statements, 93.82% branches, 100% functions, 99.6% lines. I could not verify any of it.
- Model: I cannot see which model I run on. I did not write `packages/core`. The spec asks for a model different from the builder's. The human or grim-judge must confirm that.
- Nothing here changes the wave-10 two-key rule. count-architect's PASS is still needed.

**Files read, and how much**
- Read in full:
  - `packages/core/src/case-machine.prop.test.ts`
  - `packages/core/src/case-machine.model.prop.test.ts`
  - `test/log-fixtures.ts`
  - `test/fc.ts`
  - `scripts/hygiene.mjs`
  - `scripts/hygiene-titles.test.ts`
  - `docs/ARCHITECTURE.md`
  - `README.md`
  - `packages/core/src/apply-action.prop.test.ts` (lines 1-70 and 70-end)
  - `docs/evidence/reviews/wave-10-review-2026-11-14.md`
- Core implementation, all read in full: `apply-action`, `decide`, `case-transitions`, `validate-draft`, `case-event`, `select-helpline`, `machine-config`, `core-error`, `sha256-hex`, `append-event`, `reduce-case`, `verify-chain`, `parse-log`, `read-event`, `event-hash`, `canonical-json`, `case-state`, `head-hash`, `result`, `index`.
- Core tests read in full: `core-purity.test.ts`, `exports-covered.test.ts`, `exports-gap.prop.test.ts`.
- Other files read in full: `packages/core/package.json`, `apps/web/security-headers.mjs`, `apps/web/index.html`, `apps/web/src/trusted-types.ts`, `.github/workflows/ci.yml`.
- Not read: every other test file, `register-worker.ts`, `main.tsx`, `app.tsx`, the vite config, `scripts/check*`, `packages/packs/*` (JSON and `src`), `e2e/`, `codeql.yml`.
- The 3-line type fix near line 93 of `apply-action.prop.test.ts`: I read the whole file but had no diff. I cannot say which three lines changed. The area (the `must(...)` use and the `as CaseEvent` cast) has no safety issue.

**Findings by severity: Blocker 0, Major 0, Minor 5, Info 6.**

Minor:
1. README.md L15: "the bank must be told within 3 working days for zero liability (RBI)". This is the old finding 9. It is still open and tracked as T-072 item 5. It breaks legal-safety rule 2 ("you must" only when quoting an official source). The README links no verified entry in `docs/facts.json`. Reword it to "you may want to tell the bank within 3 working days (RBI)" and cite the source, or quote it.
2. `exports-covered.test.ts` L9-11 still uses a whole-word text match. A comment or an import satisfies it. This is the old finding 6 and is still open. The gap file and the model test do exercise the exports, so the real risk is low.
3. `exports-gap.prop.test.ts`, the R10.1 "decide" property, asserts only the denied branch. This is the old finding 7 and is still open. The legal branch is covered by `case-machine.prop.test.ts` (R10.1, R10.8) and the model test.
4. `hygiene.mjs` is still loose. `checkDiagrams` counts at least 3 mermaid blocks in the README plus the link text. `TITLE_ID` matches an ID in any quoted string. This is the old finding 10 and is still open. The ARCHITECTURE.md checks are tighter (C4Context, C4Container, C4Component, and a flowchart that shows Device).
5. `FACT_CONFIRMED.value` accepts any single line of 1 to 64 characters (`validate-draft.ts` `singleLine`). Core does not screen identifiers. A user could type a phone number, UPI ID, account number or OTP into a fact. The foundation spec has no `maskSensitive`. Make sure the evidence-extractor spec masks and validates values by key (for example `utr` and `ack_ref` formats) before any `appendEvent` call, per safety rule 1. This is not a foundation requirement failure. Confirm that R9.3 ("no raw text kept") is read as "only keyed facts of 64 characters".

Info:
6. Stale D100 wording remains in `AGENTS.md`, `tech.md`, `structure.md`, `ai-boundaries.md` and the count-architect prompt. This is task T-075. D100(b) is in force and the foundation has no AI code. I did not fail on it.
7. `TITLE_EXEMPT` (owner decision). The code is now correct. It holds `{ path, reason }`, `checkTestTitles` uses `.some(...)`, and the tests cover the exempt path and the non-exempt D-number case. It exempts only `scripts/transcripts.test.ts`, which D93b owns and no foundation requirement covers. I judge it acceptable, with a reason on record and removal tracked in T-070 item 4. It is still a gate exemption chosen outside the spec, so the owner must confirm it. The wave-10 verdict also asked for this.
8. Bank step critical and pack sources: `validateMachineConfig` requires at least one critical step and an https `sourceUrl` plus a valid `asOf` on the helpline. It does not require the bank step to be critical, and it does not require an official domain. Those rules belong to the packs and pack-validator specs. The foundation has no pack steps. ARCHITECTURE.md says "sources not yet verified" for packs. The demo helpline uses a fake number (0000) and example.org.
9. ARCHITECTURE.md says packs are "data files only; no code reads them yet". `packages/packs` has a `src` folder that I did not read. A grep of `apps/web/src` found no import of core or packs, so the "not wired" claims for the web shell are true.
10. The README problem statement ("often a recovery scammer") has no source. The README says statistics are added only from verified `facts.json` entries. This is wording to check, not a rule breach.
11. Stale text: the "Wave 10 review" lists TODO row T-072a, which still holds items for the owner, such as the 9.4 skip and the Mermaid check. The task 9.4 skip is honest in the journal.

**Safety checks on what I read**
- Identifiers: no phone, account, UPI or card pattern, canary or real brand in the test files or fixtures I read. Fixture values are `DEMO-…`. Core errors carry only a code, an index and a fixed field path, and the error tests check the key set.
- Cite-or-drop and AI: there is no AI code in core. `core-purity.test.ts` limits imports to relative files and two `@noble/hashes` entry points. The dependency is pinned exactly at 2.4.0.
- Tone: no user-facing copy in this change except the README, so the tone rules apply only to finding 1.
- Graveyard imagery: none seen.
- Helpline: `selectHelpline` ignores the phase (R10.6), and the model test checks it after every command.
- Security headers: the CSP has no `unsafe-inline`, no `unsafe-eval`, `default-src 'none'`, `frame-ancestors 'none'`, `require-trusted-types-for 'script'`, and `trusted-types clawback`. `Permissions-Policy` disables camera, microphone and geolocation. `index.html` has no inline script. The Trusted Types policy refuses HTML and script from strings, allows only same-origin http(s) script URLs (not blob:), and returns null when the browser lacks Trusted Types. The `previewHeaders` COOP exception applies only when `CLAWBACK_LHCI=1`. It is documented, and `dist/_headers` always uses the full set. Not run: I did not check the e2e COOP test.
- `ci.yml`: contents is read-only, actions are pinned to SHAs, and `persist-credentials` is false. PR title and SHAs pass through `env`, not interpolated into the script. It runs `check:ci`. It triggers on pull requests to main only.
- Tests: the new tests check rules from a separate reference model, not from `decide` or `reduceCase`. They deep-freeze inputs and check the log is unchanged on denial. The model-based run covers the required commands and checks the helpline, prerequisites, deadlines, chain and rank after every step. No weakened or skipped test seen. Characterisation tests were not red-first. The journal says so.

**Wave-10 findings 5 to 11**

| # | Status | Basis |
| --- | --- | --- |
| 5 TITLE_EXEMPT | Fixed in code. Owner decision pending. | See Info 7. |
| 6 exports-covered | Still open | Code unchanged. |
| 7 R10.1 vacuous half | Still open | Code unchanged. |
| 8 Prettier width in case-machine.prop.test.ts | Fixed | The owner ran `npm run format` and no file changed. The code I read is wrapped. I did not run Prettier. |
| 9 README "must" | Still open | See Minor 1. |
| 10 diagram and title-ID looseness | Still open | See Minor 4. |
| 11 shrunk failure not in friction log or journal | Not verifiable, no sign of a problem | A search of FRICTION_LOG.md found no match. `kiro-journal.md` mentions "shrunk" only in an unticked checklist item. The owner's green run suggests no open failing input. |

Wave-10 fixes 1 to 4 (TITLE_EXEMPT, the ARCHITECTURE and README edge claims, the component diagram) are verified by reading: the exempt test passes by reading (the JSON string is longer than the path plus 20), the docs mark web to core and web to packs as planned, and the component diagram lists `event-hash.ts` and `read-event.ts`.

PASS

Reasons:
- Every must-read file was read in full. The one exception is the unseen diff of the 3-line type fix, and I read the whole file around it.
- No blocker or major finding. No identifier, canary, real brand, AI call, I/O or network use appears in core, the tests or the fixtures I read.
- Security headers, Trusted Types policy, the CI workflow and the pinned dependency match the spec and the steering.
- This PASS rests on reading. It depends on the owner's own green `npm run check`. Nothing else was run.
- Conditions before merge: (a) the owner decides on `TITLE_EXEMPT`; (b) grim-judge confirms the reviewer model differs from the one that built `packages/core`; (c) count-architect also ends in PASS; (d) fix README.md L15 or keep it open as T-072 item 5 with the owner's sign-off; (e) carry Minor 5 into the evidence-extractor spec.
