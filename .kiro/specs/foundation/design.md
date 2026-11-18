# Design Document: Foundation

## Overview

The foundation gives Clawback Hour a monorepo, two quality gates, and a pure event-sourced case core.
A small installable shell proves browser hardening and mobile budgets. No victim-facing feature is built.

Principles carried from steering: core is pure (`tech.md`); tests first (`testing.md`); calm errors with
codes (`reliability-error-handling.md`); no spec gaming (`no-spec-gaming.md`); smallest change that meets
the requirement (`credits-budget.md`).

## Architecture

```text
.
├─ package.json  .npmrc  .nvmrc  tsconfig.base.json  eslint.config.mjs  .prettierrc.json
├─ vitest.config.ts  playwright.config.ts  lighthouserc.json  budgets.json  netlify.toml  .env.example
├─ packages/core        @clawback/core    pure TS, one pinned dep (@noble/hashes)
├─ packages/packs       @clawback/packs   package.json + tsconfig only (JSON files untouched)
├─ packages/ui-kit      @clawback/ui-kit  package.json + tsconfig + empty index
├─ apps/web             @clawback/web     React + Vite shell, security-headers.mjs, PWA
├─ netlify/functions    @clawback/functions   package.json + tsconfig + empty index
├─ scripts/             check.mjs  check-stages.mjs  bundle-scan.mjs  env-guard.mjs  hygiene.mjs  make-icons.mjs  setup.mjs  seed-demo.mjs  hooks/check-commit-message.mjs
│                       initial-js.mjs  size.mjs  lhci.mjs  git-output.mjs  transcripts.mjs  hooks/block-env-writes.mjs   (added to this tree 15 Nov 2026, F4)
├─ e2e/                 Playwright + axe specs
└─ .github/workflows/ci.yml
```

```mermaid
flowchart LR
  subgraph gate["npm run check (fast, offline)"]
    F[format:check] --> L[lint] --> T[typecheck] --> H[hygiene] --> U[unit + property + coverage]
  end
  subgraph ci["npm run check:ci"]
    gate --> B[build] --> BG[budgets] --> E[e2e + axe] --> LH[lhci]
  end
  PR[pull request] --> ci
```

`packages/core` imports nothing from any other workspace. `apps/web` may import `@clawback/core`.

## Decisions made here (items that steering says the foundation spec chooses)

| Item (source) | Choice | Reason |
| --- | --- | --- |
| Workspace globs (`structure.md`) | `packages/*`, `apps/*`, `netlify/functions`, `mcp/*`, `integrations/*` | Covers every folder in `structure.md`; empty globs are harmless. |
| SHA-256 in core (`tech.md`) | `@noble/hashes` 2.4.0 (exact pin; latest on npm on 13 Nov 2026, re-check when installing), imported only as `@noble/hashes/sha2.js` and `@noble/hashes/utils.js`. `sha256Hex` is a thin wrapper. NIST vectors and `node:crypto` cross-checks stay (test oracle only). | Rolling our own hash is a security anti-pattern. noble is pure JS, synchronous, has no dependencies, does no I/O, and its maintainer publishes independent audits (reports not re-checked by Kiro here). WebCrypto is async and a platform API. |
| Headers config file (`tech.md`) | `apps/web/security-headers.mjs` as single source; build writes `dist/_headers`; `netlify.toml` holds publish dir and functions dir only | One source feeds Netlify, preview and tests, so they cannot drift. |
| Budget mechanism (`tech.md`, D91a) | `budgets.json` (numbers) + `size-limit` 14.3.0 with `@size-limit/file` 14.3.0 (size, D91a), Playwright CDP throttling (time), Lighthouse CI (scores) | Three independent checks of the same numbers; size uses a standard tool and not our own gzip code. |
| PRD FR alias table (`structure.md`) | Not created. | The owner will not supply a mapping, so no requirement needs the file. |
| "200 KB" | 200,000 bytes gzipped | Stricter than 204,800. |
| "Slow 3G" | 500 Kbps down and up, 400 ms RTT, 4x CPU slowdown | Matches the Chrome DevTools Slow 3G preset. |
| PWA plugin | `vite-plugin-pwa` with `registerType: 'prompt'`, `injectRegister: false` | We register the worker ourselves through the Trusted Types policy. |
| Lighthouse PWA category | Not asserted | Current Lighthouse has no PWA category. Installability and offline are covered by Playwright. |

All dependency versions are pinned exactly at install time (R1.5).

## Components and Interfaces

### Core package layout (`packages/core/src`)

One exported concept per file (`structure.md`). Tests sit beside source.

