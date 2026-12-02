# Implementation Plan: Foundation

Status (27 Nov 2026): Open boxes were never ticked: a box is ticked only after an owner run, and none were back-filled. The shipped code is covered by CI on dev.

## How to run this plan

- Branch: `kiro/foundation`. One task = one commit (or PR if the owner wants smaller PRs). Never push to `main`.
- Run in waves (see the graph). Stop and report after each wave (`credits-budget.md`).
- Red, then green: tasks marked **REQUIRED PROPERTY TESTS** are written first and must fail for the right reason before the matching implementation task starts. They are never optional and never skipped.
- No task is marked done until its command was run and the output was seen. Record real output in the task notes.
- Commit messages carry the spec and task id and requirement IDs, for example `feat(core): hash chain (spec foundation, task 5.3, foundation R8.4)`.
- Drafted outside Kiro? Say so in the commit and in `docs/kiro-journal.md`.

## Dependency graph (waves)

| Wave | Tasks (can run in parallel) | Needs |
| --- | --- | --- |
| 1 | 1.1 | none |
| 2 | 1.2, 9.2 | 1.1 |
| 3 | 2.1, 2.2 | 1.2 |
| 4 | 3.1, 3.2, 4.1, 4.2, 7.1, 9.3 | 2.1, 2.2 |
| 5 | 4.3, 4.4, 5.1, 7.2 | wave 4 |
| 6 | 4.5, 5.2, 5.4, 6.1, 7.3, 7.4, 7.6 | wave 5 |
| 7 | 5.3, 6.2, 7.5 | wave 6 |
| 8 | 6.3, 3.3 | wave 7 |
| 9 | 5.5, 8.1 | wave 8 |
| 10 | 6.4, 8.2, 9.1, 9.4, 9.5 | wave 9 |
| 11 | 8.3 | wave 10 |
| 12 | 8.4 | wave 11 |

```mermaid
flowchart TD
  T11[1.1 root files] --> T12[1.2 workspace packages]
  T12 --> T21[2.1 ESLint + Prettier]
  T12 --> T22[2.2 Vitest + fast-check]
  T21 --> T31[3.1 gate runner]
  T22 --> T31
  T22 --> T32[3.2 env example + guard]
  T22 --> T41[4.1 Result + CoreError]
  T22 --> T42[4.2 sha256 property tests REQUIRED]
  T22 --> T71[7.1 security headers source]
  T41 --> T44[4.4 canonicalJson property tests REQUIRED]
  T41 --> T51[5.1 event types + stubs]
  T42 --> T43[4.3 sha256 impl]
  T44 --> T45[4.5 canonicalJson impl]
  T71 --> T72[7.2 web shell + PWA]
  T21 --> T72
  T51 --> T52[5.2 hash chain property tests REQUIRED]
  T43 --> T52
  T51 --> T54[5.4 reducer property tests REQUIRED]
  T51 --> T61[6.1 machine config + transitions]
  T52 --> T53[5.3 chain impl]
  T45 --> T53
  T61 --> T62[6.2 state machine + model-based tests REQUIRED]
  T51 --> T62
  T62 --> T63[6.3 decide impl]
  T53 --> T63
  T54 --> T55[5.5 reducer + applyAction impl]
  T63 --> T55
  T55 --> T64[6.4 purity, coverage, regressions]
  T72 --> T73[7.3 Playwright + axe + e2e]
  T72 --> T74[7.4 budgets script]
  T32 --> T74
  T72 --> T76[7.6 Lighthouse CI]
  T73 --> T75[7.5 slow 3G e2e]
  T74 --> T75
  T31 --> T33[3.3 check:ci wiring]
  T73 --> T33
  T75 --> T33
  T76 --> T33
  T33 --> T81[8.1 CI workflow]
  T55 --> T82[8.2 docs]
  T75 --> T82
  T64 --> T83[8.3 independent review]
  T81 --> T83
  T82 --> T83
  T83 --> T84[8.4 final verification]
  T11 --> T92[9.2 SECURITY.md + CODEOWNERS]
  T22 --> T93[9.3 commit message check]
  T93 --> T81
  T55 --> T91[9.1 C4 + data-flow diagrams]
  T72 --> T91
  T55 --> T94[9.4 setup + demo seed]
  T31 --> T94
  T75 --> T95[9.5 test-title check]
  T55 --> T95
  T91 --> T83
  T92 --> T83
  T94 --> T83
  T95 --> T83
```

## Tasks

