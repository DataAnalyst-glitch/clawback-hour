# How Kiro was used (judge-facing)

Truth pass of 22 Nov 2026. Every row names evidence that exists in this repository, or it was removed. Features with no evidence are listed under "Not claimed".

Status words:
- **Configured**: the file exists in the repository. No run was seen.
- **Executed**: used in a session. The use is recorded in the journal, the friction log or a saved file. Where only the owner saw it, the row says "owner report".
- **Verified**: a CI run or an owner run covers it, and the result is recorded.

Least privilege by design. Kiro agents, in the IDE and in Kiro CLI, worked inside Kiro's command sandbox, which keeps git and system shell scripts out of an agent's reach. We kept it on and split duties the way a release pipeline does: agents wrote specs, code and tests; the owner ran the targeted tests, the full quality gate and every git step in the owner's own terminal; CI on a clean machine gave the final proof. Three levels of verification, and no AI agent ever pushed code.

Latest CI numbers (owner report, 22 Nov 2026, PR #62 merged to dev, CI green): 3125 unit tests and 161 e2e tests.

Est. Credits Used: pending (the agent cannot see the credit counter, see F-002 in `docs/FRICTION_LOG.md`).

| Feature | What we did | Evidence | Status | Model |
| --- | --- | --- | --- | --- |
| Specs (requirements, design, tasks) | Specs live under `.kiro/specs/`. The last one, ui-final-polish, ran as tests first, then code in waves, then records and a safety review. Its tasks are all closed and CI is green (owner report) | `.kiro/specs/ui-final-polish/tasks.md`, `.kiro/specs/` | Verified (ui-final-polish); Executed (others) | Auto (underlying model not shown) |
| Spec-driven vs vibe coding | Compared on real work in the section below | `docs/kiro-journal.md` (22 Nov 2026 entry), `.kiro/specs/ui-final-polish/tasks.md`, PR #61 and PR #62 (owner report) | Executed | Auto (underlying model not shown) |
| Steering | Rules changed after real failures: the Windows sandbox command rules in `testing.md` came from F-045, and the standing gates in `factory-line.md` came from F-022 (D105). `no-spec-gaming.md` held when web-weaver stopped on a model mismatch instead of changing a test (F-058) | `.kiro/steering/testing.md`, `.kiro/steering/factory-line.md`, `.kiro/steering/no-spec-gaming.md`, `docs/FRICTION_LOG.md` | Executed | Auto (underlying model not shown) |
| Hook H1: block writes to `.env` files | Blocked a `.env.test` write on 15 Nov 2026. It fired live again on 25 Nov 2026 during the seal-crack spec (owner report). The logic is also covered by unit tests | `.kiro/hooks/h1-block-env-writes.json`, `scripts/hooks/block-env-writes.test.ts`, `docs/evidence/kiro-usage/h1-h5-h4-fired-15nov.png` | Executed (screenshot); logic Verified by CI | Auto (underlying model not shown) |
| Hook H5: journal line at session start | Fires at the start of a session and asks the agent to append one line. The session start lines in the journal come from it, including 22 Nov 2026 | `.kiro/hooks/h5-journal-on-session-start.json`, `docs/kiro-journal.md`, `docs/evidence/kiro-usage/h1-h5-h4-fired-15nov.png` | Executed | Auto (underlying model not shown) |
| Hooks H2 and H6: review on save | Fired on saves. H2 stopped two agents mid-task (F-020). H6 found a spec gap on 18 Nov 2026 (owner report). On 19 Nov 2026 the wording of H6 changed so it reports and continues (F-052) | `.kiro/hooks/h2-pack-review-on-save.json`, `.kiro/hooks/h6-requirements-review-on-save.json`, `docs/FRICTION_LOG.md` F-020, F-052 | Executed | Auto (underlying model not shown) |
| Hooks H3 and H4: tests on save, check on stop | H4 fired but vitest failed to load in the IDE hook environment, so H3 and H4 were disabled (F-017) | `.kiro/hooks/h3-core-tests-on-save.json`, `.kiro/hooks/h4-check-on-stop.json`, `docs/FRICTION_LOG.md` F-017 | Configured (disabled) | Auto (underlying model not shown) |
| Hook H9: block bare `npm` and `npx` | Added after F-045 so agents use `npm.cmd` and `npx.cmd` in the sandbox. The firing was not seen. The script logic is covered by unit tests | `.kiro/hooks/h9-block-bare-npm.json`, `scripts/hooks/block-bare-npm.test.ts` | Configured; logic Verified by CI | Auto (underlying model not shown) |
| Hooks H7, H10 and compaction | H7 (gate check) is disabled. H10 (task journal line) is parked in probe form (F-068). The pre-compaction hook asked the agent to save state when a long chat was compacted (F-050) | `.kiro/hooks/gate-check.json`, `.kiro/hooks/h10-task-journal.json`, `.kiro/hooks/compaction-pre-save-state.json`, `docs/FRICTION_LOG.md` F-050, F-068 | Configured | Auto (underlying model not shown) |
| Custom agents and the two-key rule | web-weaver wrote tests, pumpkin-smith wrote code and never edited a test, ghost-scribe drafted records, night-watch, count-architect and grim-judge reviewed in fresh contexts. Two slips are logged: one agent wrote both tests and code (F-035), and one agent was named in a prompt but did not take over (F-056) | `.kiro/agents/`, `.kiro/specs/ui-final-polish/tasks.md`, `docs/evidence/reviews/`, `docs/FRICTION_LOG.md` F-035, F-056 | Executed. Review verdicts are reading proof only | Auto (underlying model not shown) |
| Property-based tests | Property tests found failing cases that reviews missed. A CI seed found an idempotence failure in `maskSensitive` (F-036) and a CI seed found a model case that did not follow the spec (journal, 20 Nov 2026). Each shrunk case was pinned as an example | `packages/core/src/mask-sensitive.prop.test.ts`, `apps/web/src/ritual/session.model.prop.test.ts`, `docs/FRICTION_LOG.md` F-036 | Verified (CI) | Auto (underlying model not shown) |
| MCP server `clawback-pack-validator` (our own) | Kiro called its `lint_copy` tool on new UI strings, including in ui-final-polish task 5.1. Its `validate_pack` tool returned PASS for the IN pack while the real validator failed; the likely cause is a stale build of the server, not confirmed (F-064). The real validator tests caught it. 26 Nov 2026 live calls in check mode: `validate_pack` (IN) PASS, Issues 0; `lint_copy` on 5 new English strings PASS; `check_deadlines` (IN, 2026-11-26) 5 of 10 sources older than 90 days. 26 Nov 2026 restart finding: the server kept the pack it loaded at start and showed stale asOf values until the owner restarted it; after the restart, `check_deadlines` matched `packages/packs/in.json` on all 10 sources (0 of 10 older than 90 days). Fix: restart the server after each pack edit. F-064 closed | `mcp/pack-validator/`, `.kiro/settings/mcp.json`, `docs/FRICTION_LOG.md` F-064, `.kiro/specs/ui-final-polish/tasks.md` task 5.1 | Executed | Auto (underlying model not shown) |
| Agent skill `safety-review` | Run as the reviewer for ui-final-polish task 6.1 and for earlier country-packs work | `.kiro/skills/safety-review/SKILL.md`, `.kiro/specs/ui-final-polish/tasks.md` task 6.1 | Executed | Auto (underlying model not shown) |
| Command sandbox | The owner states it stayed on for the whole build. `sandbox.json` entered the repo on 13 Nov 2026 (PR #1), and the Windows block was diagnosed on 17 Nov 2026 (F-045). Agents ran no git and no build. The owner ran the gate with `npm.cmd`. The sandbox denied the NUL device, so git could not start, and the hygiene step reads files from disk instead (F-045) | `.kiro/settings/sandbox.json`, `.kiro/steering/testing.md`, `docs/FRICTION_LOG.md` F-045 | Executed | Auto (underlying model not shown) |
| Kiro Power | 26 Nov 2026, check mode on `packages/packs/in.json`: read `steering/pack-rules.md`, then ran `validate_pack` (IN), `lint_copy` (5 strings) and `check_deadlines` (IN, 2026-11-26) through the MCP server. Power installed by the owner on 26 Nov 2026 (owner statement). Used for a real pack update on 26 Nov 2026 (D145): the agent edited `packages/packs/in.json` (meta.note and six asOf values) and one assertion in `apps/web/src/case/deadline-rows.test.ts`. The MCP check tools returned older dates than the saved file, and night-watch returned FAIL; both are in the journal | `power/clawback-pack-builder/POWER.md`, `docs/kiro-journal.md` (26 Nov 2026 power line), the tool outputs saved in the 26 Nov 2026 session | Executed | Claude Haiku 5.5 |
| Workflow recipe | A feature pipeline recipe exists. A test checks its structure. The recipe was not run | `.kiro/workflows/clawback-feature-pipeline.md`, `scripts/kiro-config.test.ts` | Configured | Auto (underlying model not shown) |
| Kiro IDE | The IDE did most of the work. Specs, code, tests and hooks were written here | `.kiro/`, `docs/kiro-journal.md` | Executed | Auto (underlying model not shown) |
| Kiro CLI 3.3.0 | Tasks ran in Kiro CLI first (owner report). Its sandbox keeps git and the npm PowerShell shims out of the agent's reach, so the owner ran those checks in the owner's own PowerShell | `docs/FRICTION_LOG.md` F-019 (owner report, not seen by Kiro) | Executed (owner report) | Auto (underlying model not shown) |
| Kiro Web | Brainstorming of the idea and scope (owner report). No saved file | None in the repository (owner report) | Executed (owner report) | Auto (underlying model not shown) |
| Long chats and handover | A long chat reached the context limit and a new chat continued from a handover prompt (F-050) | `docs/FRICTION_LOG.md` F-050, `docs/kiro-journal.md` | Executed | Auto (underlying model not shown) |

## Spec-driven vs vibe coding

- **Spec-driven, ui-final-polish.** Requirements, design and tasks came first. web-weaver wrote the failing tests for all nine test tasks in wave 0. pumpkin-smith then wrote code in waves 1 to 7 and never edited a test. ghost-scribe drafted the records. Each test name carries a requirement ID. One branch is the undo. The cost was setup and record work in every wave.
- **Vibe chats, PR #61 and PR #62.** Two findings showed only on the Linux CI runner: a bar-padding race, and an axe target-size result for a control partly under a bar at the largest text size. Both were small and no requirement named them, so a chat fixed each one. The fixes have no requirement ID. The PR text and the journal carry the reason.
- **What we take from it.** The spec gave traceable tests and a clean undo. The chats were faster for small CI-only findings. The tests written in the spec are what let us make the quick fixes with confidence.

Evidence: `.kiro/specs/ui-final-polish/tasks.md`, `e2e/fixtures.ts`, `e2e/inclusive.spec.ts`, `docs/kiro-journal.md`.

## Where Kiro's output needed a fix, and what caught it

| What happened | What caught it | Evidence |
| --- | --- | --- |
| The MCP tool `validate_pack` said PASS for the IN pack while the real validator failed | The owner's test run | `docs/FRICTION_LOG.md` F-064 |
| A masking function changed its result when run twice on a shrunk input | A CI property test with a random seed | `docs/FRICTION_LOG.md` F-036 |
| A test model refused a value that the spec allows | A CI property test | `docs/kiro-journal.md` (20 Nov 2026) |
| Pasted text was cut before it was masked, so a secret at the cut could reach the model | The safety review as read | `docs/FRICTION_LOG.md` F-043, F-044 |
| An agent said an uncommitted edit was "already in the repo" | The owner compared with `origin/dev` | `docs/FRICTION_LOG.md` F-063 |
| Unconfirmed values were dropped silently and the packet showed empty fields | The owner's walk of the hero path | `docs/FRICTION_LOG.md` F-057 |
| Two findings that showed only on Linux CI after the spec closed | CI | `docs/FRICTION_LOG.md` F-066 |

## Friction we hit

All entries, with a cause for each, are in `docs/FRICTION_LOG.md`.

## Not claimed

No evidence exists in this repository for these, so nothing is claimed: traceability as code, spec health with `/spec analyze_requirements`, an async Kiro Web backlog or schedule, a metrics ledger, a CLI `/spec run`, "Approve for me" with the sandbox on, and the Crew Pack Watcher (planned as a separate repository, not built here).

## Files drafted outside Kiro

Planning notes were drafted in a separate AI assistant before 19 Nov 2026 and brought into Kiro as records (F-055). Kiro agents wrote the application code, tests, `design.md`, `tasks.md` and hooks. The journal lists drafts by day. Telugu text was first drafted with AI. The owner reviewed it as a native speaker on 22 Nov 2026, and approved the new seal-crack Telugu strings on 25 Nov 2026.