| File | Exports | Requirement |
| --- | --- | --- |
| `result.ts` | `Result<T,E>`, `ok`, `err` | 14.1 |
| `core-error.ts` | `CoreError`, `CoreErrorCode` | 14.2, 14.3 |
| `sha256-hex.ts` | `sha256Hex` (wrapper over `sha256` from `@noble/hashes/sha2.js` and `bytesToHex`, `utf8ToBytes` from `@noble/hashes/utils.js`) | 7.1, 7.2 |
| `canonical-json.ts` | `canonicalJson` | 7.5 |
| `case-event.ts` | `CaseEvent`, `EventDraft`, `EventType`, `GENESIS_HASH` | 8.1, 8.2 |
| `validate-draft.ts` | `validateDraft` | 8.7 |
| `hash-event.ts` | `hashEvent` | 8.3 |
| `append-event.ts` | `appendEvent` | 8.4-8.7 |
| `verify-chain.ts` | `verifyChain` | 8.8 |
| `head-hash.ts` | `headHash` | 8.9 |
| `parse-log.ts` | `parseLog` | 8.10 |
| `machine-config.ts` | `MachineConfig`, `StepDef`, `Helpline`, `validateMachineConfig` | 10.11 |
| `case-transitions.ts` | `CASE_TRANSITIONS`, `Phase`, `phaseRank` | 10.1, 10.10 |
| `case-state.ts` | `CaseState`, `initialState` | 9.3 |
| `decide.ts` | `decide` | 10.2-10.8 |
| `reduce-case.ts` | `reduceCase` | 9.1-9.6 |
| `apply-action.ts` | `applyAction` | 10.2, 10.9 |
| `select-helpline.ts` | `selectHelpline` | 10.6 |
| `index.ts` | re-exports only | |

### Signatures

```ts
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

export type CoreErrorCode =
  | 'E-EVENT-INVALID' | 'E-EVENT-CONFLICT' | 'E-CHAIN-BROKEN'
  | 'E-TRANSITION-DENIED' | 'E-CONFIG-INVALID';
export interface CoreError { readonly code: CoreErrorCode; readonly index?: number; readonly path?: string }

export const GENESIS_HASH: string;                       // 64 x '0'
export function sha256Hex(input: string | Uint8Array): string;
export function canonicalJson(value: unknown): Result<string, CoreError>;

export type CaseLog = readonly CaseEvent[];
export function appendEvent(log: CaseLog, draft: EventDraft, now: number): Result<CaseLog, CoreError>;
export function verifyChain(log: CaseLog): Result<true, CoreError>;
export function headHash(log: CaseLog): string;
export function parseLog(input: unknown): Result<CaseLog, CoreError>;

export function validateMachineConfig(c: unknown): Result<MachineConfig, CoreError>;
export function reduceCase(log: CaseLog, config: MachineConfig): Result<CaseState, CoreError>;
export function decide(state: CaseState, draft: EventDraft, config: MachineConfig): Result<Phase, CoreError>;
export function applyAction(log: CaseLog, draft: EventDraft, now: number, config: MachineConfig): Result<CaseLog, CoreError>;
export function selectHelpline(state: CaseState, config: MachineConfig): Helpline;
```

`EventDraft` is `{ id, type, payload }`. `now` is always an argument (R7.6, R9.1).

## Data Models

### Event

```ts
interface CaseEvent {
  readonly v: 1;
  readonly seq: number;        // 0-based, contiguous
  readonly id: string;         // idempotency key, /^[A-Za-z0-9_-]{1,64}$/
  readonly at: number;         // epoch ms from caller, safe integer >= 0
  readonly type: EventType;
  readonly payload: EventPayload;
  readonly prevHash: string;   // GENESIS_HASH for seq 0
  readonly hash: string;
}
```

Payloads are strict objects (unknown keys rejected, R8.7):

| Type | Payload |
| --- | --- |
| `CASE_OPENED` | `{ country: 'IN'\|'US'\|'GB'; packVersion: string (1-32) }` |
| `STEP_COMPLETED` | `{ stepId: string (1-48, [a-z0-9.-]) }` |
| `FACT_CONFIRMED` | `{ key: 'ack_ref'\|'utr'\|'amount_range'\|'incident_date'\|'bank_ref'; value: string (1-64, single line) }` |
| `DEADLINE_SET` | `{ deadlineId: string (1-48, [a-z0-9.-]); dueAt: safe int >= 0 }` |
| `TRACKING_STARTED` | `{}` |
| `CASE_CLOSED` | `{ reason: 'resolved'\|'user_closed' }` |

The 64-character single-line cap on `value` is the structural reason pasted messages cannot be stored
(`safety.md` rule 1). Later specs add event types by extending the closed union with tests (new `v` only if
the hash input changes).

### Hash chain

```text
hash = sha256Hex( "clawback-hour/event/v1\n" + canonicalJson({ v, seq, id, at, type, payload, prevHash }) )
```

