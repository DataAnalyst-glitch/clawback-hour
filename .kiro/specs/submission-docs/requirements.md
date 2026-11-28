# Requirements Document

## Introduction

The repository goes public on 29 Nov 2026. Judges may read only the README, the written description and the video, and judging may use automated analysis. Public files must therefore agree with each other, link to things that open, and hold no placeholders.

This spec is documentation and repository hygiene only (process-only, as in D102 and D103). It adds no product feature and no scope. Steering is linked, not restated: `.kiro/steering/factory-line.md` (gates, evidence discipline), `.kiro/steering/legal-safety.md` (no recovery promises, no identifying details), `.kiro/steering/agent-team.md` (who may write where), the rule of at most 6 criteria per requirement (restated here; the file `.kiro/steering/delivery-plan.md` was removed on 28 Nov 2026).

Owner decisions that shape this spec (recorded as D137 in `docs/DECISIONS.md`, 21 Nov 2026):

- D-A: the hygiene phrase list (GATE-WORDS) and its test are removed in the LAST cleanup commit, after a final clean scan, not before.
- D-B: the news outlet stays as a cited source in `docs/facts.json`. No victim names and no place names.
- D-C: internal planning files leave the repo only when the Owner starts phase 2 (22 Nov 2026 at the earliest), and only after the Owner has copied them to a private repository.

The work has two phases. Phase 1 (Requirements 2 to 7, 9, 10 and 11) runs now. Phase 2 (Requirements 12 to 14) is gated by Requirement 12. Requirement 8 was dropped by the owner on 21 Nov 2026 (a separate tier1-audit chat does the task ticks). The owner also answered that the phone number change is a `web-weaver` step, that no undo-list file is created (undo is given in the chat output), and that phase 2 may start on 22 Nov 2026.

Sources read for this spec: `docs/TODO.md` (Locked calendar, Master plan, Master cut order, Hybrid AI track), `docs/DECISIONS.md` (D100 to D119 as far as read), `docs/evidence/rules/2026-11-15-official-rules.md`, `docs/KIRO_USAGE.md`, `scripts/hygiene.mjs` and `scripts/hygiene.test.ts` (by search). The criteria names below come from the rules note, which is marked "owner to re-read in a browser (T-093)". The owner re-reads them before JUDGES.md is final.

## Glossary

- **Documentation_Editor**: the agent or person who writes the files of this spec. In chat this is the default agent; for test files it is `web-weaver`; for source scripts it is `pumpkin-smith`; for paths no agent may write it is the owner.
- **Owner**: the project owner. Only the Owner runs git, the Check and the commits.
- **JUDGES_Map**: the new root file `JUDGES.md`.
- **Public_Files**: every file that will be visible in the public repository, including `.kiro/**`, `docs/**` and the specs.
- **Status_Word**: one of Configured, Executed, Verified, or Not verified. Definitions are in `docs/evidence/README.md`.
- **Evidence_Link**: a repo-relative path to a file, test, run record or screenshot that exists and can be opened.
- **Placeholder**: text such as `_(path)_`, `_to fill_`, `<owner to fill>`, `TBD`, or a table cell that says "Planned" for something that now exists.
- **Provenance_Class**: one of real, synthetic, data-only, AI-draft.
- **Planning_Files**: `docs/TODO.md`, `docs/DAY_ONE_RULES.md`, `docs/KIRO_WEEK1_PROMPTS.md`, `docs/PROMPT_STANDARD.md`, `docs/REPO_CLEANUP.md`, `docs/SUBMISSION_CLEANUP.md`, `docs/SUBMISSION_QA.md`, `docs/ENGINEERING_COVERAGE.md`.
- **Roadmap_File**: `docs/AFTER_HACKATHON.md` before the rename, `docs/ROADMAP.md` after it.
- **Hygiene_List**: the GATE-WORDS phrase list and its helper in `scripts/hygiene.mjs`, with its tests in `scripts/hygiene.test.ts`.
- **Banned_Content**: in Public_Files, the name of another entry, person or project; the name of a chat tool; prize wording; a support or ticket ID.
- **Undo_Block**: the PowerShell block given in the chat output at each stop point, listing every new file this spec created. No file in the repository holds it.
- **Private_Repo_Copy**: the Owner's copy of the Planning_Files in a private repository, confirmed in writing by the Owner.
- **Owner_Step**: a step that an agent cannot do because of `.kiro/steering/agent-team.md` or the sandbox, so the Owner (or the agent that may write that path) does it.
- **Check**: `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`, run only by the Owner.

