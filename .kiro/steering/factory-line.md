# Factory line (D103)

One fixed way to run every feature spec. Process only; it adds no feature and no scope.

## Steps per spec
1. Reconcile the spec with D1 to D102, then run `/spec analyze_requirements`.
2. Write `design.md` and `tasks.md`.
3. Implementation by the custom agents, with tests and property tests (agent-team.md).
4. `npm run check`, run by the OWNER. The Kiro CLI sandbox blocks git and gives access-denied noise.
5. Independent review: night-watch and count-architect in fresh contexts, then grim-judge, plus the `safety-review` skill.
6. Records: journal, friction log, KIRO_USAGE, Est. Credits Used.
7. STOP. The owner runs the check, commits and pushes.

## Three proof layers (owner, 15 Nov 2026)
1. **Running proof:** `npm run check` on the owner's PC and the GitHub CI run. Only this can show that code works.
2. **Reading proof:** AI reviewers (night-watch, count-architect, grim-judge). They cannot run anything, so their PASS means "as read" only.
3. **Human proof:** the owner's own runs, screenshots and the user drill (D73).
A real PASS needs a green CI run. A task whose Verify line needs a run is "implemented, awaiting owner check" until then.

## Process rules from the owner (15 Nov 2026)
- One prompt per spec step. Then `npm run check`. Then ONE commit and push.
- A final double check at the end: `npm run check:ci`, a full independent review, proof screenshots, and the repo cleanup (30 Nov to 3 Dec).
- Every commit message follows foundation R18: `type(scope): subject`, 72 characters at most, and `feat`, `fix`, `test` or `refactor` carry a requirement ID or "(spec <slug>, task <id>)". Owner commit commands therefore use `docs(<scope>): ...` or `feat(<scope>): ... (spec <slug>, task <id>)`.
- Writing code with Kiro in chat is the expected way to build for Kiroween. The owner re-reads the official rules in a browser (T-093).

## Guardrails
- Kiro never runs `git commit` or `git push`.
- Kiro stops and asks before: adding a dependency, changing any D decision or fact, adding scope, or touching steering files or agents.
- Hook H1 and the sandbox stay on.
- "Approve for me" is turned on only after the hooks are proven (T-107).
- Nothing is called passing or verified until the owner has run it and pasted the output.

## Standing compliance gates (owner-approved 16 Nov 2026)
Process only (D105). These gates apply to every spec step, before and after the build.
1. **Pre-flight, before any spec step.**
   - Read the Locked calendar and the Master plan in the planning list (removed at closeout; see git history). State in one line which calendar day and which T-IDs the step belongs to. If it is not today's step, stop and ask the owner.
   - Check the step against D1 to D105 and the scope lock D102. New ideas go to `docs/ROADMAP.md`.
   - Name the Kiroween requirement and which of the five judging criteria the step helps. Say whether it also feeds the Hybrid AI track.
   - Check the Master cut order in the planning list (removed at closeout; see git history). Never start a lower-priority item first.
2. **Test rules.**
   - Every property test over arbitrary data includes edge-value inputs: negative zero, NaN, positive and negative Infinity, the empty string, objects with an empty key, `__proto__` and `constructor` keys, very long strings, unicode and emoji, and empty and deeply nested arrays.
   - Snapshot and comparison helpers stay exact for those values. Use `structuredClone`, never a JSON round trip.
   - Add a fixed examples list, so a past counterexample cannot silently return. Do not hard-code a seed.
   - Never assert by searching issue text for a short generated string. Compare against a reference.
   - Never lower `numRuns` and never weaken an assertion (no-spec-gaming.md).
3. **Agents cannot run commands.** After each build task, list the exact commands the owner must run. For each failing test the owner reports, find the root cause on the test side or the source side, with evidence, before changing anything.
4. **Post-flight, before STOP.**
   - Update the journal, the friction log if something went wrong, KIRO_USAGE with Est. Credits Used (or "pending"), and the TODO row status.
   - List the Kiroween evidence the step produced (spec, hook, steering, agent, MCP, property test, power) with file paths, for the final write-up.
   - Never claim something is implemented unless a run or a CI result proves it.
5. **Evidence discipline.** New evidence files record date, command, result and commit hash. Existing evidence files are never edited.
6. **Submission guard.** Never gitignore `.kiro`. Never commit `.env`, keys or tokens. Keep the repo private until the public-repo task (T-030). Keep a dated list of any work from before 30 Oct 2026 for the disclosure (T-135). Add no feature that is not in the plan.
7. **Conflicts.** If a rule here conflicts with a user prompt, stop and ask the owner. Do not choose silently.

## Gate check output contract (owner-approved 16 Nov 2026)
Process only (D107). It adds no feature and no scope. Steering is guidance, not enforcement, so the owner needs to see the gates in every answer.

Every final answer of every agent ends with this block, filled with real values. Never leave a line empty. Write "unknown" if a value is unknown.

```
Gate check
- Calendar day and master-plan step: <date, step>
- T-IDs: <list>
- Decisions checked (latest D in docs/DECISIONS.md and scope lock D102): <ok, or the conflict>
- Kiroween requirement and criterion helped: <text>
- Hybrid AI track link: <T-ID, or "none">
- Master cut order: <ok, or the conflict>
- Files touched: <list>
- Sources read this session: <docs files actually read this session>
```

Rules:
- (a) The first action of every session is to read the Locked calendar, the Master plan and the Hybrid AI track sections of the planning list (removed at closeout; see git history), and the D100 to D109 entries of `docs/DECISIONS.md`, even when the prompt names other files.
- (b) If the step is not today's step, or a decision or the scope lock conflicts, stop and ask the owner.
- (c) The owner rejects any answer without the block.
- (d) Files are edited only with edit tools, never with a shell batch replace (F-024).
- Hook H7 (`.kiro/hooks/gate-check.json`) can remind an agent to write the block. It is created disabled and is enabled only after the trial in T-151.