The domain tag separates this hash from any other use of SHA-256. `canonicalJson` makes the input
independent of key order. A chain proves order and content; it cannot show that the tail was cut off, so the
Case Seal covers `headHash(log)` and truncation changes it (R8.9, property P6).

### Case state

```ts
interface CaseState {
  phase: Phase;
  country: 'IN'|'US'|'GB'|null;
  packVersion: string|null;
  openedAt: number|null;
  completedSteps: readonly string[];
  facts: Readonly<Partial<Record<FactKey, string>>>;
  deadlines: Readonly<Record<string, number>>;
  closedReason: 'resolved'|'user_closed'|null;
  eventCount: number;
  headHash: string;
}
```

### Machine config

```ts
interface StepDef { id: string; critical: boolean; requires: readonly string[] }
interface Helpline { label: string; number: string; sourceUrl: string; asOf: string }
interface MachineConfig { steps: readonly StepDef[]; helpline: Helpline }
```

Core never reads packs. The caller maps a pack to a `MachineConfig`. Helpline source URL and date keep
cite-or-drop intact (R10.11).

## State machine

```mermaid
stateDiagram-v2
  [*] --> NOT_STARTED
  NOT_STARTED --> GOLDEN_HOUR: CASE_OPENED
  GOLDEN_HOUR --> GOLDEN_HOUR: STEP_COMPLETED (critical steps remain), FACT_CONFIRMED, DEADLINE_SET
  GOLDEN_HOUR --> BOUND: STEP_COMPLETED (last critical step)
  BOUND --> BOUND: STEP_COMPLETED, FACT_CONFIRMED, DEADLINE_SET
  BOUND --> TRACKING: TRACKING_STARTED
  TRACKING --> TRACKING: STEP_COMPLETED, FACT_CONFIRMED, DEADLINE_SET
  GOLDEN_HOUR --> CLOSED: CASE_CLOSED
  BOUND --> CLOSED: CASE_CLOSED
  TRACKING --> CLOSED: CASE_CLOSED
  CLOSED --> [*]
```

`CASE_TRANSITIONS` is a data table keyed by `(phase, eventType)`. Guards that depend on data (prerequisites,
deadline order, critical steps done) live in `decide`. `selectHelpline` ignores phase, so no state can hide the
helpline (R10.6).

### Action flow (`applyAction`)

1. `validateDraft(draft)`; an invalid draft returns `E-EVENT-INVALID`.
2. `verifyChain(log)`; a tampered log or non-array input returns `E-CHAIN-BROKEN`, and a repeated event id returns `E-EVENT-INVALID`. The chain is checked before anything is trusted.
3. Duplicate check by `id` (same content: return the log; different content: `E-EVENT-CONFLICT`). A double tap on "step done" is a no-op and not a denial (R10.2).
4. `reduceCase(log, config)` replays the guards to get the state.
5. `decide(state, draft, config)`; on denial return `E-TRANSITION-DENIED`, log unchanged (R10.9).
6. `appendEvent`.

`appendEvent` alone does not verify the chain. Callers must not use it on an untrusted log; use `applyAction`.

### Reducer (`reduceCase`)

`reduceCase` runs `verifyChain`, then folds events through `decide` and an internal pure `applyEvent`. A log with a
valid chain but an illegal order (for example a forged import) fails with `E-TRANSITION-DENIED` (R9.4). Undo
and "state as of step n" are `reduceCase(log.slice(0, n), config)`.

## Tooling design

