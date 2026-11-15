Relayed verbatim by the orchestrator (Kiro chat), 2026-11-15, from the count-architect subagent.

# count-architect review, wave 11 (foundation task 8.3), branch kiro/foundation at 5c1d0a4

I ran nothing. I had no shell. Every statement below comes from reading files. The green `npm run check` and the coverage figures (95.97% statements, 93.82% branches, 100% functions, 99.6% lines, "PASS unit 12254") are owner-supplied and I could not check them. I cannot see which model I am running on. The spec asks for a model different from the one that wrote packages/core, so the owner must confirm that.

## What I read

**Must-read files (all read in full):**
- packages/core/src/case-machine.prop.test.ts
- packages/core/src/case-machine.model.prop.test.ts
- test/log-fixtures.ts
- test/fc.ts
- scripts/hygiene.mjs (TITLE_EXEMPT, checkTestTitles, checkDiagrams and the rest of the file)
- scripts/hygiene-titles.test.ts
- docs/ARCHITECTURE.md
- README.md
- packages/core/src/apply-action.prop.test.ts (the whole file, including the type fix near L93)

**Other files, read in full:**
- Core implementation: apply-action, append-event, verify-chain, decide, reduce-case, sha256-hex, event-hash, read-event, parse-log, case-transitions, select-helpline, head-hash, machine-config, validate-draft, canonical-json, index.ts.
- Core tests: core-purity.test.ts, exports-covered.test.ts, exports-gap.prop.test.ts.
- Hardening and CI: packages/core/package.json, apps/web/security-headers.mjs, apps/web/index.html, apps/web/src/trusted-types.ts, .github/workflows/ci.yml.
- The wave 10 review.

**Partly read or not read:**
- docs/DECISIONS.md: only the D100 lines found by search (L36, L311-326).
- foundation requirements.md, design.md and tasks.md: only search matches, not read through.
- Not read:
  - case-event.ts, case-state.ts, core-error.ts and result.ts.
  - The other core test files.
  - apps/web/src/register-worker.ts.
  - scripts/check-stages.mjs.
  - netlify/, packages/packs/ and packages/ui-kit.
  - The e2e tests.

I did not verify two things:
- That `npm run check` includes the traceability stage.
- Whether packages/packs really has "data files only".

## Architecture checks

**Core purity (R3.3, R7.3, R7.4):**
- Core imports are relative, or only `@noble/hashes/sha2.js` and `utils.js`. core-purity.test.ts enforces this on the flat src directory.
- Search found no `Date.now`, `Math.random`, `new Date`, `performance.now`, `crypto.`, `process.`, `fetch(` or `localStorage` in core sources.
- Time enters through `appendEvent(log, draft, now)` and `applyAction(..., now, config)`. Randomness does not enter at all.
- The only runtime dependency is `@noble/hashes` at exact 2.4.0. I did not check that this version exists on npm.
- No file in apps/ imports core. This matches the "planned" labels in the diagrams.

**Hash chain:**
- Each event hash is sha256Hex("clawback-hour/event/v1\n" + canonicalJson of the event without its hash). Each event carries `prevHash` and a contiguous `seq`.
- `verifyChain` checks shape, seq, link and recomputed hash, and rejects duplicate ids.
- `reduceCase` verifies first, then replays every event through `decide`.
- `applyAction` does not mutate the log. A repeated id with the same content returns the same log. A repeated id with different content is `E-EVENT-CONFLICT`.
- Logs are append-only by construction. No code edits or removes an event.

**Test independence (R11.8):**
- test/log-fixtures.ts imports only `canonicalJson` and `sha256Hex` as values.
- It never calls appendEvent, verifyChain, parseLog, reduceCase, decide or applyAction.
- The reference model `modelStep` is a separate implementation of the rules.
- The model test (P19) uses `fc.commands` and `fc.modelRun`. It covers every command kind named in R11.1 (open, complete step, confirm fact, set deadline, start tracking, close, duplicate tap, export then import).
- It checks the R11.2 invariants after every command:
  - the helpline is always selectable;
  - prerequisites are met;
  - deadlines never go back;
  - the chain is valid;
  - the real state equals the model state;
  - the phase rank never decreases.
