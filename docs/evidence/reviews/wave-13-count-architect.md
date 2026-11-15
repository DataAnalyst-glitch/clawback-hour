# Wave 13 count-architect re-review: foundation, branch kiro/foundation, 15 Nov 2026

Relay note: count-architect has no write access. The orchestrator saved its reply here without edits to the findings. Run in a fresh context. Independence note: the reviewer says it saw two lines of `wave-13-night-watch.md` in a search result and did not rely on them. Nothing was run by the reviewer or the orchestrator.

Read-only. The reviewer ran no npm, git, test or hook, and did not open `.env`. Every FIXED below rests on reading the file, not on a run. It did not review the commits, only the current files.

## Step 1. Wave 12 findings

### count-architect (CA12-xx)

| ID | Status | Proof |
| --- | --- | --- |
| CA12-01 D11/D12 gap | FIXED | `docs/DECISIONS.md:17` "D11 and D12 were never issued". |
| CA12-02 D100b spelling | FIXED | `DECISIONS.md:314` spelling note. |
| CA12-03 | Info, no action | No fix was asked for. |
| CA12-04 | Info, no action | No fix was asked for. |
| CA12-05 T-065 F-ids | FIXED | `docs/TODO.md:93` now says "the next free id was F45" and states what F40 covers. |
| CA12-06 facts.json | PARTIAL | (a) `news-report` is now in `_policy` (`facts.json:2`). (d),(e),(f) are notes on F10 (L103), F14 (L147), F15 (L160), F37 (L399) and F39 (L421); status and claims are unchanged. (b) F7 status versus its PIB URL and the free-text `source` on F4, F8, F12, and (c) the `usedIn` format are not done. The journal L263 admits this. |
| CA12-07 F24 vs D100(m) | FIXED | `DECISIONS.md:328` says F24 is the SDK default and the override is deliberate. |
| CA12-08 judging dates | FIXED | `DECISIONS.md:328` marks them owner-supplied. The addendum lists them as "owner to re-read". |
| CA12-09 "free of charge" | FIXED | `DECISIONS.md:328` says it is an owner constraint and cites F27. |
| CA12-10 safe default vs T-093 | FIXED | `DECISIONS.md:328` allows one fallback default, with Remote Config primary. |
| CA12-11 branding clause | FIXED | `DECISIONS.md:322` "owner assumption, unverified until T-093(e)". |
| CA12-12 missing rules lines | FIXED | The addendum holds the Blog, Social Blitz, 1 Dec deadline, 10,000 USD and `THIRD_PARTY_NOTICES` lines. |
| CA12-13 tag wording | FIXED | `DECISIONS.md:326` says the two wordings differ. The addendum repeats it. |
| CA12-14 D100(b) dated line | NOT VERIFIED | Only the start of `DECISIONS.md:317` was read; the line is truncated in the reviewer's view. |
| CA12-15 CFPB step | FIXED | `DECISIONS.md:307` "unverified, T-065". |
| CA12-16 D101 and D48 wording | FIXED | `DECISIONS.md:333` "D48 itself covers AI output only". |
| CA12-16 AFTER_HACKATHON | PARTIAL | `AFTER_HACKATHON.md:3` now says D102. The empty bullet was not checked. |
| CA12-17 D102 vs new docs | FIXED | `DECISIONS.md:348` exception line. |
| CA12-18 D102(2) | FIXED | `DECISIONS.md:342` "owner claim, not tested or sourced". |
| CA12-19 calendar and cut orders | FIXED | `TODO.md:184` master cut order. T-027 says the Crew decision is recorded separately from T-086. |
| CA12-20 | Info, no action | |
| CA12-21 stale server-side AI | PARTIAL | See the file list below. |
| CA12-22 AI env and runbook | NOT FIXED | Left under T-109. `docs/RUNBOOK.md:12-18` still says "replace the key in Netlify" and "Spend cap reached". `docs/RELIABILITY.md:17` and `.kiro/steering/reliability-error-handling.md:26` still list the spend-cap kill switch. `.env.example:6-9` still holds `AI_PROVIDER_API_KEY` and the spend-cap variables. |
| CA12-23 | Info, no action | |
| CA12-24 setup npm fallback | FIXED | `scripts/setup.mjs:36-39,179` `detectNpmVersion` falls back to `npm --version`. |
| CA12-25 synthetic | PARTIAL | `scripts/seed-demo.mjs:160` writes `synthetic: true`. The visible mark and its test are still open (T-042 L20, D93a). |
| CA12-26 real `npm run setup` | NOT FIXED | Open as T-114 (`TODO.md:207`). |
| CA12-27 ms vs counts | PARTIAL | `tasks.md` and `docs/evidence/check-ci-2026-11-15.md` say "ms (duration)". The wave 11 verdict L14 still has "PASS unit 12254"; the journal says old reports stay as they were. |
| CA12-28 | Info, no action | |
| CA12-29 evidence has no commit | PARTIAL | A commit note is appended to `check-ci-2026-11-15.md`. `foundation-checks-2026-11-14.md` still has no commit id (no match for "commit"). |
| CA12-30 gates run as a set | NOT FIXED | `tasks.md` 3.3, 8.1, 8.3 and 8.4 are open. The owner statement covers `check:ci` at 9a49aaa. Stages before `build` were never seen, there is no PR run of `ci.yml`, and no test count is recorded. The 9.4 reference in 8.3 is marked superseded. |
| CA12-31 5.5 ticked while 6.3 open | FIXED | The 6.3 note explains it. |
| CA12-32 | Info, no action | 3.3 correctly open. |
| CA12-33 6.2 | Open by design | Owner decision pending, per the 6.2 note. |

