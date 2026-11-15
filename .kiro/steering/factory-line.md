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