## Requirements

### Requirement 1: Cross-cutting rules for every file in this spec

**User Story:** As the owner, I want one set of rules for all edits in this spec, so that nothing public is false, unreadable or out of scope.

#### Acceptance Criteria

1. THE Documentation_Editor SHALL edit only the files named in Requirements 2 to 14.
2. WHERE a statement describes the state of the code, THE Documentation_Editor SHALL write a Status_Word that an Evidence_Link supports, and SHALL write "Not verified" when no Evidence_Link exists.
3. IF a step needs a write that `.kiro/steering/agent-team.md` denies to the acting agent (for example `.kiro/**`, or a test file for a builder agent), THEN THE Documentation_Editor SHALL record the step as an Owner_Step in the task notes and SHALL NOT work around the denial.
4. THE Documentation_Editor SHALL NOT run `git`, `npm run check` or `npm.cmd run test`, and SHALL list the exact commands for the Owner after each task.
5. WHEN a Public_File is edited, THE Documentation_Editor SHALL leave no Banned_Content and no Placeholder in the edited text.
6. WHERE a numeric or date claim is written, THE Documentation_Editor SHALL copy it from a source file read in the same session and SHALL name that source.

### Requirement 2: JUDGES.md criteria map

**User Story:** As a judge with 60 seconds, I want one page that maps each judging criterion to proof, so that I can find the evidence without reading the whole repository.

#### Acceptance Criteria

1. THE JUDGES_Map SHALL exist at the repository root as `JUDGES.md`.
2. THE JUDGES_Map SHALL list the five Stage Two criteria of the Kiroween rules note (Potential Impact, Technological Implementation, Design, Innovation / Idea, Presentation), each with at least one Evidence_Link.
3. THE JUDGES_Map SHALL list the four #BuildHybridAI criteria of the same rules note (Technological Implementation, Design, Potential Impact, Quality of the Idea), each with at least one Evidence_Link.
4. THE JUDGES_Map SHALL NOT hold a status column or a Status_Word beside a criterion row (Requirement 15 replaces it).
5. IF an Evidence_Link target does not exist when the file is written, THEN THE Documentation_Editor SHALL remove the link from that row.
6. THE JUDGES_Map SHALL hold at most 25 lines before its first table.

### Requirement 3: Kiro features table in JUDGES.md

**User Story:** As a judge, I want one row per Kiro topic named in the submission rules, so that I can see where each feature was used.

#### Acceptance Criteria

1. THE JUDGES_Map SHALL contain a Kiro-features table with one row for each of: IDE, CLI, Web and Crew (one row each or one combined row that names all four); custom agents; hooks; spec-driven versus vibe coding; steering; MCP; property-based testing; powers.
2. THE JUDGES_Map SHALL NOT give the Kiro-features table Configured, Executed or Verified status columns (Requirement 15 replaces them).
3. THE JUDGES_Map SHALL link an Evidence_Link in each row of the Kiro-features table.
4. THE Documentation_Editor SHALL copy each row from `docs/KIRO_USAGE.md` and `docs/evidence/` only, and SHALL NOT state more than the source file holds.
5. IF a topic has a recorded owner statement that Kiro did not see, THEN THE JUDGES_Map SHALL label the row "owner report".
6. WHERE a row cannot be backed by an Evidence_Link, THE JUDGES_Map SHALL still keep the row and write "No evidence link yet".

### Requirement 4: Provenance table and entry notes

**User Story:** As a judge using automated analysis, I want to know what is real, synthetic, data-only or drafted by AI, and how the project was built, so that I do not misread demo data or the build period.

#### Acceptance Criteria

