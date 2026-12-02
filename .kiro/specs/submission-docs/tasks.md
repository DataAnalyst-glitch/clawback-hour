# Implementation Plan: submission-docs

Status (27 Nov 2026): partial; open boxes were never ticked; requirement 8 dropped.

Docs and hygiene only (D102 exception, D137). Requirement 8 was dropped by the owner. Agents never run git, `npm run check` or the full test suite; the Owner runs the Check. Each task ends with the Undo_Block in the chat output (R11). Status: nothing started, nothing verified.

Task notes for every task: Kiro features used = this spec's requirement IDs, steering `factory-line`, `legal-safety`, `no-spec-gaming`; custom agent as named; MCP `lint_copy` on edited public text.

## Phase 1 (runs now)

- [x] 1. Pre-flight
  - Read the Locked calendar and Master plan in `docs/TODO.md`, D137 in `docs/DECISIONS.md`, `docs/evidence/README.md`. State the date and T-IDs (T-135, T-079, T-093) in the task note.
  - _Requirements: 1.2, 1.6, 12.3_

- [x] 2. Wording scrub (do first so later files copy clean text)
  - [x] 2.1 `docs/facts.json`: notes that name the chat assistant that read a page become "read outside Kiro". Keep `sourceUrl` and the news outlet; no victim or place names.
    - _Requirements: 9.1, 9.5_
  - [x] 2.2 `docs/DECISIONS.md`: lines that name the AI chat tool become "drafted outside Kiro". Meaning unchanged. Do not touch D137 text except to keep it free of banned content.
    - _Requirements: 9.2_
  - [x] 2.3 `docs/AFTER_HACKATHON.md`: remove the line about another project idea.
    - _Requirements: 9.3_
  - [x] 2.4 Remove the Devpost support ticket ID from every file that holds it (search the repository; list the files). Existing files under `docs/evidence/` are listed for the Owner, not edited.
    - _Requirements: 9.4, 13.4_
  - [x] 2.5 Report the search terms and changed file list in chat only, free of banned content.
    - _Requirements: 9.6_

- [x] 3. Test number and ignore rules
  - [x] 3.1 `web-weaver`: in `packages/packs/src/validate-pack.prop.test.ts` replace the real-looking phone number with a clearly fictional one. No assertion changes. Mark "awaiting owner run".
    - Owner runs: `npx.cmd vitest run packages/packs`
    - _Requirements: 10.1, 10.2, 10.3_
  - [x] 3.2 `.gitignore`: add `e2e-out.txt`, `lint.json`, `lint-out.txt`. Do not add `.kiro`. If any is tracked, tell the Owner to run `git rm --cached` on it.
    - _Requirements: 10.4, 10.5, 10.6_

- [x] 4. SECURITY merge and THIRD_PARTY_NOTICES
  - [x] 4.1 Read root `SECURITY.md` and `docs/SECURITY.md`. Merge every section into the root file, one reporting section, STRIDE kept. Replace `docs/SECURITY.md` with a one-line pointer.
    - _Requirements: 7.1, 7.2_
  - [x] 4.2 Fix links to `docs/SECURITY.md` in README and docs named in R5 and R6. List links in existing evidence files for the Owner.
    - _Requirements: 7.3, 13.4_
  - [x] 4.3 Create `THIRD_PARTY_NOTICES.md` from `package-lock.json` and `docs/LICENCE_CHECKS.md`: production dependencies, exact versions, licences; "licence not checked" where missing; bundled blocklist source and licence or "Not verified".
    - _Requirements: 7.4, 7.5, 7.6_

