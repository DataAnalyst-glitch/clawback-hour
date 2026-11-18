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

## Left for 19 Nov (T-073, T-074, T-076, T-172; needs the owner task T-108)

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