1. THE JUDGES_Map SHALL contain a table with a row for each Provenance_Class (real, synthetic, data-only, AI-draft) that names concrete repo paths for that class.
2. THE JUDGES_Map SHALL place `demo/cases/**` and test fixtures under synthetic, and the US and GB packs under data-only, as stated in `docs/DECISIONS.md` (D106) and `.kiro/steering/product.md`.
3. THE JUDGES_Map SHALL contain a dual-entry note that says the same repository is entered in both the Kiroween and the #BuildHybridAI hackathons, with the Hybrid AI proof links.
4. THE JUDGES_Map SHALL contain a built-in-the-period note that says the project was made in the submission period and links the dated disclosure of work from before 30 Oct 2026 held under T-135, or writes "Not verified" if that disclosure does not exist.
5. THE JUDGES_Map SHALL contain the lines "Clawback Hour is not a law firm or a bank. This is not legal advice." and "We never call users and never ask for money." (both from `.kiro/steering/legal-safety.md`).
6. IF a path in the provenance table does not exist, THEN THE Documentation_Editor SHALL remove it from the table.

### Requirement 5: README truth pass

**User Story:** As a judge who reads only the README, I want every claim to match the code and tests, so that I can trust it.

#### Acceptance Criteria

1. THE README SHALL have a status line whose every claim has an Evidence_Link or the words "Not verified".
2. THE README SHALL have a proof table in which every row has a real code path and a real test path that exist in the repository, and a Status_Word.
3. WHEN a README row says "Planned" for something that now exists in code and tests, THE Documentation_Editor SHALL change the row to the Status_Word the evidence supports.
4. THE README SHALL contain no Placeholder, including `_(path)_`, `_(test)_` and `_(3-5 people ...)_`.
5. IF a README section describes a feature that does not exist in the repository, THEN THE Documentation_Editor SHALL mark it "Planned" with no date promise, or remove it.
6. THE README SHALL link `JUDGES.md`, `SECURITY.md` and `THIRD_PARTY_NOTICES.md`, and SHALL contain no recovery promise (`.kiro/steering/legal-safety.md` rule 3).

### Requirement 6: KIRO_USAGE, ARCHITECTURE, RELIABILITY and PRIVACY truth pass

**User Story:** As a judge or an automated reader, I want the supporting docs to agree with the README and the code, so that I do not find stale "Planned" text.

#### Acceptance Criteria

1. WHEN a `docs/KIRO_USAGE.md` row holds "to fill", THE Documentation_Editor SHALL replace it with text that has an Evidence_Link, or SHALL remove the row.
2. WHEN a `docs/KIRO_USAGE.md` row holds an "Est. Credits Used" placeholder, THE Documentation_Editor SHALL write the number from the journal if one exists, or the word "pending" if it does not.
3. THE `docs/ARCHITECTURE.md` diagrams SHALL label a component "Built" only when the named path exists, and SHALL label it "Planned" otherwise.
4. THE `docs/RELIABILITY.md` tables SHALL give each row the Status_Word that a named test file and an owner-reported run support, and SHALL keep "Planned (written, awaiting owner run)" only where no run is recorded.
5. THE `docs/PRIVACY.md` file SHALL replace each stale "Planned" with a Status_Word that code or tests support, or SHALL keep "Planned" with the reason.
6. IF a doc sentence conflicts with a newer dated note in the same file, THEN THE Documentation_Editor SHALL keep the newer note, SHALL fix the older sentence, and SHALL NOT edit existing files under `docs/evidence/` (`.kiro/steering/factory-line.md`, evidence discipline).

### Requirement 7: SECURITY merge and THIRD_PARTY_NOTICES

**User Story:** As a security reader, I want one `SECURITY.md` at the root and a licence notice list, so that reporting and licence facts are in the places the repository host and readers expect.

#### Acceptance Criteria

1. THE root `SECURITY.md` SHALL contain every section of `docs/SECURITY.md` (including the STRIDE threat model), with duplicates removed and the reporting instructions kept once.
2. WHEN the merge is complete, THE Documentation_Editor SHALL replace `docs/SECURITY.md` with a one-line pointer to the root file, and SHALL list it in the chat output as an edited file.
3. THE Documentation_Editor SHALL fix every link that points at `docs/SECURITY.md` in the files named in Requirements 5 and 6.
4. THE `THIRD_PARTY_NOTICES.md` file SHALL exist at the root and SHALL list each production dependency from `package-lock.json` with name, exact version and licence, read from the lock file or from `docs/LICENCE_CHECKS.md`.
5. IF a licence is not in either source, THEN THE `THIRD_PARTY_NOTICES.md` file SHALL write "licence not checked" for that dependency and SHALL NOT guess it.
6. THE `THIRD_PARTY_NOTICES.md` file SHALL state which bundled data (for example the phishing blocklist snapshot) is third-party and name its source and licence, or write "Not verified".

