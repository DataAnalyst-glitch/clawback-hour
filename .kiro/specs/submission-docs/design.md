# Design Document

## Overview

This spec edits documentation and repository hygiene files so that the public repository (public from 29 Nov 2026) agrees with itself, links to things that open, and holds no placeholders or banned wording. It adds no product feature (D102 docs-only exception; D137). Nothing here is run or verified until the Owner runs the Check.

Design choice: no new tooling. Every change is an edit with the edit tools (F-024: no shell batch replace). Facts come only from files read in the same session. Where no evidence exists, the file says "Not verified".

Decision recorded: D137 (D-A, D-B, D-C) in `docs/DECISIONS.md`.

## Architecture

Two phases, one direction of dependency.

```
Phase 1 (now)                      Phase 2 (Owner starts, not before 22 Nov)
 evidence read ──► JUDGES.md        private-repo copy (Owner) ──► delete 8 files
               ├─► README + docs    rename AFTER_HACKATHON ──► ROADMAP (move tool)
               ├─► SECURITY merge   fix references (one grep per name)
               ├─► THIRD_PARTY      final clean scan (hygiene still active)
               ├─► scrub            LAST commit: remove hygiene list + tests
               └─► test number + .gitignore
```

Order inside phase 1: JUDGES.md last among the content files, because it links to the other files and copies statuses from `docs/KIRO_USAGE.md`.

## Components and file map

| Req | File | Change | Who writes it |
| --- | --- | --- | --- |
| 2, 3, 4 | `JUDGES.md` (new, root) | Criteria map, Kiro-features table, provenance table, notes | default agent |
| 5 | `README.md` | Status line, proof table, no placeholders, links to JUDGES, SECURITY, THIRD_PARTY_NOTICES | default agent |
| 6 | `docs/KIRO_USAGE.md`, `docs/ARCHITECTURE.md`, `docs/RELIABILITY.md`, `docs/PRIVACY.md` | Fill with evidence or remove; Planned to a Status_Word | default agent |
| 7 | `SECURITY.md` (root, exists), `docs/SECURITY.md` | Merge in, then one-line pointer | default agent |
| 7 | `THIRD_PARTY_NOTICES.md` (new, root) | Production dependencies from `package-lock.json` and `docs/LICENCE_CHECKS.md` | default agent |
| 9 | `docs/facts.json`, `docs/DECISIONS.md`, `docs/AFTER_HACKATHON.md`, any file holding the Devpost ticket ID | Wording scrub | default agent |
| 10 | `packages/packs/src/validate-pack.prop.test.ts` | Fictional phone number, assertions unchanged | `web-weaver` |
| 10 | `.gitignore` | Add `e2e-out.txt`, `lint.json`, `lint-out.txt`; never `.kiro` | default agent |
| 13 | 8 planning files, `docs/AFTER_HACKATHON.md` | Delete, rename, fix references | default agent, `smart_relocate` for the rename |
| 14 | `scripts/hygiene.mjs`, `scripts/hygiene.test.ts` | Remove GATE-WORDS list and its tests | `pumpkin-smith` (source), `web-weaver` (tests) |

Requirement 8 is removed (owner, 21 Nov 2026). No `tasks.md` of another spec is touched.

Existing files under `docs/evidence/` are never edited (factory-line, evidence discipline). New evidence files record date, command, result and commit hash.

## Data and content rules

**Status words.** Configured, Executed, Verified, Not verified, as defined in `docs/evidence/README.md`. Executed or Verified needs an Evidence_Link in the same row. Owner reports that Kiro did not see are labelled "owner report" and never called Verified.

