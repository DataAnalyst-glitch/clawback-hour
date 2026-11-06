---
inclusion: always
---

# Structure

```
.kiro/{specs,steering,hooks}   AGENTS.md
packages/core     pure TS domain logic (state machine, deadlines, validators, seal, redaction)
packages/packs    in.json us.json gb.json + schema + validator
packages/ui-kit   tokens, skins (diya / candle), SVG assets
apps/web          React + Vite PWA, Spirit Pages renderer, Case Board, share cards
netlify/functions server-only code; the only place AI or speech services are called
docs/             DECISIONS.md kiro-journal.md FRICTION_LOG.md SECURITY.md facts.json
e2e/              Playwright + axe-core
```

Naming: kebab-case files, one exported concept per file in core, tests beside source (`*.test.ts`).
Requirement IDs (FR-1 ... FR-15 in the PRD) appear in test names and commit messages.