### Requirement 8: Removed

**User Story:** As the owner, I want task ticks left to a separate tier1-audit chat, so that this spec does not change other specs.

#### Acceptance Criteria

1. THE Documentation_Editor SHALL NOT edit the `tasks.md` file of any other spec (the owner dropped the original requirement on 21 Nov 2026, D137).

### Requirement 9: Wording scrub of named tools, other projects and ticket IDs

**User Story:** As the owner, I want public files free of tool names, other project ideas and ticket IDs, so that nothing in them distracts a judge or exposes a private thing.

#### Acceptance Criteria

1. WHEN a `docs/facts.json` note names the chat assistant that read a page, THE Documentation_Editor SHALL change the note to say the page was "read outside Kiro", and SHALL keep the `sourceUrl` and the cited news outlet (D-B).
2. WHEN a `docs/DECISIONS.md` line names the AI chat tool, THE Documentation_Editor SHALL change that line to "drafted outside Kiro" without changing the decision meaning.
3. THE Documentation_Editor SHALL remove the line about another project idea from the Roadmap_File.
4. THE Documentation_Editor SHALL remove the Devpost support ticket ID from every file that holds it, found by search over the repository.
5. THE Documentation_Editor SHALL leave `docs/facts.json` entries free of victim names and place names.
6. WHEN the scrub is done, THE Documentation_Editor SHALL record the search terms used and the file list changed, with no Banned_Content in that record.

### Requirement 10: Test number and .gitignore

**User Story:** As the owner, I want fictional test data and clean ignore rules, so that no real-looking number or tool output file is published.

#### Acceptance Criteria

1. THE `packages/packs/src/validate-pack.prop.test.ts` file SHALL use a clearly fictional phone number in place of the real-looking one, and SHALL keep every assertion unchanged.
2. THE change in criterion 1 SHALL be a `web-weaver` step (owner answer, 21 Nov 2026), because a builder agent cannot edit test files (`.kiro/steering/agent-team.md`).
3. WHEN the number is replaced, THE Documentation_Editor SHALL mark the change "awaiting owner run" until the Owner pastes the `packages/packs` test output (`.kiro/steering/no-spec-gaming.md` rule 4).
4. THE `.gitignore` file SHALL list `e2e-out.txt`, `lint.json` and `lint-out.txt`.
5. THE `.gitignore` file SHALL NOT list `.kiro` (`.kiro/steering/factory-line.md`, submission guard).
6. IF any of the three output files is already tracked, THEN THE Documentation_Editor SHALL list it in the chat output as an Owner `git rm --cached` step and SHALL NOT run git.

### Requirement 11: Undo that works for untracked files

**User Story:** As the owner, I want a way to undo this spec's new files without git, so that I can revert in a sandbox where git cannot start.

#### Acceptance Criteria