- **Vitest**: root `vitest.config.ts` with `projects` per workspace. `core` and `packs` projects add `setupFiles: ['test/network-guard.ts']`, which replaces `fetch`, `XMLHttpRequest`, `WebSocket` and patches `net.Socket.prototype.connect` to throw `GATE-NET` (R2.3). The coverage threshold (90) is set on `packages/core/src/**` only.
- **fast-check helper**: `test/fc.ts` exports `fcConfig()` reading `FC_NUM_RUNS` and `FC_SEED` (R2.2). Property test names start with `foundation R<x.y>:`.
- **ESLint**: flat config. `no-restricted-imports`, `no-restricted-globals` and `no-restricted-properties` on `packages/core/src/**` (R3.3); `no-restricted-syntax` on `apps/web/src/**` (R3.4); no default exports in `packages/*` (R3.5). The import rule bans every package except an allowlist of `@noble/hashes/sha2.js` and `@noble/hashes/utils.js` (R3.3, R7.4); the `crypto` global stays banned, and we never import noble's `randomBytes`. TypeScript resolves noble's `.js` subpath exports with `moduleResolution: Bundler`. Test files in core may import `node:crypto` (oracle only): a scoped override for `**/*.test.ts` allows `node:` imports but keeps `Date`/`Math.random` banned.
- **Kebab-case names**: checked in `hygiene` by a small script (no extra lint plugin).
- **Playwright**: one Chromium project, 360 x 640, `isMobile`, `hasTouch`. `webServer` runs `npm run build -w @clawback/web` then `vite preview` on a fixed port. An `axe` fixture in `e2e/fixtures.ts` runs `AxeBuilder` with the five tags and fails on any violation (R2.6).
- **Gate Runner** (`scripts/check.mjs`): `check.mjs [check|check:ci]` loads `STAGES` from `scripts/check-stages.mjs` (array of `{ id, command, args, group }`), runs each with `spawn` (no shell string interpolation), prints `PASS|FAIL <id> <ms>`, stops at first failure, exits 1 if any failed. The runner exposes `runStages(stages, spawnFn)` so unit tests inject a fake spawn (R4.7).
- **Hygiene** (`scripts/hygiene.mjs`): exact pins (no `^`/`~`/range in any workspace `package.json`, `workspace:`/`file:` excepted), kebab-case file names, env guard (below), test-title rule (every `*.test.ts(x)` and `e2e/*.spec.ts` has a title with `foundation R<x.y>:`, R15.2), and the diagram check (R16.6).
- **Env guard** (`scripts/env-guard.mjs`): pure function `checkEnvExample(text)` returns a list of problems; the CLI reads `.env.example` only and lists tracked files via `git ls-files` (never opens `.env`, R6.5). A value is valid only if empty or `^<[A-Za-z0-9_ -]+>$`. Key-like patterns are rejected.
- **Server-only names in bundle** (R6.6): `scripts/bundle-scan.mjs` scans `dist/**/*.js` for names taken from `.env.example`; it runs inside the `budgets` stage next to `size`.

### CI workflow

Note (18 Nov 2026, owner decision D122, T-214): the trigger below is now `branches: [main, dev]`, because every pull request targets `dev`. The rest of the line is unchanged.

`.github/workflows/ci.yml`: `on: pull_request: branches: [main]`; `permissions: contents: read`;
`concurrency: group: ci-${{ github.ref }}, cancel-in-progress: true`; one job, `timeout-minutes: 25`, `ubuntu-latest`;
steps: checkout (`fetch-depth: 0`, `persist-credentials: false`), setup-node 24 with npm cache, `npm ci`,
commit check (`node scripts/hooks/check-commit-message.mjs --range <base.sha>..<head.sha>` and
`--title "$PR_TITLE"`, with the title passed through an `env:` entry and never interpolated into the shell
line, R18.6), `npx playwright install --with-deps chromium`, `npm run check:ci`, and on failure upload artifacts (7 days). Actions are pinned to full commit SHAs
resolved when the task runs. No secrets are referenced. The job name is `ci`; the owner sets it as a required
status check in branch protection (manual step).

### Security headers

`security-headers.mjs` exports `securityHeaders` (object) and `toNetlifyHeaders()`.

```text
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:;
  font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none';
  form-action 'self'; frame-ancestors 'none'; object-src 'none'; upgrade-insecure-requests;
  require-trusted-types-for 'script'; trusted-types clawback
Permissions-Policy: camera=(), microphone=(), geolocation=()
Strict-Transport-Security: max-age=63072000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Resource-Policy: same-origin
```

A Vite plugin (`configurePreviewServer`) sets these on every preview response; a build hook writes
`dist/_headers` with `/*` as the path. The dev server runs without CSP because Vite HMR needs inline code; that
relaxation never ships. Styles: no inline `style` attributes in app code, so `style-src 'self'` holds; the
bundler emits CSS files. The shell registers its worker through the `clawback` policy:
`navigator.serviceWorker.register(policy.createScriptURL('/sw.js'))`. If Chromium does not require a
TrustedScriptURL there, the e2e test still passes; if it does, this is the allowed path (R12.4).

### Web Shell and PWA

React 19 + Vite. Entry: create the Trusted Types policy, render `<main><h1>Clawback Hour</h1></main>`, register
the worker. `vite-plugin-pwa`: `registerType: 'prompt'`, `injectRegister: false`, `workbox.clientsClaim: false`,
`skipWaiting: false`, precache all built assets, `navigateFallback: '/index.html'`. Manifest colours come from the
design tokens Ink `#0E1021` (theme/background) and Flame `#F2B84B`. `scripts/make-icons.mjs` writes
placeholder PNG icons (192, 512, 512 maskable) from the tokens with `node:zlib`; real art comes with `ui-kit`.
The product name is a brand constant, not a translated string; no other text exists in the shell, so no
locale files are needed yet.

### Budgets

`budgets.json`: `{ "initialJsGzipBytes": 200000, "firstScreenMs": 5000, "lighthouse": { "performance": 0.9, "accessibility": 0.9, "interactiveMs": 5000 }, "slow3g": { "downKbps": 500, "upKbps": 500, "rttMs": 400, "cpuSlowdown": 4 } }`.

