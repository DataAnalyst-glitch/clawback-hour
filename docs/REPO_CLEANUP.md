# Repo clean-up before submission (T-068)

Rule: the files that help us build (guides, prompt packs, to-do lists, process notes) are scaffolding. The files that prove how Kiro built the product are evidence and stay. Before the repo is made public (Week 4, T-030) we archive the scaffolding and remove it from `main`.

## Source of truth
- Decisions: `docs/DECISIONS.md`. To-do: `docs/TODO.md`. Verified facts: `docs/facts.json`. Not the chat.
- If chat and repo disagree, the repo wins and the chat is corrected.

## Claude pre-flight (run at the start of every working session, and before any new idea)
1. Read the newest lines of `docs/DECISIONS.md` and `docs/TODO.md` from `main`.
2. Check the idea against the lock (currently D99), `docs/AFTER_HACKATHON.md` and the tier order.
3. Never state a fact that is not in `docs/facts.json` as `verified-official`.
4. Claude writes no application code. Anything drafted outside Kiro is disclosed in `docs/kiro-journal.md`.
5. One Kiro prompt at a time, in the Role / Context / Task / Rules / Output format.
6. After any change, say in one line which decision (D) or task (T) it belongs to.

## Archive-then-clean steps (in this order)
1. Create branch `archive/build-guide` from the last pre-clean `main` (keeps everything, private).
2. Remove scaffolding from `main` in one PR "chore: remove build scaffolding".
3. Scrub wording: first-person notes, first-name mentions of the owner, personal email addresses, names of other projects (the owner does not want other projects named), local Windows paths. Run `grep -rIniE "gmail|C:\\\\Users" --exclude-dir=.git .` and fix every hit. The owner also searches locally for the owner's first name and for the names of other projects; those names are not written in the repo. `npm run hygiene` checks planning wording about other entries and reviews (GATE-WORDS).
4. Run `npm run check:ci`, the secret scan and the link check (D67) on the cleaned branch.
5. Make the repo public only after step 4 passes (T-030).

## File classification (update as files are added)
| Path | At submission | Why |
| --- | --- | --- |
| docs/TODO.md | Remove (archived) | Our checklist |
| docs/KIRO_WEEK1_PROMPTS.md | Remove (archived) | Prompt pack for us |
| docs/DAY_ONE_RULES.md | Review: keep if written as engineering rules, else remove | Process note |
| docs/SUBMISSION_QA.md | Remove after the final run (archived) | Our checklist |
| docs/REPO_CLEANUP.md | Remove (archived) | This file |
| docs/DECISIONS.md | Keep, after the wording scrub | Evidence of planning and trade-offs |
| docs/kiro-journal.md, docs/FRICTION_LOG.md, docs/KIRO_USAGE.md | Keep | Evidence of Kiro use |
| docs/evidence/**, docs/facts.json | Keep | Evidence and sources |
| docs/COVEN.md, docs/brand/** | Keep | The agent team picture sheet |
| docs/ACCESSIBILITY.md, PRIVACY.md, RELIABILITY.md, RUNBOOK.md, SECURITY.md, LICENCE_CHECKS.md, ENGINEERING_COVERAGE.md | Keep | Product and engineering docs |
| docs/AFTER_HACKATHON.md | Keep, short | Honest roadmap |
| .kiro/** (specs, steering, hooks, agents, workflows) | Keep | This is the Kiro usage |
| README.md, AGENTS.md, CONTRIBUTING.md, CODE_OF_CONDUCT.md, LICENSE | Keep, final edit | Public face |
