# Implementation Plan: Evidence Extractor (pipeline without the real SDK call)

Status (27 Nov 2026): Open boxes were never ticked: a box is ticked only after an owner run, and none were back-filled. The shipped code is covered by CI on dev. The notes below date from when each task was written.

Status (16 Nov 2026): Phase A written. Phase B tests and code are written by sub-agents and are "built, awaiting
owner run" until the owner runs the checks. Nothing was run by Kiro. Read with `requirements.md` (Requirements 5 to
10) and `design.md`.

## How to run this plan

- Order per task: web-weaver writes the failing tests, then pumpkin-smith writes the minimum code. pumpkin-smith
  never edits a test. Agents run no command (D108 amendment). The owner runs `npm run format && npm run check`.
- Test titles start `evidence-extractor R<x.y>:`. Property tests follow the D105 edge-value rule; `numRuns` is never
  lowered; no seed is hard-coded; a test with a 100,000-character input has a 60_000 ms timeout.
- No new dependency. No change to steering, other specs' requirement text, `packages/core` or D1 to D117 text.
  No network call and no model call. No Firebase package.
- Every new English string goes through the MCP tool `lint_copy` (this run adds none: the manual-path messages
  exist). One `safety-review` skill pass at the end (D112), with prompt injection as a named item.
- Commit form (owner): `feat(ai): <subject> (spec evidence-extractor, task <id>)`, 72 characters at most.
- Tier 1 (D115a: AI extract with manual fallback). Hybrid AI track: T-074 (the real call is not in this run).

## Dependency graph (waves)

| Wave | Tasks | Needs |
| --- | --- | --- |
| 1 | 1.1, 1.2, 1.3 | none |
| 2 | 2.1, 2.2 | wave 1 |
| 3 | 3.1, 3.2 | wave 2 |

## Tasks

### 1. Pure parts (R5 to R7)

- [x] 1.1 (built; owner check passed 17 Nov 2026; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) `normalise` and `isCited`. Requirements: R7.1 (P4). Files: `apps/web/src/ai/normalise.ts`, `cite.ts`, tests.
- [x] 1.2 (built; owner check passed 17 Nov 2026; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) `schema` and `validateAnswer`. Requirements: R6.1 to R6.4 (P3, P5). Files: `apps/web/src/ai/schema.ts`,
  `validate-answer.ts`, tests.
- [x] 1.3 (built; owner check passed 17 Nov 2026; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) `buildRequest` and `readData`. Requirements: R5.1 to R5.4 (P1, P2). Files: `apps/web/src/ai/build-request.ts`,
  `model-port.ts` (types and `ModelError`), tests.

### 2. Pipeline and ports (R7 to R9)

- [x] 2.1 (built; owner check passed 17 Nov 2026; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) `runPipeline` and `createPipelinePort`. Requirements: R7.2 to R7.5, R8.1, R8.2, R9.2, R9.5 (P4 to P7). Files:
  `apps/web/src/ai/pipeline.ts`, `pipeline-port.ts`, `apps/web/src/ritual/extraction-port.ts` (export
  `isProposable` only), tests.
- [x] 2.2 (built; owner check passed 17 Nov 2026; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) Model ports and the placeholder. Requirements: R9.1, R9.3, R9.4. Files: `apps/web/src/ai/model-ports.ts`,
  `firebase-port.ts`, tests.

### 3. Wiring, evals, hygiene (R8, R9, R10)

- [x] 3.1 (built; owner check passed 17 Nov 2026; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) Wiring: `portFor` builds the pipeline port over the active model. Requirements: R9.2, R9.3. Files:
  `apps/web/src/ritual/ai-ports.ts`, `apps/web/src/ai/ai-wiring.test.ts`. The existing `ai-ports.test.ts` stays unchanged and green.
- [x] 3.2 (built; owner check passed 17 Nov 2026; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) Eval suite and hygiene. Requirements: R8.3, R10.1 to R10.4, R9.4. Files: `apps/web/src/ai/evals/evals.test.ts`
  (table), `evals/run-evals.ts`, `apps/web/src/ai/ai-hygiene.test.ts`.

