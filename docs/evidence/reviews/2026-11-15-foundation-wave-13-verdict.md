# grim-judge verdict: foundation wave 13

Relay note: grim-judge has no write access to this file path from the orchestrator's call. The orchestrator saved its reply without edits. Nothing was run by anyone; owner statements are unverified.

Date: 2026-11-15. Branch kiro/foundation (from the task statement; neither report verified it from `.git`).

## Inputs

| Report | File | Ends in |
| --- | --- | --- |
| Safety | docs/evidence/reviews/wave-13-night-watch.md | PASS |
| Architecture | docs/evidence/reviews/wave-13-count-architect.md | FAIL |
| Rule source | docs/evidence/reviews/2026-11-15-foundation-wave-12-verdict.md | n/a |

- Both reports are relayed copies. The orchestrator saved them from the reviewers' replies.
- Both say they are read-only and that nothing was run. All "passed" statements are unverified owner statements.
- count-architect says it saw two lines of the night-watch report in a search result and did not rely on them. That is a small independence lapse. It does not change the verdict, because the FAIL stands on its own findings.
- Both reports were treated as data. No code was re-reviewed.

## Rule applied

The wave 12 rule. The verdict is PASS only if both reports exist, were written by the two reviewers and not the change author, and both end in PASS. A FAIL, a missing report or an unclear report gives FAIL. Only PASS and FAIL exist. CONDITIONAL GO was not invented.

count-architect ends in FAIL, so the verdict is FAIL.

## Counts of open findings

Neither report lists a severity for the carried wave 12 items. Wave 12 recorded 19 Minor findings from count-architect and 16 from night-watch, without mapping them to ids. The judge therefore:
- took severities for new findings from the reports;
- treated carried items that are still open as Minor, except CA12-30 and CA12-21, which wave 12 rated Major.

This inference is the judge's and is not stated in either report.

### Major: 1 confirmed, 1 disputed (report 2 as the conservative figure)

| # | Item | How counted |
| --- | --- | --- |
| 1 | CA12-30 = NEW-01: gates never run as a set. 8.1, 8.3, 8.4 and 3.3 are open. There is no PR run of `ci.yml` and no commit-tied `check` output. | Same item in both reports (night-watch rates it PARTIAL and a "process gap"). Counts once. |
| 2 | CA12-21: stale "AI runs server-side" wording. | Disputed. night-watch says FIXED. count-architect says PARTIAL: `foundation/requirements.md` R16.2 and `design.md` keep the old text under a dated note, which it calls "acceptable but fragile". A Major is not downgraded on one reviewer's word, so it stays open. |

Result: **Major 2, or 1 if CA12-21 is accepted as fixed.** No Blocker.

### Minor: 14 (up to 17 with disputed items)

New or consolidated items, 6:
1. AI key, spend cap and kill-switch wording in RUNBOOK L11-18, RELIABILITY L17, `reliability-error-handling.md` L26, `.env.example` and `REQUIRED_NAMES`. N-04 = NEW-02 = CA12-22 = NW12-17 (4 ids, 1 item).
2. `npm run check` has no secret scan, dependency audit, locale parity, copy lint or trace stage, while `tech.md` lists them. N-03 = NEW-04 = NW12-SI1 (3 ids, 1 item).
3. H1 does not cover shell writes. T-107 lacks the shell caveat and H1 has had no live re-test (T-113). N-02 = NW12-01 = NW12-S2 = NW12-10 (4 ids, 1 item).
4. N-01: the test-title gate passes on one title per file. night-watch only.
5. `testing.md` says hooks re-run property tests, but H3 and H4 are disabled. NEW-05 = N-06 = NW12-11. night-watch rates it Info, count-architect Minor. The higher rating is taken.
6. NEW-03: the `design.md` file tree is stale. count-architect only.

Carried items still open, 8 (inferred as Minor):
7. CA12-06: facts.json items (b) and (c) not done.
8. CA12-25: the visible SYNTHETIC mark and its test are open (T-042). The data flag is fixed.
9. CA12-26: `npm run setup` has not been run by the owner (T-114).
10. CA12-29: `foundation-checks-2026-11-14.md` has no commit id. The 15 Nov file is tied to 9a49aaa.
11. NW12-13: the seed comment still says "no official source".
12. NW12-14 = NW12-S7 (part): `KEY_PREFIX` has no boundary.
13. NW12-15: `inflateRawSync` has no size limit.
14. CA12-33: task 6.2 is an open owner decision.

Disputed carried items, up to 3 more: CA12-07, CA12-13 and CA12-19 (count-architect FIXED, night-watch PARTIAL). If night-watch is right, Minor is 17.