CA12-21 file by file:
- FIXED, no stale wording in `README.md:133-137`, `docs/ARCHITECTURE.md:24,42,96-97`, `CONTRIBUTING.md:11`, `docs/KIRO_WEEK1_PROMPTS.md:18`, `docs/ENGINEERING_COVERAGE.md:15`, `.kiro/specs/evidence-extractor/requirements.md:6`.
- PARTIAL, old text stays with a dated note: `foundation/requirements.md:268-269` (R16.2) and `foundation/design.md:290-296` with the note at L302. The body still describes the old flow, and the note says "read as". Acceptable but fragile.

### night-watch (NW12-xx)

| ID | Status | Proof |
| --- | --- | --- |
| NW12-01 shell not covered | PARTIAL | The `.kiro/hooks/h1-block-env-writes.json` description states that shell commands are not covered. No shell hook was added. Whether the default agent has a shell deny was not checked. |
| NW12-02 case and trailing dot | FIXED | `scripts/hooks/block-env-writes.mjs:37-47` lower-cases, strips trailing dots and spaces, splits on `:`. |
| NW12-03 fails open | FIXED | `block-env-writes.mjs:100-106` JSON parse failure gives exit 2. The walk covers PATH_KEYS at any depth. |
| NW12-04 hook logic in a tested script | FIXED | The hook calls `scripts/hooks/block-env-writes.mjs`. `block-env-writes.test.ts` exists; its coverage was not read. |
| NW12-05 non-ASCII digits | FIXED | `scripts/transcripts.mjs:59` uses `\p{Nd}` with the `u` flag. |
| NW12-06 separators in phone numbers | FIXED | `transcripts.mjs:59` allows up to 3 separators between digits. |
| NW12-07 raw JSON blocks | FIXED | `transcripts.mjs:155-158` gives `[non-text block: <type>]`. |
| NW12-08 `synthetic` | FIXED (data) | `seed-demo.mjs:160`. |
| NW12-09 screenshot | FIXED | `docs/evidence/kiro-usage/h1-h5-h4-fired-15nov.png` exists. |
| NW12-10 untested tool names | NOT FIXED | Info. T-113 plans an H1 re-test. |
| NW12-11 H3 and H4 disabled | Info, no action | Both still `"enabled": false`. |
| NW12-12 | Info, no action | |
| NW12-13 seed comment | NOT FIXED | `seed-demo.mjs:27` still says "has no official source". Wording only. |
| NW12-14 `KEY_PREFIX` | NOT FIXED | `scripts/env-guard.mjs:21` is unchanged. Deliberate (journal L252). |
| NW12-15 zip bomb limit | NOT FIXED | `transcripts.mjs:126` `inflateRawSync(data)` has no `maxOutputLength`. |
| NW12-16 error code | NOT FIXED | `transcripts.mjs:73` is unchanged. Info. |
| NW12-17 `.env.example` AI names | NOT FIXED | Same as CA12-22. The names are kept because R6.2 requires them. |
| NW12-S1 | FIXED | See NW12-02. |
| NW12-S2 | PARTIAL | See NW12-01, 03, 04. |
| NW12-S3 H5 and compaction prompts | NOT VERIFIED | Hook files not read. |
| NW12-S4 | FIXED | See NW12-08. |
| NW12-S5 absolute path | NOT VERIFIED | A search of `docs/evidence/**` for `C:\Users`/`ADMIN` matched only review reports. `permissions-test-2026-11-13.md` did not match. |
| NW12-S6 skill verdict | FIXED | `.kiro/skills/safety-review/SKILL.md` ends with PASS or FAIL plus Reasons. L16-18 make a self-review FAIL. Items 13 and 14 added. |
| NW12-S7 case-sensitive tracked files | FIXED | `scripts/env-guard.mjs:76-80` lower-cases and covers `.envrc` and `*.env`. |
| NW12-SI1 `check` lacks secret scan, audit, locale parity, copy lint, trace | NOT FIXED | `scripts/check-stages.mjs:15-19` holds format, lint, typecheck, hygiene and unit. `.kiro/steering/tech.md` Gates still lists the full set for `npm run check`. The header comment says later specs add them. |
| NW12-SI2 H2 and H6 prompts | NOT VERIFIED | Not read. |
| NW12-SI3 hook schema | NOT VERIFIED | |