## Added 19 Nov 2026 (D124; built on dev and feat/hybrid-consent)

Status: ticked only where code and unit tests exist and the journal records a passing targeted run (19 Nov 2026
entries: 121 tests passed for the adapter tests; 126 tests in 7 files passed for the consent, gate, runtime-start,
error-label and Trusted Types tests). I did not re-run those tests in this docs run. The full `npm run check` and CI
are the owner's, so nothing here is a CI pass. Every browser check is unticked (T-240). Requirements R11 to R18 are in
`requirements.md`; the test-title mapping is in `design.md`. Agents run no browser, no build and no git.

### 4. Hybrid port, consent, badge and hardening (R11 to R18)

- [x] 4.1 (built; unit-tested with fakes; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) Availability gate with English in and out, and
  `E-AI-NO-DEVICE`. Requirements: R11.1 to R11.5, R18.1. Files: `apps/web/src/ai/firebase-port.ts`,
  `firebase-runtime.ts`, tests `firebase-port-gate.test.ts`, `firebase-runtime-start.test.ts`.
- [x] 4.2 (built; unit-tested with fakes; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) Consent mode and the consent state. Requirements: R12.1,
  R12.9. Files: `apps/web/src/ai/consent.ts`, `firebase-port.ts`, tests `firebase-port.test.ts`,
  `firebase-port-gate.test.ts`.
- [x] 4.3 (built; tested with a DOM stand-in, F-051; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) Consent panel and source badge on the
  evidence screen. Requirements: R12.2 to R12.8, R12.10, R13.1 to R13.4, R18.2. Files:
  `apps/web/src/ritual/details-body.tsx`, `error-text.ts`, `ai-ports.ts`, `apps/web/locales/en.json`, `te.json`,
  tests `details-body.consent.test.tsx`, `error-labels.test.ts`.
- [x] 4.4 (built; unit-tested with fakes; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) Remote Config kill switch, model name and bounded
  setup steps. Requirements: R14.1 to R14.5. Files: `firebase-runtime.ts`, `firebase-port.ts`, tests
  `firebase-runtime.test.ts`, `firebase-runtime-start.test.ts`, `firebase-port.test.ts`.
- [x] 4.5 (built; unit-tested with fakes and by reading source; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) App Check and the debug token kept
  out of a build. Requirements: R15.1 to R15.4. Files: `firebase-runtime.ts`, `appcheck-debug.ts`,
  `dev-debug-token.ts`, `apps/web/vite.config.ts`, tests `firebase-runtime.test.ts`, `apps/web/vite-plugins.test.ts`,
  `ai-hygiene.test.ts`.
