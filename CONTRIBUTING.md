# Contributing to Clawback Hour

Thank you for helping scam victims act faster. Read `AGENTS.md` and `.kiro/steering/` first; the decisions in
`docs/DECISIONS.md` win over older notes.

## Workflow
1. Open or pick an issue. For a new country pack, every step needs an official source URL and an asOf date.
2. Work on a branch; open a pull request to `main` (never push to `main`). Use the PR template checklist.
3. Commit messages follow Conventional Commits and carry requirement IDs, e.g. `feat(core): deadline rules (R3.2)`.
4. Run `npm run check` before every push. A test is only "passing" if you ran it. Work one spec step at a time:
   one prompt, then `npm run check`, then one commit and push. CI rejects commit messages that break the rule in
   step 3: `type(scope): subject`, 72 characters at most, and `feat`, `fix`, `test` or `refactor` need a requirement
   ID or "(spec <slug>, task <id>)". A branch with many non-conforming commits is squashed into one before merge.
5. Changes to `packages/core` need property tests; AI code lives only in the client adapter `apps/web/src/ai/` (D100b), never in `packages/core` or `netlify/functions`.

## Hard rules
No real victim data, no secrets, no OTP/PIN/card numbers, no scraping, no auto-submission to any authority,
and the app never tells anyone a message is "safe".

## Code of conduct
See `CODE_OF_CONDUCT.md`.