1. THE Documentation_Editor SHALL NOT create an undo-list file in the repository (owner answer, 21 Nov 2026).
2. WHEN a task creates a new file, THE Documentation_Editor SHALL list its repo-relative path and the task in the chat output of that task.
3. THE chat output SHALL give a PowerShell Undo_Block of `Remove-Item -LiteralPath '<path>'` lines, one per new file, with no wildcard and no recursive switch, and SHALL list edited existing files by path only (the Owner reverts these with git on the Owner's machine).
4. IF a listed path is a directory, THEN THE Undo_Block SHALL list each file inside it instead of the directory.
5. THE Undo_Block SHALL end with `Test-Path` lines for the Owner to confirm that the new files are gone.
6. THE Documentation_Editor SHALL end each task with the full Undo_Block so far, so that no new file is missing at the stop point.

### Requirement 12: Phase 2 gate

**User Story:** As the owner, I want phase 2 blocked until it is safe, so that no planning file is lost and no phase 2 step runs early.

#### Acceptance Criteria

1. WHILE the date is before 22 Nov 2026, or the Owner has not started phase 2, THE Documentation_Editor SHALL NOT start any phase 2 task (D-C, D137).
2. WHILE the Private_Repo_Copy has no written Owner confirmation, THE Documentation_Editor SHALL NOT delete any Planning_File.
3. WHEN the Owner starts phase 2, THE Documentation_Editor SHALL read the Locked calendar and Master plan in `docs/TODO.md` first, and SHALL state the date and the T-IDs in the task notes.
4. THE Documentation_Editor SHALL mark each phase 2 task "Owner starts, not before 22 Nov" in `tasks.md` of this spec.
5. IF the date or the Private_Repo_Copy condition cannot be confirmed, THEN THE Documentation_Editor SHALL stop and ask the Owner.
6. THE Documentation_Editor SHALL list each Planning_File path in the chat output before the file is deleted.

### Requirement 13: Phase 2 delete, rename and reference fix

**User Story:** As the owner, I want internal planning files out and the roadmap renamed with no broken links, so that the public repo has no dead references.

#### Acceptance Criteria

1. WHEN Requirement 12 is satisfied, THE Documentation_Editor SHALL delete the eight Planning_Files.
2. THE Documentation_Editor SHALL rename `docs/AFTER_HACKATHON.md` to `docs/ROADMAP.md` using the move tool that updates references.
3. WHEN a file is deleted or renamed, THE Documentation_Editor SHALL search the repository for that file name and SHALL fix or remove every reference (about 50 files), one search per name.
4. THE Documentation_Editor SHALL NOT edit existing files under `docs/evidence/` to fix a reference, and SHALL list those references for the Owner to decide.
5. WHEN the references are fixed, THE searches for all nine old names SHALL return no match in Public_Files, apart from the files listed under criterion 4.
6. WHEN the delete and rename are done, THE Documentation_Editor SHALL mark them "awaiting owner run" until the Owner pastes the Check stage lines showing green.

### Requirement 14: Phase 2 hygiene list removal, last commit

**User Story:** As the owner, I want the phrase list removed only after a clean final scan, so that the guard works until the last moment.

#### Acceptance Criteria

1. WHEN the final scan finds no Banned_Content in Public_Files, THE Documentation_Editor SHALL remove the Hygiene_List in the last cleanup commit and in no earlier commit (D-A).
2. THE final scan SHALL run with the Hygiene_List still active, and its output SHALL be recorded in a new dated file under `docs/evidence/`.
3. THE removal of the Hygiene_List in `scripts/hygiene.mjs` SHALL be a `pumpkin-smith` step, and the removal of its tests in `scripts/hygiene.test.ts` SHALL be a `web-weaver` step.
4. THE Owner gave a written yes on 21 Nov 2026 to remove the Hygiene_List tests in the last commit after the final clean scan (D-A, D137), so `.kiro/steering/no-spec-gaming.md` rule 1 does not block that one removal; the Documentation_Editor SHALL NOT remove them at any other time.
5. WHEN the Hygiene_List is removed, THE Documentation_Editor SHALL record that foundation R1.5 no longer applies to the GATE-WORDS check, in the spec note and the journal.
6. WHEN the removal is done, THE Documentation_Editor SHALL mark it "awaiting owner run" until the Owner pastes the Check stage lines showing green.

### Requirement 15: Presentation pass

**User Story:** As a Kiroween judge, I want the README and JUDGES.md to show me what was built with Kiro and where to see it, and as a #BuildHybridAI judge, I want one standalone page, so that each of us can judge the project in the time we have.

Kiroween is the main entry. The README and JUDGES.md speak to Kiroween judges. `docs/HYBRID_AI.md` is the standalone page for #BuildHybridAI judges, and Devpost links to it at the `firebase-submission` tag. This requirement extends Requirements 2 to 7 and 9; where it differs from them (for example, status columns in JUDGES.md), this requirement wins and the earlier text stays unchanged. Steering is linked, not restated: `.kiro/steering/legal-safety.md`, `.kiro/steering/safety.md`, `.kiro/steering/factory-line.md`.

Constraints for every criterion below:

- The only new facts allowed are the dated owner reports in the Owner facts list at the end of this requirement, plus facts an Evidence_Link in the repository supports. A real limit stays visible in the text.
- Counts stay as they are in the files and carry the mark "counted 26 Nov" for the final pass. No images are added in this pass.
- Text uses plain English, and the Owner runs the docs-related tests and the Check. The Documentation_Editor adds one line to `docs/kiro-journal.md` and runs no git command.

#### Acceptance Criteria

1. THE README SHALL present, in this order: one line with badges; Live, Video and "For judges (60 s)" links; the problem in 3 lines; what it does; a "Why it is different" box; "Built with Kiro" (a numbers strip, five "what Kiro caught" stories and a Crew link); an Engineering depth table with the columns Risk, Guard, Proof link and Status with date; an architecture diagram that marks the trust boundary and gives the failure behaviour of each part; one line with a link to `docs/HYBRID_AI.md`; Scope with four to five user-facing limits only; a Roadmap with Now, Next and Later; run-locally steps; and notices, WHERE the sentence naming a chat tool is replaced by "Outside the repository the owner used a general AI assistant for planning and review."
2. THE JUDGES_Map SHALL give a 60-second path, a 3-minute path and a 10-minute path, each step ending in a "You should see" line, SHALL map each Kiroween rule to where it can be seen, and SHALL give testing steps with copy-paste sample data that is fictional (`.kiro/steering/legal-safety.md`, Data), without a self-graded status column.
3. THE `docs/HYBRID_AI.md` page SHALL be complete without the README and SHALL contain a 60-second path, a table of #BuildHybridAI rules mapped to where each is seen, a mermaid sequence diagram of the steps mask, device, consent, cloud, cite check and person confirms, a live evidence table of the dated owner reports in the Owner facts list below, and a statement that the project was built in the submission period.
4. THE `docs/KIRO_USAGE.md` file SHALL open with the story of Kiro as the safety harness of an emergency app, SHALL hold a Kiro impact ledger with the columns Feature, What it caught or saved, Evidence and How measured, SHALL answer what the Crew app did, SHALL hold one line naming the retired hooks, and SHALL have no Model column and no "Not claimed" section; THE `docs/KIRO_FEEDBACK.md` file SHALL list the ten highest-impact items from the cause audit in `docs/FRICTION_LOG.md` (design and model behaviour), each with a suggested fix; and THE `docs/RUNBOOK.md` file SHALL gain a "Lessons to guardrails" section.
5. THE `docs/adr/` folder SHALL hold one record per top-five decision of `docs/DECISIONS.md`, each with Context, Decision and Consequences sections; THE root `SECURITY.md` SHALL hold its STRIDE threat model as a table; THE `docs/PRIVACY.md` file SHALL hold a data inventory table; and THE `docs/RELIABILITY.md` file SHALL state its service level objectives and a test pyramid, each backed by a named test file.
6. WHEN the Owner has made the `.kiro/**` write, THE Documentation_Editor SHALL delete `.kiro/steering/delivery-plan.md` and `docs/evidence/rules/` (each listed as an Owner_Step in the task notes where an agent cannot write the path), SHALL keep `docs/evidence/transcripts/` because `scripts/transcripts.mjs` needs its `raw/` folder, SHALL remove every T-xxx identifier from judge-facing files, SHALL word each unbuilt spec as "roadmap: designed, next after launch", and SHALL retitle the Roadmap_File "Roadmap".

#### Owner facts (owner report, dated)

- Gemini Nano on-device answers ran in the Owner's Chrome on 25 and 26 Nov 2026, in 14.7 to 17.7 s.
- The production cloud answer took 3.1 s through Firebase AI Logic with App Check (reCAPTCHA Enterprise).
- On 28 Nov 2026 on the live site, `/?drill=ai-down` showed the manual path. Remote Config `ai_kill_switch=true` showed "The helper is not available now..." and was then set back to false.
- On 28 Nov 2026 on the live site, offline readiness showed the service worker active, 25 precached files including every index asset, and a `tel:1930` link. The airplane-mode check follows the release deploy.
- The Kiro Crew app Pack Watcher lives in its own repository `DataAnalyst-glitch/clawback-pack-watcher`, runs in Kiro Crew 0.13.1 with a weekly Monday 09:00 cron, and its first real run on 28 Nov 2026 found that the PIB link answers 302 REDIRECT and that `telemanas.mohfw.gov.in` is UNREACHABLE.
