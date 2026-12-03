# How Kiro was used (judge-facing)

Videos: [Kiroween video (2:55)](https://youtu.be/e8JuUyuPdCM) · [#BuildHybridAI video (frozen at tag firebase-submission)](https://youtu.be/lrI5cvOYUUk)

## My Kiro journey

I started Clawback Hour with steering and specs on 6 Nov, and the Kiro command sandbox joined the repo on 13 Nov. Early on, one chat took several roles (planner, coder, tester), and nothing stopped it from checking its own work.

So I let real problems decide which Kiro feature came next:

- Tests that agents wrote and could not run failed on my first run (F-022, 16 Nov), so the steering got standing gates (D105).
- Kiro's sandbox blocked bare npm on Windows (F-045, 17 Nov), so I added hook H9 to block bare npm and tell agents to use npm.cmd. Hook H1 had already stopped an agent writing a .env.test file on 15 Nov.
- To stop an agent grading its own work, I split the work across custom agents: one writes the tests, another writes the code and never edits a test.
- Our own MCP server checks a pack against official-source and date rules. It is not a full check: it once said PASS while the real validator failed (F-064). Property tests found a masking bug in CI that local runs missed (F-036).

From 19 Nov I worked Kiro-native (D128): spec first, then tasks started from tasks.md, with hooks and steering applying to each session.

I also built Pack Watcher, a Kiro Crew app in its own repository. Its first real run, on 28 Nov, found the PIB link answers 302 REDIRECT, and telemanas.mohfw.gov.in gave no answer. I checked that site by hand on 2 Dec and it opened, so the link in the pack stays (owner report). On 2 Dec I verified Pack Watcher in Kiro Crew 0.13.1 on Windows (owner report): install checks 10.1 to 10.5 passed, and CI run 46753982441 in its repository passed 540 tests.

## Kiro as a safety harness

Kiro was the safety harness for an emergency app: steering, hooks and the two-key agent rule kept unsafe advice, secrets and unchecked facts out of the build. Our MCP server and Power are reusable: install the clawback-pack-builder Power and the clawback-pack-validator server, and Kiro checks a new country pack against official-source rules before it ships.

## Kiro impact ledger

One row per Kiro feature. Each row says what the feature caught or saved, where to see it, and how we know. Dates and counts are copied from the files named in the Evidence column. Where only the owner saw the event, the row says "owner report".

| Feature | What it caught or saved | Evidence | How measured |
| --- | --- | --- | --- |
| Hook H9 (block bare `npm` and `npx`) | Stopped agents from starting PowerShell shims that the Windows sandbox blocks. It fired live on 26 Nov 2026 for the first time | `.kiro/hooks/h9-block-bare-npm.json`, `scripts/hooks/block-bare-npm.test.ts` | Live firing is an owner report. The script logic is covered by a unit test that CI runs |
| Hook H1 (block writes to `.env` files) | Blocked a `.env.test` write on 15 Nov 2026 and fired again on 25 Nov 2026 | `.kiro/hooks/h1-block-env-writes.json`, `scripts/hooks/block-env-writes.test.ts`, `docs/evidence/kiro-usage/h1-h5-h4-fired-15nov.png` | Screenshot of the 15 Nov firing. The 25 Nov firing is an owner report. Logic is covered by a unit test |
| Hook H6 (requirements review on save) | Sharpened five requirements of smoke-fixes on 26 Nov 2026: R1.2, R1.4, R2.5, R3.1 and R4.5 | `.kiro/hooks/h6-requirements-review-on-save.json`, `.kiro/specs/smoke-fixes/requirements.md` | Read from the 26 Nov 2026 day summary in the journal. No run was repeated |
| Two-key review (fresh-context reviewers) | The first review round on 26 Nov 2026 caught a real bug: 25000.50 was spoken as 25,001. The fix came after a test | `docs/evidence/reviews/2026-11-26-smoke-fixes-review.md`, `apps/web/src/ritual/format-amount.test.ts` | Review file plus a named test. Review verdicts are reading proof only |
| Property-based tests | A CI seed found that `maskSensitive` changed its result when run twice (F-036). Another CI seed found a model case that did not follow the spec (20 Nov 2026). Each shrunk case is pinned as an example | `packages/core/src/mask-sensitive.prop.test.ts`, `apps/web/src/ritual/session.model.prop.test.ts`, `docs/FRICTION_LOG.md` | CI run on a random seed, recorded in the friction log and the journal |
| Steering `no-spec-gaming` | web-weaver stopped on a model mismatch instead of changing a test (F-058) | `.kiro/steering/no-spec-gaming.md`, `docs/FRICTION_LOG.md` | Friction log entry F-058. One recorded case, not a rate |
| MCP server `clawback-pack-validator` | Its `check_deadlines` tool showed old dates until the server was restarted. The cause is our design: it loads the pack once at start. The fix is a restart after each pack edit (F-064, closed) | `mcp/pack-validator/`, `docs/FRICTION_LOG.md` | Live tool calls on 26 Nov 2026 in check mode, before and after the restart. After the restart all 10 sources matched `packages/packs/in.json` |
| Kiro Power `clawback-pack-builder` | Ran a check-mode review of the India pack, then a real update on 26 Nov 2026 (D145). night-watch returned FAIL on that update, then PASS after the source fixes (F-076) | `power/clawback-pack-builder/POWER.md`, `docs/FRICTION_LOG.md`, `docs/kiro-journal.md` | Journal lines of 26 Nov 2026 and commit 74325e1. The Power was installed by the owner (owner statement) |
| Specs with tests first | In ui-final-polish, failing tests for all nine test tasks came first, then code in seven waves. Each test name carries a requirement ID | `.kiro/specs/ui-final-polish/tasks.md`, `e2e/ui-final-polish.spec.ts` | Task file and CI. The setup cost is in the spec-driven section below |
| Command sandbox | Kept git and system shell scripts out of an agent's reach. Agents ran no git and no build. The cost: git did not start inside the sandbox (F-045), so the owner ran git and the gate in a normal terminal | `.kiro/settings/sandbox.json`, `docs/FRICTION_LOG.md` | Owner statement that it stayed on. F-045 records the Windows block. Not a measured rate |

## The judges' questions, answered

1. **IDE, CLI, Web and Crew.** I built the app with Kiro in the Kiro IDE: Kiro wrote most of the specs, code, tests and hooks. Tasks also ran in Kiro CLI 3.3.0 first (owner report). Kiro Web only helped brainstorm the idea and scope, with no saved file (owner report). Crew ran one small app, the Pack Watcher. It lives in its own repository, `DataAnalyst-glitch/clawback-pack-watcher`, and runs in Kiro Crew 0.13.1 with a weekly Monday 09:00 cron. It was verified in Kiro Crew 0.13.1 on Windows on 2 Dec 2026 (owner report): install checks 10.1 to 10.5 passed, and [CI run 46753982441](https://github.com/DataAnalyst-glitch/clawback-pack-watcher/actions/runs/46753982441) passed 540 tests ([screenshot](https://github.com/DataAnalyst-glitch/clawback-pack-watcher/blob/main/docs/media/hero-light.png)). Its first real run on 28 Nov 2026 found that the PIB link answers 302 REDIRECT, and `telemanas.mohfw.gov.in` gave no answer. Checked by hand on 2 Dec 2026, that site opened, so the pack link stays (owner report). It is not part of this repository's code.
   Evidence: [FRICTION_LOG.md, F-019](FRICTION_LOG.md), [Crew repository](https://github.com/DataAnalyst-glitch/clawback-pack-watcher) (owner report).
2. **Custom agents.** Eight Coven agents in `.kiro/agents/` split the work. web-weaver writes tests, pumpkin-smith writes code and does not edit tests; the slips are logged. Three reviewers read in fresh contexts. On 26 Nov 2026 the first review round caught a real bug: 25000.50 was spoken as 25,001. The fix came after a test.
   Evidence: [`.kiro/agents/`](../.kiro/agents/), commit 522db0f (paise bug fix), [review file](evidence/reviews/2026-11-26-smoke-fixes-review.md), [day summary](kiro-journal.md#26-nov-2026-day-summary).
3. **Agent hooks.** H9, which blocks bare `npm` and `npx`, fired live on 26 Nov 2026 for the first time. H2 and H6 fired on saves that day. H6 sharpened five smoke-fixes requirements: R1.2, R1.4, R2.5, R3.1 and R4.5. Most work ran in the main agent, where the hooks fired (H1, H2, H5, H6, H9 on 26 Nov). Hooks guard the main agent, where files are written; sub-agents give reviewers a fresh, isolated context.
   Evidence: [`.kiro/hooks/`](../.kiro/hooks/), [`scripts/hooks/block-bare-npm.test.ts`](../scripts/hooks/block-bare-npm.test.ts), [day summary](kiro-journal.md#26-nov-2026-day-summary).
4. **Spec-driven vs vibe coding.** The ui-final-polish spec wrote failing tests for all nine test tasks first, then code in seven waves. Two CI-only findings in PR #61 and PR #62 went to quick chat fixes with no requirement ID. The spec gave traceable tests; the chats were faster for small findings.
   Evidence: [comparison](#spec-driven-vs-vibe-coding), [`.kiro/specs/ui-final-polish/tasks.md`](../.kiro/specs/ui-final-polish/tasks.md).
5. **Steering.** Steering changed after real failures. `testing.md` got the Windows sandbox command rules after F-045, and `factory-line.md` got the standing gates after F-022. `no-spec-gaming.md` held when web-weaver stopped on a model mismatch instead of changing a test (F-058). The repository holds 22 steering files (recounted 28 Nov 2026): 16 are always included (14 say `inclusion: always`; factory-line and agent-team have no front matter, which Kiro treats as always, https://kiro.dev/docs/steering/), 4 use fileMatch (ai-boundaries, design-system, pack-sources, ux-stress) and 2 are manual (friction-log, legal-review).
   Evidence: [`.kiro/steering/testing.md`](../.kiro/steering/testing.md), [FRICTION_LOG.md, F-022, F-045, F-058](FRICTION_LOG.md).
6. **MCP.** The MCP server is our own, `clawback-pack-validator`. On 26 Nov 2026 `validate_pack`, `lint_copy` and `check_deadlines` ran live against the India pack. `check_deadlines` showed old dates until the server restarted. The cause is our design: our server loads the pack once at start and keeps that copy. Fix: restart the server after each pack edit (F-064, closed).
   Evidence: [FRICTION_LOG.md, F-064](FRICTION_LOG.md), commit 74325e1 (India pack update), [`mcp/pack-validator/`](../mcp/pack-validator/).
7. **Property-based testing.** A CI seed found an idempotence failure in `maskSensitive` (F-036). Another CI seed found a model case that did not follow the spec (20 Nov 2026 journal line). Each shrunk case is pinned as a fixed example so it cannot return silently.
   Evidence: [`packages/core/src/mask-sensitive.prop.test.ts`](../packages/core/src/mask-sensitive.prop.test.ts), [FRICTION_LOG.md, F-036](FRICTION_LOG.md), [kiro-journal.md](kiro-journal.md).
8. **Powers.** I installed the clawback-pack-builder Power on 26 Nov 2026; Kiro used it in check mode first, then for a real India pack update (D145).
   Evidence: [`power/clawback-pack-builder/POWER.md`](../power/clawback-pack-builder/POWER.md), commit 74325e1 (India pack update), [day summary](kiro-journal.md#26-nov-2026-day-summary).

Truth pass of 26 Nov 2026. Every row names evidence that exists in this repository, or it was removed.

Retired hooks: H3 (tests on save) and H4 (check on stop) are disabled (F-017), H7 (gate check) is disabled, and H10 (task journal line) is parked (F-068).

Status words:
- **Configured**: the file exists in the repository. No run was seen.
- **Executed**: used in a session. The use is recorded in the journal, the friction log or a saved file. Where only the owner saw it, the row says "owner report".
- **Verified**: a CI run or an owner run covers it, and the result is recorded.

Least privilege by design. Kiro agents, in the IDE and in Kiro CLI, worked inside Kiro's command sandbox, which keeps git and system shell scripts out of an agent's reach. I kept it on and split duties the way a release pipeline does: agents wrote specs, code and tests; I ran the targeted tests and the full quality gate in my own terminal. I made every commit and push in my own terminal; pull requests were merged through the GitHub API with my approval. CI on a clean machine gave the final proof. Three levels of verification, and no AI agent ever pushed code.

Latest CI numbers (owner report, 28 Nov 2026): [run 46165256364 on PR #74](https://github.com/DataAnalyst-glitch/clawback-hour/actions/runs/46165256364) passed 3307 tests in 269 files and 174 e2e tests. Entry JavaScript was 80.40 kB gzip and the budgets passed. No Lighthouse score is claimed. The earlier figure (3125 unit and 161 e2e on PR #62, 22 Nov 2026) is superseded.

Live checks by the owner in real Chrome (28 Nov 2026, owner report): the live site served `index-Rxi1YLTI.js`; the service worker is active with 26 precached files covering every page asset; a reload moved an old bundle to the new one; the Trusted Types CSP blocked an injected Netlify script; on-device AI filled the fields in 17.1 s. On 30 Nov 2026 the owner passed the airplane-mode check on an Android phone and did a first TalkBack pass ([record](evidence/2026-11-30-owner-checks.md)). On 4 Dec 2026 the final judge-demo run passed 5 of 5 checks, a rollback drill was run on Netlify, and an uptime monitor was set up on the home page ([record](evidence/2026-12-03-owner-checks.md)). Still open: a full screen-reader audit. The demo video is linked from the README.

Est. Credits Used: pending (the agent cannot see the credit counter, see F-002 in `docs/FRICTION_LOG.md`).

| Feature | What we did | Evidence | Status |
| --- | --- | --- | --- |
| Specs (requirements, design, tasks) | Specs live under `.kiro/specs/`. The last one, ui-final-polish, ran as tests first, then code in waves, then records and a safety review. Its tasks are all closed and CI is green (owner report) | `.kiro/specs/ui-final-polish/tasks.md`, `.kiro/specs/` | Verified (ui-final-polish); Executed (others) |
| Spec-driven vs vibe coding | Compared on real work in the section below | `docs/kiro-journal.md` (22 Nov 2026 entry), `.kiro/specs/ui-final-polish/tasks.md`, PR #61 and PR #62 (owner report) | Executed |
| Steering | Rules changed after real failures: the Windows sandbox command rules in `testing.md` came from F-045, and the standing gates in `factory-line.md` came from F-022 (D105). `no-spec-gaming.md` held when web-weaver stopped on a model mismatch instead of changing a test (F-058). The repository holds 22 steering files (recounted 28 Nov 2026): 16 are always included (14 say `inclusion: always`; factory-line and agent-team have no front matter, which Kiro treats as always, https://kiro.dev/docs/steering/), 4 use fileMatch (ai-boundaries, design-system, pack-sources, ux-stress) and 2 are manual (friction-log, legal-review) | `.kiro/steering/testing.md`, `.kiro/steering/factory-line.md`, `.kiro/steering/no-spec-gaming.md`, `docs/FRICTION_LOG.md` | Executed |
| Hook H1: block writes to `.env` files | Blocked a `.env.test` write on 15 Nov 2026. It fired live again on 25 Nov 2026 during the seal-crack spec (owner report). The logic is also covered by unit tests | `.kiro/hooks/h1-block-env-writes.json`, `scripts/hooks/block-env-writes.test.ts`, `docs/evidence/kiro-usage/h1-h5-h4-fired-15nov.png` | Executed (screenshot); logic Verified by CI |
| Hook H5: journal line at session start | Fires at the start of a session and asks the agent to append one line. The session start lines in the journal come from it, including 22 Nov 2026 | `.kiro/hooks/h5-journal-on-session-start.json`, `docs/kiro-journal.md`, `docs/evidence/kiro-usage/h1-h5-h4-fired-15nov.png` | Executed |
| Hooks H2 and H6: review on save | Fired on saves. H2's text told the agent to stop after its report, so two agents stopped mid-task (F-020); I changed the wording (F-052). H6 found a spec gap on 18 Nov 2026 (owner report). On 19 Nov 2026 the wording of H6 changed so it reports and continues (F-052). On 26 Nov 2026 both fired on saves again, and H6 sharpened R1.2, R1.4, R2.5, R3.1 and R4.5 of smoke-fixes | `.kiro/hooks/h2-pack-review-on-save.json`, `.kiro/hooks/h6-requirements-review-on-save.json`, `.kiro/specs/smoke-fixes/requirements.md`, `docs/FRICTION_LOG.md` F-020, F-052, [day summary](kiro-journal.md#26-nov-2026-day-summary) | Executed |
| Hooks H3 and H4: tests on save, check on stop | H4 fired, but vitest did not load in the hook environment (cause not investigated, F-017); I disabled H3 and H4 and kept the full check as my own terminal step | `.kiro/hooks/h3-core-tests-on-save.json`, `.kiro/hooks/h4-check-on-stop.json`, `docs/FRICTION_LOG.md` F-017 | Configured (disabled) |
| Hook H9: block bare `npm` and `npx` | Added after F-045 so agents use `npm.cmd` and `npx.cmd` in the sandbox. Fired live on 26 Nov 2026, the first time (owner report). The script logic is covered by unit tests | `.kiro/hooks/h9-block-bare-npm.json`, `scripts/hooks/block-bare-npm.test.ts`, [day summary](kiro-journal.md#26-nov-2026-day-summary) | Executed (26 Nov live firing); logic Verified by CI |
| Hooks H7, H10 and compaction | H7 (gate check) is disabled. H10 (task journal line) is disabled since 27 Nov 2026 as a parked probe (F-068). Files: [hook](../.kiro/hooks/h10-task-journal.json), [spec](../.kiro/specs/h10-task-journal-hook/). H10 was a quick probe. It could not cover our spec tasks, which run in subagents, and the Kiro docs list hook triggers and spec state as isolated per sub-agent (https://kiro.dev/docs/custom-agents/subagents/); I parked it the same day and now check a feature's docs page before building on it. The pre-compaction hook asked the agent to save state when a long chat was compacted (F-050). The post-compaction hook (`.kiro/hooks/compaction-post-reload.json`, trigger PostCompact) asks the agent to re-read AGENTS.md and the steering files in `.kiro/steering/` before it continues | `.kiro/hooks/gate-check.json`, `.kiro/hooks/h10-task-journal.json`, `.kiro/specs/h10-task-journal-hook/`, `.kiro/hooks/compaction-pre-save-state.json`, `.kiro/hooks/compaction-post-reload.json`, `docs/FRICTION_LOG.md` F-050, F-068 | Configured |
| Custom agents and the two-key rule | web-weaver wrote tests, pumpkin-smith wrote code and does not edit tests; the slips are logged. ghost-scribe drafted records. night-watch, count-architect and grim-judge reviewed in fresh contexts. crystal-ball wrote the research files in `docs/evidence/research/` (UK and US packs 15 Nov, reCAPTCHA 19 and 21 Nov). safety-reviewer and pack-researcher were drafted outside Kiro and imported (journal). safety-reviewer wrote review files in `docs/evidence/reviews/`. pack-researcher was stopped mid-task by hook H2 during country-packs step 2 (F-020). night-janitor is configured; its permissions were smoke-tested on 14 Nov 2026 (`docs/evidence/agent-team-smoke-2026-11-14.md`), with no overnight run. ghost-scribe may write only its overnight draft file; the main chat pasted its drafts into the records. Slips are logged: one agent wrote both tests and code (F-035), one agent was named in a prompt but did not take over (F-056), and a third slip on 26 Nov 2026: one main-chat session took both the source and test roles in a fix round because my prompt asked for both. On 26 Nov 2026 the first review round (night-watch) caught a real bug: 25000.50 was spoken as 25,001; the fix came after a test | `.kiro/agents/`, `.kiro/specs/ui-final-polish/tasks.md`, `docs/evidence/reviews/`, `docs/evidence/research/`, `docs/FRICTION_LOG.md` F-020, F-035, F-056, commit 522db0f (paise bug fix), [review file](evidence/reviews/2026-11-26-smoke-fixes-review.md), [day summary](kiro-journal.md#26-nov-2026-day-summary) | Executed. Review verdicts are reading proof only |
| Property-based tests | Property tests found failing cases that reviews missed. A CI seed found an idempotence failure in `maskSensitive` (F-036) and a CI seed found a model case that did not follow the spec (journal, 20 Nov 2026). Each shrunk case was pinned as an example | `packages/core/src/mask-sensitive.prop.test.ts`, `apps/web/src/ritual/session.model.prop.test.ts`, `docs/FRICTION_LOG.md` F-036 | Verified (CI) |
| MCP server `clawback-pack-validator` (our own) | Kiro called its `lint_copy` tool on new UI strings, including in ui-final-polish task 5.1. Its `validate_pack` tool returned PASS for the IN pack while the real validator failed (F-064, 21 Nov 2026), caught by the owner's test run; the real validator tests caught it. 26 Nov 2026 live calls in check mode: `validate_pack` (IN) PASS, Issues 0; `lint_copy` on 5 new English strings PASS; `check_deadlines` (IN, 2026-11-26) 5 of 10 sources older than 90 days. 26 Nov 2026 restart finding: our server kept the pack it loaded at start and showed stale asOf values until the owner restarted it; after the restart, `check_deadlines` matched `packages/packs/in.json` on all 10 sources (0 of 10 older than 90 days). Cause: our design, the server loads the pack once at start (F-064). Fix: restart the server after each pack edit. F-064 closed | `mcp/pack-validator/`, `.kiro/settings/mcp.json`, `docs/FRICTION_LOG.md` F-064, `.kiro/specs/ui-final-polish/tasks.md` task 5.1, commit 74325e1 (India pack update) | Executed |
| Agent skill `safety-review` | Run as the reviewer for ui-final-polish task 6.1 and for earlier country-packs work | `.kiro/skills/safety-review/SKILL.md`, `.kiro/specs/ui-final-polish/tasks.md` task 6.1 | Executed |
| Command sandbox | The owner states it stayed on for the whole build. `sandbox.json` entered the repo on 13 Nov 2026 (PR #1), and the Windows block was diagnosed on 17 Nov 2026 (F-045). Agents ran no git and no build. The owner ran the gate with `npm.cmd`. Kiro's sandbox protects system devices such as NUL, so git does not start inside it; I kept that protection on and ran git in my own terminal, and the hygiene step reads files from disk instead (F-045) | `.kiro/settings/sandbox.json`, `.kiro/steering/testing.md`, `docs/FRICTION_LOG.md` F-045 | Executed |
| Kiro Power | 26 Nov 2026, check mode on `packages/packs/in.json`: read `steering/pack-rules.md`, then ran `validate_pack` (IN), `lint_copy` (5 strings) and `check_deadlines` (IN, 2026-11-26) through the MCP server. Power installed by the owner on 26 Nov 2026 (owner statement). Real pack update on 26 Nov 2026 (D145, commit 74325e1): the agent edited `packages/packs/in.json` (meta.note and six asOf values) and one assertion in `apps/web/src/case/deadline-rows.test.ts`. The MCP check tools returned older dates than the saved file until the server restarted (cause: our server loads the pack once at start, our design; F-064 closed). night-watch returned FAIL on that update, then PASS after the source fixes (F-076); both are in the journal | `power/clawback-pack-builder/POWER.md`, `docs/kiro-journal.md` (26 Nov 2026 power line and day summary), the tool outputs saved in the 26 Nov 2026 session, `docs/FRICTION_LOG.md` F-064, F-076, commit 74325e1 | Executed |
| Workflow recipe | A feature pipeline recipe exists. A test checks its structure. The recipe was not run | `.kiro/workflows/clawback-feature-pipeline.md`, `scripts/kiro-config.test.ts` | Configured |
| Kiro IDE | The IDE did most of the work. Specs, code, tests and hooks were written here | `.kiro/`, `docs/kiro-journal.md` | Executed |
| Kiro CLI 3.3.0 | Tasks ran in Kiro CLI first (owner report). Its sandbox keeps git and the npm PowerShell shims out of the agent's reach by design; I kept it on and ran those checks in my own PowerShell | `docs/FRICTION_LOG.md` F-019 (owner report, not seen by Kiro) | Executed (owner report) |
| Kiro Web | Brainstorming of the idea and scope (owner report). No saved file | None in the repository (owner report) | Executed (owner report) |
| Kiro Crew 0.13.1 (Pack Watcher) | A separate app in `DataAnalyst-glitch/clawback-pack-watcher`, weekly Monday 09:00 cron. First real run 28 Nov 2026. Verified on Windows on 2 Dec 2026: install checks 10.1 to 10.5, CI run 46753982441, 540 tests. `telemanas.mohfw.gov.in` gave no answer on the 28 Nov run and opened by hand on 2 Dec, so the pack link stays | [Crew repository](https://github.com/DataAnalyst-glitch/clawback-pack-watcher), [screenshot](https://github.com/DataAnalyst-glitch/clawback-pack-watcher/blob/main/docs/media/hero-light.png) (owner report; code not in this repository) | Executed; verified in its own CI (owner report) |
| Long chats and handover | A long chat reached the context limit and a new chat continued from a handover prompt (F-050) | `docs/FRICTION_LOG.md` F-050, `docs/kiro-journal.md` | Executed |

## Spec-driven vs vibe coding

- **Spec-driven, ui-final-polish.** Requirements, design and tasks came first. web-weaver wrote the failing tests for all nine test tasks in wave 0. pumpkin-smith then wrote code in waves 1 to 7 and never edited a test file. ghost-scribe drafted the records. Each test name carries a requirement ID. One branch is the undo. The cost was setup and record work in every wave.
- **Vibe chats, PR #61 and PR #62.** Two findings showed only on the Linux CI runner: a bar-padding race, and an axe target-size result for a control partly under a bar at the largest text size. Both were small and no requirement named them, so a chat fixed each one. The fixes have no requirement ID. The PR text and the journal carry the reason.
- **What we take from it.** The spec gave traceable tests and a clean undo. The chats were faster for small CI-only findings. The tests written in the spec are what let us make the quick fixes with confidence.

Evidence: `.kiro/specs/ui-final-polish/tasks.md`, `e2e/fixtures.ts`, `e2e/inclusive.spec.ts`, `docs/kiro-journal.md`.

## What our checks caught

| What happened | What caught it | Evidence |
| --- | --- | --- |
| The MCP tool `validate_pack` said PASS for the IN pack while the real validator failed | The owner's test run | `docs/FRICTION_LOG.md` F-064 |
| A masking function changed its result when run twice on a shrunk input | A CI property test with a random seed | `docs/FRICTION_LOG.md` F-036 |
| A test model refused a value that the spec allows | A CI property test | `docs/kiro-journal.md` (20 Nov 2026) |
| Pasted text was cut before it was masked, so a secret at the cut could reach the model | The safety review as read | `docs/FRICTION_LOG.md` F-043, F-044 |
| An agent said an uncommitted edit was "already in the repo" | The owner compared with `origin/dev` | `docs/FRICTION_LOG.md` F-063 |
| Unconfirmed values were dropped silently and the packet showed empty fields | The owner's walk of the hero path | `docs/FRICTION_LOG.md` F-057 |
| Two findings that showed only on Linux CI after the spec closed | CI | `docs/FRICTION_LOG.md` F-066 |

## Kiro surprised me

1. **Unverified, not passed.** When the sandbox kept vitest and eslint from starting, Kiro said the smoke-fixes tests were implemented and awaiting my run. It did not report them as passing. Evidence: [FRICTION_LOG.md, F-074](FRICTION_LOG.md), [kiro-journal.md](kiro-journal.md), [day summary](kiro-journal.md#26-nov-2026-day-summary).
2. **Two of my assumptions were wrong.** In one fix round, Kiro read the error context. The `skipWaiting` text was present in the source, and the test helper that stripped comments had hidden it. The warm-up source was correct. Evidence: [FRICTION_LOG.md, F-075](FRICTION_LOG.md), [kiro-journal.md](kiro-journal.md), commit cad1a9f (smoke-fixes), [review file](evidence/reviews/2026-11-26-smoke-fixes-review.md).
3. **A reviewer challenged the reload path.** count-architect questioned the smoke-fixes reload path. The ruling used the official Workbox docs. The live reload check was done on 28 Nov 2026 (owner report): a reload moved an old bundle to the new one. Evidence: [kiro-journal.md](kiro-journal.md), [day summary](kiro-journal.md#26-nov-2026-day-summary), commit cad1a9f (smoke-fixes), [review file](evidence/reviews/2026-11-26-smoke-fixes-review.md).

## Friction we hit

All entries, with a cause for each, are in `docs/FRICTION_LOG.md`.

## Files drafted outside Kiro

The scope-lock kit (the 7 Nov 2026 commit) was drafted outside Kiro. Planning notes were drafted in a separate AI assistant before 19 Nov 2026 and brought into Kiro as records (F-055). Kiro agents wrote the application code, tests, `design.md`, `tasks.md` and hooks. The journal lists drafts by day. Telugu text was first drafted with AI. The owner reviewed it as a native speaker on 22 Nov 2026, and approved the new seal-crack Telugu strings on 25 Nov 2026.

## Spec status

Status as of 28 Nov 2026 (18 spec folders). Status words: **shipped** (CI covers the shipped code on dev), **partial** (some parts shipped, others open or pending), **not built**, **parked**. Type comes from the spec folder: `requirements.md` or `tasks.md` for features, `bugfix.md` for bugfixes.

| Spec | Type | Status | Evidence |
| --- | --- | --- | --- |
| foundation | feature | shipped | `.kiro/specs/foundation/tasks.md` |
| golden-hour-ritual | feature | shipped | `e2e/ritual.spec.ts` |
| country-packs | feature | shipped | `.kiro/specs/country-packs/tasks.md` |
| evidence-extractor | feature | shipped | `e2e/ritual-failure.spec.ts` |
| hero-path | feature | shipped | `e2e/hero-path.spec.ts` |
| confirm-flow-silent-drop | bugfix | shipped | `e2e/confirm-flow.spec.ts` |
| inclusive-ui | feature | shipped | `e2e/inclusive.spec.ts` |
| judge-board | feature | shipped | `e2e/judge.spec.ts` |
| ui-calm-polish | feature | shipped | `.kiro/specs/ui-calm-polish/tasks.md` |
| ui-final-polish | feature | shipped | `e2e/ui-final-polish.spec.ts` |
| seal-crack | feature | shipped | `e2e/seal-crack.spec.ts` |
| smoke-fixes | feature | shipped (live reload check done 28 Nov 2026, owner report) | `e2e/smoke-fixes.spec.ts` |
| i18n-toggle | feature | partial (English and Telugu shipped, Hindi later, D8) | `.kiro/specs/i18n-toggle/requirements.md` |
| submission-docs | feature | partial (docs work; requirement 8 dropped) | `.kiro/specs/submission-docs/tasks.md` |
| aftercare | feature | not built; roadmap: specified, next after launch (docs/ROADMAP.md, D115) | `.kiro/specs/aftercare/requirements.md` |
| recovery-shield | feature | not built; roadmap: specified, next after launch (docs/ROADMAP.md, D115) | `.kiro/specs/recovery-shield/requirements.md` |
| safe-word | feature | not built; roadmap: specified, next after launch (docs/ROADMAP.md, D115) | `.kiro/specs/safe-word/requirements.md` |
| h10-task-journal-hook | feature | parked (F-068) | `.kiro/specs/h10-task-journal-hook/tasks.md` |

## Real output, copied from the repository

Source: `scripts/hooks/block-bare-npm.mjs` (the `REASON` text, printed to stderr when the hook blocks a command)

```
H9: in the Kiro sandbox on Windows use npm.cmd and npx.cmd; bare npm and npx run PowerShell scripts that the sandbox blocks.
```

Source: `docs/kiro-journal.md`, 26 Nov 2026 entries (MCP results)

```
- 2026-11-26, pack check with the clawback-pack-builder Power (check mode, Claude Haiku 5.5, no pack or app file written, no shell, no tests): ran `validate_pack` (IN, PASS, 0 issues), `lint_copy` (5 strings, PASS) and `check_deadlines` (IN, 5 of 10 sources older than 90 days). Credits: pending | Task: pack check (Power) | Model: Claude Haiku 5.5
- 2026-11-26, F-064 MCP re-check after the owner restarted the validator server (Claude Haiku 5.5, main chat; no shell, no tests, no git): validate_pack (IN) PASS, 0 issues; check_deadlines (IN, 2026-11-26) matches `packages/packs/in.json` on all 10 sources, 0 older than 90 days. Root cause: the MCP server keeps the pack it loaded at start; fix: restart after pack edits; F-064 Closed. meta.note now reads "Sources with an official URL re-checked on 2026-11-26." [...] Credits: pending | Task: F-064 MCP re-check | Model: Claude Haiku 5.5
```

Source: `apps/web/src/ritual/format-amount.test.ts` (the paise test)

```
test('smoke-fixes R2.1: keeps paise', () => {
  expect(formatRupees('25000.50', 'en')).toBe('\u20b925,000.50');
  expect(formatRupees('25000', 'en')).toBe('\u20b925,000');
});
```

## One requirement, end to end

- Requirement: `smoke-fixes R2.1` in `.kiro/specs/smoke-fixes/requirements.md`.
- Acceptance text: "WHEN the confirmed amount is a plain number, THE Call_Script SHALL show it with the rupee sign and Indian grouping (for example "I sent ₹25,000."), using the same formatting as the amount hint on the Evidence_Step."
- Test: `smoke-fixes R2.1: a plain number is said with the rupee sign and Indian grouping` in `apps/web/src/ritual/format-amount.test.ts`.
- Code: `apps/web/src/ritual/format-amount.ts`.
- Commits: `cad1a9f` (built), `522db0f` (paise fix after the first review round).
- Merged: PR #70 into `dev` on 26 Nov 2026 (merge commit `d23b098`) after CI passed.
