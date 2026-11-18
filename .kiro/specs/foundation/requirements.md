# Requirements Document: Foundation

## Introduction

The foundation spec builds the engineering base of Clawback Hour: the npm workspaces monorepo, the
test and lint tooling, the two quality gates (`npm run check`, `npm run check:ci`), the pull request CI
workflow, the event-sourced hash-chained case core (D89a, D89b), browser hardening (D89e) and the
mobile budgets (D88). It adds no victim-facing feature. The only UI is an empty installable shell that
proves headers, offline caching and budgets.

Layout and stack come from `structure.md` and `tech.md`. Where those files say "chosen in the foundation
spec", the choice is made in `design.md` (section "Decisions made here").

Requirement IDs use the format `foundation R<x.y>`. In this file, "Requirement 8" has criteria 8.1, 8.2 and
so on; `foundation R8.2` names criterion 8.2.

## Glossary

- **Repository**: the `clawback-hour` git repository and its npm workspaces.
- **Core**: the package `@clawback/core` in `packages/core`. Pure TypeScript, no I/O.
- **Case log**: the append-only array of typed case events. `CaseLog`.
- **Event**: one entry of the case log. It carries the SHA-256 of the previous event (`prevHash`).
- **Head hash**: the hash of the last event, or the genesis hash for an empty log. The Case Seal (D25) will cover it.
- **Reducer**: the pure function that folds a case log into the current case state.
- **Phase**: one state of the case state machine.
- **Machine config**: the pack-derived input to core: steps, prerequisites, critical flags, helpline.
- **Gate Runner**: the script that runs the stages of `npm run check` and `npm run check:ci`.
- **Web Shell**: the minimal React + Vite PWA in `apps/web` with no feature screens.
- **Initial JS**: the entry chunk plus every chunk it imports statically, measured gzipped.

## Requirements

### Requirement 1: Monorepo and strict TypeScript

**User Story:** As a developer, I want one predictable workspace layout with strict types, so that every
later spec lands in the right place and type errors are caught early.

#### Acceptance Criteria

1. THE Repository SHALL be a private npm workspaces monorepo whose root `package.json` declares the workspace globs `packages/*`, `apps/*`, `netlify/functions`, `mcp/*` and `integrations/*`.
2. THE Repository SHALL contain the workspace packages `@clawback/core` (`packages/core`), `@clawback/packs` (`packages/packs`), `@clawback/ui-kit` (`packages/ui-kit`), `@clawback/web` (`apps/web`) and `@clawback/functions` (`netlify/functions`), each with its own `package.json` and `tsconfig.json`.
3. THE Repository SHALL provide `tsconfig.base.json` with `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `noImplicitReturns`, `verbatimModuleSyntax` and `isolatedModules` enabled, and every workspace `tsconfig.json` SHALL extend it.
4. THE Repository SHALL declare `engines` of Node 24 and npm 11 in the root `package.json` and ship an `.nvmrc` with Node 24.
5. WHEN a dependency is added, THE Repository SHALL record an exact version (no `^` or `~`), enforced by `.npmrc` `save-exact=true` and by a check in the Gate Runner that fails on any range in any workspace `package.json`.
6. THE Repository SHALL NOT create `apps/whatsapp`, `mcp/`, `integrations/`, `crew/` or any feature screen in this spec.
7. THE Repository SHALL leave the existing files `packages/packs/in.json`, `us.json` and `gb.json` unchanged.

### Requirement 2: Test tooling

**User Story:** As a developer, I want unit, property, end-to-end and accessibility tests wired from day one,
so that every later task can start with a failing test.

#### Acceptance Criteria

1. THE Repository SHALL run unit tests with Vitest using one root configuration that defines a project per workspace, finding `*.test.ts` and `*.test.tsx` beside source and treating `*.prop.test.ts` as property tests.
2. THE Repository SHALL provide fast-check to `@clawback/core` and `@clawback/packs` tests with a shared helper that sets the run count from `FC_NUM_RUNS` (default 100) and the seed from `FC_SEED` when present.
3. WHEN a test in `@clawback/core` or `@clawback/packs` attempts a network call (fetch, XMLHttpRequest, WebSocket or a socket connect), THE test setup SHALL fail that test with the code `GATE-NET`.
4. THE Repository SHALL collect coverage with the Vitest v8 provider and write reports to the git-ignored `coverage/` folder.
5. THE Repository SHALL provide a Playwright configuration with a Chromium project at a 360 x 640 mobile viewport (touch enabled, device scale factor 2), that builds the Web Shell and serves it with `vite preview`.
6. WHEN an end-to-end test visits a page, THE Repository SHALL scan it with axe-core against the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa`, and SHALL fail the test on any violation.
7. THE Repository SHALL keep Playwright reports, traces and test results out of git.

