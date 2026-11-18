# Implementation Plan: Evidence Extractor (pipeline without the real SDK call)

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

- [x] 1.1 (built; owner check passed 17 Nov 2026; CI on PR #48 pending) `normalise` and `isCited`. Requirements: R7.1 (P4). Files: `apps/web/src/ai/normalise.ts`, `cite.ts`, tests.
- [x] 1.2 (built; owner check passed 17 Nov 2026; CI on PR #48 pending) `schema` and `validateAnswer`. Requirements: R6.1 to R6.4 (P3, P5). Files: `apps/web/src/ai/schema.ts`,
  `validate-answer.ts`, tests.
- [x] 1.3 (built; owner check passed 17 Nov 2026; CI on PR #48 pending) `buildRequest` and `readData`. Requirements: R5.1 to R5.4 (P1, P2). Files: `apps/web/src/ai/build-request.ts`,
  `model-port.ts` (types and `ModelError`), tests.

### 2. Pipeline and ports (R7 to R9)

- [x] 2.1 (built; owner check passed 17 Nov 2026; CI on PR #48 pending) `runPipeline` and `createPipelinePort`. Requirements: R7.2 to R7.5, R8.1, R8.2, R9.2, R9.5 (P4 to P7). Files:
  `apps/web/src/ai/pipeline.ts`, `pipeline-port.ts`, `apps/web/src/ritual/extraction-port.ts` (export
  `isProposable` only), tests.
- [x] 2.2 (built; owner check passed 17 Nov 2026; CI on PR #48 pending) Model ports and the placeholder. Requirements: R9.1, R9.3, R9.4. Files: `apps/web/src/ai/model-ports.ts`,
  `firebase-port.ts`, tests.

### 3. Wiring, evals, hygiene (R8, R9, R10)

- [x] 3.1 (built; owner check passed 17 Nov 2026; CI on PR #48 pending) Wiring: `portFor` builds the pipeline port over the active model. Requirements: R9.2, R9.3. Files:
  `apps/web/src/ritual/ai-ports.ts`, `apps/web/src/ai/ai-wiring.test.ts`. The existing `ai-ports.test.ts` stays unchanged and green.
- [x] 3.2 (built; owner check passed 17 Nov 2026; CI on PR #48 pending) Eval suite and hygiene. Requirements: R8.3, R10.1 to R10.4, R9.4. Files: `apps/web/src/ai/evals/evals.test.ts`
  (table), `evals/run-evals.ts`, `apps/web/src/ai/ai-hygiene.test.ts`.

## Added 19 Nov 2026 (D124; built on dev and feat/hybrid-consent)

Status: ticked only where code and unit tests exist and the journal records a passing targeted run (19 Nov 2026
entries: 121 tests passed for the adapter tests; 126 tests in 7 files passed for the consent, gate, runtime-start,
error-label and Trusted Types tests). I did not re-run those tests in this docs run. The full `npm run check` and CI
are the owner's, so nothing here is a CI pass. Every browser check is unticked (T-240). Requirements R11 to R18 are in
`requirements.md`; the test-title mapping is in `design.md`. Agents run no browser, no build and no git.

### 4. Hybrid port, consent, badge and hardening (R11 to R18)

- [x] 4.1 (built; unit-tested with fakes; owner check pending) Availability gate with English in and out, and
  `E-AI-NO-DEVICE`. Requirements: R11.1 to R11.5, R18.1. Files: `apps/web/src/ai/firebase-port.ts`,
  `firebase-runtime.ts`, tests `firebase-port-gate.test.ts`, `firebase-runtime-start.test.ts`.
- [x] 4.2 (built; unit-tested with fakes; owner check pending) Consent mode and the consent state. Requirements: R12.1,
  R12.9. Files: `apps/web/src/ai/consent.ts`, `firebase-port.ts`, tests `firebase-port.test.ts`,
  `firebase-port-gate.test.ts`.
- [x] 4.3 (built; tested with a DOM stand-in, F-051; owner check pending) Consent panel and source badge on the
  evidence screen. Requirements: R12.2 to R12.8, R12.10, R13.1 to R13.4, R18.2. Files:
  `apps/web/src/ritual/details-body.tsx`, `error-text.ts`, `ai-ports.ts`, `apps/web/locales/en.json`, `te.json`,
  tests `details-body.consent.test.tsx`, `error-labels.test.ts`.
- [x] 4.4 (built; unit-tested with fakes; owner check pending) Remote Config kill switch, model name and bounded
  setup steps. Requirements: R14.1 to R14.5. Files: `firebase-runtime.ts`, `firebase-port.ts`, tests
  `firebase-runtime.test.ts`, `firebase-runtime-start.test.ts`, `firebase-port.test.ts`.
- [x] 4.5 (built; unit-tested with fakes and by reading source; owner check pending) App Check and the debug token kept
  out of a build. Requirements: R15.1 to R15.4. Files: `firebase-runtime.ts`, `appcheck-debug.ts`,
  `dev-debug-token.ts`, `apps/web/vite.config.ts`, tests `firebase-runtime.test.ts`, `apps/web/vite-plugins.test.ts`,
  `ai-hygiene.test.ts`.
- [x] 4.6 (built; unit-tested; owner check pending) Trusted Types default policy and CSP list. Requirements:
  R16.1 to R16.4. Files: `apps/web/src/recaptcha-trusted-types.ts`, `apps/web/security-headers.mjs`, tests
  `recaptcha-trusted-types.test.ts`, `apps/web/trusted-types-csp.test.ts`.
- [x] 4.7 (built; checked by reading source and unit tests) One SDK file, reached only through `import()`.
  Requirements: R17.1, R17.2 (first half), R17.3. Files: `firebase-runtime.ts`, `ai-ports.ts`, tests
  `ai-hygiene.test.ts`, `ritual/ai-ports-lazy.test.ts`, `model-ports.test.ts`.
- [ ] 4.8 Retitle the tests listed in `design.md` ("Test-title mapping") to R11 to R18 (T-241; titles only).
- [ ] 4.9 Browser re-test on the dev deploy (T-240, OWNER): reCAPTCHA Trusted Types error gone, App Check token,
  Remote Config request, no cloud request before consent, source badge, 360 px Telugu, entry chunk free of Firebase
  code (R17.2 second half). Not yet verified.
- [ ] 4.10 A test of the consent panel in a real DOM, or an e2e test (T-238, OWNER DECISION). Not yet verified.
- [ ] 4.11 CI spec-drift guard for `apps/web/src/ai/` and `apps/web/src/ritual/` (T-237).
- [ ] 4.12 Independent review (night-watch, count-architect, grim-judge, `safety-review` skill) of the hybrid port and the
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
