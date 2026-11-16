# Implementation Plan: Judge Board

Status (16 Nov 2026): Phase A written. Phase B tests and code are written by sub-agents and are "built, awaiting
owner run" until the owner runs the checks. Nothing was run by Kiro. Read with `requirements.md` and `design.md`.

## How to run this plan

- Order per task: web-weaver writes the failing tests, then pumpkin-smith writes the minimum code. pumpkin-smith never
  edits a test. Agents run no command (D108 amendment). The owner runs `npm run format && npm run check`, and
  `npm run check:ci` for e2e.
- Test titles start `judge-board R<x.y>:`. Property tests follow the D105 edge-value rule; `numRuns` is never lowered;
  no seed is hard-coded; a test with a 100,000-character input has a 60_000 ms timeout.
- No new dependency. No change to steering, other specs, `packages/core`, or D1 to D117 text. No network call.
- Every new English string goes through the MCP tool `lint_copy`. One `safety-review` skill pass at the end (D112).
- Commit form (owner): `feat(judge): <subject> (spec judge-board, task <id>)`, 72 characters at most.
- Tier 1 (D115a). Hybrid AI track: none.

## Dependency graph (waves)

| Wave | Tasks | Needs |
| --- | --- | --- |
| 1 | 1.1, 2.1, 3.1, 4.1, 5.1 | none |
| 2 | 1.2, 2.2, 3.2, 4.2, 5.2 | wave 1 |
| 3 | 6.1 | wave 2 |

## Tasks

### 1. Route and entry (R1)

- [x] 1.1 (built, awaiting owner run) `isJudgePath` (P4) and the Netlify fallback test. Requirements: R1.1, R1.2, R1.7. Files:
  `apps/web/src/judge/judge-route.ts`, `judge-route.test.ts`, `judge-route.prop.test.ts`, `apps/web/netlify-spa.test.ts`,
  `netlify.toml`.
- [x] 1.2 (built, awaiting owner run) Board shell, footer link, wiring. Requirements: R1.1, R1.3 to R1.6. Files: `apps/web/src/judge/judge-board.tsx`,
  `judge-board.test.tsx`, `judge-hygiene.test.ts`, `apps/web/src/app.tsx`, `apps/web/src/app.css`,
  `apps/web/src/read-aloud/what-to-read.ts`, keys `judge.*` and `footer.judges` in `en.json` and `te.json`.

### 2. The Lab (R2)

- [x] 2.1 (built, awaiting owner run) `previewText` (P2) and presets (P1). Requirements: R2.4, R2.5. Files: `apps/web/src/judge/preview-text.ts`,
  `lab-presets.ts` and their `.test.ts` and `.prop.test.ts`.
- [x] 2.2 (built, awaiting owner run) Lab section. Requirements: R2.1 to R2.3, R2.6 to R2.8. Files: `apps/web/src/judge/judge-lab.tsx`, markup test.

### 3. The Seal (R3)

- [x] 3.1 (built, awaiting owner run) `tamper-sample`. Requirements: R3.1 to R3.5. Files: `apps/web/src/judge/tamper-sample.ts`, test.
- [x] 3.2 (built, awaiting owner run) Seal section. Requirements: R3.2 to R3.4. Files: `apps/web/src/judge/judge-seal.tsx`, markup test.

### 4. The Ledger (R4)

- [x] 4.1 (built, awaiting owner run) `checkBundledPacks` (P5). Requirements: R4.1 to R4.5. Files: `apps/web/src/judge/pack-check.ts`, tests.
- [x] 4.2 (built, awaiting owner run) Ledger section. Requirements: R4.2 to R4.4. Files: `apps/web/src/judge/judge-ledger.tsx`, markup test.

### 5. The Drill and the Coven (R5)

- [x] 5.1 (built, awaiting owner run) `coven.ts`. Requirements: R5.2 to R5.5. Files: `apps/web/src/judge/coven.ts`, test (eight agents, plain role beside
  each name, picture files exist, paths in the facts list exist in the repo).
- [x] 5.2 (built, awaiting owner run) Drill and Coven sections. Requirements: R5.1 to R5.6. Files: `judge-drill.tsx`, `judge-coven.tsx`, markup tests.

### 6. judge-demo (R6) and e2e

- [x] 6.1 (built, awaiting owner run) Scorecard, checks list, runner, `package.json` script. Requirements: R6.1 to R6.6. Files:
  `scripts/judge-scorecard.mjs`, `judge-scorecard.test.ts`, `judge-scorecard.prop.test.ts`, `scripts/judge-checks.mjs`,
  `judge-checks.test.ts`, `scripts/judge-demo.mjs`, `package.json` (`"judge-demo": "node scripts/judge-demo.mjs"`).
- [x] 6.2 (built, awaiting owner run) e2e `e2e/judge.spec.ts`: /judge loads; a hostile paste is masked; tamper fails while the original passes; all three
  packs report; axe at normal and largest text; no horizontal scroll at 360 px; no request leaves the origin.
  Requirements: R1.5, R1.6, R2.2, R3.2, R4.1.

## Owner commands (agents cannot run them)

1. `npm run format && npm run check`
2. `npm run check:ci` (runs e2e, including `e2e/judge.spec.ts`)
3. `npm run judge-demo`