- The tests do not look gamed. No test is skipped, weakened or special-cased.

**Naming and structure:**
- Files are kebab-case and one concept per file. Property tests are `*.prop.test.ts`, as structure.md requires.
- Test titles carry `foundation R<x.y>:` IDs.

**Security headers and CSP:**
- security-headers.mjs is the single source for the headers: Netlify `_headers`, `vite preview` and the tests.
- The CSP has no `unsafe-inline`, no `unsafe-eval` and no third-party hosts. It sets `default-src 'none'`, `require-trusted-types-for 'script'` and `trusted-types clawback`.
- Permissions-Policy denies camera, microphone and geolocation.
- The Trusted Types policy refuses HTML and script from strings. It allows script URLs only on the exact same origin over http(s), and it excludes `blob:`.
- The code feature-detects `window.trustedTypes` (D96b).
- COOP is dropped only when `CLAWBACK_LHCI=1`, and only in preview. `dist/_headers` always carries it. This is documented in the file.
- index.html has no inline script and no third-party script.

**CI workflow:**
- `.github/workflows/ci.yml` pins every action to a commit SHA and sets `permissions: contents: read`.
- Commit and PR title text goes in through `env:`, not by interpolation into the shell.
- Failure-only artifacts are uploaded.
- Nothing in it ran. The owner did not run `check:ci`.

## Wave 10 findings 5 to 11

| # | Status | Evidence |
| --- | --- | --- |
| 5 TITLE_EXEMPT | **Owner decision, still open** | See the paragraph below the table. |
| 6 exports-covered whole-word check | Still open | exports-covered.test.ts L11-16 still matches a name in any comment or import, so a trivial name like `ok` can be satisfied by a mention. exports-gap.prop.test.ts does add real tests for `decide` and `EVENT_TYPES`. |
| 7 vacuous R10.1 half | Still open | exports-gap.prop.test.ts L90-93 asserts only inside `if (!LEGAL[phase].includes(type))`. The legal-phase half is covered elsewhere (case-machine.prop.test.ts R10.2 and R10.1, and the model test), so the gap is real but low risk. |
| 8 Prettier width near L157 | Fixed on owner evidence | The owner reports `npm run format` changed no file. I cannot check this. |
| 9 README "must be told within 3 working days" | Still open | README L15-17 still says "the bank must be told within 3 working days for zero liability (RBI)". It has no source or asOf shown. Tracked as T-072 item 5. See legal-safety rule 2 and the README "statistics only from verified facts" line. |
| 10 checkDiagrams and TITLE_ID looseness | Still open | The README check still counts at least three mermaid blocks and the link text. TITLE_ID still matches an ID in any quoted string, and one matching title covers the whole file (a test asserts this behaviour). |
| 11 "no shrunk failure recorded" claim | Fixed | Search of docs/FRICTION_LOG.md and docs/kiro-journal.md finds "shrunk" only in an unchecked template line (journal L23). The claim is consistent. |

Wave 10 findings 1 to 4 (the blocker and two majors) are fixed by my reading:
- `TITLE_EXEMPT` is now an array of `{path, reason}` objects. `JSON.stringify` of it is well over path length + 20, so the hygiene-titles test should pass.
- ARCHITECTURE.md and README.md label the web-to-core, web-to-packs and web-to-storage edges as planned. No code in apps/ imports core.
- No core-to-packs edge is drawn.
- The component diagram now lists event-hash.ts and read-event.ts.

**TITLE_EXEMPT (owner decision).**
- The exemption is one exact path, `scripts/transcripts.test.ts`, with a written reason. That test belongs to D93b, not the foundation spec.
- It cannot widen without a code change in a file that is itself tested.
- A test checks that the exempt path passes and a D-number title does not pass elsewhere.
- I find it acceptable as a temporary measure, on three conditions: the owner records it as a decision, it is removed when T-070 item 4 gives that file an ID format, and the list stays at one entry.
- I cannot approve it on the owner's behalf.