**JUDGES.md layout** (at most 25 lines before the first table):
1. Kiroween criteria table: Potential Impact, Technological Implementation, Design, Innovation / Idea, Presentation. Each row: one-line claim, Evidence_Link, Status_Word. (Re-read live by the Owner on 20 Nov 2026.)
2. #BuildHybridAI criteria table: Technological Implementation, Design, Potential Impact, Quality of the Idea.
3. Kiro-features table: IDE, CLI, Web, Crew; custom agents; hooks; spec-driven versus vibe; steering; MCP; property tests; powers. Columns Configured, Executed, Verified, Evidence. Cells copied from `docs/KIRO_USAGE.md` and `docs/evidence/` only.
4. Provenance table: real, synthetic (`demo/cases/**`, test fixtures), data-only (US and GB packs, D106), AI-draft (translations, drafted text; paths checked to exist).
5. Notes: dual entry (Kiroween and #BuildHybridAI from one repo), built in the submission period (link the T-135 disclosure of work before 30 Oct 2026, or "Not verified"), and the two legal lines from `legal-safety.md`.

**THIRD_PARTY_NOTICES.md.** One row per production dependency: name, exact version, licence. Source: `package-lock.json` and `docs/LICENCE_CHECKS.md`. A missing licence reads "licence not checked". Bundled third-party data (the phishing blocklist snapshot) gets its source and licence, or "Not verified".

**SECURITY merge.** Root `SECURITY.md` keeps one reporting section and gains the STRIDE threat model and other sections of `docs/SECURITY.md`, with duplicates removed. `docs/SECURITY.md` becomes a one-line pointer. Links to `docs/SECURITY.md` in README and docs are changed to the root file. Links inside existing evidence files are listed for the Owner, not edited.

**Wording scrub.** Banned content in public files: names of other entries, people or projects; chat-tool names; prize wording; ticket IDs. Replacements: "read outside Kiro" in `docs/facts.json` notes (keep `sourceUrl` and the news outlet, D-B; no victim or place names); "drafted outside Kiro" in `docs/DECISIONS.md` lines; remove the other-project line in the Roadmap_File; remove the Devpost ticket ID everywhere. Search terms are chosen from the files themselves and are not written into any public record.

## Phase 2 design

**Gate (Req 12).** Before any phase 2 task, the agent checks that the Owner started phase 2, that the date is 22 Nov 2026 or later, and that the Owner confirmed the private-repo copy in writing. If any is unknown, stop and ask. It also reads the Locked calendar and Master plan in `docs/TODO.md` first.

**Delete, rename, references (Req 13).** Delete the 8 Planning_Files only after the confirmation. Rename with `smart_relocate` (updates imports and references where it can). Then one `grep_search` per old name (9 names), fix or remove each reference in public files. References inside existing `docs/evidence/` files are listed for the Owner. Note: `scripts/hygiene.test.ts` or other tests may read these file names; the grep finds them, and a test change is a `web-weaver` step.

**Hygiene removal (Req 14, D-A).** Order: (1) run the final scan with the hygiene list still active (Owner runs the Check; record output in a new dated file under `docs/evidence/`); (2) only if clean, in the last cleanup commit: `pumpkin-smith` removes the GATE-WORDS list and helper in `scripts/hygiene.mjs`, `web-weaver` removes its tests in `scripts/hygiene.test.ts` (Owner's written yes, 21 Nov 2026); (3) record that foundation R1.5 no longer applies to the GATE-WORDS check, in the spec note and the journal. Removal must not weaken any other hygiene check.

## Error handling

| Situation | Behaviour |
| --- | --- |
| Evidence target does not exist | Remove the link, write "Not verified" (R2.5, R4.6) |
| A write is denied to the acting agent | Record an Owner_Step, do not work around it (R1.3) |
| Phase 2 date or copy confirmation unknown | Stop and ask (R12.5) |
| A reference sits in an existing evidence file | List it for the Owner, do not edit it (R13.4) |
| Hygiene scan finds banned content | Fix it, rescan; do not remove the list (R14.1) |

## Testing and verification

Docs have no unit tests. Verification is by reading plus the Owner's runs:
- Link and path existence: `grep_search` or `file_search` for every path written into JUDGES.md and README.
- Placeholders: search the edited public files for `to fill`, `_(`, `TBD`, `Planned` and review each hit.
- Banned content: the repository hygiene step (`npm.cmd run check`, run by the Owner) while the list is still active.
- Phone number: Owner runs `npx.cmd vitest run packages/packs` (network blocked); marked "awaiting owner run" until the output is pasted.
- Phase 2: Owner pastes the Check stage lines showing green after each step.

Commands for the Owner (Windows sandbox rules): `$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check`. No agent runs git, the Check or the full test suite.

## Undo

No undo file is created. Each task's chat output gives an Undo_Block of `Remove-Item -LiteralPath '<path>'` lines for new files (JUDGES.md, THIRD_PARTY_NOTICES.md, any dated evidence file) ending with `Test-Path` checks, and a list of edited existing files for the Owner to revert with git on the Owner's machine. Deleted Planning_Files are restored from the Owner's private-repo copy or git.

## Kiro features used

Spec with requirement IDs; steering (`factory-line`, `legal-safety`, `agent-team`, `no-spec-gaming`, `tone`); custom agents `web-weaver`, `pumpkin-smith` for the test and source steps; MCP `clawback-pack-validator` `lint_copy` for copy checks on edited text; reviewers `night-watch` and `count-architect`, then `grim-judge`, and the `safety-review` skill before the Owner commits.
