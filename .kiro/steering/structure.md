---
inclusion: always
---

# Structure

npm workspaces monorepo. The root `package.json` holds the workspaces and the scripts.

```
.kiro/{specs,steering,hooks,agents,workflows,settings}   AGENTS.md
packages/core     pure TS, no I/O: case event log + hash chain, reducer, state machine, deadlines,
                  Your Situation rules, validators, seal, redaction
packages/packs    in.json us.json gb.json + schema + validator
packages/ui-kit   tokens, skins (diya / candle), SVG assets
apps/web          React + Vite PWA, locales/{en,te,hi}.json, Spirit Pages renderer, Case Board, share cards
apps/whatsapp     Tier 2 lean bot behind a flag (not created yet; named in ai-boundaries.md)
netlify/functions server-only code; no AI calls and no AI API key (AI runs only in the client adapter
                  apps/web/src/ai/, D100b; read aloud uses on-device speech, D86c)
scripts/          hooks/ (tested hook logic, D62), check, check:ci, trace, kiro-stats, judge-demo
mcp/              clawback-server (D54)
power/            clawback-pack-builder (D53)
integrations/     widget, /api/v1 OpenAPI, plugin bundle (D86a, Tier 1.5)
demo/cases/       fictional demo cases (D58)
docs/             DECISIONS.md kiro-journal.md FRICTION_LOG.md SECURITY.md RELIABILITY.md RUNBOOK.md
                  TRACEABILITY.md facts.json evidence/
e2e/              Playwright + axe-core
```

The Crew Pack Watcher is a separate repo (D84), not part of this tree.
`packages/core` imports nothing from `apps/*` or `netlify/functions`.

Naming: kebab-case files, one exported concept per file in core, tests beside source (`*.test.ts`).
Property tests in core are `*.prop.test.ts` (D57).

Requirement IDs use one format: `<spec-slug> R<x.y>`, for example `golden-hour-ritual R2.1`. Use it in test
names, commit messages and `npm run trace` (D90b). PRD FR-1 ... FR-15 stay only as an alias table
(location chosen in the foundation spec).