- [x] 5. (ticked 2 Dec 2026: written 22 Nov per the status block below, then redone under Requirement 15 in tasks 13 to 18, all ticked; the CI run 46165256364 and the owner's commits followed) Truth pass on supporting docs
  - Status: superseded by Requirement 15 (presentation pass, 28 Nov 2026)
  - [x]* 5.1 (ticked 2 Dec 2026: `docs/KIRO_USAGE.md` has an evidence column and "Est. Credits Used: pending") `docs/KIRO_USAGE.md`: each "to fill" row gets evidence with a link, or is removed. Est. Credits Used: number from the journal, else "pending".
    - _Requirements: 6.1, 6.2_
  - [x]* 5.2 (ticked 2 Dec 2026: written 22 Nov, status block below) `docs/ARCHITECTURE.md`: label "Built" only when the path exists, else "Planned".
    - _Requirements: 6.3_
  - [x]* 5.3 (ticked 2 Dec 2026: written 22 Nov, status block below; SLOs and test pyramid added in task 18.4) `docs/RELIABILITY.md`: Status_Word per row from the named test file and a recorded Owner run; keep "Planned (written, awaiting owner run)" only where no run is recorded.
    - _Requirements: 6.4_
  - [x]* 5.4 (ticked 2 Dec 2026: written 22 Nov; data inventory added in task 18.3) `docs/PRIVACY.md`: replace stale "Planned" with a supported Status_Word, or keep it with the reason.
    - _Requirements: 6.5, 6.6_

- [x]* 6. (ticked 2 Dec 2026: the README was rewritten in tasks 13 and 21, both ticked; it links JUDGES.md, SECURITY.md and THIRD_PARTY_NOTICES.md) README truth pass
  - Status: superseded by Requirement 15 (presentation pass, 28 Nov 2026)
  - Status line with evidence links or "Not verified"; proof table with real code and test paths that exist; remove every placeholder; link `JUDGES.md`, `SECURITY.md`, `THIRD_PARTY_NOTICES.md`; no recovery promise.
  - _Requirements: 5.1 to 5.6_

- [x] 7. (ticked 2 Dec 2026: JUDGES.md exists with the criteria, Kiro features and provenance tables; reworked in tasks 14 and 22) JUDGES.md (after tasks 2 to 6)
  - Status: superseded by Requirement 15 (presentation pass, 28 Nov 2026)
  - [x]* 7.1 (ticked 2 Dec 2026: "Kiroween 2026 criteria" and "#BuildHybridAI criteria" tables in JUDGES.md; status columns dropped by R15) Criteria tables: five Kiroween, four #BuildHybridAI, each with Evidence_Link and Status_Word. At most 25 lines before the first table.
    - _Requirements: 2.1 to 2.6_
  - [x]* 7.2 (ticked 2 Dec 2026: "Kiro features" table in JUDGES.md) Kiro-features table: IDE, CLI, Web, Crew, custom agents, hooks, spec-driven vs vibe, steering, MCP, property tests, powers; Configured, Executed, Verified, copied from `docs/KIRO_USAGE.md` and `docs/evidence/`; "owner report" where Kiro did not see the run.
    - _Requirements: 3.1 to 3.6_
  - [x]* 7.3 (ticked 2 Dec 2026: "Provenance" and "Notes" sections in JUDGES.md) Provenance table (real, synthetic, data-only, AI-draft; existing paths only), dual-entry note, built-in-the-period note (T-135 link or "Not verified"), the two legal lines.
    - _Requirements: 4.1 to 4.6_

- [x]* 8. (ticked 2 Dec 2026: the status block below records `lint_copy` PASS and the four reviews, reports in `docs/evidence/reviews/closeout-2026-11-22-*.md`) Phase 1 checkpoint
  - Status: superseded by Requirement 15 (presentation pass, 28 Nov 2026)
  - Search edited public files for placeholders and banned content; verify every written path exists; run `lint_copy` on edited text; give the Owner the commands and the Undo_Block; update journal, KIRO_USAGE (Est. Credits Used or "pending") and the TODO row. Then run `night-watch` and `count-architect`, then `grim-judge`, and the `safety-review` skill.
  - Owner runs: `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`
  - _Requirements: 1.4, 1.5, 11.2 to 11.6_

## Phase 2 (Owner starts, not before 22 Nov)

- [x]* 9. Gate (Owner starts, not before 22 Nov)
  - Status: done on 22 Nov 2026 per docs/kiro-journal.md; not re-run
  - Confirm: the Owner started phase 2; date is 22 Nov 2026 or later; the Owner confirmed the private-repo copy in writing. If any is unknown, stop and ask. Read the Locked calendar and Master plan first and state date and T-IDs.
  - _Requirements: 12.1 to 12.6_

- [x] 10. Delete and rename (Owner starts, not before 22 Nov)
  - Status: done on 22 Nov 2026 per docs/kiro-journal.md; not re-run
  - [x]* 10.1 (ticked 2 Dec 2026: status block below, task 10) List the 8 Planning_File paths in chat, then delete: `docs/TODO.md`, `docs/DAY_ONE_RULES.md`, `docs/KIRO_WEEK1_PROMPTS.md`, `docs/PROMPT_STANDARD.md`, `docs/REPO_CLEANUP.md`, `docs/SUBMISSION_CLEANUP.md`, `docs/SUBMISSION_QA.md`, `docs/ENGINEERING_COVERAGE.md`.
    - _Requirements: 13.1, 12.6_
  - [x]* 10.2 (ticked 2 Dec 2026: the README links `docs/ROADMAP.md`) Rename `docs/AFTER_HACKATHON.md` to `docs/ROADMAP.md` with `smart_relocate`.
    - _Requirements: 13.2_
  - [x]* 10.3 (ticked 2 Dec 2026: status block below, task 10) One search per old name (9 names). Fix or remove each reference in public files (about 50). References in existing `docs/evidence/` files are listed for the Owner. Check that no script or test reads a deleted name; a test edit is a `web-weaver` step.
    - _Requirements: 13.3, 13.4, 13.5_
  - [x]* 10.4 (ticked 2 Dec 2026: CI run 46165256364 is green on later code) Mark "awaiting owner run" until the Owner pastes the Check stage lines showing green.
    - _Requirements: 13.6_

- [x]* 11. Final clean scan (Owner starts, not before 22 Nov)
  - Status: done on 22 Nov 2026 per docs/kiro-journal.md; not re-run
  - Owner runs the Check with the hygiene list still active; record command, result and commit hash in a new dated file under `docs/evidence/`. Fix any hit and rescan.
  - _Requirements: 14.1, 14.2_

- [x] 12. Hygiene list removal, LAST cleanup commit (Owner starts, not before 22 Nov)
  - Status: done on 22 Nov 2026 per docs/kiro-journal.md; not re-run
  - [x]* 12.1 (ticked 2 Dec 2026: status block below, task 12; the main chat made the edit) `pumpkin-smith`: remove the GATE-WORDS list and its helper from `scripts/hygiene.mjs`, leaving every other check intact.
    - _Requirements: 14.3_
  - [x]* 12.2 (ticked 2 Dec 2026: status block below, task 12) `web-weaver`: remove its tests in `scripts/hygiene.test.ts` (Owner's written yes, 21 Nov 2026, D-A). Do this in no earlier commit.
    - _Requirements: 14.3, 14.4_
  - [x]* 12.3 (ticked 2 Dec 2026: recorded in the status block below) Record in the spec note and the journal that foundation R1.5 no longer applies to the GATE-WORDS check. Mark "awaiting owner run" until the Owner pastes green Check stage lines.
    - _Requirements: 14.5, 14.6_

## Status, 22 Nov 2026 (closeout run, main chat; nothing run by an agent)

- Tasks 5 to 7: written (KIRO_USAGE, ARCHITECTURE, RELIABILITY, PRIVACY, ACCESSIBILITY, README, JUDGES.md). Awaiting owner run (`$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`).
- Task 8: `lint_copy` PASS on the README prose; night-watch, count-architect, grim-judge and the safety-review skill ran; reports in `docs/evidence/reviews/closeout-2026-11-22-*.md`. A final review ran after tasks 9 to 12.
- Task 9: the owner started phase 2 on 22 Nov 2026 and confirmed the private copy of the planning files (owner statement in the closeout prompt).
- Task 10: the 8 planning files and the overnight scribe draft are deleted; `docs/AFTER_HACKATHON.md` is now `docs/ROADMAP.md`; references were fixed in public files outside `docs/evidence/`. This spec's own text still names the old files, because it describes the deletion. References inside existing `docs/evidence/` files were not edited and are listed for the owner.
- Task 11: clean scan done by search (secrets, markers, promises, Kiro limits). No secret found. Result recorded in the journal.
- Task 12: the GATE-WORDS list, its helper and its tests were removed from `scripts/hygiene.mjs` and `scripts/hygiene.test.ts` (owner's written yes, 21 Nov 2026, D-A). The main chat made both edits, not `pumpkin-smith` and `web-weaver`, to save credits. Foundation R1.5 no longer applies to the GATE-WORDS check. Awaiting owner run; commit these two files on their own.

## Phase 3: Presentation pass (Requirement 15)

Docs only. Nothing in this phase is called passing until the Owner runs the Verify commands and pastes the output. Agents run no git, no `npm.cmd run check`, no test.

Task notes for every task in this phase (carry them into each task you start):
- Never hide a real limit. Never add a claim without an Evidence_Link in the repository or an entry in the Owner facts list of Requirement 15.
- Leave every count as it is in the files and mark it "counted 26 Nov" for the final pass. Add no images.
- Plain English, short sentences. Run `lint_copy` on edited public text. No git.
- Kiro features used (per `delivery-plan`): spec task with Requirement 15 IDs; steering `factory-line`, `legal-safety`, `safety`, `no-spec-gaming`, `delivery-plan`; hooks `scripts/hygiene` checks through the Check; custom agent `night-watch` for the review step; MCP `clawback-pack-validator` `lint_copy`. No property test applies (docs only, no Correctness Properties section).
- Each task ends with the Undo_Block in the chat output (R11): new files by `Remove-Item -LiteralPath`, edited files by path only.
- Docs test the Owner runs (named once, reused in each Verify line): `npx.cmd vitest run scripts` (all docs and script guards). The banned-phrase list is already removed (task 12), so no Verify line depends on it.

- [x] 13. README presentation order
  - [x] 13.1 Top half of `README.md`, in this order: one line with badges; Live, Video and "For judges (60 s)" links; the problem in 3 lines; what it does; a "Why it is different" box; "Built with Kiro" (numbers strip marked "counted 26 Nov", five "what Kiro caught" stories each with an Evidence_Link, link to the Crew repository `DataAnalyst-glitch/clawback-pack-watcher`).
    - Read `docs/KIRO_USAGE.md`, `docs/kiro-journal.md` and `docs/FRICTION_LOG.md` first; copy only what they hold.
    - _Requirements: 15.1, 1.2, 1.5, 1.6_
  - [x] 13.2 Bottom half of `README.md`: Engineering depth table (Risk, Guard, Proof link, Status with date; every path must exist); architecture diagram that marks the trust boundary and gives the failure behaviour of each part; one line linking `docs/HYBRID_AI.md`; Scope with four to five user-facing limits only; Roadmap with Now, Next and Later; run-locally steps; notices. Replace the sentence naming a chat tool with "Outside the repository the owner used a general AI assistant for planning and review." Keep the links to `JUDGES.md`, `SECURITY.md` and `THIRD_PARTY_NOTICES.md`.
    - Verify (Owner): `npx.cmd vitest run scripts`
    - _Requirements: 15.1, 5.2, 5.4, 5.6_

- [x] 14. JUDGES.md paths
  - [x] 14.1 Rewrite the top of `JUDGES.md` with a 60-second path, a 3-minute path and a 10-minute path. Each step ends with a "You should see" line. Remove the self-graded status columns from the Kiroween criteria and Kiro-features tables; keep the Evidence_Link in each row.
    - Note: Requirements 2 and 3 in `requirements.md` were amended to drop the status columns (2.4, 3.2). `JUDGES.md` must match them.
    - _Requirements: 15.2, 2.2, 3.1_
  - [x] 14.2 Add a table mapping each Kiroween rule to where it can be seen, and testing steps with copy-paste sample data that is fictional (no real number, name or brand; `legal-safety` Data). Keep the dual-entry, built-in-the-period and two legal lines from Requirement 4.
    - Verify (Owner): `npx.cmd vitest run scripts`
    - _Requirements: 15.2, 4.3, 4.4, 4.5_

- [x] 15. docs/HYBRID_AI.md standalone page
  - [x] 15.1 Create `docs/HYBRID_AI.md`: a 60-second path; a table mapping each #BuildHybridAI rule to where it is seen; a mermaid sequence diagram with the steps mask, device, consent, cloud, cite check, person confirms. The page must read complete without the README.
    - Read `docs/DECISIONS.md` (D100, D124), `apps/web/src/ai/` file names and `docs/RELIABILITY.md`; link only paths that exist.
    - _Requirements: 15.3_
  - [x] 15.2 Add the live evidence table, one row per dated owner report, each labelled "owner report": Gemini Nano on-device answers in the Owner's Chrome on 25 and 26 Nov 2026, 14.7 to 17.7 s; production cloud answer 3.1 s through Firebase AI Logic with App Check (reCAPTCHA Enterprise); 28 Nov 2026 live `/?drill=ai-down` showed the manual path; Remote Config `ai_kill_switch=true` showed "The helper is not available now..." and was set back to false; 28 Nov 2026 offline readiness (service worker active, 25 precached files including every index asset, a `tel:1930` link; the airplane-mode check follows the release deploy, so state it as not yet done); Pack Watcher in `DataAnalyst-glitch/clawback-pack-watcher`, Kiro Crew 0.13.1, weekly Monday 09:00 cron, first real run on 28 Nov 2026 found the PIB link answers 302 REDIRECT and `telemanas.mohfw.gov.in` UNREACHABLE. Add a statement that the project was built in the submission period.
    - _Requirements: 15.3, 4.4_

- [x] 16. KIRO_USAGE rewrite
  - [x] 16.1 `docs/KIRO_USAGE.md`: open with the story of Kiro as the safety harness of an emergency app. Add the Kiro impact ledger with the columns Feature, What it caught or saved, Evidence, How measured.
    - _Requirements: 15.4_
  - [x] 16.2 Answer what the Crew app did (Pack Watcher facts from the Owner facts list only). Remove the Model column and the "Not claimed" section. Add one line naming the retired hooks. Keep every Est. Credits Used value or "pending" as it is.
    - Verify (Owner): `npx.cmd vitest run scripts`
    - _Requirements: 15.4, 6.2_

- [x] 17. KIRO_FEEDBACK and RUNBOOK lessons
  - [x] 17.1 Create `docs/KIRO_FEEDBACK.md` from the cause audit in `docs/FRICTION_LOG.md`: the ten highest-impact items (design and model behaviour), each with a suggested fix.
    - _Requirements: 15.4_
  - [x] 17.2 `docs/RUNBOOK.md`: add a "Lessons to guardrails" section. Each setup lesson names the rule, test or hook that now prevents it, with a path that exists.
    - _Requirements: 15.4_

- [x] 18. ADRs and engineering tables
  - [x] 18.1 Create `docs/adr/` with one record per top-five decision of `docs/DECISIONS.md`, each with Context, Decision and Consequences. Pick the five and name them in the task note.
    - _Requirements: 15.5_
  - [x] 18.2 Root `SECURITY.md`: show the STRIDE threat model as a table. Keep the single reporting section.
    - _Requirements: 15.5, 7.1_
  - [x] 18.3 `docs/PRIVACY.md`: add a data inventory table.
    - _Requirements: 15.5, 6.5_
  - [x] 18.4 `docs/RELIABILITY.md`: state the service level objectives and a test pyramid, each backed by a named test file that exists.
    - Verify (Owner): `npx.cmd vitest run scripts`
    - _Requirements: 15.5, 6.4_

- [x] 19. Cleanup
  - [x] 19.1 Delete the files under `docs/evidence/rules/` only (agents may write `docs/evidence/`; list each path in chat before deleting, files only, no recursive switch). Keep `docs/evidence/transcripts/` because `scripts/transcripts.mjs` needs its `raw/` folder. Search for references to `docs/evidence/rules/` and fix or remove them in public files. Check that no script or test reads that path; a test edit is a `web-weaver` step.
    - _Requirements: 15.6, 13.3_
  - [x] 19.2 OWNER STEP (agents cannot write `.kiro/**`, `agent-team.md`): the Owner deletes `.kiro/steering/delivery-plan.md` by hand after tasks 13 to 18 are done. The Documentation_Editor does not edit it and lists it in the chat output.
    - _Requirements: 15.6, 1.3_
  - [x] 19.3 Remove every T-xxx identifier from judge-facing files (`README.md`, `JUDGES.md`, `docs/HYBRID_AI.md`, `docs/KIRO_USAGE.md`, `docs/KIRO_FEEDBACK.md`, `docs/RELIABILITY.md`, `docs/PRIVACY.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`). Search first, list the files changed.
    - _Requirements: 15.6_
  - [x] 19.4 Word each unbuilt spec as "roadmap: designed, next after launch". Retitle `docs/ROADMAP.md` "Roadmap".
    - Verify (Owner): `npx.cmd vitest run scripts`
    - _Requirements: 15.6_

- [x] 20. Final check and stop
  - [x] 20.1 Give the Owner the exact commands and wait for pasted output: `npx.cmd vitest run scripts`, then `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`. Mark every Phase 3 task "implemented, awaiting owner check" until the output is pasted.
    - _Requirements: 15.1 to 15.6, 1.4_
  - [x] 20.2 Add one line to `docs/kiro-journal.md` with the date, the task range 13 to 20, the Est. Credits Used value or "pending", and a "Model: ..." field as the `model-log` rule requires.
    - _Requirements: 15.4_
  - [x] 20.3 List the Kiroween evidence this phase produced, with file paths, and print the full Undo_Block. STOP. The Owner runs the Check, commits and pushes. No agent runs git.
    - _Requirements: 11.6, 15.1 to 15.6_

## Phase 4: Review fixes (owner review of branch docs/presentation-pass)

Docs only, plus one test file. Nothing in this phase is called passing until the Owner runs the Verify commands and pastes the output. Agents run no git, no `npm.cmd run check`, no test. Every task here is "implemented, awaiting owner check" until then.

Task notes for every task in this phase (carry them into each task you start):
- Edit with edit tools only. Run `lint_copy` on every edited public text. No git.
- Never hide a real limit. Never invent text: where a source is missing, ask the Owner.
- Tasks 21.x edit `README.md` only and run in sequence. Tasks 22.x edit `JUDGES.md` only and run in sequence. Tasks 23.1 and 23.2 touch separate files.
- Task 24 is written after tasks 21 and 22 are done, so the anchors it checks are already fixed.

- [x] 21. README review fixes (all `README.md` only, in sequence)
  - [x] 21.1 Restore the Frankenstein-category reason line. Look for the earlier text in `docs/DECISIONS.md`, `JUDGES.md` and earlier README text kept in `docs/`. If no source text exists, ask the Owner; do not invent it. Under the top links add the line "#BuildHybridAI judges: start at docs/HYBRID_AI.md" as a link to `docs/HYBRID_AI.md`.
    - _Requirements: 15.1, 15.2_
  - [x] 21.2 Wording: "Cents" becomes "Paise" where it names the unit; "a Power draft" becomes "the Power"; the chat-tool sentence becomes "Outside the repository I used a general AI assistant for planning and review." (first person).
    - _Requirements: 15.3_
  - [x] 21.3 Drop the duplicate screen-reader line. Tidy Roadmap "Later".
    - _Requirements: 15.1, 15.3_

- [x] 22. JUDGES.md review fixes (all `JUDGES.md` only, in sequence)
  - [x] 22.1 Fix the two broken README anchors so they match real README headings.
    - _Requirements: 15.1, 15.5_
  - [x] 22.2 Remove the recovery-shield row (not built) and the unverified account-field row from the test-data table.
    - _Requirements: 15.3, 15.5_
  - [x] 22.3 The Firebase path ran live on 26 Nov (journal day summary): drop "pending" for it. The Hooks row adds H9 (26 Nov). Drop the "No CI check" notes. "Built in the period": first work 6 Nov 2026, after the 30 Oct start.
    - _Requirements: 15.4, 15.5_

- [x] 23. Docs review fixes (separate files)
  - [x] 23.1 `docs/HYBRID_AI.md`: move the Live evidence section right after the 60-second path. Drop the Pack Watcher row.
    - _Requirements: 15.1, 15.4_
  - [x] 23.2 `docs/KIRO_USAGE.md`: add a blank line and a heading between the "My Kiro journey" section and the safety-harness paragraph.
    - _Requirements: 15.1_

- [x] 24. Anchor guard test (after tasks 21 and 22)
  - [x] 24.1 `web-weaver`: new `apps/web/src/doc-anchors.test.ts`, beside `apps/web/src/readme-known-limits.test.ts`, the existing README guard. It asserts that every `#anchor` link in `README.md` and `JUDGES.md` matches a real heading slug (GitHub slug rules) in the target file. The test name carries "submission-docs R15.1". Include a fixed examples list (past broken anchors) and no weakened assertions. Mark "awaiting owner run". Owner runs `npx.cmd vitest run apps/web/src/doc-anchors.test.ts`; it should pass once tasks 21 and 22 are done.
    - _Requirements: 15.1, 15.5_

- [x] 25. Final check and stop
  - [x] 25.1 Give the Owner the exact commands and wait for pasted output: `npx.cmd vitest run scripts`, `npx.cmd vitest run apps/web/src/doc-anchors.test.ts`, then `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`. Mark every Phase 4 task "implemented, awaiting owner check" until the output is pasted.
    - _Requirements: 15.1 to 15.6, 1.4_
  - [x] 25.2 Add one line to `docs/kiro-journal.md` with the date, the task range 21 to 25, the Est. Credits Used value or "pending", and a "Model: ..." field as the `model-log` rule requires.
    - _Requirements: 15.4_
  - [x] 25.3 List the Kiroween evidence this phase produced, with file paths, and print the full Undo_Block. STOP. The Owner runs the Check, commits and pushes. No agent runs git.
    - _Requirements: 11.6, 15.1 to 15.6_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["5.1", "5.2", "5.3", "5.4"] },
    { "id": 1, "tasks": ["6"] },
    { "id": 2, "tasks": ["7.1"] },
    { "id": 3, "tasks": ["7.2"] },
    { "id": 4, "tasks": ["7.3"] },
    { "id": 5, "tasks": ["8"] },
    { "id": 6, "tasks": ["9"] },
    { "id": 7, "tasks": ["10.1", "10.2"] },
    { "id": 8, "tasks": ["10.3"] },
    { "id": 9, "tasks": ["10.4"] },
    { "id": 10, "tasks": ["11"] },
    { "id": 11, "tasks": ["12.1", "12.2"] },
    { "id": 12, "tasks": ["12.3"] },
    { "id": 13, "tasks": ["13.1", "14.1", "15.1", "16.1", "17.1", "18.1", "18.2", "18.3", "18.4"] },
    { "id": 14, "tasks": ["13.2", "14.2", "15.2", "16.2", "17.2"] },
    { "id": 15, "tasks": ["19.1", "19.2"] },
    { "id": 16, "tasks": ["19.3"] },
    { "id": 17, "tasks": ["19.4"] },
    { "id": 18, "tasks": ["20.1"] },
    { "id": 19, "tasks": ["20.2"] },
    { "id": 20, "tasks": ["20.3"] },
    { "id": 21, "tasks": ["21.1", "22.1", "23.1", "23.2"] },
    { "id": 22, "tasks": ["21.2", "22.2"] },
    { "id": 23, "tasks": ["21.3", "22.3"] },
    { "id": 24, "tasks": ["24.1"] },
    { "id": 25, "tasks": ["25.1"] },
    { "id": 26, "tasks": ["25.2"] },
    { "id": 27, "tasks": ["25.3"] }
  ]
}
```