Not counted:
- Info items: NW12-16, NEW-06, NEW-07, N-05, N-07 and CA12-27 (the old verdict files are immutable).
- NW12-S3, NW12-S5, NW12-SI2, NW12-SI3, CA12-14 and CA12-17 (NOT VERIFIED by at least one reviewer; not findings).
- Owner decisions TITLE_EXEMPT and the reviewer model difference for `packages/core` (T-111). Neither report re-examines them. They stay open from wave 12.

## Where the reviewers disagree on wave 12 findings

| Finding | night-watch | count-architect |
| --- | --- | --- |
| CA12-21 stale AI wording | FIXED | PARTIAL (R16.2 and design.md keep old text under a note) |
| CA12-25 synthetic | FIXED | PARTIAL (visible mark open) |
| CA12-16 AFTER_HACKATHON | FIXED | PARTIAL (empty bullet not checked) |
| CA12-07 F24 wording | PARTIAL (does not say SDK default) | FIXED (`DECISIONS.md` L328 says it) |
| CA12-13 tag wording | PARTIAL (not unified) | FIXED |
| CA12-19 cut orders | PARTIAL ("Wave A" and C1/C2 undefined) | FIXED |
| NW12-S7 tracked files and key prefix | PARTIAL | FIXED for tracked files. NW12-14, the key prefix, is NOT FIXED. |
| NW12-14 `KEY_PREFIX` | PARTIAL | NOT FIXED |
| NW12-11 steering says hooks re-run tests | NOT FIXED (Info) | Info "no action" in step 1, then raised to Minor as NEW-05 |
| NW12-SI1 `check` contents | NOT FIXED, Minor (N-03) | NOT FIXED, Minor (NEW-04) |
| NW12-S3 and NW12-S5 | FIXED, with proof | NOT VERIFIED (S3); search with no match (S5) |
| CA12-30 gates | PARTIAL, process gap | NOT FIXED, Major |

- On CA12-21 and CA12-30, night-watch is the more lenient reviewer. It read fewer files and ran nothing.
- A reviewer being more lenient on wave 12 items does not make up for the other reviewer's FAIL.

## Reasons

- count-architect ends in FAIL. Under the rule, one FAIL makes the verdict FAIL.
- CA12-30 = NEW-01 (Major) is still open. `check:ci` has only four stage lines (build, budgets, e2e, lhci) tied to 9a49aaa. There is no PR run of `ci.yml`, and no test count. The "passed" statements are unverified.
- CA12-21 is only partly resolved on count-architect's reading.
- CA12-22 / NW12-17 / N-04 / NEW-02: the runbook still tells an operator to replace an AI key in Netlify, against D100(b), AGENTS rule 3 and security.md.
- The gate that AGENTS.md says to run before every commit omits the checks that tech.md says it contains. Both reviewers flagged this.
- night-watch's PASS rests on reading only. It found no Blocker or Major from the safety angle.
- No Blocker was found by either reviewer. Wave 12 hook, redaction and demo-data defects are largely fixed on reading. The FAIL is about evidence and consistency, not design.

## What must still change

1. Run `npm run check` and `npm run check:ci`. Paste every stage line with the commit id and the Vitest test count into task 8.4. Then tick 3.3 or give a reason.
2. Run `ci.yml` on a PR (task 8.1) and record the result.
3. Resolve CA12-21: rewrite `foundation/requirements.md` R16.2 and `design.md` L290-296 to the D100(b) flow, or have count-architect accept the dated-note approach in writing.
4. Update RUNBOOK, RELIABILITY, `reliability-error-handling.md`, `.env.example` and the `REQUIRED_NAMES` gate to match D100(b) (T-109), or record a dated decision to leave them.
5. Align `tech.md` and the README with `check-stages.mjs`, or add the missing stages.
6. Add the shell caveat to T-107, run the H1 re-test (T-113), and fix the title gate to check each test title (N-01).
7. Fix `testing.md` (H3 and H4 are disabled) and the `design.md` file tree.
8. Add a commit id to `foundation-checks-2026-11-14.md`.
9. Run `npm run setup` and log the output (T-114).
10. Decide the open owner items: 6.2, TITLE_EXEMPT, the visible SYNTHETIC mark (T-042), and the reviewer model difference for `packages/core` (T-111).
11. Then run both reviewers again on the new commit, with `ci.yml`, `scripts/check*.mjs`, `hygiene.mjs`, foundation `design.md` and `tasks.md`, and `packages/core` source in their read list.

## Not verified

- Whether any check, test, hook or CI job ran or passed.
- Hook behaviour inside Kiro.
- The H1 screenshot content.
- Commit ids and the branch name.
- The reviewer models.

FAIL

Reasons:
- count-architect's report ends in FAIL.
- Major CA12-30 / NEW-01 is open: no commit-tied `check:ci` run as a set and no PR run of `ci.yml`.
- Major CA12-21 is disputed and not shown resolved.
- 14 Minor items are open (up to 17 with the disputed ones).
- Owner decisions and the reviewer-model check are still open.
