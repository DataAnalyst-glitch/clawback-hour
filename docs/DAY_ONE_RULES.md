# Day-one rules (follow from the first Kiro session)

These decisions cost almost nothing if followed from day one and are expensive to add later.
Each line names its decision so the reason is one click away in `docs/DECISIONS.md`.

## 1. How we work (every session)
- [ ] Kiro writes all code, tests, design.md and tasks.md; Claude chat only plans, reviews and does git (D41, D90).
- [ ] Every change goes branch -> PR -> merge; never push to `main`; commit messages carry requirement IDs (D66).
- [ ] One journal line per session in `docs/kiro-journal.md`: date, Kiro feature used, what happened, credits used, anything Kiro got wrong (D16, D17, D80).
- [ ] Real friction goes to `docs/FRICTION_LOG.md` the moment it happens (D17).
- [ ] Save evidence as you go: screenshots and short screen recordings of real runs in `docs/evidence/` (D90g, video plan).
- [ ] Model routing: Auto by default; cheap models for routine tests and docs after a quality check; never a 6x model for routine work (webinar notes).
- [ ] Note the checkpoint before risky tasks; if output is bad, Restore instead of hand-fixing (webinar notes).
- [ ] The agent that wrote a change never approves it (D90a).
- [ ] Scope is locked (D86-D90); new ideas go to `docs/AFTER_HACKATHON.md`.
- [ ] Follow `.kiro/steering/credits-budget.md`; log credits after every task.

## 2. Safety (always on; steering enforces it)
- [ ] The five hard rules in `AGENTS.md`; `safety.md` and `no-spec-gaming.md` steering.
- [ ] Never say "safe"; no auto-submission; no OTP/PIN/card numbers; fictional data only (D3, D35, D78).
- [ ] Every helpline, deadline or statistic comes from a pack or `docs/facts.json` with an official source (D30).

## 3. Build method (must be in the foundation spec, not added later)
- [ ] Requirement IDs on every requirement; "Validates: Requirements x.y" on every property (D16, D90b).
- [ ] Property-test tasks for `packages/core` marked **required** before running tasks (D57, webinar).
- [ ] Case as an append-only, hash-chained event log with a pure reducer; explicit state machine (D89a, D89b).
- [ ] Error codes and calm messages from the first screen; core takes `now` as an input (D68, reliability steering).
- [ ] The 1930 button works offline from the first build (D68).
- [ ] Idempotent actions; delete-my-case possible by design (D79, D82).
- [ ] English and Telugu strings from the first screen, with a locale parity check (D8).
- [ ] Strict CSP, Trusted Types, Permissions-Policy; axe accessibility checks in CI (D89e, D83).
- [ ] Mobile-first budgets: 360 px, initial JS under 200 KB gzipped, helpline within 2 taps (D88).
- [ ] Pack schema has fields for source URL, asOf date and a signature (D30, D89c).

## 4. Kiro setup (Week 1, once)
- [ ] Local sandbox on; `permissions.yaml` deny rules (D53-D59 tooling notes, webinar).
- [ ] Steering reviewed and refined by Kiro; hooks H1-H6; agent team; self-review agent (not built; grim-judge covers this).
