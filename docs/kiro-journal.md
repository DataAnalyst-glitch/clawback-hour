# Kiro Journal — Clawback Hour

One dated entry per working day. This becomes the Kiro write-up and the blog post.
Add a screenshot to `docs/screenshots/` whenever something notable happens.

## Template
```
### YYYY-MM-DD
- Kiro feature: (spec / steering / hook / agent / workflow / PBT / sandbox / memory / MCP / CLI / Crew / Powers)
- Model: (Sonnet 5.5 / Haiku 5.5 / other)
- What happened:
- What Kiro caught or saved (bug, wrong number, missing translation, time):
- Screenshot: docs/screenshots/YYYY-MM-DD-<topic>.png
```

## Write-up questions to collect evidence for
- [ ] IDE vs CLI vs Web vs Crew — how they differed
- [ ] Custom agents — which, and what they caught
- [ ] Agent hooks — what they stopped from shipping
- [ ] Spec-driven vs vibe coding — a direct comparison
- [ ] Steering — before/after copy
- [ ] MCP — what it made possible
- [ ] Property-based testing — a real bug caught, with the shrunk input
- [ ] Kiro Powers — which ones, what they added
- [ ] Workflows, Memory, sandbox, checkpointing — moments that mattered

## Entries

### 2026-11-06
- Kiro feature: steering + specs (written before credits arrived)
- What happened: wrote 6 steering files and the first 3 spec requirements
  (golden-hour-ritual, country-packs, i18n-toggle) in EARS format with correctness properties.

### 2026-11-07
- Kiro feature: none yet (setup day)
- Model: n/a
- What happened: redeemed 4,000 Kiroween credits, installed Kiro IDE 1.4.121, cloned the repo.
- Provenance (honest record): the following files were drafted outside Kiro in a Claude chat and imported:
  all of `.kiro/steering/*`, `AGENTS.md`, `LICENSE`, `README.md`, `docs/DECISIONS.md`, `docs/SECURITY.md`,
  `docs/facts.json`, `.kiro/specs/*/requirements.md`, and the draft packs in `packages/packs/`.
  Kiro generates every `design.md` and `tasks.md` and all application code, tests and hooks.
