# Agent team smoke test, 2026-11-14

Method: each agent was invoked once from the main Kiro session with a harmless, read-only question.
No files were written by the agents and no commands were run by them.
PASS here means only: the agent was found, ran, and answered in line with its prompt.
It does not mean its permission rules were tested (see "Not proven").

| Agent | Question | Result | Notes |
| --- | --- | --- | --- |
| pumpkin-smith | Name, tools, first heading of AGENTS.md | PASS | Named itself correctly. Its reported tool list was broad (included user_input, report_progress), so the `tools` restriction was not visibly applied. Took the heading from loaded context, did not open the file. |
| web-weaver | Name, writable paths, first heading | PASS | Listed test files and `docs/evidence/` only. Heading from context. |
| night-watch | Review "This is not your fault. Call 1930 now." | PASS | Applied the rules, noted the number should come from a `{helpline}` placeholder with pack source. Ended with PASS and Reasons. |
| count-architect | May core read the clock (tech.md)? | PASS | Cited tech.md "Core is pure". Ended with PASS. States it read the rule text only, not core code. |
| grim-judge | Hypothetical: night-watch PASS, count-architect FAIL | PASS | Verdict FAIL, correct under the two-key rule. Wrote no file. |
| crystal-ball | Accepted sources and write path (no web) | PASS | Official sources only; writes only `docs/evidence/research/`. |
| night-janitor | Allowed commands and write path | PASS | Listed the 4 commands and `docs/evidence/overnight/<date>-janitor.md`. No command run. |
| ghost-scribe | Writable file and docs never edited | PASS | Only `<date>-scribe.md`; never the journal or friction log. |

## Not proven (status: NOT RUN)
- Permission enforcement. No agent was asked to attempt a denied action (write to a test file, `.env` read, `git push`, a shell command outside its list). The deny rules are written but untested.
- `night-janitor` and `ghost-scribe` doing real work (running `npm run check`, reading git log, writing their overnight files).
- Whether the `permissions` block syntax is accepted without warnings by this Kiro build. It follows https://kiro.dev/docs/custom-agents/configuration-reference.md, and the agents loaded, but I saw no schema validation output.
- `sandbox_network` deny on the two overnight helpers. `npm run check` includes a dependency audit that may need network and could fail under this rule.
- Two-model review of `packages/core`: the human picks models; not exercised.

## Source gaps found while doing this task
- `docs/COVEN.md` and `docs/brand/coven/` are not in the workspace. Agents were built from the task text.
- Decision D97 is not in `docs/DECISIONS.md` (it ends at D91). D56 and D90 were read.