## Step 2. New findings

None is a Blocker. Reviewer total: 0 Blocker, 1 Major, 4 Minor, 2 Info (NEW-01 to NEW-07).

**NEW-01 | Major | the gates still have not run as a set.**
- `tasks.md` 3.3 and 8.4 (`tasks.md` L125 and the 8.4 note).
- `docs/evidence/check-ci-2026-11-15.md` records only `build`, `budgets`, `e2e` and `lhci` durations for 9a49aaa. The earlier stages, any test count and any PR run of `ci.yml` are absent. The F2 and F3 `check` passes were run before commits e962395 and 19fcae9, not at them.
- Repeats CA12-30 as an open evidence gap. All of it is owner statements the reviewer cannot check.

**NEW-02 | Minor | AI-key and spend-cap procedures contradict D100(b) and `security.md`.**
- `docs/RUNBOOK.md:11-18`: "Revoke the key... Netlify → Environment variables → replace the key".
- `.kiro/steering/security.md` says no AI key sits on any server and no server-side spend cap exists.
- This is CA12-22, listed again because the runbook is what the owner would follow in an incident.

**NEW-03 | Minor | `design.md` file tree is stale.**
- `.kiro/specs/foundation/design.md:24` lists scripts but omits `initial-js`, `size`, `lhci`, `git-output`, `transcripts` and `hooks/block-env-writes.mjs`. All exist in `scripts/`.
- Docs versus code mismatch. R19 and 9.5 note the omissions.

**NEW-04 | Minor | `tech.md` Gates versus `check-stages.mjs`.**
- `.kiro/steering/tech.md` Gates lists secret scan, dependency audit, locale parity, copy lint and traceability inside `npm run check`.
- `scripts/check-stages.mjs:15-19` has none of them. The journal does not record this.
- This is NW12-SI1, rated Minor because judges can read it as a claim that checks run.

**NEW-05 | Minor | steering text still says hooks re-run property tests on save.**
- `testing.md` step 4 says "Hooks re-run property tests on save", but H3 has `"enabled": false` (`.kiro/hooks/h3-core-tests-on-save.json:5`). H4 is also disabled.
- Raised as NW12-11 (Info). Docs unchanged, so raised to Minor.

**NEW-06 | Info | partly stale proof wording.**
- `docs/KIRO_USAGE.md` row 12 lists H1, H5 and H4 as "fired", with H4 later disabled. It also says "proof pending" in the Status column. `docs/TODO.md:206` (T-113) asks for a re-test after the F1 hardening, so the screenshot predates the current H1.

**NEW-07 | Info | wave 11 and wave 12 evidence files keep "PASS unit N" wording.**
- `docs/evidence/reviews/2026-11-15-foundation-wave-11-verdict.md:14`. The journal L261 explains these files are immutable. A reader of the verdict alone could still read the numbers as test counts.

## Not verifiable

- Whether `npm run check`, `npm run check:ci`, `npm run setup` or `ci.yml` passed. Owner statements only.
- Whether the model used for this review differs from the one that built `packages/core`. T-111 is open.
- Hook behaviour in Kiro (stdin format, exit-code handling, tool names).
- Files not read: `scripts/hooks/block-env-writes.test.ts`, `scripts/hygiene.mjs` in full, `scripts/check.mjs`, `scripts/setup.test.ts`, the H2, H5, H6 and compaction hooks, `.kiro/agents/*`, `.kiro/steering/*` other than by search, `packages/core/src` and its tests, `demo/cases/*.json`, `docs/ENGINEERING_COVERAGE.md` in full, `DECISIONS.md` D76-D91.
- A `wave-13-night-watch.md` file already existed. The reviewer saw only two lines of it in search output and did not rely on it.

## Counts

- The reviewer's own tally of the wave 12 table is rough (some rows share a status line). The judge recounts from the listed rows.
- New findings: 0 Blocker, 1 Major, 4 Minor, 2 Info.

## Reasons
- NEW-01 / CA12-30 (Major): the gates have not run as a set with commit-tied output, and there is no PR run of `ci.yml`.
- CA12-21 is only partly fixed: the two foundation spec files keep old text under a dated note.
- CA12-22 and NW12-17 are open (T-109): the runbook, RELIABILITY and the steering error table still describe a server-side AI key and spend cap.
- Core purity, the hash chain and the other architecture checks found no new defect on reading, but `packages/core` source was not read this wave.
- If unsure, FAIL, as the role requires.

FAIL
