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

## Guardrails
- Kiro never runs `git commit` or `git push`.
- Kiro stops and asks before: adding a dependency, changing any D decision or fact, adding scope, or touching steering files or agents.
- Hook H1 and the sandbox stay on.
- "Approve for me" is turned on only after the hooks are proven (T-107).
- Nothing is called passing or verified until the owner has run it and pasted the output.
