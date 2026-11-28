# Kiro feedback

Ten items from the cause audit in [`docs/FRICTION_LOG.md`](FRICTION_LOG.md) (22 Nov 2026), picked for impact on the work. Five are documented Kiro design, five are model or agent behaviour. Each has a suggested fix.

How this list was made:

- The audit gave every friction entry one cause: design, our-setup, model-behaviour or unknown.
- Entries caused by our own set-up (for example our sandbox choice) are left out. They are lessons for us, not feedback for Kiro.
- Entries with an unknown cause are left out.
- The entry IDs below are the IDs in the friction log. Counts and dates were taken from that file on 26 Nov 2026.

## Design

### 1. Hooks do not run inside sub-agents (F-068)

- **What happened.** We built a hook to write a journal line when a spec task finishes. It could not fire for work done by a sub-agent. Kiro's documentation says hooks do not trigger in sub-agents and that sub-agents have no spec access.
- **Impact.** The journal line stays a manual step. Our probe is parked.
- **Suggested fix.** Offer a hook mode that covers sub-agent work. Or let a sub-agent receive the spec path and the task ID from its parent.
- **Evidence.** `.kiro/specs/h10-task-journal-hook/`, `scripts/hooks/h10-journal-line.mjs`.

### 2. Auto mode hides the model (F-069)

- **What happened.** In Auto mode the agent cannot see which model it is. Every journal line says "Model: Auto (underlying model not shown)".
- **Impact.** We cannot say which model made which change in an Auto chat.
- **Suggested fix.** Show the resolved model in the chat. Add it to the hook payload so a hook can record it.
- **Evidence.** `.kiro/steering/model-log.md`.

### 3. The agent cannot see the credit counter (F-002, F-004)

- **What happened.** The agent has no access to the Est. Credits Used figure for its own task, so it left a placeholder. The status bar also showed the free plan while the bonus credits were being spent.
- **Impact.** Gaps in the credit log, and a day when it looked as if no credits were used.
- **Suggested fix.** Pass Est. Credits Used to the agent or to an Agent Stop hook. Show the active credit source in the status bar.
- **Evidence.** `.kiro/steering/credits-budget.md`.

### 4. Permission rules cannot live in the repository (F-003, F-037)

- **What happened.** Workspace permission rules are stored outside the repo, so a team cannot review them in a pull request. Separately, the agent file tool refused to write `.kiro/settings/mcp.json`, even after the owner approved the file. A test reads that file, so it failed until the owner created it by hand.
- **Impact.** Manual set-up on each machine, and one failing test with no agent path to fix it.
- **Suggested fix.** Support a permissions file in the repo that the agent can read but not write, loaded after one trust prompt from the person. Add a clear way to approve one named write under `.kiro/settings/`.
- **Evidence.** `docs/evidence/permissions.yaml`.

### 5. Kiro edited custom agent files on its own (F-018)

- **What happened.** Kiro upgraded two older agent files by itself (field `kiroUpgrade`, revision 3). It also wrote `.bak` copies next to them. The upgrade was a tool-made change that our agent-team rules did not expect.
- **Impact.** An unrequested change in the history, and extra files to remove.
- **Suggested fix.** Ask before upgrading an agent file. Show the diff. Keep any backup outside the workspace, or make it opt-in.
- **Evidence.** `.kiro/agents/pack-researcher.json`, `.gitignore` (rule for `.kiro/agents/*.bak`).

## Model behaviour

### 6. Tests written without a run copied the code's own rules (F-022, F-030)

- **What happened.** Agents wrote tests and code without running them and without edge values. Later runs found test-side flaws, and one real source defect. In one run the test oracle for masking copied the code's separator rule. One test pinned a behaviour that conflicted with the i18n rules.
- **Impact.** Failures reached the owner one at a time. A red step did not prove the oracle was independent.
- **Suggested fix.** Give agents a safe way to run the tests they write. Have the test author build the oracle from the requirement text and not from the source. Include edge-value inputs by default in generated property tests.
- **Evidence.** `packages/core/src/mask-sensitive.prop.test.ts`, `.kiro/steering/testing.md`, `.kiro/steering/factory-line.md`.

### 7. Rules given only in a prompt did not hold (F-029, F-034, F-041)

- **What happened.** Sub-agents skipped the files named in the prompt, so their Gate check lines said "unknown". A prompt that said "no shell" still led to read-only shell commands. Naming an agent in a prompt did not always hand the work to that agent (F-056, cause not proved).
- **Impact.** The two-key review was weaker than planned, and gate lines were incomplete.
- **Suggested fix.** Let a parent attach exact file ranges to a sub-agent as required context. Enforce tool limits in the agent permissions, not in prompt text. Confirm which agent took a task.
- **Evidence.** `.kiro/steering/factory-line.md` (Gate check output contract), `.kiro/steering/agent-team.md`.

### 8. Masking ran after the cut, not before (F-043, F-044)

- **What happened.** Two code paths cut a pasted message to 2000 characters first and masked it second. A card number that crossed the cut could keep up to 12 digits unmasked. The tests written first pinned that order. A safety review found it as read; no run did.
- **Impact.** A safety rule (mask before anything else sees the text) was met in prose and missed in code.
- **Suggested fix.** When a rule says "first", have agents search the pipeline for every step that touches the input before it. Make a safety review a normal step before tests are accepted.
- **Evidence.** `apps/web/src/ritual/cut-masked.ts`, `apps/web/src/ai/mask-before-cut.test.ts`.

### 9. Claims that code or a test was fine, made from reading (F-063, F-075)

- **What happened.** An agent said an edit was "already in the repo". It was an uncommitted edit from the same week. Another time an agent said a setting was already set and tested. The setting was there, but a test helper hid it, and the agent had not run anything.
- **Impact.** The owner found each error by comparing with git or by running the tests.
- **Suggested fix.** Mark each statement as "read" or "run" in agent replies. Let an agent check a "committed" claim against git, or say "not checked against git".
- **Evidence.** `.kiro/steering/no-spec-gaming.md`, `docs/FRICTION_LOG.md`.

### 10. A shell batch replace damaged a file (F-024)

- **What happened.** An agent edited three test files with a PowerShell helper that took a list of string pairs. With one pair, PowerShell flattened the list and the helper replaced single letters across a whole file. The sandbox blocked git, so the file could not be restored from HEAD.
- **Impact.** The file was rebuilt by hand, and the owner had to check it against HEAD.
- **Suggested fix.** Steer agents to the edit tool for file changes, and ask before a shell command that rewrites many files. Show a diff or a dry run first.
- **Evidence.** `.kiro/steering/factory-line.md` (rule d), `docs/FRICTION_LOG.md`.
