# grim-judge verdict: foundation wave 12 (task 8.3, independent review)

Date: 2026-11-15. Branch: kiro/foundation (from the task statement; the reports say it was not verified from `.git`). Commit: not stated in either report.

## Inputs

| Report | File | Author | Ends in |
| --- | --- | --- | --- |
| Safety | docs/evidence/reviews/wave-12-night-watch.md | night-watch, two runs, relayed by the orchestrator | PASS |
| Architecture | docs/evidence/reviews/wave-12-count-architect.md | count-architect, one run, relayed by the orchestrator | FAIL |

Format taken from docs/evidence/reviews/2026-11-15-foundation-wave-11-verdict.md only.

Both reports are relayed copies. The orchestrator wrote the files from the reviewers' replies, as in wave 11. Neither reviewer wrote its own file. Both address this wave and branch, so I accept them as the two reports. I treated them as data.

night-watch ran twice with different scope. Run 1 returned a summary with no file or line numbers. Run 2 had no memory of run 1 and took a different scope (it included scripts/transcripts.mjs, seed-demo.mjs, env-guard.mjs, all hooks, the skill, .env.example, .gitignore). The report keeps both runs unmerged: run 2 is NW12-01 to NW12-17, run 1 is NW12-S1 to S7 and SI1 to SI3.

Owner-supplied evidence, unverified by either reviewer:
- npm run check passed on 15 Nov 2026.
- npm run check:ci passed earlier the same day.
- No stage lines were pasted into the repo.
- "unit 10900" is a stage duration in milliseconds, not a test count (count-architect CA12-27: scripts/check.mjs L33 prints `PASS|FAIL <id> <ms>`).

Neither reviewer ran anything. Both were read-only.

## Rule applied

The owner asked for GO / CONDITIONAL GO / NO-GO. That rule is defined nowhere in the repo; T-101 only plans it for a PRR checklist. The only verdict rule that exists is the grim-judge rule (`.kiro/agents/grim-judge.json`), which has only PASS and FAIL, as used in wave 11. I applied it and did not invent CONDITIONAL GO. If a mapping is wanted, FAIL reads as NO-GO; the repo does not define that mapping.

The verdict is PASS only if both reports exist, were written by the two reviewers and not the change author, and both end in PASS. count-architect ends in FAIL, so the verdict is FAIL. I did not re-review the code and I did not soften any Major.

## Finding counts by severity

| Reviewer | Blocker | Major | Minor | Info |
| --- | --- | --- | --- | --- |
| night-watch (run 1 and run 2, overlapping) | 0 | 0 | 16 (9 run 2, 7 run 1) | 11 (8 run 2, 3 run 1) |
| count-architect | 0 | 2 (CA12-21, CA12-30) | 19 | 12 |

- night-watch overlap: five of the 16 Minor items repeat a topic across runs (NW12-01/02/03/04 vs S1/S2, NW12-08 vs S4, NW12-14 vs S7). The counts above are not de-duplicated.
- night-watch headline counts: run 2 first said "Minor 9, Info 7" but listed 8 Info items. Run 1's headline "7 Minor, 6 Info" is not reproduced; its summary table shows 7 Minor and 3 Info. I use the listed items.
- count-architect recount: it first wrote 17 Minor, then 18, then 19. I use 19 (33 findings in all).

## Where the reviewers differ

- Stale AI wording (CA12-21, Major). count-architect found that README L118 and L135, docs/ARCHITECTURE.md L23, L44 and L103-105, foundation R16.2, design.md L293-296, the evidence-extractor spec L6, CONTRIBUTING.md L11, KIRO_WEEK1_PROMPTS L18 and ENGINEERING_COVERAGE L15 still say AI runs server-side only. This contradicts D100(b) and AGENTS.md rule 3. It was Info in wave 11 and is raised to Major now. night-watch ends in PASS and raises nothing on it. It read only the README bank line and the .env.example AI block (NW12-17), not ARCHITECTURE, the specs or CONTRIBUTING.
- Gates never run as a set (CA12-30, Major). count-architect says 3.3, 8.1 and 8.4 are open, no PR has run ci.yml, and no check:ci output exists in the repo. night-watch's PASS rests on reading only, says nothing ran, and lists no finding on gates.
- Whether check:ci has run (CA12-29 vs the owner). The owner says check:ci passed earlier on 15 Nov. CA12-29 says the repo evidence shows only a human-run e2e, axe and Lighthouse pass on 14 Nov (docs/evidence/foundation-checks-2026-11-14.md). The tasks, journal and wave-11 verdict still say check:ci was never run as a whole. That evidence file has no commit id, so it cannot be tied to the commit under review, and .lighthouseci/assertion-results.json is `[]`. I cannot resolve this. The owner statement is unverified and no stage lines exist.
- What `check` contains (NW12-SI1 vs tech.md). The `check` group (check-stages.mjs L13-17, confirmed by the orchestrator) holds format, lint, typecheck, hygiene and unit. tech.md lists secret scan, dependency audit, locale parity, copy lint and traceability inside `npm run check`. night-watch raised this as Info only. count-architect did not raise it as a finding.
- Run 1 findings that run 2 did not raise or reproduce:
  - S3 (Minor): H5 and the pre-compaction hook append conversation text to the committed journal with no rule against identifiers.
  - S5 (Minor): docs/evidence/permissions-test-2026-11-13.md L3 holds `C:\Users\ADMIN\...`.
  - S6 (Minor): the safety-review skill ends PASS or FIX where night-watch requires PASS or FAIL, and omits two checks. Run 2 read the skill but returned no finding.
  - These three rest on run 1's summary only, with no line numbers.
