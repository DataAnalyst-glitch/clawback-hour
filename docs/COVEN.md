# The Coven: our AI agent team

Halloween names for the custom agents (D97a). The theme is only in names, descriptions and these pictures. The product screens stay calm and clear (D74). The characters are original drawings (no third-party characters or brands). The SVG files in `docs/brand/coven/` were drafted outside Kiro and are disclosed as such in `docs/kiro-journal.md`.

| Agent | Picture | Job | Key rule |
| --- | --- | --- | --- |
| pumpkin-smith | ![](brand/coven/pumpkin-smith.svg) | Implements code to make tests pass | Does not edit tests; the slips are logged |
| web-weaver | ![](brand/coven/web-weaver.svg) | Writes tests | Never edits source code |
| night-watch | ![](brand/coven/night-watch.svg) | Safety review (PASS/FAIL) | Read-only |
| count-architect | ![](brand/coven/count-architect.svg) | Architecture review (PASS/FAIL) | Read-only |
| grim-judge | ![](brand/coven/grim-judge.svg) | Final verdict from both reviews | Writes only docs/evidence/reviews/ |
| crystal-ball | ![](brand/coven/crystal-ball.svg) | Research, written to [docs/evidence/research/](evidence/research/) | Writes only docs/evidence/research/ |
| night-janitor | ![](brand/coven/night-janitor.svg) | Overnight checks and report | Report only, no code or commits. Configured; no overnight run yet |
| ghost-scribe | ![](brand/coven/ghost-scribe.svg) | Overnight draft of log entries | Drafts only; the main chat pastes the draft |

Two-key rule: the agent that writes work never reviews it.
