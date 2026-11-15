# How Kiro was used (judge-facing)

Organised by the Kiroween 2026 write-up questions. Every row says whether it is **Verified** (evidence linked) or **Not yet verified**. Filled from `docs/kiro-journal.md`; nothing here is claimed before it happens.

| Question | What we did | Evidence (files, PRs, screenshots) | Status |
| --- | --- | --- | --- |
| Kiro IDE, CLI, Web, Crew: how they differed | Owner report, 15 Nov 2026 (not seen by Kiro): Kiro CLI 3.3.0 is installed and logged in on Windows 11 Pro. The first install failed with exit code 112 (disk full) and was fixed; C: had about 8 GB free, and the owner keeps at least 5 GB free. In the CLI sandbox git is blocked and commands give access-denied noise, so CLI check runs and git are owner-run (FRICTION_LOG F-019, D103). The IDE-versus-CLI write-up waits for the CLI `/spec run` on 20 Nov (T-105) | `docs/FRICTION_LOG.md` F-019 | Not yet verified |
| Custom agents (`safety-reviewer`, `pack-researcher`) | The Kiro tool auto-upgraded `pack-researcher.json` and `safety-reviewer.json` itself (field `kiroUpgrade`, revision 3; arrays reformatted, read-only `fs_read` and skill allow rules added; prompts unchanged) and wrote `.bak` copies, which the owner deleted. Committed in 19fcae9. Owner report, not seen by Kiro (FRICTION_LOG F-018). Reviewer models are not visible ("Auto"), so the model difference for `packages/core` is unconfirmed (T-111) | `.kiro/agents/`, `docs/FRICTION_LOG.md` F-018 | Not yet verified |
| Review and fix passes after wave 12 (night-watch, count-architect, grim-judge, then F1 and F2) | Wave 12 verdict FAIL (2 Major, 19 Minor). F1 fixed code (19fcae9). F2 fixed documentation and records. Nothing run by Kiro. Est. Credits Used: <owner to fill> | `docs/evidence/reviews/`, `docs/evidence/check-ci-2026-11-15.md` | Not yet verified |
| Fix pass F3 after wave 12 (records only; closes F2 leftovers before the narrow re-review, wave 13) | Cut order lists the Crew app once; D100(g) states the rules wording with the owner's choice open; commit-order note appended to the check:ci evidence file; wave 12 minors CA12-06 (d) to (f), CA12-16, CA12-18 reworded; CA12-24 and CA12-25 recorded as fixed in 19fcae9. Nothing run by Kiro. Est. Credits Used: <owner to fill> | `docs/kiro-journal.md` (F3 entry), `docs/evidence/check-ci-2026-11-15.md` | Not yet verified |
| Wave 13 narrow re-review after wave 12 (night-watch, count-architect, grim-judge) | Verdict FAIL: night-watch PASS (0 Blocker, 0 Major, 4 Minor, 3 Info new), count-architect FAIL (1 Major, 4 Minor, 2 Info new), grim-judge counts 1 to 2 open Major and 14 to 17 open Minor. Reports were relayed and saved by the orchestrator. Reading only; nothing run by Kiro. Est. Credits Used: <owner to fill> | `docs/evidence/reviews/wave-13-night-watch.md`, `wave-13-count-architect.md`, `2026-11-15-foundation-wave-13-verdict.md` | Not yet verified |
| Fix pass F4 after wave 13 (code, tests and docs; item 2 held back for an owner decision) | Zip size limit with test (`transcripts.mjs`), seed comment, T-107 caveat, planned-stages note in `tech.md`, `testing.md` hook wording, AI-key wording in RUNBOOK, RELIABILITY and steering, design.md script list, F24 note, T-116 to T-118. Nothing run by Kiro. Est. Credits Used: <owner to fill> | `scripts/transcripts.mjs`, `scripts/transcripts.test.ts`, `docs/TODO.md`, `docs/evidence/check-ci-2026-11-15.md` | Not yet verified |
| Country-packs spec step 1 of 2 (reconcile, design, tasks; factory line steps 1 and 2) | Manual reconcile of requirements against D1 to D103, facts, steering and the starter packs; `design.md` and `tasks.md` written; owner facts of 15 Nov evening recorded. The Kiro `/spec analyze_requirements` command was not run. Nothing run by Kiro, no independent reviewer has read the new files. Est. Credits Used: <owner to fill> | `.kiro/specs/country-packs/requirements.md`, `design.md`, `tasks.md`, `docs/evidence/pr-34-ci-2026-11-15.md` | Not yet verified |
| Country-packs spec step 2 of 2 (build with the agent team: web-weaver tests, pumpkin-smith code and pack data, night-watch copy review) | Waves 1 to 8 of `tasks.md` written as code, tests and data; night-watch reviewed the pack copy as read (FAIL: 1 Blocker fixed by the orchestrator, 2 Major open). Hooks H2 and H6 fired repeatedly on saves and stopped two agents mid-task (see FRICTION_LOG). Nothing run by Kiro; no test seen red or green. Est. Credits Used: <owner to fill> | `.kiro/specs/country-packs/`, `packages/core/src/{civil-date,deadline-rule,compute-deadline,validate-ref}.ts`, `packages/packs/`, `docs/evidence/reviews/2026-11-15-country-packs-7-1-night-watch.md` | Not yet verified |
| Agent hooks (H1-H6) and what they stopped | Six hooks written (H1 to H6). H1: fired: blocked a .env.test write, observed in chat 15 Nov 2026, screenshot docs/evidence/kiro-usage/h1-h5-h4-fired-15nov.png. H5: fired: session-start line added, observed 15 Nov 2026, same screenshot. H4: fired but failed in the IDE hook environment, disabled 15 Nov 2026 (see FRICTION_LOG), same screenshot. H3: disabled 15 Nov 2026, same reason, never proven. H2 and H6: not yet seen | `.kiro/hooks/h1-block-env-writes.json` to `h6-requirements-review-on-save.json`; planned proof in `docs/evidence/kiro-usage/`: `h1-env-block.png`, `h2-pack-review.png`, `h3-core-tests.png`, `h4-check-on-stop.png`, `h5-session-start.png`, `h6-requirements-review.png` | Configured 15 Nov 2026, proof pending |
| Spec-driven vs vibe coding | _to fill_ | `.kiro/specs/` | Not yet verified |
| Steering: which rule changed output most | _to fill_ | `.kiro/steering/` | Not yet verified |
| MCP: what it made possible | _to fill_ | `mcp/clawback-server/`, `.kiro/settings/mcp.json` | Not yet verified |
| Property-based testing: a real bug caught | _to fill_ (shrunk input) | `packages/core/**/*.prop.test.ts` | Not yet verified |
| Kiro Powers | _to fill_ | `power/clawback-pack-builder/` | Not yet verified |
| Workflows | _to fill_ | `.kiro/workflows/` | Not yet verified |
| Agent team + two-key review (D90) | _to fill_ | `.kiro/agents/`, PR reviews | Not yet verified |
| Traceability as code: requirement -> property -> task -> test -> PR | _to fill_ | `docs/TRACEABILITY.md`, CI | Not yet verified |
| Spec health (`/spec analyze_requirements`) | _to fill_ | `docs/evidence/spec-health/` | Not yet verified |
| Async agent backlog (Kiro Web, issue -> PR) | _to fill_ | issues labelled `kiro-web` | Not yet verified |
| Engineering metrics ledger | _to fill_ | `docs/KIRO_METRICS.md` | Not yet verified |
| Steering `safety.md`, `no-spec-gaming.md`: what they stopped | _to fill_ | `.kiro/steering/` | Not yet verified |
| Dev-time MCP `validate_pack` used by Kiro while building packs | _to fill_ | `.kiro/settings/mcp.json` | Not yet verified |
| Sandbox: local command sandbox (IDE) and cloud sandbox (Web) | _to fill_ (what it blocked) | `.kiro/settings/sandbox.json` | Not yet verified |
| Agent Skills | One skill written (`safety-review`). Whether Kiro loads it is not yet seen | `.kiro/skills/safety-review/SKILL.md`; planned proof in `docs/evidence/kiro-usage/`: `skill-safety-review-loaded.png` | Configured 15 Nov 2026, proof pending |
| Pre/Post Compaction hook | Two hooks written (before and after compaction). Whether they fired is not yet seen | `.kiro/hooks/compaction-pre-save-state.json`, `.kiro/hooks/compaction-post-reload.json`; planned proof in `docs/evidence/kiro-usage/`: `compaction-pre.png`, `compaction-post.png` | Configured 15 Nov 2026, proof pending |
| Kiro CLI v3 `/spec run` | _to fill_ | `docs/kiro-journal.md` (planned IDE-versus-CLI note) | Not yet verified |
| Kiro Web Schedule | _to fill_ | dated PR from the scheduled job (planned) | Not yet verified |
| "Approve for me" with the sandbox on | _to fill_ | `.kiro/settings/sandbox.json`, `docs/kiro-journal.md` (planned) | Not yet verified |
| Steering-warnings check (steering documents Kiro could not fully use) | _to fill_ | screenshot under `docs/evidence/` (planned) | Not yet verified |

## Kiro in numbers
Generated by `npm run kiro-stats` (never hand-typed): specs, requirements, tasks, hooks, steering files, property tests, unit tests, e2e tests. _Not generated yet._

## Where Kiro got it wrong and how we caught it
Filled from "Kiro got it wrong" entries in `docs/kiro-journal.md`. _None logged yet._

## Files drafted outside Kiro
Listed honestly per day in `docs/kiro-journal.md` (Claude chat drafts of steering, requirements, pack data, docs). Kiro wrote all application code, `design.md`, `tasks.md`, tests and hooks.