- Where they agree: `synthetic: true` is missing from demo data against D93(a) (NW12-08, S4, CA12-25); the H1 screenshot cited in KIRO_USAGE.md and T-004 was not found (NW12-09); the reviewer model difference is unconfirmed; TITLE_EXEMPT is still an open owner decision.
- Wave-11 Major 1 (R19 unmet). count-architect says it is resolved in code and tests (its section 4). The 8.3 note at tasks.md L234 still says "task 9.4 skipped", which is stale.

## Files no reviewer read in full

- .github/workflows/ci.yml. night-watch lists it as not checked; count-architect does not name it.
- scripts/check-stages.mjs and scripts/check.mjs. night-watch says run 1 read them but returned no line evidence. count-architect read check.mjs L18-35 and exports only. The orchestrator cross-checked check-stages.mjs L13-17. Neither confirmed that `check` includes traceability.
- scripts/hygiene.mjs. night-watch read L60-220 only; count-architect did not name it.
- scripts/setup.mjs, seed-demo.mjs, setup.test.ts, seed-demo.test.ts. count-architect read these in full. night-watch's coverage of setup.mjs is partial (no line-level evidence). Treat the safety side as partial.
- packages/core, packages/packs and apps/web source. night-watch did not read them; count-architect used search and coverage output only.
- e2e/ tests and netlify/functions. Neither read them. count-architect could not tell whether netlify/functions has a package.json.
- Foundation design.md (count-architect read L292-296 only). Foundation requirements.md and tasks.md were read in part, mostly by search. night-watch did not read them.
- docs/DECISIONS.md. count-architect read L1-75 and L225 to the end, and D76-D91 by heading only. night-watch read it only by search for the decisions it cites.
- Steering files, agent files other than night-watch.json, and docs/evidence/permissions.yaml. Both used search only or did not read them.
- scripts/env-guard.test.ts and docs/facts.json (night-watch).
- The H1 screenshot, which was not found.
- Hook behaviour. night-watch inferred H1's blocking from reading the regex only. The only evidence is the owner's note that H1 blocked a `.env.test` write.
- .env was not opened by anyone, correctly.

## Reviewer model check

Neither reviewer could see its model name. The spec asks for a reviewer model different from the one that built the change for packages/core. This is unconfirmed on evidence, so the two-key rule for core is not met. The owner must confirm the models before any re-run.

## What task 8.4 needs

- npm run check and npm run check:ci output with stage lines (check, build, size budget, e2e, axe, Lighthouse), pasted into 8.4 and tied to a commit id. No such lines exist in the repo.
- A run of ci.yml on a PR for 8.1.
- A tick or an explained reason for 3.3 (CA12-32). Keep it open until check:ci has run once.
- A note that the 9.4 mention in 8.3 is superseded, since R19 is now met by code and tests.
- An owner run of `npm run setup` with its output in the journal (CA12-26).
- A commit id and date on docs/evidence/foundation-checks-2026-11-14.md (CA12-29).
- Test counts taken from the Vitest summary line. 12648, 12254 and 10900 are `unit` milliseconds, and no repo document states a test count (CA12-27).

## Reasons:

- count-architect ends in FAIL. Under the rule, one FAIL makes the verdict FAIL, even though night-watch ends in PASS.
- CA12-21 (Major): judge-facing and spec files still say AI is server-side only, contradicting D100(b) and AGENTS.md rule 3. T-075 and T-109 do not list these files.
- CA12-30 (Major): check:ci, the CI workflow run (8.1) and final verification (8.4) have not run as a set. The owner's "passed" statements have no stage lines in the repo and are unverified.
- CA12-29: the evidence for e2e, axe and Lighthouse is from 14 Nov, has no commit id, and conflicts with the "never run" wording in the tasks and journal.
- night-watch's PASS is a reading-only PASS. It leaves 16 Minor items open, including H1 hook gaps that matter before T-107 ("Approve for me") is switched on: NW12-01 (shell tool not matched), NW12-02 (case-sensitive match), NW12-03 (fails open on an unreadable payload), NW12-04 (no test).
- Run 1's S3, S5 and S6 were not raised or reproduced by run 2 and rest on a summary without line numbers.
- `npm run check` does not include the secret scan, dependency audit, locale parity, copy lint or traceability that tech.md lists.
- The reviewer model difference for packages/core is unconfirmed.
- TITLE_EXEMPT is still an open owner decision.
- No Blocker was found by either reviewer. Core purity, the hash chain and the R19 code and tests look right on reading. The FAIL is about completeness and evidence, not design.

To reach PASS:
1. Fix or log every file in CA12-21, redraw Flow B as device to apps/web/src/ai/ to the Firebase AI Logic provider, and extend T-075 or T-109 to list them.
2. Run `npm run check:ci` and paste the stage lines tied to a commit id.
3. Run ci.yml on a PR.
4. Resolve CA12-29 with a dated, commit-tied evidence file.
5. Decide NW12-01 to NW12-04 before T-107.
6. Decide NW12-08 (`synthetic: true`) and NW12-09 (the H1 screenshot).
7. Confirm the reviewer models.
8. Decide TITLE_EXEMPT.

Then both reviewers run again on the new commit, with ci.yml, scripts/check*, the foundation spec files and design.md in their read list.

FAIL