- [x] 4.6 (built; unit-tested; CI passed: run 46165256364 on PR #74, 28 Nov 2026, owner report) Trusted Types default policy and CSP list. Requirements:
  R16.1 to R16.4. Files: `apps/web/src/recaptcha-trusted-types.ts`, `apps/web/security-headers.mjs`, tests
  `recaptcha-trusted-types.test.ts`, `apps/web/trusted-types-csp.test.ts`.
- [x] 4.7 (built; checked by reading source and unit tests) One SDK file, reached only through `import()`.
  Requirements: R17.1, R17.2 (first half), R17.3. Files: `firebase-runtime.ts`, `ai-ports.ts`, tests
  `ai-hygiene.test.ts`, `ritual/ai-ports-lazy.test.ts`, `model-ports.test.ts`.
- [ ] 4.8 Deferred after the hackathon: title-only change with no user effect; no proof it was done. Retitle the tests listed in `design.md` ("Test-title mapping") to R11 to R18 (T-241; titles only).
- [x] 4.9 (ticked 2 Dec 2026 on owner reports in `docs/HYBRID_AI.md` live evidence and "What left the device": App Check cloud answer in 3.1 s on 26 Nov, no `generateContent` request before the consent tap and one masked request after it on 29 Nov, source marker "Filled by cloud AI ... in 2.3 s", Remote Config read, entry JavaScript 80.40 kB gzip in CI run 46165256364. A 360 px Telugu run of this check is not recorded.) Browser re-test on the dev deploy (T-240, OWNER): reCAPTCHA Trusted Types error gone, App Check token,
  Remote Config request, no cloud request before consent, source badge, 360 px Telugu, entry chunk free of Firebase
  code (R17.2 second half). Not yet verified.
- [ ] 4.10 Deferred after the hackathon: no real-DOM or e2e test of the consent panel exists; the panel is covered by a DOM stand-in test (F-051) and by owner live checks (29 and 30 Nov 2026). A test of the consent panel in a real DOM, or an e2e test (T-238, OWNER DECISION). Not yet verified.
- [ ] 4.11 Deferred after the hackathon: no spec-drift guard was built; the app is frozen. CI spec-drift guard for `apps/web/src/ai/` and `apps/web/src/ritual/` (T-237).
- [ ] 4.12 Deferred after the hackathon: no review report for the hybrid port was found, and the two-key review on a second model was not run (D112). Independent review (night-watch, count-architect, grim-judge, `safety-review` skill) of the hybrid port and the
  consent panel, on a model different from the builder's (agent-team steering). Not run (D112).

## Left for 19 Nov (T-073, T-074, T-076, T-172; needs the owner task T-108)

Dated note (19 Nov 2026): items 1, 2 and 4 below are built (see section 4); items 3 and 5 are still open. The old
text is kept as written.

1. Install the Firebase package (owner approves the dependency and the exact version), add the real model port in
   `firebase-port.ts` only, with App Check (debug token in development, never committed) and the model name from
   Remote Config.
2. Add the five `VITE_FIREBASE_*` names to `.env.example` and the bundle test of design.md "T-172".
3. Cloud-fallback, offline and rate-limit tests (T-077); the AI evaluation report with measured numbers (T-078).
4. Inference-source badge on AI output (D100l), after checking the SDK field name.
5. Hybrid chaos drills (T-090).

The Firebase SDK is loaded only by import() inside apps/web/src/ai/, never in the initial JS; the budgets.json initial JS limit and the Lighthouse 5000 ms limit stay as they are.

## Owner commands (agents cannot run them)

1. `npm run format && npm run check`
2. `npm run check:ci` (existing e2e, including the ritual failure drill, must stay green)

## Added 19 Nov 2026 (owner's live test, R19 to R22)

Status: written, not built; nothing run. Nothing below is implemented, and no command was run by Kiro. Requirements
19 to 22 and properties P13 to P27 are in `requirements.md`. Task IDs T-242 to T-245 still need rows in
the planning list (owner or ghost-scribe). Existing text above is unchanged. `design.md` is not updated by this
section; a later change does that.

Common rules for tasks 5.1 to 5.4:

- Order per task: web-weaver writes the failing tests first, then pumpkin-smith writes the minimum code.
  pumpkin-smith never edits a test (no-spec-gaming). Agents run no command (D108 amendment, factory-line gate 3).
- Test titles start `evidence-extractor R<x.y>:`. Property tests follow D105: edge values (negative zero, NaN,
  Infinity, the empty string, `__proto__`, `constructor`, very long strings, unicode and emoji, empty and nested
  arrays), a fixed examples list, no hard-coded seed, `numRuns` never lowered, `structuredClone` not a JSON round
  trip, comparison with a reference written in the test. A test with a 100,000-character input has a 60_000 ms
  timeout. Never weaken or delete a test to make code pass; if a requirement cannot be met, say so in the task
  notes.
- No new dependency, no change to steering, agents, packs, `packages/core` or D1 to D124 text. New dependency or
  decision change: stop and ask the owner.
- Every new English string goes through the MCP tool `lint_copy`, then the `safety-review` skill (D112). Every new
  key is added to `apps/web/locales/en.json` and `te.json` in the same change (i18n steering).
- Commit form (owner): `feat(ai): <subject> (spec evidence-extractor, task <id>)`, 72 characters at most.
- Tier 1 (D115a). Hybrid AI track link: 5.1 and 5.2 (T-242, T-243, T-074); 5.3 and 5.4 none.
- Final answers of every agent end with the Gate check block (factory-line, D107), with real values.

### Wave table for section 5

| Wave | Tasks | Needs |
| --- | --- | --- |
| 1 | 5.1, 5.3, 5.4 | none (independent; different files) |
| 1 (research only) | 5.2 step 1 | none |
| 2 | 5.2 steps 2 to 4 | research file written, then the OWNER's pick of option A to E |

### 5. Live-test fixes (R19 to R22)

- [x] 5.1 Default model constant that answers in time (D100 m, D124 c, T-242). Built; owner run pending (19 Nov 2026: step (a) tests in `default-model.test.ts` and `firebase-runtime.test.ts`; step (b) constant now `gemini-3.5-flash-lite`, D127).
  - Requirements: R19.1 to R19.6. Properties: P13, P14.
  - Files likely touched (read 19 Nov 2026; `DEFAULT_MODEL_NAME` already exists as an exported constant, now
    `gemini-3.8-flash`, used by `DEFAULT_SETTINGS` and `usableModelName`): `apps/web/src/ai/firebase-runtime.ts`
    (change the value to `gemini-3.5-flash-lite` and its comment); tests `apps/web/src/ai/firebase-runtime.test.ts`,
    `apps/web/src/ai/firebase-runtime-start.test.ts`, a new documented-value test (for example
    `apps/web/src/ai/default-model.test.ts`); `docs/facts.json` or the file the owner names (owner adds the entry,
    R19.5).
  - Steps: (a) web-weaver: property test for P14 (any raw Remote Config value or failed read gives an R14.4-valid
    name or `DEFAULT_MODEL_NAME`) and an example test that the constant equals `gemini-3.5-flash-lite` and the
    documented value (P13); a test that an 8 s timeout still maps to `E-AI-TIMEOUT` and the manual path (R19.6, the
    existing mapping stays). (b) pumpkin-smith: change the constant only; no second copy of the name anywhere.
  - Existing tests that name `gemini-3.8-flash` are not weakened. If one fails because the old value is asserted,
    stop and tell the owner which test and why (dated-note rule: the old text is the record); do not edit it
    silently.
  - Copy: none new.

- [x] 5.2 Trusted Types for reCAPTCHA Enterprise, narrowest safe rule (D89e, D124, T-074, T-243). Written, not
  built; nothing run. One task, four steps, in this order.
  - Requirements: R20.1 to R20.7. Properties: P15, P16, P17, P18.
  - Files likely touched (read 19 Nov 2026; `createHTML` and `createScript` throw today in `defaultPolicyRules`):
    research `docs/evidence/research/<date>-recaptcha-trusted-types.md` (new, step 1 only);
    `apps/web/src/recaptcha-trusted-types.ts`; tests `apps/web/src/recaptcha-trusted-types.test.ts`,
    `apps/web/trusted-types-csp.test.ts`; `apps/web/security-headers.mjs` only if the owner says yes in writing to a
    CSP list change (R20.4); `docs/FRICTION_LOG.md` only if option A is kept (R20.6).
  - Step 1 (research, wave 1): `crystal-ball` reads the official reCAPTCHA Enterprise, Firebase App Check and
    Trusted Types specification pages and writes findings to `docs/evidence/research/` only, with source URLs and
    the date read. It writes no code and no other file. It lists the exact input reCAPTCHA sends to `createHTML`
    if the documents show one, and says "not found" if they do not.
  - Step 2 (OWNER): the owner reads the research and picks option A, B, C or E from `requirements.md` (option D is
    not allowed, R20.1). The pick is written in the task notes. No test or code starts before this. If the research
    finds no narrow safe rule, option A stays (R20.6).
  - Step 3 (web-weaver, after the pick): failing tests. P15 (`createHTML` never returns the input, never contains
    a non-empty input, returns a constant string if it returns a value, or throws under option A); P16
    (`createScript` throws for every string); P17 (`createScriptURL` refuses every string without an allowed
    prefix, prefixes unchanged); P18 (the CSP `trusted-types` list equals the R16.1 list, no `*`, no
    `allow-duplicates`). Fixed examples include `<script>`, `__proto__`, a very long string, unicode and emoji.
  - Step 4 (pumpkin-smith): the minimum change in `recaptcha-trusted-types.ts` for the chosen option. The
    `createHTML` half of R16.2 changes only if the owner chose B or C; nothing else in R16 changes.
  - Owner pick (19 Nov 2026): **option A, keep throwing**. Research: `docs/evidence/research/2026-11-19-recaptcha-trusted-types.md`
    found no narrow safe rule. Steps 3 and 4 done under A: tests added in `apps/web/src/recaptcha-trusted-types.test.ts`
    (R20.1 to R20.3, P15 to P17) and `apps/web/trusted-types-csp.test.ts` (R20.4, P18); `recaptcha-trusted-types.ts` and
    `security-headers.mjs` unchanged; friction entry F-061 written (R20.6). Status: implemented, awaiting owner check;
    nothing run. App Check may fail in production until the T-240 browser check.
  - Owner pick changed (19 Nov 2026, owner's written yes, R20.4): **option B, narrowest form**. Console evidence:
    "Creating a TrustedTypePolicy named 'goog#html' violates ... trusted-types clawback firebase-js-sdk-policy
    default", then the default policy refused `createHTML` from `recaptcha__en.js`. Change: `goog#html` added to the
    `trusted-types` list in `apps/web/security-headers.mjs` (list: `clawback firebase-js-sdk-policy default goog#html`).
    The default policy stays strict (`createHTML` and `createScript` throw); `recaptcha-trusted-types.ts` unchanged.
    Tests updated for the new list (P18 in `apps/web/trusted-types-csp.test.ts`, R9.1 and R12.3 expectations in
    `trusted-types-csp.test.ts` and `security-headers.test.ts`); P15 to P17 unchanged. Friction: F-061 kept as
    history, dated line added. Status: implemented, awaiting owner check (T-240). Nothing run.
  - Owner pick (21 Nov 2026, owner's written yes, R20.4): **option E1**. The `trusted-types` list in
    `apps/web/security-headers.mjs` is `clawback firebase-js-sdk-policy default goog#html`, with no `*` and no
    `allow-duplicates`. The edit was made in the 21 Nov session and was uncommitted when this note was written; the
    earlier "19 Nov" date on the code comment was wrong and is corrected (F-063). The default policy stays strict
    (`createHTML` and `createScript` throw). `.kiro/steering/security.md` now shows the four-name list. Status:
    **implemented, awaiting owner check (T-240)**. Nothing run by Kiro; not verified until the browser check in R20.7.
  - Verify: "implemented, awaiting owner check" until the owner's browser check T-240 shows an App Check token issued
    and no Trusted Types error in a build with no debug token (R20.7). Never "verified" before that.
  - Copy: none new unless option A needs a message; then `E-KILL-SWITCH` text already exists and is reused.

- [ ] 5.3 Deferred after the hackathon: no test or record for the calm update prompt (R21) was found in this pass; the 28 Nov 2026 reload check (owner report) covers only the reload. Calm update prompt for a waiting service worker (D88a, T-244). Written, not built; nothing run.
  - Requirements: R21.1 to R21.11. Properties: P19, P20, P21, P22.
  - Files likely touched (read 19 Nov 2026; `registerType: 'prompt'`, `skipWaiting: false` and `clientsClaim: false`
    in `apps/web/vite.config.ts` stay as they are; the worker is registered by `apps/web/src/register-worker.ts`,
    called from `apps/web/src/main.tsx`): `apps/web/src/register-worker.ts` (waiting-worker detection, skip-waiting
    message after the tap, one reload on `controllerchange`, update check on load and on visibility change);
    a new prompt component and its hook under `apps/web/src/` (location is a design choice for the owner, R21);
    `apps/web/src/app.tsx` or `apps/web/src/ritual/ritual-app.tsx` to mount it; `apps/web/src/app.css`;
    `apps/web/locales/en.json`, `te.json`; tests `apps/web/src/main.test.ts` (existing, stays green),
    new `register-worker.test.ts` or the existing one if present, a prompt test (DOM stand-in, F-051), and a
    model-based test with a fake storage for P21.
  - Steps: (a) web-weaver: P19 (1 to 50 taps, one reload), P20 (no tap, zero reloads), P21 (case equal before and
    after reload, `structuredClone`), P22 (update check failure shows nothing), plus examples for R21.6 (one-line
    notice, no focus move, box does not meet the 1930 button box at 360 px), R21.10 (at most 10 words per English
    sentence, banned words `safe`, `guarantee`, `recover`, `100%`, `urgent`, `hurry`; no Halloween word or asset)
    and R21.11 (`aria-live="polite"`). (b) pumpkin-smith: the minimum code. Save the case before the reload
    starts (R21.5).
  - Copy: prompt, update button, dismiss button. `lint_copy`, then `safety-review`; keys in `en` and `te`.
  - Not covered by agents: the real service worker lifecycle in a browser. That is part of T-240 (owner).

- [ ] 5.4 Deferred after the hackathon: `apps/web/src/ritual/keyword-map.ts` is not in the repo (checked 2 Dec 2026). Keyword mapper for `paymentMode` and `scamType` (golden-hour-ritual, T-245). Written, not built; nothing
  run.
  - Requirements: R22.1 to R22.11. Properties: P23, P24, P25, P26, P27.
  - Files likely touched (read 19 Nov 2026; ritual detail keys are in `apps/web/src/ritual/details.ts`;
    `session.ts` lowercases `paymentMode` and passes it to `validateRef`; proposals flow through
    `extraction-port.ts`, `fact-drafts.ts`, `confirm-field.ts` and `details-body.tsx`): new pure file
    `apps/web/src/ritual/keyword-map.ts` (one exported concept, no I/O, no clock, no model); tests
    `keyword-map.test.ts` and `keyword-map.prop.test.ts` beside it; a small wiring change in `fact-drafts.ts` or
    `details-body.tsx` that marks the proposal "proposed" and never overwrites a confirmed field;
    `apps/web/locales/en.json`, `te.json` for any new label. Nothing in `apps/web/src/ai/` and nothing in
    `packages/core`.
  - Before any table is written: web-weaver and pumpkin-smith read `packages/packs/in.json` (the `mode` strings of
    the reference formats) and the Telugu catalog, and list the real values. Each table entry has an official
    source or is dropped (cite-or-drop). Entries are not invented. If the pack gives no source for a scam-type
    word, that word is dropped and the gap is noted in the task notes.
  - Steps: (a) web-weaver: P23 (every proposal has a table word present in the normalised text; no other text
    returned), P24 (`bankOrApp` never in the output), P25 (no table word or two conflicting words gives no
    proposal), P26 (same result twice; whole words only; Telugu digits and edge values), P27 (a confirmed field
    never changes). Fixed examples from `requirements.md`: "I paid by UPI" gives `paymentMode` and nothing in
    `bankOrApp`; "fake parcel fee" gives a parcel `scamType`; the empty string gives nothing; "upiX" does not match
    "UPI". Also an example that an AI proposal for `bankOrApp` is left alone (R22.10). (b) pumpkin-smith: the
    minimum code; normalising reuses `normalise` from `apps/web/src/ai/normalise.ts` only if the import rule in
    `ai-hygiene.test.ts` allows it, otherwise a ritual-local copy, with the reason noted.
  - Copy: field labels, the "proposed" wording and any new message. `lint_copy`, then `safety-review`; keys in `en`
    and `te`; tone steering applies.
  - Cross-reference: the golden-hour-ritual spec needs one line pointing here. This section does not edit that
    spec; the owner decides.

- [x] 5.5 Say how long the on-device wait can be (R23.6, D146 (b)). Ticked 2 Dec 2026: `apps/web/src/ritual/details-body.wait.test.tsx` exists (R23.6 header) and CI run 46165256364 passed 3307 tests; the component code was not re-read in this pass.
  - Requirements: R23.6.
  - Steps: (a) web-weaver: catalog tests in `apps/web/src/ritual/extraction-timeout.test.ts` and a component test
    `apps/web/src/ritual/details-body.wait.test.tsx` (line shows while the on-device path is busy, not on the cloud
    path). (b) pumpkin-smith: key `ritual.details.extracting.wait` in `en.json` and `te.json`; `details-body.tsx`
    renders it as a second `role="status"` line only when `cloudAgreed` is false.
  - Copy: Telugu line is an AI draft for the owner's review. `ritual.details.extracting.device` is unchanged.

- [ ] 5.6 Deferred after the hackathon: `docs/HYBRID_AI.md` still says the source marker is text, not a visual badge, so the icon badge is not evidenced. Source badge as a visible badge with an icon (D147, 28 Nov 2026). Written; test first, code second; owner run pending.
  - Requirements: R23.7 (Requirement 23, item 7 in `requirements.md`).
  - Steps: (a) web-weaver: tests in `apps/web/src/ritual/details-body.consent.test.tsx` (`evidence-extractor R23.7`) for the `ai-badge` class, `data-source` and one icon per source. (b) pumpkin-smith: `details-body.tsx` renders the existing `ritual.details.badge.*` text with a decorative SVG icon; the inferenceSource value is unchanged.
  - Copy: none new. Keys `ritual.details.badge.device`, `.cloud` and `.unknown` are unchanged in `en.json` and `te.json`.

### Records after section 5 (gate 4, before STOP)

- Update `docs/kiro-journal.md`, `docs/FRICTION_LOG.md` (live-test findings), `docs/KIRO_USAGE.md` with Est.
  Credits Used or "pending", and the the planning list rows T-242 to T-245. Add the `docs/facts.json` entry for the
  default model name (R19.5). Each line carries the "Model: ..." field.
- Kiroween evidence this section would produce: spec (`requirements.md`, this file), property tests P13 to P27,
  a research note from `crystal-ball`, steering use (tone, safety, legal-safety), the `lint_copy` MCP tool and the
  `safety-review` skill. File paths are listed in the final write-up only after the owner's runs show them.
- Never claim any of this is implemented without a run or a CI result.

### Owner commands for section 5 (agents cannot run them)

1. `npm.cmd run format`
2. `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`
3. Owner browser check T-240 on the dev deploy: App Check token with no debug token and no Trusted Types error
   (R20.7), update prompt after a new deploy (R21), keyword proposals in `en` and `te` at 360 px (R22), and the
   cloud answer inside 8 seconds with `gemini-3.5-flash-lite` (R19).
4. Then one commit and push (owner): `feat(ai): <subject> (spec evidence-extractor, task 5.x)`.

Gate check
- Calendar day and master-plan step: 19 Nov 2026, unknown (the planning list not read in this run)
- T-IDs: T-242, T-243, T-244, T-245, T-240, T-074
- Decisions checked (D1-D109 and scope lock D102): not checked against DECISIONS.md in this run; text uses D88a, D89e, D100 m, D105, D112, D124 as written in requirements.md
- Kiroween requirement and criterion helped: spec-driven development evidence (specs and property tests)
- Hybrid AI track link: T-074 (5.1, 5.2)
- Master cut order: unknown (not read)
- Files touched: .kiro/specs/evidence-extractor/tasks.md
- Sources read this session: .kiro/specs/evidence-extractor/tasks.md, .kiro/specs/evidence-extractor/requirements.md (from line 253); read-only greps of apps/web/src/ai/firebase-runtime.ts, apps/web/src/recaptcha-trusted-types.ts, apps/web/vite.config.ts, apps/web/src/ritual/, apps/web/src/register-worker.ts search results

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["4.8", "4.11", "5.1", "5.3", "5.4"] },
    { "id": 1, "tasks": ["5.2"] },
    { "id": 2, "tasks": ["4.9", "4.10", "4.12"] }
  ]
}
```

Notes: 5.2 is one task with four steps. Step 1 (research) can start in wave 0; steps 2 to 4 wait for the owner's pick.
Tasks 4.9, 4.10 and 4.12 are owner or review tasks and come last.
