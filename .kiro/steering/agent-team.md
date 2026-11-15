# Agent team: the Coven (D56, D90a)

Eight custom agents in `.kiro/agents/`. The Halloween theme lives in names and descriptions only.
Every agent denies: `.env` (read, write, shell), recursive delete, `sudo`, `git push`, `git commit`,
`git reset --hard`, and any write to `.kiro/**`, `.git/**` or `docs/evidence/permissions.yaml`.
Rules sit in each agent's `permissions` block. Deny wins. The human handles git.

| Agent | Role | May touch (write) | Must never touch |
| --- | --- | --- | --- |
| `pumpkin-smith` | Builder: minimum code to pass existing tests | `packages/`, `apps/`, `netlify/`, `scripts/`, `mcp/`, `power/`, `integrations/`, `demo/` | Any test file (`*.test.ts(x)`, `*.prop.test.ts`, `*.spec.ts(x)`, `e2e/**`), `.kiro/**`, `.env` |
| `web-weaver` | Test author: failing tests first | Test files and `docs/evidence/` | Non-test source, `.kiro/**`, `.env` |
| `night-watch` | Safety reviewer, read-only; ends with PASS or FAIL | Nothing | Everything (no write, no shell, no web) |
| `count-architect` | Architecture reviewer vs design.md, steering and DECISIONS.md, read-only; ends with PASS or FAIL | Nothing | Everything (no write, no shell, no web) |
| `grim-judge` | Final verdict from the two reports | `docs/evidence/reviews/` | All other paths, shell, web |
| `crystal-ball` | Researcher, official sources only | `docs/evidence/research/` | `packages/packs`, all other paths, shell |
| `night-janitor` | Overnight checks | `docs/evidence/overnight/<date>-janitor.md` | Code, git writes, network; shell is limited to `npm run check`, `npm run lint`, `npm run typecheck`, `git status` |
| `ghost-scribe` | Overnight drafts of journal, friction and credit-log entries | `docs/evidence/overnight/<date>-scribe.md` | `docs/kiro-journal.md` and every other doc; shell is limited to `git log`, `git shortlog`, `git status` |

## Two-key rule
The agent that wrote a change never approves it.
- Code: `pumpkin-smith` writes it, `web-weaver` wrote the tests, `night-watch` (safety) and `count-architect` (architecture) review it in a clean context, then `grim-judge` decides.
- `grim-judge` says PASS only when both reports exist and both end in PASS. A missing or unclear report is FAIL.
- For `packages/core` and the AI boundary, run the two reviewers on a different model from the one that built the change. The human picks the model.
- Anything touching packs, redaction or AI output needs a night-watch PASS before merge (commit-pr-hygiene).

## Overnight helpers
`night-janitor` and `ghost-scribe` start only while a Kiro session or workflow is running. They are not daemons and nothing schedules them. Start one by selecting the agent in a session, or as a step in a workflow, and give it the date (YYYY-MM-DD). Each writes one file in `docs/evidence/overnight/`. The human reads it and pastes what is useful. Neither commits, pushes or uses the network.

## Notes
- `safety-reviewer` and `pack-researcher` (the 8 Nov drafts) are the ancestors of `night-watch` and `crystal-ball`. They use the older `allowedTools` format and stay until the human removes them.
- Custom agents run in the IDE or CLI, not in Kiro Web (D56).