### Requirement 3: Lint and format

**User Story:** As a developer, I want automatic style and safety rules, so that purity and Trusted Types
rules are enforced by tools and not by memory.

#### Acceptance Criteria

1. THE Repository SHALL lint all TypeScript with ESLint flat config and `typescript-eslint` strict type-checked rules, and `npm run lint` SHALL fail on any warning (`--max-warnings 0`).
2. THE Repository SHALL format with Prettier and provide `npm run format` and `npm run format:check`.
3. IF a file under `packages/core/src` imports from `apps/*`, `netlify/*`, any `node:` built-in, or any package other than the two allowed entry points `@noble/hashes/sha2.js` and `@noble/hashes/utils.js`, or uses the globals `Date`, `Math.random`, `fetch`, `XMLHttpRequest`, `WebSocket`, `localStorage`, `sessionStorage`, `indexedDB`, `process`, `window`, `document`, `crypto`, `performance`, `setTimeout`, `setInterval` or `console`, THEN lint SHALL fail.
4. IF a file under `apps/web/src` uses `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `dangerouslySetInnerHTML`, `eval` or `new Function`, THEN lint SHALL fail.
5. THE Repository SHALL require kebab-case file names for source files and SHALL forbid default exports in `packages/*`.
6. THE Repository SHALL lint `scripts/`, `e2e/` and config files with the same configuration.

### Requirement 4: Quality gates

**User Story:** As a developer, I want one fast command before every commit and one full command in CI,
so that nothing broken reaches a pull request.

#### Acceptance Criteria

1. WHEN a developer runs `npm run check`, THE Gate Runner SHALL run these stages in order: `format`, `lint`, `typecheck`, `hygiene` (exact version pins, kebab-case names, env guard, and the checks in 15.2 and 16.6), `unit` (unit and property tests with coverage), and SHALL stop at the first failing stage.
2. THE `npm run check` command SHALL need no network, no browser and no build output.
3. WHEN a developer runs `npm run check:ci`, THE Gate Runner SHALL run `check` first and, only if it passes, `build`, `budgets`, `e2e` (which includes the axe scans) and `lhci` in that order.
4. THE Gate Runner SHALL read its stages from one ordered registry in `scripts/check-stages.mjs`, so that later specs add stages (secret scan, dependency audit, locale parity, copy lint, trace) without editing the runner.
5. THE Gate Runner SHALL print one line per stage as `PASS <id> <ms>` or `FAIL <id> <ms>` and SHALL exit with a non-zero code if and only if a stage failed.
6. THE Repository SHALL provide the scripts `format`, `format:check`, `lint`, `typecheck`, `test`, `test:prop`, `build`, `budgets`, `e2e`, `lhci`, `check` and `check:ci` in the root `package.json`, plus `dev` and `preview` (the Web Shell), `size`, `commit-check`, `setup` and `seed:demo` (see Requirements 17 to 19).
7. THE Gate Runner SHALL have unit tests for stage ordering, stop-on-failure and exit code.

### Requirement 5: Pull request CI

**User Story:** As a maintainer, I want every pull request checked the same way on a clean machine, so that
"works on my laptop" never reaches `main`.

#### Acceptance Criteria

1. WHEN a pull request targeting `main` is opened, synchronised or reopened, THE CI Workflow SHALL run `npm ci` and `npm run check:ci` on a clean Ubuntu runner with Node 24.
2. THE CI Workflow SHALL request only `contents: read` permission, SHALL use no secrets, SHALL NOT use the `pull_request_target` trigger, and SHALL pin every third-party action to a full commit SHA.
3. THE CI Workflow SHALL cancel superseded runs for the same pull request and SHALL time out after 25 minutes.
4. THE CI Workflow SHALL install Playwright Chromium with its system dependencies before the e2e stage.
5. IF `check:ci` fails, THEN THE CI Workflow SHALL upload `playwright-report/`, `test-results/` and `.lighthouseci/` as artifacts kept for 7 days.
6. THE README SHALL show a status badge for the CI Workflow.

### Requirement 6: Environment template and secret hygiene

**User Story:** As a developer, I want a template that lists variable names only, so that nobody ever
commits or prints a secret.

#### Acceptance Criteria

1. THE Repository SHALL provide `.env.example` at the root, listing variable names only, grouped with comments, each line either `NAME=` or `NAME=<placeholder>`.
2. THE `.env.example` SHALL name at least: `AI_PROVIDER_API_KEY`, `AI_DAILY_SPEND_CAP_USD`, `AI_KILL_SWITCH`, `AI_TIMEOUT_MS`, `RATE_LIMIT_PER_IP_PER_MIN`, `RATE_LIMIT_PER_CASE_PER_MIN`, `DEMO_MODE`, `PACK_SIGNING_PUBLIC_KEY` and `APP_BASE_URL`.
3. IF a value in `.env.example` is not empty and not of the form `<placeholder>`, or looks like a key (contains `sk-`, `AKIA` or `ghp_` anywhere in the value, including inside `<...>`, or a run of 32 or more base64 characters), THEN the `hygiene` stage SHALL fail. (Clarified 15 Nov 2026 after a flaky test, owner decision Option B: the markers are checked anywhere in the value, matching the guard.)
4. IF `git ls-files` lists a file named `.env` or `.env.*` other than `.env.example`, THEN the `hygiene` stage SHALL fail.
5. THE tooling (scripts, Vitest, Playwright, Vite configuration) SHALL NOT open, read, print or copy any `.env` file other than `.env.example`.
6. IF the built bundle in `apps/web/dist` contains the name of any server-only variable listed in `.env.example`, THEN the `budgets` stage SHALL fail.

### Requirement 7: Pure core primitives

**User Story:** As a developer, I want hashing and canonical serialisation inside core with no I/O, so that
the case log is verifiable anywhere and tests run offline.

#### Acceptance Criteria

1. THE Core SHALL export `sha256Hex(input)`, a synchronous function that accepts a string (encoded as UTF-8) or a `Uint8Array` and returns 64 lowercase hex characters, and SHALL compute the digest with `sha256` from the audited `@noble/hashes` package and SHALL NOT contain its own SHA-256 implementation.
2. THE `sha256Hex` function SHALL match the NIST test vectors for the empty message, `abc`, the 448-bit message and one million `a` characters, and SHALL equal `node:crypto` SHA-256 for any generated byte array (the oracle lives in tests only).
3. THE Core `package.json` SHALL list exactly one runtime dependency, `@noble/hashes`, at an exact pinned version (no range), and no other runtime dependency.
4. IF Core source imports anything outside `packages/core/src` other than `@noble/hashes/sha2.js` and `@noble/hashes/utils.js`, THEN a test SHALL fail, in addition to the lint rule in 3.3.
5. THE Core SHALL export `canonicalJson(value)`, which returns a deterministic JSON string with object keys sorted by UTF-16 code unit order and no whitespace, and SHALL return the error `E-EVENT-INVALID` for `undefined`, `NaN`, infinities, functions, symbols, bigints, cyclic values and non-plain objects.
6. THE Core SHALL receive time, identifiers and randomness only as function arguments.

### Requirement 8: Event log and hash chain

**User Story:** As a victim's case, I want every change recorded in order and chained by hash, so that the
whole history can be sealed, exported, imported and proven unchanged.

#### Acceptance Criteria

1. THE Core SHALL define an event as `{ v: 1, seq, id, at, type, payload, prevHash, hash }`, where `seq` is a zero-based integer, `id` is a caller-supplied idempotency key (1 to 64 characters of `A-Z a-z 0-9 _ -`), `at` is a non-negative safe integer (epoch milliseconds) supplied by the caller, and `type` is one of `CASE_OPENED`, `STEP_COMPLETED`, `FACT_CONFIRMED`, `DEADLINE_SET`, `TRACKING_STARTED`, `CASE_CLOSED`.
2. THE first event of a log SHALL have `seq` 0 and `prevHash` equal to the genesis hash (64 `0` characters).
3. THE `hash` of an event SHALL equal `sha256Hex("clawback-hour/event/v1\n" + canonicalJson(event without hash))`.
4. WHEN `appendEvent(log, draft, now)` is called with a valid draft, THE Core SHALL return a new log with the event added at the end and SHALL NOT mutate the input log.
5. WHEN `appendEvent` is called with an `id` already present with the same `type` and `payload`, THE Core SHALL return the input log unchanged (idempotent).
6. IF `appendEvent` is called with an `id` already present with a different `type` or `payload`, THEN THE Core SHALL return the error `E-EVENT-CONFLICT`.
7. IF a draft has a type outside the closed set, an unknown payload key, or a payload value that fails its type rule, THEN `appendEvent` SHALL return `E-EVENT-INVALID`.
8. WHEN `verifyChain(log)` is called, THE Core SHALL check schema, contiguous `seq` from 0, `prevHash` linkage, and recomputed `hash` for every event, and SHALL return `E-CHAIN-BROKEN` with the index of the first bad event.
9. THE Core SHALL export `headHash(log)`, returning the last event hash or the genesis hash for an empty log.
10. WHEN `parseLog(input)` is called with untrusted data (for example imported JSON), THE Core SHALL validate its shape and then run `verifyChain`, and SHALL return a log only if both pass.
11. THE Core SHALL expose no function that edits, removes or reorders events of an existing log.

### Requirement 9: Pure reducer

**User Story:** As a developer, I want the current case state to be a pure function of the log, so that reload,
export, import, undo and idempotency need no extra code.

#### Acceptance Criteria

1. THE `reduceCase(log, config)` function SHALL be pure and total over its inputs: the same inputs give deeply equal output, inputs are not mutated, and it reads no clock, storage or randomness.
2. THE reducer SHALL satisfy the fold law: the state of `log ++ [e]` equals the state transition of the state of `log` with `e`.
3. THE case state SHALL hold only: phase, country, pack version, opened time, completed step ids in order, confirmed facts by key, deadlines by id, closed reason, event count and head hash. A confirmed fact value SHALL be a single line of at most 64 characters, so that pasted messages cannot be stored.
4. WHEN `reduceCase` receives a log, THE Core SHALL first run `verifyChain`, then replay each event through the state machine guard, and SHALL return `E-CHAIN-BROKEN` or `E-TRANSITION-DENIED` for a log that is tampered or that has a valid chain but an illegal sequence.
5. WHEN a log is serialised to JSON, parsed with `parseLog` and reduced, THE state SHALL equal the state of the original log.
6. WHEN the same action is applied twice with the same `id`, THE state SHALL equal the state after applying it once.

### Requirement 10: Case state machine

**User Story:** As a victim in panic, I want the app to never offer a step out of order and never lose the
helpline, so that the case always moves forward safely.

#### Acceptance Criteria

1. THE Core SHALL define the phases `NOT_STARTED`, `GOLDEN_HOUR`, `BOUND`, `TRACKING` and `CLOSED`, with the legal transitions held as one data table (`CASE_TRANSITIONS`): `CASE_OPENED` from `NOT_STARTED`; `STEP_COMPLETED`, `FACT_CONFIRMED` and `DEADLINE_SET` from `GOLDEN_HOUR`, `BOUND` and `TRACKING`; `TRACKING_STARTED` from `BOUND`; `CASE_CLOSED` from `GOLDEN_HOUR`, `BOUND` and `TRACKING`.
2. WHEN `applyAction(log, action, ctx, config)` is called, THE Core SHALL check for a duplicate `id` first (per 8.5 and 8.6), then check the transition guard against the reduced state, and only then append the event.
3. IF a `STEP_COMPLETED` action names a step not in the config, a step already completed under a different `id`, or a step with any prerequisite not yet completed, THEN THE Core SHALL return `E-TRANSITION-DENIED`.
4. WHEN every step flagged critical in the config is completed, THE state SHALL move from `GOLDEN_HOUR` to `BOUND` and SHALL NOT move back.
5. IF a `DEADLINE_SET` action gives an existing `deadlineId` a `dueAt` earlier than its current value, THEN THE Core SHALL return `E-TRANSITION-DENIED`; an equal or later `dueAt` SHALL be accepted.
6. THE function `selectHelpline(state, config)` SHALL return the config helpline for every phase, including `NOT_STARTED` and `CLOSED`, and SHALL NOT depend on the log.
7. WHILE the phase is `CLOSED`, THE Core SHALL return `E-TRANSITION-DENIED` for every action.
8. IF `TRACKING_STARTED` is applied in any phase other than `BOUND`, THEN THE Core SHALL return `E-TRANSITION-DENIED`.
9. IF an action is denied or invalid, THEN THE Core SHALL return the error and SHALL leave the input log unchanged.
10. THE phase rank order `NOT_STARTED < GOLDEN_HOUR < BOUND < TRACKING < CLOSED` SHALL never decrease along a log.
11. WHEN `validateMachineConfig(config)` is called, THE Core SHALL return `E-CONFIG-INVALID` unless step ids are unique, every prerequisite names an existing step, prerequisites are acyclic, at least one step is critical, and the helpline has a non-empty `label` and `number`, an `https` `sourceUrl` and an `asOf` date.

### Requirement 11: Verification of core

**User Story:** As a reviewer, I want tests that check rules from the spec and not copies of the code, so
that a green run means the behaviour is real.

#### Acceptance Criteria

1. THE Repository SHALL include a fast-check model-based test (`fc.commands` with `fc.modelRun`) that runs random sequences of the commands open case, complete step (valid and invalid), confirm fact, set deadline (forward and backward), start tracking, close case, duplicate tap, and export then import, against a simple reference model.
2. AFTER every command in the model-based test, THE test SHALL check: the helpline is selectable; no completed step has an unmet prerequisite; no deadline moved backwards; `verifyChain` passes; the state from `reduceCase` equals the state tracked by the model; the phase rank did not decrease.
3. THE Repository SHALL include property tests for the hash chain covering: any single-field change of any event is detected at that index or earlier; reordering, deleting a non-final event and inserting an event are detected; truncating the tail changes `headHash`; appending keeps the chain valid.
4. EVERY exported function of `@clawback/core` SHALL be exercised by at least one `*.prop.test.ts` whose test name begins with a requirement ID in the format `foundation R<x.y>`, and a test SHALL fail if an export is missing from all property test files.
5. WHEN fast-check shrinks a failure, THE developer SHALL pin the shrunk input as a regression example test whose name begins with `regression:` before fixing the code.
6. THE Core SHALL reach at least 90% statement, branch, function and line coverage, enforced as a Vitest threshold that fails the `unit` stage.
7. WHEN a property test fails, THE output SHALL include the seed and path so that `FC_SEED` reproduces it.
8. THE property tests SHALL derive expectations from the rules in this document and SHALL NOT call the function under test to compute the expected value.

### Requirement 12: Browser security headers

**User Story:** As a user on a bad phone, I want the app to run under the strictest browser rules, so that
injected script cannot read my case.

#### Acceptance Criteria

1. THE Web Shell SHALL take all security headers from one source file, `apps/web/security-headers.mjs`.
2. THE Content-Security-Policy SHALL set `default-src 'none'`, `script-src 'self'`, `style-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `connect-src 'self'`, `manifest-src 'self'`, `worker-src 'self'`, `base-uri 'none'`, `form-action 'self'`, `frame-ancestors 'none'`, `object-src 'none'` and `upgrade-insecure-requests`, and SHALL NOT contain `'unsafe-inline'`, `'unsafe-eval'`, a wildcard source, an `http:` source or a third-party host.
3. THE Content-Security-Policy SHALL include `require-trusted-types-for 'script'` and `trusted-types clawback`.
4. THE Web Shell SHALL create the Trusted Types policy `clawback` before rendering; the policy SHALL refuse `createHTML` and `createScript`, and SHALL allow `createScriptURL` only for a same-origin URL.
5. THE Permissions-Policy SHALL disable `camera`, `microphone` and `geolocation` (empty allowlist).
6. THE Web Shell SHALL also send `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin`, and SHALL NOT send any `Access-Control-Allow-Origin` header.
7. WHEN the app is built, THE build SHALL write the same headers to `dist/_headers` for Netlify, and `vite preview` SHALL serve the same headers for end-to-end tests.
8. WHEN the Web Shell loads and navigates in the end-to-end test, THE page SHALL raise no `securitypolicyviolation` event, and assigning a string to `innerHTML` SHALL throw a `TypeError`.

### Requirement 13: Mobile budgets and installable shell

**User Story:** As a user on a low-end Android phone on slow data, I want the app to open fast and keep
working offline, so that help is never out of reach.

#### Acceptance Criteria

1. THE Web Shell SHALL render a single page with a `lang` attribute, a viewport meta tag, a `main` landmark and one `h1` showing the product name, and SHALL contain no other user-facing text.
2. WHEN viewed at 360 px width, THE Web Shell SHALL have no horizontal scroll.
3. THE Repository SHALL hold all budget numbers in one file, `budgets.json`: initial JS 200,000 bytes gzipped, first screen 5,000 ms on slow 3G, Lighthouse performance and accessibility scores of at least 0.9.
   - Note (18 Nov 2026, owner decision D120): `budgets.json` SHALL also hold, under `lighthouse`, `lcpMs` 2500, `tbtMs` 200 and `cls` 0.1, and SHALL no longer hold `interactiveMs`. These are the Lighthouse metric limits asserted in 13.6. Reason: Lighthouse 10 removed Time to Interactive from the score (https://developer.chrome.com/blog/lighthouse-10-0).
4. WHEN `npm run budgets` runs after a build, THE size-limit gate described in Requirement 17 SHALL measure the gzipped Initial JS listed by the Vite manifest and SHALL fail if it exceeds the budget, printing used and limit.
5. WHEN the Web Shell is loaded in the end-to-end test with a cold cache, 500 Kbps down and up, 400 ms round-trip latency and 4x CPU slowdown, THE largest contentful paint SHALL be at most 5,000 ms.
6. WHEN `npm run lhci` runs, THE Lighthouse CI configuration SHALL use mobile settings with simulated throttling of 500 Kbps and 400 ms RTT and 4x CPU slowdown, three runs, and SHALL assert the scores in 13.3 and `interactive` of at most 5,000 ms.
   - Note (18 Nov 2026, owner decision D120): the `interactive` part above is superseded. THE configuration SHALL assert as errors the scores in 13.3, `largest-contentful-paint` of at most 2,500 ms, `total-blocking-time` of at most 200 ms and `cumulative-layout-shift` of at most 0.1; `interactive` of at most 5,000 ms stays as a warning only. Reason: Lighthouse 10 removed Time to Interactive from the performance score (deprecated since Lighthouse 8) because it is overly sensitive to outlier network requests and long tasks; LCP, Speed Index and TBT replace it (https://developer.chrome.com/blog/lighthouse-10-0). The project uses Lighthouse 13.6. Collect settings, throttling and three runs are unchanged, and R13.5 is unchanged.
7. THE Web Shell SHALL ship a web app manifest (name, short name, `start_url`, `display: standalone`, Ink theme and background colours) with 192 px, 512 px and 512 px maskable PNG icons.
8. WHEN the Web Shell has loaded once and the network is then switched off, THE reload SHALL still render the `h1`, served from the service worker cache.
9. THE service worker SHALL use prompt-style updates: it SHALL NOT call `clientsClaim`, and SHALL NOT call `skipWaiting` except in response to a message from the page.
10. WHEN the Web Shell loads, THE page SHALL make no request to any origin other than its own.
11. THE foundation SHALL NOT build the update prompt screen or the helpline button; later specs add them on top of this precache.

### Requirement 14: Core error model

**User Story:** As a victim in panic, I want failures to turn into calm next steps, so that I am never shown
a raw error.

#### Acceptance Criteria

1. THE Core SHALL return `Result<T, CoreError>` from every function that can fail for an expected reason, and SHALL NOT throw for expected failures.
2. THE `CoreError.code` SHALL be one of `E-EVENT-INVALID`, `E-EVENT-CONFLICT`, `E-CHAIN-BROKEN`, `E-TRANSITION-DENIED`, `E-CONFIG-INVALID`.
3. THE `CoreError` SHALL carry only the code, an optional event index and an optional field path, and SHALL NOT carry any payload value or user text.
4. THE Repository SHALL list each core error code in `docs/RELIABILITY.md` with a covering test, and SHALL reserve the message key `errors.<code>` for the English and Telugu messages added by the `i18n-toggle` spec.
5. THE Core SHALL NOT log.

### Requirement 15: Undo by replay and test traceability (D89a, D90b)

**User Story:** As a maintainer, I want undo and traceability to be proven and not assumed, so that the
event log delivers what D89 promises and `npm run trace` can link every requirement to a test.

#### Acceptance Criteria

1. THE Core SHALL support undo by replay: for any legal log and any `n` from 0 to the log length, `reduceCase(log.slice(0, n), config)` SHALL equal the state that was produced after the `n`th event, and the first `n` events SHALL keep their hashes.
2. EVERY test file written under this spec (unit, property, end-to-end and script tests) SHALL contain at least one test title that begins with `foundation R<x.y>:`, and the `hygiene` stage SHALL fail for a test file with none.

### Requirement 16: Architecture diagrams (D91a)

**User Story:** As a reviewer or new contributor, I want to see the system and its data flow in one page,
so that I can check the privacy claims (device-only case, no server database) without reading code.

#### Acceptance Criteria

1. THE Repository SHALL provide `docs/ARCHITECTURE.md` with Mermaid diagrams for C4 level 1 (system context), C4 level 2 (containers) and C4 level 3 (components of `@clawback/core`).
2. THE `docs/ARCHITECTURE.md` SHALL include Mermaid data-flow diagrams for: the case on the device (event log, reducer, storage, export and import); the AI path (paste, `maskSensitive`, server function, schema check, user confirmation); and the Family-mode link (redacted, encrypted snapshot in the URL fragment).
   > Note, 15 Nov 2026 (wave 12 CA12-21): D100(b) moved AI to the client adapter `apps/web/src/ai/` (Firebase AI Logic). Read "server function" here as "client AI adapter (`apps/web/src/ai/`)". The wording above is kept as written on 14 Nov 2026. `docs/ARCHITECTURE.md` Flow B now shows device, adapter, Firebase AI Logic, schema check.
3. THE data-flow diagrams SHALL mark trust boundaries and SHALL show that no case data is stored on any server.
4. THE README SHALL embed the C4 context diagram, the C4 container diagram and the case data-flow diagram, and link to `docs/ARCHITECTURE.md`.
5. EVERY box in a diagram SHALL map to a path in `structure.md` or to a named external system, and a box for something not yet built SHALL be marked "planned".
6. WHEN the `hygiene` stage runs, THE Repository SHALL fail if `docs/ARCHITECTURE.md` lacks a Mermaid block for each of C4 context, C4 container, C4 component and data flow, or if the README lacks the three embedded diagrams.
7. THE README text added by this spec (diagrams, size gate, setup, security policy) SHALL describe an item as built only when a file, CI run or screenshot proving it exists, and SHALL otherwise mark it "Planned" (D91 evidence rule).

### Requirement 17: Bundle-size gate (D91a)

**User Story:** As a user on a low-end phone, I want the app size checked on every pull request, so that
the 200 KB budget cannot be broken by accident.

#### Acceptance Criteria

1. THE Repository SHALL use `size-limit` with the `@size-limit/file` plugin, both at the same exact pinned version, to measure the gzipped size of the Initial JS files of `apps/web/dist`.
2. THE size-limit configuration (`.size-limit.mjs`) SHALL list the files from the Vite manifest (entry plus static imports, each once, no dynamic imports) and SHALL read its limit from `budgets.json` (`initialJsGzipBytes`, 200,000 bytes).
3. WHEN the measured size exceeds the limit, THE `size` script SHALL exit non-zero with the code `GATE-BUDGET` and the used and limit values.
4. IF the manifest is missing or lists no files, THEN THE `size` script SHALL fail and SHALL NOT pass an empty measurement.
5. THE `budgets` stage of `check:ci` SHALL run `npm run size`, so that the CI Workflow fails a pull request that exceeds the limit.

### Requirement 18: Security policy, code owners and commit rules (D91a)

**User Story:** As a maintainer, I want clear reporting, review ownership and commit rules, so that
vulnerabilities reach me privately and the history stays readable for reviewers.

#### Acceptance Criteria

1. THE Repository SHALL provide a root `SECURITY.md` that explains how to report a vulnerability privately through GitHub private vulnerability reporting, states what is in scope, asks reporters never to include real victim data or secrets, links to the threat model in `docs/SECURITY.md`, and makes no promise of response time or outcome.
2. THE Repository SHALL provide `.github/CODEOWNERS` that assigns the owner to all paths and lists explicitly: `packages/core/`, `packages/packs/`, `netlify/functions/`, `apps/web/security-headers.mjs`, `.kiro/steering/`, `.kiro/agents/`, `.github/`, `SECURITY.md`, `docs/SECURITY.md` and `AGENTS.md`.
3. THE Repository SHALL provide `scripts/hooks/check-commit-message.mjs`, a pure function with a command-line wrapper, that accepts a message only if its first line matches `type(scope)?: subject` with type one of `feat`, `fix`, `test`, `docs`, `chore`, `refactor`, `perf`, `ci`, `build`, `revert`, a non-empty subject, and a first line of at most 72 characters.
4. WHEN the type is `feat`, `fix`, `test` or `refactor`, THE commit check SHALL also require a requirement ID in the format `<spec-slug> R<x.y>` or the text `(spec <slug>, task <id>)` in the message.
5. THE commit check SHALL ignore merge commits created by GitHub and SHALL print a one-line fix hint when it rejects a message.
6. WHEN a pull request is opened or updated, THE CI Workflow SHALL run the commit check on every commit in the pull request and on the pull request title, and SHALL fail the job if any is rejected.
7. THE Repository SHALL provide `npm run commit-check` to check the commits of the current branch against `main` locally.

### Requirement 19: Setup command and demo seed data (D91a)

**User Story:** As a new contributor or judge, I want one command to get a working checkout with a demo
case, so that I can see the app work in minutes without any key.

#### Acceptance Criteria

1. WHEN a developer runs `npm run setup`, THE setup script SHALL check that Node and npm match `engines`, run `npm ci`, and run `npm run seed:demo`, and, only when called with `--e2e`, install Playwright Chromium, printing one `PASS|FAIL <step> <ms>` line per step and ending with the lines `Run the app: npm run dev` and `Check the code: npm run check`, so that a judge can run the app within minutes.
2. THE setup script SHALL stop at the first failing step with a plain next action, and running it twice SHALL give the same result and SHALL NOT overwrite local changes outside `demo/cases/`.
3. THE setup script SHALL NOT create, read, print or copy any `.env` file, and SHALL tell the developer that demo mode needs no keys.
4. WHEN `npm run seed:demo` runs, THE seed script SHALL write fictional demo cases to `demo/cases/*.json`, each containing a name, a `fictional: true` flag, the machine config used, and a case log built only with `appendEvent` from `@clawback/core`, using fixed ids and fixed times.
   - Note (15 Nov 2026, fix pass F1): the demo files carry both flags, `"synthetic": true` per D93a (the decision wins over spec text) and `"fictional": true` per R19.4. Criterion text above is unchanged.
5. THE seed output SHALL be deterministic (two runs give identical bytes), every demo log SHALL pass `parseLog` and `reduceCase` with its config, and the set SHALL include a case that reached `BOUND` and a case still in `GOLDEN_HOUR`.
6. THE demo data SHALL contain no real names, phone numbers, account numbers, UPI IDs, bank or brand names, and every fact value SHALL start with `DEMO-`.
7. THE seed files SHALL live in `demo/cases/*.json` (D58), so that the later demo adapter can load them without a format change.
