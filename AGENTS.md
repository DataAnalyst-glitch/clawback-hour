# AGENTS.md — Clawback Hour

Read `.kiro/steering/` first. Locked decisions are in `docs/DECISIONS.md`; if a spec or older
note conflicts with a decision, the decision wins and the conflict is logged in `docs/FRICTION_LOG.md`.

## Five hard rules
1. Never auto-submit to any government, police, bank, payment or telecom system. Never scrape their portals.
2. Never ask for OTP, PIN, CVV, passwords or full card numbers. Mask them on input.
3. The model proposes, validators dispose. AI runs only inside the single client adapter `apps/web/src/ai/`, never in `packages/core`; no AI API key sits on any server (D100b).
4. Every helpline, deadline and portal comes from a pack with an official source URL and asOf date.
5. Never publish identifying details; no real victim data anywhere; never read, print or commit `.env`.

## Working agreements
- Pull requests only; never push to `main`. Commit messages carry requirement IDs.
- `.kiro/` is never added to `.gitignore`.
- Run the project check command (see tech.md) before every commit. Never mark a test as passing without running it.
- Log real Kiro friction in `docs/FRICTION_LOG.md` and a daily line in `docs/kiro-journal.md`.
- Files drafted outside Kiro are listed in the journal as imported; do not claim otherwise.
