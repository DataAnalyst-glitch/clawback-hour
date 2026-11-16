---
name: "clawback-pack-builder"
displayName: "Clawback Hour Pack Builder"
description: "Add or update a Clawback Hour country or state pack (fraud-recovery contacts, steps and deadlines) from official sources, in the exact shape the pack validator accepts."
keywords: ["clawback", "country pack", "state pack", "fraud recovery", "scam pack", "pack validator"]
author: "Venkateswara Rao Pathuri"
---

# Clawback Hour Pack Builder

This power teaches Kiro how to add a new country or state pack to Clawback Hour,
so anyone can bring post-scam recovery steps to their own country.

## Onboarding

1. Confirm the repo has `packages/packs/` with `in.json`, the pack schema and the validator.
2. Confirm the custom agents `pack-researcher` and `safety-reviewer` exist in `.kiro/agents/`.
3. If either is missing, stop and tell the user what is missing.

## Workflow

When the user asks to add or update a pack (for example "add a Kenya pack"):

1. Read `steering/pack-rules.md` in this power.
2. Use `packages/packs/in.json` as the shape to copy.
3. Research official sources only; record `source.url` and `source.asOf` for every contact, step and deadline.
4. Write the pack to `packages/packs/<country-code>.json` (state packs: `<country-code>-<state-code>.json`).
5. Run the pack validator (the `validate_pack` tool of the `clawback-pack-validator` MCP server, `mcp/pack-validator`) and fix every error.
6. Ask the `safety-reviewer` agent to review; merge only on PASS.
7. Add one line to `docs/kiro-journal.md` saying the pack was built with this power.

## Steering files

- `steering/pack-rules.md` — the rules every pack must follow.