Note (18 Nov 2026, owner decision D120): the line above is superseded for the `lighthouse` block, which is now `{ "performance": 0.9, "accessibility": 0.9, "lcpMs": 2500, "tbtMs": 200, "cls": 0.1 }` (`interactiveMs` removed). `lighthouserc.json` asserts `largest-contentful-paint` at most 2,500 ms, `total-blocking-time` at most 200 ms and `cumulative-layout-shift` at most 0.1 as errors, and `interactive` at most 5,000 ms as a warning. Reason: Time to Interactive left the Lighthouse score in v10 (https://developer.chrome.com/blog/lighthouse-10-0); see foundation R13.6.

- **size-limit gate (D91a, R17)**: `size-limit` 14.3.0 and `@size-limit/file` 14.3.0 (exact pins). `.size-limit.mjs` imports `listInitialJs(manifest)` from `scripts/initial-js.mjs`, a pure function that follows `file` and static `imports` (never `dynamicImports`) from the entry, once each, and returns the paths. It builds `[{ name: 'initial JS', path: [...files], limit: '<initialJsGzipBytes> B', gzip: true }]` from `budgets.json`. An empty list or a missing `dist/.vite/manifest.json` throws, so the gate fails and never passes on nothing (R17.4). `npm run size` runs `size-limit`; the `budgets` stage runs `size` then `bundle-scan`. Vite is set to `build.manifest: true`. size-limit does the gzip maths, so we no longer ship our own.
- E2E: CDP `Network.emulateNetworkConditions` and `Emulation.setCPUThrottlingRate`, new context (cold cache), LCP via `PerformanceObserver`.
- `lighthouserc.json`: `preset: mobile` settings with `throttlingMethod: simulate`, `throttling: { rttMs: 400, throughputKbps: 500, cpuSlowdownMultiplier: 4 }`, `numberOfRuns: 3`, assertions from the budget numbers.

### Architecture documentation (D91a, R16)

`docs/ARCHITECTURE.md` holds, in order: (1) C4 context (`C4Context`): the victim, a guardian, official bodies
(1930 and cybercrime.gov.in, bank), the AI provider, Netlify; (2) C4 container (`C4Container`): Web PWA
(`apps/web`), Core (`packages/core`), Packs (`packages/packs`), Functions (`netlify/functions`), device storage;
(3) C4 component for core (the files in the Components table); (4) data flows as `flowchart` with subgraphs for
trust boundaries: Device, Netlify Functions, AI provider, Official channel. Flow A: user action to `applyAction`
to log to storage, export and import. Flow B: pasted text to `maskSensitive` (planned) to function to schema
check to "Proposed" to user confirms to event. Flow C: redacted snapshot to encrypted fragment in the family
link (planned); an explicit note that the fragment never reaches the server. Each box carries a path or the word
"planned". The README embeds the context diagram, the container diagram and flow A and links the file; any README claim is labelled Planned until a file, CI run or screenshot proves it (R16.7). The `hygiene` check looks for
the keywords `C4Context`, `C4Container`, `C4Component` and a `flowchart` block with the text "Device" in
`docs/ARCHITECTURE.md`, and for three mermaid blocks plus the link in the README (R16.6). Later specs update the
diagrams when they build a planned box.

> Note, 15 Nov 2026 (wave 12 CA12-21, D100b): the AI path no longer runs through Netlify Functions. Read the paragraph above as: containers include the client AI adapter `apps/web/src/ai/`; trust boundaries are Device, AI provider (Firebase AI Logic) and Official channel; Flow B is pasted text to `maskSensitive` (planned) to the adapter to the provider to schema check to "Proposed" to user confirms to event, all on the device. `netlify/functions` stays for non-AI code only. The text above is kept as written on 14 Nov 2026.

### Governance and commit rules (D91a, R18)

- Root `SECURITY.md`: report through the repository's private vulnerability reporting (Security tab), what is
  in scope (the app, the functions, packs), what is not (third-party sites), "do not include real victim data or
  secrets", link to `docs/SECURITY.md`, no promised response time. Calm tone per `tone.md`. `docs/SECURITY.md`
  (the STRIDE table) stays as it is.
- `.github/CODEOWNERS`: `* @<owner>` then the explicit paths in R18.2. A single owner means the two-key rule (D90a)
  is enforced by agent review plus branch protection, not by a second human; noted here so nobody assumes more.
- `scripts/hooks/check-commit-message.mjs`: exports `checkCommitMessage(text)` returning `{ ok, hint? }`, and a CLI:
  `--file <path>`, `--range <a>..<b>` (reads messages with `git log --format=%B%x00`), `--title "<text>"`.
  `npm run commit-check` uses `--range origin/main..HEAD`. Allowed types and the 72-character limit are in R18.3; the
  requirement ID rule is in R18.4. No git hook is installed by this spec, so Git configuration stays untouched.

### Setup and demo seed (D91a, R19)

- `scripts/setup.mjs` reuses `runStages` from the Gate Runner with steps `node-version`, `install` (`npm ci`),
  `seed` (`npm run seed:demo`) and, only with `--e2e`, `browser` (`npx playwright install chromium`). A judge
  needs no browser download to run the app. It never touches `.env` and prints `Run the app: npm run dev` and
  `Check the code: npm run check` last. The root scripts `dev` and `preview` call Vite in `apps/web`.
- `scripts/seed-demo.mjs` imports the built or source `@clawback/core` and writes `demo/cases/hero-golden-hour.json`
  (reaches `BOUND`) and `demo/cases/just-opened.json` (stays in `GOLDEN_HOUR`). The fictional config is defined in
  the script with `fictional: true`, a clearly fake helpline (`label: "Demo helpline"`, `number: "0000"`,
  `sourceUrl: "https://example.org/demo"`, `asOf: "2026-11-13"`), so no real number appears without a pack source.
  Fixed `now` values and ids make the output byte-identical. Fact values look like `DEMO-ACK-0001`.
  Narrative content (the fake e-challan APK story, D77) arrives with the demo-mode spec; this spec seeds event logs only.

## Error Handling

Core errors map to the codes in `reliability-error-handling.md` style. The foundation shows no error to a
user; messages `errors.<code>` in English and Telugu arrive with the `i18n-toggle` spec (Telugu needs native
review). Gate codes are developer-facing only.

| Code | When | Raised by | User sees (gist) | System does | Covering test |
| --- | --- | --- | --- | --- | --- |
| E-EVENT-INVALID | Draft or imported event fails schema, bad `id`, unknown key, non-canonical value | `validateDraft`, `canonicalJson`, `parseLog`, `verifyChain` and `reduceCase` (repeated event id) | "This entry looks wrong. Please check it and try again." (UI later) | Reject; log unchanged; no payload in error | `foundation R8.7`, `foundation R7.5`, `foundation R14.3` |
| E-EVENT-CONFLICT | Same `id`, different content | `appendEvent` | "That was already saved differently. Reload your case." | Reject; log unchanged | `foundation R8.6` |
| E-CHAIN-BROKEN | Hash, link or sequence mismatch in a log, or non-array input | `verifyChain`, `parseLog`, `reduceCase` | "This case file does not match its seal. Import your last good export." | Refuse to use the log; keep the last good one | `foundation R8.8`, `foundation R11.3` |
| E-TRANSITION-DENIED | Action illegal in this phase or order | `decide`, `applyAction`, `reduceCase` | "That step is not ready yet. Here is the next one." | Reject; log unchanged; next legal step stays available | `foundation R10.3` ... `R10.9` |
| E-CONFIG-INVALID | Machine config fails validation | `validateMachineConfig` | "Country data could not be used. Using saved data." (UI later) | Caller falls back to bundled last-good pack | `foundation R10.11` |
| E-OFFLINE | No network after first visit | Service worker | "You're offline. Your steps are saved." (full text with the ritual spec) | Serve the shell from cache | `foundation R13.8` |
| GATE-NET | A core or packs test tries the network | Test setup | n/a (developer) | Fail the test | `foundation R2.3` |
| GATE-BUDGET | Initial JS over budget, no manifest, or a server-only name in the bundle | `size-limit` via `.size-limit.mjs`, `bundle-scan` | n/a (developer) | Fail `budgets` stage with used/limit | `foundation R13.4`, `R17.3`, `R17.4`, `R6.6` |
| GATE-COMMIT | Commit message or PR title breaks the Conventional Commits rule | `check-commit-message` | n/a (developer); one-line fix hint | Fail the CI step or `commit-check` | `foundation R18.3`, `R18.4`, `R18.5` |
| GATE-SETUP | A setup step fails (wrong Node, install, browser download, seed) | `scripts/setup.mjs` | n/a (developer); plain next action | Stop at that step; safe to run again | `foundation R19.1`, `R19.2` |
| GATE-ENV | Bad value or tracked `.env` file | `env-guard` | n/a (developer) | Fail `hygiene` stage; value never printed | `foundation R6.3`, `R6.4` |
| GATE-PIN | Version range in a `package.json` | `hygiene` | n/a (developer) | Fail `hygiene` stage | `foundation R1.5` |

Not covered here and handled by later specs: E-STORAGE, E-AI-TIMEOUT, E-AI-INVALID, E-VALIDATION,
E-RATE-LIMIT, E-KILL-SWITCH. Each core code gets a row in `docs/RELIABILITY.md` (R14.4).

## Correctness Properties

A property is a rule that holds for all inputs. Properties P1 to P21 and P25 are fast-check tests in
`packages/core` (names start with `foundation R<x.y>:`). P22 is a static scan test. P23, P24, P26 and P27 test the scripts. Reference model for P19 is a
separate small object implementation in the test file; it does not call the code under test.

**P1 SHA-256 matches the standard.** For any byte array and any string, `sha256Hex` equals the `node:crypto` digest; the NIST vectors hold.
Validates: Requirements 7.1, 7.2

**P2 Canonical JSON ignores key order.** For any JSON value, shuffling object key order gives the same string, and parsing the string returns a value deep-equal to the input.
Validates: Requirements 7.5

**P3 Canonical JSON rejects non-JSON.** For any value containing `undefined`, `NaN`, an infinity, a function, a symbol, a bigint, a cycle or a class instance, the result is `E-EVENT-INVALID`.
Validates: Requirements 7.5, 14.1

**P4 Appending keeps the chain valid.** For any sequence of legal drafts, the log built by `appendEvent` passes `verifyChain`, has contiguous `seq` from 0, and each `prevHash` equals the previous `hash`.
Validates: Requirements 8.2, 8.3, 8.4, 8.8

**P5 Any change is detected.** For any valid log and any single change to any field of any event (including swapping the payload), `verifyChain` fails with an index no greater than the changed index.
Validates: Requirements 8.8, 11.3

**P6 Structural edits are detected.** For any valid log of length 2 or more, reordering two events, deleting a non-final event, or inserting an event makes `verifyChain` fail; truncating the tail changes `headHash`; appending changes it again.
Validates: Requirements 8.8, 8.9, 11.3

**P7 Append is idempotent.** For any log and draft, appending the same draft twice with the same `id` equals appending once; reusing an `id` with different content returns `E-EVENT-CONFLICT`.
Validates: Requirements 8.5, 8.6, 9.6, 10.2

**P8 Append does not mutate.** For any log and draft, the input log is deeply equal before and after, and a rejected draft returns no new log.
Validates: Requirements 8.4, 8.11, 10.9

**P9 Export and import round-trip.** For any valid log, `parseLog(JSON.parse(JSON.stringify(log)))` returns an equal log; for any malformed or tampered input, `parseLog` returns an error and never throws.
Validates: Requirements 8.10, 9.5, 11.8

**P10 Payload shape is closed.** For any draft with an unknown key, a wrong type, a bad `id`, a fact value over 64 characters or containing a line break, `appendEvent` returns `E-EVENT-INVALID`.
Validates: Requirements 8.1, 8.7, 9.3

**P11 Reducer is a fold.** For any legal log and legal next event, `reduceCase(log ++ [e])` equals one state transition applied to `reduceCase(log)`.
Validates: Requirements 9.1, 9.2

**P12 Replay is deterministic.** For any legal log, reducing it twice, and reducing it after a JSON round-trip, gives deeply equal state; the result does not depend on the clock.
Validates: Requirements 9.1, 9.5, 11.2

**P13 Forged order is refused.** For any log with a valid hash chain but an illegal action sequence (built by re-hashing), `reduceCase` returns `E-TRANSITION-DENIED`; for any tampered log it returns `E-CHAIN-BROKEN`.
Validates: Requirements 9.4

**P14 No step before its prerequisite.** For any sequence of actions, every `completedSteps` entry has all its `requires` earlier in `completedSteps`; an action naming an unknown, repeated or not-ready step is denied.
Validates: Requirements 10.3

**P15 Deadlines never move backwards.** For any sequence of `DEADLINE_SET` actions, for each `deadlineId` the stored `dueAt` is non-decreasing; an earlier value is denied and an equal or later value is accepted.
Validates: Requirements 10.5

**P16 The helpline is always reachable.** For any state in any phase (including `NOT_STARTED` and `CLOSED`) and any valid config, `selectHelpline` returns the config helpline.
Validates: Requirements 10.6, 11.2

**P17 Phase only moves forward, and CLOSED is final.** For any sequence of actions, `phaseRank` never decreases; after `CLOSED`, every action is denied; `TRACKING_STARTED` outside `BOUND` is denied; `BOUND` is reached exactly when all critical steps are done.
Validates: Requirements 10.1, 10.4, 10.7, 10.8, 10.10

**P18 Denied actions change nothing.** For any denied or invalid action, the returned error has a code from the closed set and the log is deeply equal to the input.
Validates: Requirements 10.9, 14.1, 14.2

**P19 Real equals model.** Random command sequences (open, complete step valid and invalid, confirm fact, set deadline forward and backward, start tracking, close, duplicate tap, export then import) leave the real state equal to the reference model after every command, with P14 to P17 and P4 holding at each step.
Validates: Requirements 11.1, 11.2

**P20 Errors leak no payload.** For any draft whose text values contain a canary string, no `CoreError` produced by any core function contains the canary when serialised.
Validates: Requirements 14.3, 8.7

**P21 Config validation is exact.** For any config, `validateMachineConfig` accepts it if and only if ids are unique, prerequisites exist and are acyclic, at least one step is critical and the helpline fields are valid.
Validates: Requirements 10.11

**P22 Core is pure.** A static scan finds no import in core source outside `packages/core/src` except `@noble/hashes/sha2.js` and `@noble/hashes/utils.js`, and the core `package.json` lists exactly one runtime dependency, `@noble/hashes`, with an exact version. Lint bans the listed globals.
Validates: Requirements 3.3, 7.3, 7.4, 7.6

**P23 Gate stage rules hold.** For any list of stages with pass/fail results, the runner stops at the first failure, runs no later stage, and exits non-zero if and only if some stage failed; for any `.env.example` text, the guard reports a problem if and only if some value is neither empty nor a `<placeholder>` or looks like a key.
Validates: Requirements 4.1, 4.5, 6.3

**P24 Initial JS selection is exact.** For any generated Vite manifest, `listInitialJs` returns exactly the entry file and every file reachable through static `imports`, each once, never a file reachable only through `dynamicImports`, and throws for a manifest with no entry. (The size maths itself belongs to `size-limit`; one example test with an oversize fixture shows the gate fails with `GATE-BUDGET`.)
Validates: Requirements 13.3, 13.4, 17.2, 17.3, 17.4

**P25 Undo by replay.** For any legal log and any `n` in `0..length`, `reduceCase(log.slice(0, n), config)` equals the state recorded after the `n`th event while the log was built, and the first `n` events keep their hashes.
Validates: Requirements 15.1, 9.2

**P26 Commit rule is exact.** For any generated message, `checkCommitMessage` accepts it if and only if the first line is `type(scope)?: subject` with an allowed type, a non-empty subject and at most 72 characters, and, for `feat`, `fix`, `test` and `refactor`, the text contains a requirement ID or a `(spec <slug>, task <id>)` marker; GitHub merge commits are ignored.
Validates: Requirements 18.3, 18.4, 18.5

**P27 Seed is deterministic and valid.** Running the seed twice gives identical bytes; every demo log passes `parseLog` and `reduceCase` with its config; the set includes a `BOUND` case and a `GOLDEN_HOUR` case; every fact value starts with `DEMO-` and no value matches a phone, account, UPI or card shape.
Validates: Requirements 19.4, 19.5, 19.6

Example tests (not property tests) cover the fixed rules: the CSP string has every required directive and none of the forbidden tokens (Validates: Requirements 12.2, 12.3, 12.5, 12.6); end-to-end tests cover headers, Trusted Types, offline, 360 px width, same-origin requests, slow 3G LCP and axe (Validates: Requirements 12.7, 12.8, 13.2, 13.5, 13.8, 13.10, 2.6).

## Testing Strategy

- Red, then green. For each core task the property test task comes first and fails; the implementation task makes it pass. Shrunk failures become `regression:` example tests (R11.5).
- `packages/core` and `packages/packs` run with network blocked (R2.3); the Kiro sandbox blocks it too.
- Core coverage threshold 90% (R11.6). Mutation testing on core is Tier 1.5 and not part of this spec.
- Export coverage: `exports-covered.test.ts` reads `index.ts` exports and fails if a name appears in no `*.prop.test.ts` (R11.4). This is a floor, not a proof; reviewers read the properties.
- Nothing is marked passing until the command has run and its output is shown (`no-spec-gaming.md`).

## Risks and open points

- Trusted Types plus service worker registration depends on Chromium behaviour; the e2e test is the judge (R12.8).
- `@noble/hashes` is a supply-chain dependency of core. Mitigations: exact pin, lockfile, Dependabot and CodeQL already on, import of two entry points only, and NIST plus `node:crypto` cross-checks. Kiro has not re-read the published audit reports; the owner may want to confirm them. The package is ESM-only and needs `.js` subpath imports; if a tool chokes on that, fix the tool config, never fall back to our own hash.
- Mermaid C4 syntax is marked experimental by Mermaid and renders on GitHub, but no tool in this spec parses it. The `hygiene` check only confirms that the required blocks exist; a human must look at the rendered page once.
- Lighthouse scores vary by runner; three runs and the median reduce flake. If still flaky, lower only the Lighthouse score thresholds in `budgets.json` with a note in `docs/FRICTION_LOG.md`, never the size or time budgets.
- Telugu text for `errors.<code>` needs native review (`i18n.md` rule 8).