## New findings

**Major**
1. **Requirement R19 (seed and setup) is unmet.** Task 9.4 is SKIPPED. Root `setup`, `dev`, `preview` and `seed:demo` are echo stubs. Foundation cannot be called complete while this stands. Either the owner records the cut or the work is done. Source: tasks.md 9.4, the wave 10 review and journal L242.
2. **The completion gates were never run.** Only `npm run check` is reported green. No `check:ci`, build, size budget, e2e, axe or Lighthouse result exists. ci.yml and the CSP e2e (R12.7) depend on them. I could not verify R4.3, R5, R12.7 or the budget requirements. Source: owner statement, ci.yml, and tasks.md 3.3 (unticked).

**Minor**
3. **README says things in the present tense that are not built.**
   - "Pure TypeScript `core` shared by all channels" (Architecture section). Only one channel exists, and the shell does not import core.
   - "A sealed case record anyone can verify (SHA-256 Case Seal)" (comparison table). The seal is not built.
   - The Proof table is honest (all rows Planned). These two lines conflict with D65 ("never mark unbuilt work Built") and the README's own "Status" line.
4. **tasks.md ticks are stale.** Items 3.3, 5.3, 5.5 and 6.2 are still unticked, although code exists and the owner now reports green. Ticking needs the owner's run output. This blocks R15 traceability evidence, not correctness.

**Info**
5. **D100 wording is stale (T-075).** The AGENTS.md, tech.md, structure.md and ai-boundaries.md wording, my own prompt, and the AI parts of docs/ARCHITECTURE.md and README.md all say AI runs "only in netlify/functions" or "the only place AI is called". These include ARCHITECTURE.md's Functions container and Flow B. I treated D100(b) as in force and did not fail on this. The foundation contains no AI code, and the diagrams label these parts "planned".
6. `appendEvent` is exported and does not check the state machine. A caller could store an illegal event. `reduceCase` rejects the log on replay, so the harm is caught, but the guard lives only in `applyAction`. Worth stating in the docs.
7. `applyAction` verifies the chain twice (once directly, once in `reduceCase`). This is a cost question only.
8. `modelStep` mirrors `decide`'s structure. It is independently written and the tests are sound. Both derive from the same spec text, so a misreading of the spec would pass both.
9. CSP `style-src 'self'` blocks inline `style` attributes. This is fine for the empty shell. Later UI work must avoid them.
10. The purity test checks import specifiers only. Banned globals rely on ESLint (R3.3), which I did not read.
11. The process deviation (lead edited the 3-line type fix in `apply-action.prop.test.ts`; reviewer reports saved as condensed copies) is recorded in kiro-journal L243. The fix itself is a null-narrowing change and is correct.

## Counts by severity

| Blocker | Major | Minor | Info |
| --- | --- | --- | --- |
| 0 | 2 | 6 (open from wave 10: #5, #6, #7, #9, #10; new: #3, #4) | 7 |

I count #5 within the 5 open wave 10 items, so the minor total is 7 if #3 and #4 are added to those five. Using that count, Minor = 7.

FAIL

Reasons:
- Task 9.4 is skipped and R19 (seed and setup) is unmet, so foundation is not complete.
- Only `npm run check` is reported green. `check:ci`, build, size budget, e2e, axe and Lighthouse were not run, so the CSP e2e (R12.7) and the budget requirements are unverified.
- Several files in scope were not read (design.md, requirements.md and tasks.md only by search; register-worker.ts, check-stages.mjs, the remaining core files and tests). I cannot give PASS for them.
- The TITLE_EXEMPT exemption still needs the owner's decision.
- Five wave 10 minor findings (#5, #6, #7, #9, #10) remain open.
- The README makes present-tense claims about unbuilt features, and tasks.md ticks lag the owner's reported green.
- No blocker was found. Core is pure, the log is append-only and hash-chained, core imports nothing from apps/ or netlify/, and the reviewers' failure is about completeness and evidence, not design.