- [x] 1. Workspace scaffold
  - [x] 1.1 Root files (wave 1)
    - Create root `package.json` (private, workspaces per R1.1, engines Node 24 / npm 11, scripts stubs), `.npmrc` (`save-exact=true`), `.nvmrc`, `tsconfig.base.json` (R1.3), `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `netlify.toml` (publish `apps/web/dist`, functions `netlify/functions`; no headers in it).
    - Keep existing `.gitignore`; confirm `.kiro/` is not ignored and `.env*` is (except `.env.example`).
    - Verify: `npm install` runs; show output. Install adds exact versions only.
    - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6_
  - [x] 1.2 Workspace packages (wave 2)
    - Create `package.json` + `tsconfig.json` (+ empty `src/index.ts`) for `packages/core`, `packages/packs`, `packages/ui-kit`, `apps/web`, `netlify/functions`. Do not touch `packages/packs/*.json`.
    - Verify: `npm ls --workspaces` lists the five names; `npm run typecheck` runs (stub script) and passes.
    - _Requirements: 1.2, 1.6, 1.7_

- [x] 2. Tooling
  - [x] 2.1 ESLint and Prettier (wave 3)
    - Flat config with `typescript-eslint` strict type-checked, `--max-warnings 0`; core bans (R3.3), web Trusted Types bans (R3.4), no default exports, test-file override for `node:` imports in core tests only, and the import allowlist for `@noble/hashes/sha2.js` and `@noble/hashes/utils.js` only. Scripts `lint`, `format`, `format:check`, `typecheck`.
    - Add two tiny fixture tests (temporary files, deleted after) proving each ban fires: show the failing lint output, then remove the fixtures.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_
  - [x] 2.2 Vitest, fast-check, network guard, coverage (wave 3)
    - Root `vitest.config.ts` with a project per workspace; `test/fc.ts` helper (`FC_NUM_RUNS`, `FC_SEED`); `test/network-guard.ts` for `core` and `packs` raising `GATE-NET`; v8 coverage with 90 threshold on `packages/core/src/**` (threshold takes effect once code exists).
    - Test first: a test that calls `fetch` inside the core project and expects the `GATE-NET` failure.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.7_

- [x] 3. Gates and hygiene
  - [x] 3.1 Gate Runner and stage registry (wave 4)
    - Test first (`scripts/check.test.ts`): property test for P23 runner part (stop at first failure, exit code iff failure) with an injected fake spawn.
    - Implement `scripts/check.mjs` and `scripts/check-stages.mjs`; wire `npm run check`; implement `scripts/hygiene.mjs` for exact pins and kebab-case names (with tests for `GATE-PIN`).
    - Verify: `npm run check` prints one PASS/FAIL line per stage; show output.
    - _Requirements: 4.1, 4.2, 4.4, 4.5, 4.6, 4.7, 1.5_
  - [x] 3.2 `.env.example` and env guard (wave 4)
    - Test first: property test for P23 env part (value valid iff empty or `<placeholder>` and not key-like) and example tests for a tracked `.env` file.
    - Create `.env.example` with the names in R6.2, grouped and commented (names only). Implement `scripts/env-guard.mjs` (reads `.env.example` and `git ls-files` only). Add it to the `hygiene` stage.
    - Never open or print any `.env` file.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  - [x] 3.3 `check:ci` wiring (wave 8)
    - Ticked 2 Dec 2026: `package.json` has `check:ci` (`node scripts/check.mjs check:ci`), and CI run 46165256364 on PR #74 passed e2e (174 tests) and the budgets stage (README numbers table, owner report). The Lighthouse stage passed on 14 Nov 2026 (`docs/evidence/foundation-checks-2026-11-14.md`); no later Lighthouse score is claimed.
    - Note (15 Nov, pass F2): still NOT ticked. The owner ran `npm run check:ci` at commit 9a49aaa and reported PASS lines for build, budgets, e2e and lhci (durations in ms; see `docs/evidence/check-ci-2026-11-15.md`). The earlier stage lines were not visible to the owner, so "`check` ran first, then the four stages" is not shown, and no run output was pasted into the repo. The 14 Nov hand run (`docs/evidence/foundation-checks-2026-11-14.md`) has no commit id. Tick after the full stage output is pasted with a commit id (wave 12 CA12-29, CA12-32).
    - Note (15 Nov, records pass): NOT ticked. The task has no Verify line, and the owner-run `npm run check` does not run the `build`, `budgets`, `e2e` or `lhci` stages that this task registers. Wave 11 also found `check:ci` never run (8.3 verdict).
    - Register `build`, `budgets`, `e2e`, `lhci` stages after `check` in the registry; add the scripts; add a runner test that `check:ci` runs `check` first and nothing runs after a failure.
    - _Requirements: 4.3, 4.5, 4.6_

- [x] 4. Core primitives
  - [x] 4.1 Result and CoreError (wave 4)
    - Test first: example tests that `CoreError` has only `code`, `index?`, `path?` and codes are the closed set.
    - Implement `result.ts`, `core-error.ts`.
    - _Requirements: 14.1, 14.2, 14.3_
  - [x] 4.2 **REQUIRED PROPERTY TESTS** `sha256Hex` (wave 4)
    - Write `sha256-hex.prop.test.ts` (P1): NIST vectors (empty, `abc`, 448-bit, one million `a`) and equality with `node:crypto` for generated bytes and strings. Stub `sha256Hex` so the tests fail first. Show the red run.
    - _Requirements: 7.1, 7.2_
  - [x] 4.3 Implement `sha256Hex` with `@noble/hashes` (wave 5)
    - Install `@noble/hashes` in `@clawback/core` at an exact version (planned 2.4.0; confirm the latest on npm and that `npm ls` shows no extra dependency). Wrapper only: `bytesToHex(sha256(typeof input === 'string' ? utf8ToBytes(input) : input))`, importing from `@noble/hashes/sha2.js` and `@noble/hashes/utils.js`. No own SHA-256 code, no `node:` imports, no banned globals. Make P1 green (NIST vectors and `node:crypto` cross-checks stay); show output.
    - _Requirements: 7.1, 7.2, 7.3_
  - [x] 4.4 **REQUIRED PROPERTY TESTS** `canonicalJson` (wave 5)
    - Write `canonical-json.prop.test.ts` (P2, P3): key-order invariance, round trip, rejection of non-JSON values. Show the red run.
    - _Requirements: 7.5, 14.1_
  - [x] 4.5 Implement `canonicalJson` (wave 6)
    - Sorted keys by UTF-16 code unit order, no whitespace, `E-EVENT-INVALID` for the rejected kinds. Make P2 and P3 green.
    - Note (13 Nov): 9/9 canonicalJson tests green. One fixture bug fixed in the test helper `permuteKeys` (plain assignment dropped an own `__proto__` key; now uses `defineProperty`). No assertion was changed.
    - _Requirements: 7.5_

- [x] 5. Core event log, hash chain, reducer
  - [x] 5.1 Event types, draft validation, state types (wave 5)
    - Add `case-event.ts` (types, `GENESIS_HASH`), `validate-draft.ts` (strict payloads, R8.1, R8.7, fact value rule R9.3), `case-state.ts`, `machine-config.ts` types. Add stubs (throwing `not implemented`) for `appendEvent`, `verifyChain`, `headHash`, `parseLog`, `reduceCase` so the next tests compile.
    - Test first: example tests for each payload rule; P10 property test for `validateDraft` (closed shape).
    - _Requirements: 8.1, 8.2, 8.7, 9.3_
  - [x] 5.2 **REQUIRED PROPERTY TESTS** hash chain (wave 6)
    - Note (13 Nov): 33 tests in 3 files written; red run shown (33 fail with `not implemented`). Fixtures in `test/log-fixtures.ts` re-hash per R8.3. They turn green in 5.3.
    - Write `append-event.prop.test.ts`, `verify-chain.prop.test.ts`, `parse-log.prop.test.ts` for P4, P5, P6, P7, P8, P9, P20. Expectations come from the rules (edit one field, expect failure at or before that index), not from calling `verifyChain` to compute the expected value. Show the red run.
    - _Requirements: 8.3, 8.4, 8.5, 8.6, 8.8, 8.9, 8.10, 8.11, 11.3, 11.8, 14.3_
  - [x] 5.3 Implement `hashEvent`, `appendEvent`, `verifyChain`, `headHash`, `parseLog` (wave 7)
    - Note (15 Nov, records pass): ticked on the owner-run fact that `npm run check` on 15 Nov 2026 printed "unit stage 12648 ms (duration, not a test count)", so the 5.2 tests (which run in the `core` project of the unit stage) are green. Kiro did not see per-file output, only the stage line as relayed by the owner.
    - Hash input per design. No mutation; idempotent by `id`. Make 5.2 green; show output. If a test fails, fix the code; never weaken the test.
    - _Requirements: 8.2, 8.3, 8.4, 8.5, 8.6, 8.8, 8.9, 8.10, 8.11_
  - [x] 5.4 **REQUIRED PROPERTY TESTS** reducer (wave 6)
    - Note (13 Nov): 8 tests written (P11, P12, P13, P25, idempotent applyAction); red run shown (8 fail with `not implemented`). Reference model and legal-sequence generator are in `test/log-fixtures.ts`. They turn green in 5.5.
    - Write `reduce-case.prop.test.ts` for P11, P12, P13 (build forged logs by re-hashing), plus P25 (undo by replay: `reduceCase` of every prefix equals the state recorded while building the log, prefix hashes unchanged), and a fixture generator of legal action sequences from a generated `MachineConfig`. Show the red run.
    - _Requirements: 9.1, 9.2, 9.4, 9.5, 9.6, 11.2, 15.1_
  - [x] 5.5 Implement `reduceCase` and `applyAction` (wave 9)
    - Note (15 Nov, records pass): ticked on the owner-run fact that `npm run check` on 15 Nov 2026 printed "unit stage 12648 ms (duration, not a test count)". The 5.4 files and the 6.2 files (`case-machine.prop.test.ts`, `case-machine.model.prop.test.ts`) exist in `packages/core/src` and are matched by the `core` project include pattern, so they are part of that run. Kiro did not see per-file output. Task 6.2 itself stays unticked (see 6.2). Tracked as T-072.
    - Note (14 Nov, wave 9): code exists (`reduce-case.ts`, `apply-action.ts`) and `apply-action.prop.test.ts` was added (R10.2, R10.9; characterisation, not red). NOT ticked: no run output yet. Update (14 Nov, wave 10): the 6.2 tests now exist (`case-machine.prop.test.ts`, `case-machine.model.prop.test.ts`), so the clause "make 6.2 (P14 to P19) green" can be checked once the human runs them. Not ticked until the human reports green results. Tracked as T-072.
    - `reduceCase`: `verifyChain`, then fold through `decide` (from 6.3) and a pure `applyEvent`. `applyAction`: reduce, duplicate check by `id` first, then `decide`, then `appendEvent`; denied or invalid actions leave the log unchanged. Make 5.4 (P11, P12, P13) and 6.2 (P14 to P19) green; show output.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 10.2, 10.9_

- [ ] 6. Core state machine (Deferred after the hackathon: 6.2 and 6.4 are open, see below)
  - [x] 6.1 Machine config, transitions table, helpline (wave 6)
    - Note (13 Nov): red run shown (7 fail, `validateMachineConfig is not a function`), then 11/11 green.
    - Test first: P21 (`validateMachineConfig` exact) and P16 (`selectHelpline`). Implement `machine-config.ts` validation, `case-transitions.ts` (`CASE_TRANSITIONS`, `Phase`, `phaseRank`), `select-helpline.ts`. Add stub signatures for `decide` and `applyAction`.
    - _Requirements: 10.1, 10.6, 10.10, 10.11_
  - [ ] 6.2 Deferred after the hackathon: the tests exist and pass in CI, but the "show the red run" step cannot be met (they are characterisation tests); the owner decides whether to rewrite the Verify line. **REQUIRED PROPERTY TESTS** state machine and model-based test (wave 7)
    - Note (15 Nov, records pass): NOT ticked. The Verify text is "Show the red run", and no red run was ever seen because `decide` and `applyAction` already existed (characterisation tests). The owner-run "unit stage 12648 ms (duration, not a test count)" shows the tests are green, which satisfies 5.5, not this line. Decision for the owner: either accept the characterisation and rewrite the Verify line, or leave this open. Kiro does not change the Verify line.
    - Note (14 Nov, wave 10): both files written (P14, P15, P17, P18 and P19). NOT run, no red run seen: `decide` and `applyAction` already existed, so these are characterisation tests, not red-first. Left unticked until the human reports results. Prettier may need `npm run format` on both files.
    - `case-machine.prop.test.ts` for P14, P15, P17, P18; `case-machine.model.prop.test.ts` using `fc.commands` and `fc.modelRun` for P19 with the commands in R11.1 and the invariants in R11.2. The reference model is a separate simple object in the test, not a call into the code under test. Show the red run.
    - _Requirements: 10.2, 10.3, 10.4, 10.5, 10.7, 10.8, 10.9, 11.1, 11.2_
  - [x] 6.3 Implement `decide` (wave 8)
    - Ticked 2 Dec 2026: the example tests `decide.test.ts` and `decide-own-keys.test.ts` exist (note below) and the property tests are green inside CI run 46165256364 (3307 tests in 269 files, owner report).
    - Note (15 Nov, pass F2): NOT ticked, on purpose. Its Verify line has two parts. Part 1, example unit tests: `packages/core/src/decide.test.ts` and `decide-own-keys.test.ts` exist and have example cases for R10.1, R10.3, R10.4, R10.5, R10.7, R10.8 and R10.9 (checked by reading test names only; not matched row by row to `CASE_TRANSITIONS`). Part 2, "the property tests turn green in 5.5": the only evidence is the owner's relayed unit stage durations (12648 ms before F1, 10936 ms after the F1 lint fix; milliseconds, not test counts). Kiro has seen no Vitest summary or per-file output, and ran nothing. Tick this after the owner pastes the Vitest summary lines from one `npm run check` run. 5.5 stays ticked on the owner-run fact recorded in its own note; that is why 5.5 is ticked while 6.3 is open (wave 12 CA12-31).
    - Pure guard over `(state, draft, config)`: transition table, prerequisites, repeated steps, deadline order, critical-step completion to `BOUND`, terminal `CLOSED`. Returns the next phase or `E-TRANSITION-DENIED`. Unit-test it with example cases from the design table; the property tests turn green in 5.5.
    - _Requirements: 10.1, 10.3, 10.4, 10.5, 10.7, 10.8, 10.10_
  - [ ] 6.4 Deferred after the hackathon: the simulation that a lowered coverage fails the `unit` stage was never run (note below). Purity, export coverage, regressions, coverage threshold (wave 10)
    - Note (14 Nov, wave 10): `core-purity.test.ts`, `exports-covered.test.ts` and `exports-gap.prop.test.ts` (gap tests for `EVENT_TYPES` and `decide`) written; characterisation, not red-first; NOT run. No shrunk failure exists in the friction log or journal, so no `regression:` test was added. NOT done: the 90% threshold simulation (needs a run, human step). Unticked.
    - `core-purity.test.ts` (P22): scan core imports (only the two `@noble/hashes` entry points allowed) and check `package.json` lists exactly one runtime dependency, `@noble/hashes`, with an exact version. `exports-covered.test.ts` (R11.4). Pin every shrunk failure found so far as `regression:` example tests. Confirm the 90% threshold fails the `unit` stage when lowered coverage is simulated, then restore.
    - Any real bug the properties caught: log it in `docs/FRICTION_LOG.md` (D57).
    - _Requirements: 3.3, 7.3, 7.4, 7.6, 11.4, 11.5, 11.6, 11.7_

- [ ] 7. Web shell, headers and budgets (Deferred after the hackathon: 7.5 is open, see below)
  - [x] 7.1 Security headers source (wave 4)
    - Test first: example tests that the CSP has every required directive and none of `'unsafe-inline'`, `'unsafe-eval'`, `*`, `http:` or a host (R12.2, R12.3, R12.5, R12.6) and sends no `Access-Control-Allow-Origin`.
    - Implement `apps/web/security-headers.mjs` (`securityHeaders`, `toNetlifyHeaders`).
    - _Requirements: 12.1, 12.2, 12.3, 12.5, 12.6_
  - [x] 7.2 Web shell, PWA, Trusted Types policy (wave 5)
    - Vite + React shell per R13.1; `clawback` Trusted Types policy created before render (R12.4); worker registration through the policy; `vite-plugin-pwa` prompt mode with `clientsClaim` off (R13.9); manifest and placeholder icons via `scripts/make-icons.mjs` (R13.7); Vite plugin writes `dist/_headers` and applies headers to `vite preview` (R12.7). Test first: unit tests for the policy (refuses `createHTML` and `createScript`, allows same-origin script URL only).
    - Verify: `npm run build -w @clawback/web` succeeds; show output.
    - Notes (13 Nov): source, policy tests (6/6 pass) and the client bundle are done (Vite built `index.html`, CSS, JS 68.92 kB gzipped, `manifest.webmanifest`, `_headers`, icons). NOT done: `sw.js` was not generated because loading `rollup` (native addon, used by `workbox-build`) hangs in the Kiro sandbox. Run `npm run build` outside the sandbox and confirm `dist/sw.js` exists before ticking this task.
    - Note (13 Nov, later): service worker built and checked outside the sandbox (`dist/sw.js` exists).
    - _Requirements: 12.4, 12.7, 13.1, 13.7, 13.9_
  - [x] 7.3 Playwright, axe, end-to-end tests (wave 6)
    - Note (14 Nov): verified outside the sandbox by the human, 14 Nov 2026. Result: e2e 7/7 passed (incl. R13.8 offline reload; axe no violations). See `docs/evidence/foundation-checks-2026-11-14.md`.
    - `playwright.config.ts` (R2.5), axe fixture (R2.6), specs: headers present on `/`, `/sw.js`, manifest; no `securitypolicyviolation`; `innerHTML = 'x'` throws; no horizontal scroll at 360 px; reload offline renders the `h1`; all requests same-origin; axe passes.
    - Note (13 Nov): written (`playwright.config.ts`, `e2e/fixtures.ts`, `e2e/shell.spec.ts`; typecheck and lint clean). NOT run: the sandbox blocks it (F-012). Left open. Run `npm run e2e` outside the sandbox (set `PW_CHROME_CHANNEL=chrome` to use installed Chrome).
    - _Requirements: 2.5, 2.6, 12.7, 12.8, 13.2, 13.8, 13.10_
  - [x] 7.4 Bundle-size gate with size-limit (wave 6)
    - Note (13 Nov): `npm run size` on the existing build: 68.03 kB gzipped, limit 200 kB, pass. With the limit lowered to 1000 B: `GATE-BUDGET`, 68.03 kB vs 1 kB, exit 1; reverted. `bundle-scan`: clean. Honest gap: the P24 test was written before the code but I did not run a separate red run. The build itself could not be re-run in the sandbox (F-010), so `manifest: true` is set in the Vite config but the measured manifest comes from the earlier build outside the sandbox.
    - `budgets.json`; test first P24 with generated manifests for `scripts/initial-js.mjs` (`listInitialJs`). Install `size-limit` and `@size-limit/file` at the same exact version (planned 14.3.0; confirm on npm). Write `.size-limit.mjs` (limit from `budgets.json`, `gzip: true`, throws on missing manifest or empty list) and set Vite `build.manifest: true`. Add `scripts/bundle-scan.mjs` (server-only names in `dist`, R6.6). Add scripts `size` and `budgets` (`size` then `bundle-scan`).
    - Prove the gate once: run `npm run size` on the real build and show used and limit; then run it with a temporary oversize fixture or a lowered limit, show `GATE-BUDGET`, and revert the change.
    - _Requirements: 13.3, 13.4, 6.6, 17.1, 17.2, 17.3, 17.4, 17.5_
  - [ ] 7.5 Deferred after the hackathon: no measured LCP number from a slow 3G run is recorded in the docs read. Slow 3G end-to-end test (wave 7)
    - Playwright spec with CDP throttling per R13.5; asserts LCP at most 5,000 ms. Run it and show the measured number.
    - _Requirements: 13.5_
  - [x] 7.6 Lighthouse CI config (wave 6)
    - Note (14 Nov): verified outside the sandbox by the human, 14 Nov 2026. Result: lhci all assertions passed (3 runs, median performance 0.98, accessibility 1). See `docs/evidence/foundation-checks-2026-11-14.md`.
    - `lighthouserc.json` per design; `lhci` script. Run once locally if Chrome is available and show the scores; if not available, say so in the task notes and do not claim a pass.
    - Note (13 Nov): `lighthouserc.json` and `lhci` script written. NOT run (F-012); no score claimed. Left open. Chrome is installed on this machine, so run `npm run lhci` outside the sandbox.
    - _Requirements: 13.6_

- [ ] 8. CI, docs, review, final run (Deferred after the hackathon: 8.3 is open, see below)
  - [x] 8.1 GitHub Actions CI and badge (wave 9)
    - Ticked 2 Dec 2026: pull requests ran `ci.yml` (run 46165256364 on PR #74) and the README shows the CI badge. Not evidenced: that job `ci` is set as a required check in branch protection (an owner step).
    - Note (14 Nov, wave 9): `.github/workflows/ci.yml` and the README badge are written, with action SHAs resolved from the GitHub API on 14 Nov 2026 (checkout v7.0.1, setup-node v7.1.0, upload-artifact v7.0.2). NOT ticked: no pull request has run it, and `scripts/ci-workflow.test.ts` has not been run. Owner step still open: mark job `ci` as required.
    - `.github/workflows/ci.yml` per design (R5.1 to R5.5), including the commit check step from 9.3 (R18.6; PR title through `env:`); resolve and pin action commit SHAs; add the README badge (R5.6). Do not run or claim a CI result until a pull request has actually run it.
    - Owner step (manual): mark job `ci` as a required status check in branch protection.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 17.5, 18.6_
  - [x] 8.2 Docs (wave 10)
    - Ticked 2 Dec 2026: `docs/RELIABILITY.md` has the core error-code rows and covering tests (note below), and the Check and CI have run green since.
    - Note (14 Nov, wave 10): `docs/RELIABILITY.md` has a row per core error code with a covering test name (all Planned until a green run). `the engineering coverage map` untouched: nothing is proven by a run yet. Journal line added. Unticked.
    - Add a row per core error code to `docs/RELIABILITY.md` with the covering test name; update `the engineering coverage map` statuses only for items proven by a run; add one journal line to `docs/kiro-journal.md`.
    - _Requirements: 14.4_
  - [ ] 8.3 Deferred after the hackathon: the wave 11 verdict is FAIL, the wave 13 re-review is not recorded, and the reviewer model difference for `packages/core` is unconfirmed (T-111). Independent review (wave 11)
    - Note (15 Nov, wave 12 and pass F2): wave 12 verdict FAIL (2 Major, 19 Minor in count-architect; night-watch PASS). The code fixes are in commit 19fcae9 (F1) and the documentation fixes are in pass F2; wave 13 re-reviews. The sentence below "task 9.4 skipped so R19 is unmet" is SUPERSEDED: R19 is met by code and tests (wave 12 CA12-30). The reviewer-model confirmation is still OPEN (the IDE shows "Auto"; T-111), so the model difference for `packages/core` is not confirmed.
    - A different agent in a clean context (`safety-reviewer` or `architect`, on a different model for `packages/core`) reviews the diff against this spec and steering, including the `@noble/hashes` dependency and the CSP. The agent that wrote a change never approves it (D90a). Record findings in the PR.
    - Note (15 Nov, wave 11): verdict FAIL, task not ticked. night-watch PASS (0 blocker, 0 major, 5 minor, 6 info). count-architect FAIL (0 blocker, 2 major, 7 minor, 7 info). Majors: task 9.4 skipped so R19 is unmet; only `npm run check` was run (no check:ci, build, size, e2e, axe, Lighthouse). Reviewer models not visible, so the model difference for `packages/core` is unconfirmed. TITLE_EXEMPT: owner decision. Verdict: `docs/evidence/reviews/2026-11-15-foundation-wave-11-verdict.md`; reports: `wave-11-night-watch.md`, `wave-11-count-architect.md`. Files no reviewer read in full: foundation requirements.md, design.md, tasks.md; docs/DECISIONS.md (D100 lines only); apps/web/src/register-worker.ts; scripts/check*; e2e/; vite config, main.tsx, app.tsx; packages/packs; netlify/; remaining core test files; the diff of the 3-line type fix (whole file read).
    - _Requirements: 7.4, 11.8_
  - [x] 8.4 Final verification (wave 12)
    - Ticked 2 Dec 2026: CI run 46165256364 on PR #74 ran the check and check:ci stages green (3307 tests in 269 files, 174 e2e tests, budgets PASS; owner report). Earlier record: `docs/evidence/check-ci-2026-11-15.md`.
    - Note (15 Nov, pass F2): NOT ticked. Owner-run results are recorded in `docs/evidence/check-ci-2026-11-15.md`: `npm run check` PASSED after the F1 lint fix (unit stage 10936 ms (duration)); `npm run check:ci` at commit 9a49aaa printed PASS build 16365 ms, budgets 1510 ms, e2e 14688 ms, lhci 56860 ms (all durations). The earlier stage lines were not visible to the owner and are not in the repo. Still open: the full stage output pasted with a commit id, the first PR run of `ci.yml` (8.1), an owner run of `npm run setup` (T-114), wave 13 review. No test count is stated anywhere; take it from the Vitest summary line.
    - Run `npm run check` and `npm run check:ci`; paste the real stage lines. List anything that did not run and why. Update `the engineering coverage map` and the proof notes only for what passed.
    - _Requirements: 4.1, 4.3, 4.5_

- [x] 9. D91a additions and decision checks (added in revision 2; IDs of groups 1 to 8 are unchanged)
  - [x] 9.1 C4 and data-flow diagrams (wave 10)
    - Ticked 2 Dec 2026: the README embeds the C4 context and container diagrams and links `docs/ARCHITECTURE.md`; the `checkDiagrams` hygiene test runs in CI.
    - Note (14 Nov, wave 10): `docs/ARCHITECTURE.md` written (C4 context, container, component, flows A, B, C); README embeds context, container and flow A and links the file. `checkDiagrams` added to `scripts/hygiene.mjs` with `scripts/hygiene-diagrams.test.ts` written first. NOT run. Mermaid not rendered or checked by any tool; a human must look at the GitHub page once. Unticked.
    - Write `docs/ARCHITECTURE.md` with Mermaid `C4Context`, `C4Container`, `C4Component` (core) and the three `flowchart` data flows from the design, trust boundaries marked, unbuilt boxes marked "planned". Embed the context diagram, the container diagram and flow A in the README, link the file, and mark anything unproven "Planned" (R16.7). Add the diagram check to `hygiene` (test first: a fixture missing a block must fail).
    - Look at the rendered page on GitHub once and note it in the PR; no tool in this spec parses Mermaid.
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6, 16.7_
  - [x] 9.2 `SECURITY.md` and CODEOWNERS (wave 2)
    - Root `SECURITY.md` per design (private reporting, scope, no victim data or secrets in reports, link to `docs/SECURITY.md`, no response-time promise; tone per `tone.md`). `.github/CODEOWNERS` with the paths in R18.2. The owner handle must be confirmed by the owner before commit (assumed `@DataAnalyst-glitch`, seen in the git remote prompt).
    - Owner step (manual): turn on private vulnerability reporting and "require review from Code Owners" in branch protection.
    - _Requirements: 18.1, 18.2_
  - [x] 9.3 Conventional Commits check (wave 4)
    - Test first: P26 property test and example tests (valid and invalid headers, 72-character limit, requirement ID rule, GitHub merge commit ignored, fix hint printed). Implement `scripts/hooks/check-commit-message.mjs` (`checkCommitMessage` plus CLI with `--file`, `--range`, `--title`) and `npm run commit-check` (`origin/main..HEAD`). Do not install any git hook and do not change git config.
    - _Requirements: 18.3, 18.4, 18.5, 18.7_
  - [x] 9.4 `npm run setup` and demo seed data (wave 10)
    - Note (15 Nov, records pass): ticked. Owner-run facts: `npm run check` on 15 Nov 2026 printed "unit stage 12648 ms (duration, not a test count)"; the owner ran `npm run seed:demo` twice and `git status --short` showed `A  demo/cases/hero-golden-hour.json` and `A  demo/cases/just-opened.json` with no second letter, so the two runs wrote identical bytes. Every file named in this task exists in the repo as far as Kiro can see: `scripts/seed-demo.mjs`, `scripts/seed-demo.test.ts`, `scripts/setup.mjs`, `scripts/setup.test.ts`, `demo/cases/hero-golden-hour.json`, `demo/cases/just-opened.json`, and the root scripts `dev`, `preview`, `setup`, `seed:demo` in `package.json`. `npm run setup` was not run (the Verify line makes it optional and owner-agreed). The results of the format, lint, typecheck and hygiene stages were not shown to Kiro separately.
    - Note (14 Nov, wave 10): SKIPPED, nothing written. `scripts/seed-demo.mjs` must import `@clawback/core`, which is TypeScript with extensionless relative imports, and the repo has no TypeScript runner for plain `node` (no `tsx`, and `packages/core/package.json` has no build or `main`). Running it needs a new dependency or a build step, which the spec does not decide. Tracked as T-072.
    - Note (15 Nov, fix wave): owner approved `tsx` 4.23.15 (MIT, exact-pinned devDependency, already installed). Written, NOT run, so NOT ticked: tests `scripts/seed-demo.test.ts` (P27, R19.4 to R19.7 and tsx dev-only checks) and `scripts/setup.test.ts` (R19.1 to R19.3, fake spawn), written before the code; code `scripts/seed-demo.mjs` (run as `node --import tsx scripts/seed-demo.mjs`; imports the core source path because core has no build or `main`) and `scripts/setup.mjs` (reuses `runStages`; `realSpawn` is now exported from `scripts/check.mjs`); root scripts `dev`, `preview`, `setup`, `seed:demo` replaced. MISSING: `demo/cases/*.json`, which only `npm run seed:demo` can create. One reading chosen: the `browser` step runs `npm exec -- playwright install chromium` (same as `npx`, but starts without a shell on Windows). Owner steps: `npm run format`, `npm run seed:demo` (twice, compare), `npm run check`; `npm run setup` is optional because it runs `npm ci`.
    - Test first: P27 (deterministic bytes, logs pass `parseLog` and `reduceCase`, `BOUND` and `GOLDEN_HOUR` cases, `DEMO-` values, no identifier shapes) and a runner-based test of setup step order with a fake spawn. Implement `scripts/seed-demo.mjs`, `demo/cases/*.json` and `scripts/setup.mjs` per design. Setup never touches `.env`, downloads the browser only with `--e2e`, and ends with the `Run the app` and `Check the code` lines. Add the root scripts `dev` and `preview` (Vite in `apps/web`).
    - Verify: run `npm run seed:demo` twice and show identical output; run `npm run setup` once on a clean checkout only if the owner agrees (it installs packages).
    - _Requirements: 19.1, 19.2, 19.3, 19.4, 19.5, 19.6, 19.7, 4.6_
  - [x] 9.5 Test-title traceability check (wave 10)
    - Ticked 2 Dec 2026: `scripts/hygiene-titles.test.ts` exists and the check runs in CI. The `TITLE_EXEMPT` decision (note below) is still the owner's.
    - Note (14 Nov, wave 10): `checkTestTitles` added to `scripts/hygiene.mjs`, tests first in `scripts/hygiene-titles.test.ts`; NOT run. Two test files had no ID title when checked by a file scan: `apps/web/src/main.test.ts` (it has `foundation R13.1 R12.4:` style titles that the rule accepts, so it passes) and `scripts/transcripts.test.ts` (D93b, no foundation requirement exists for it). The second is on an explicit exemption list `TITLE_EXEMPT` instead of inventing an ID. This exemption is a decision outside the spec: owner to confirm (T-072). Unticked.
    - Add the R15.2 rule to `hygiene` (test first with fixture files, one with a `foundation R<x.y>:` title and one without). Fix any spec-owned test whose title lacks an ID.
    - _Requirements: 15.2_

## Coverage of requirements

| Requirement | Tasks |
| --- | --- |
| 1 | 1.1, 1.2, 3.1 |
| 2 | 2.2, 7.3 |
| 3 | 2.1, 6.4 |
| 4 | 3.1, 3.3, 8.4 |
| 5 | 8.1 |
| 6 | 3.2, 7.4 |
| 7 | 4.2, 4.3, 4.4, 4.5, 6.4 |
| 8 | 5.1, 5.2, 5.3 |
| 9 | 5.1, 5.4, 5.5 |
| 10 | 6.1, 6.2, 6.3, 5.5 |
| 11 | 5.2, 5.4, 6.2, 6.4 |
| 12 | 7.1, 7.2, 7.3 |
| 13 | 7.2, 7.3, 7.4, 7.5, 7.6 |
| 14 | 4.1, 5.2, 8.2 |
| 15 | 5.4, 9.5 |
| 16 | 9.1 |
| 17 | 7.4, 8.1 |
| 18 | 9.2, 9.3, 8.1 |
| 19 | 9.4 |
