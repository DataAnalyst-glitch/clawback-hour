# count-architect report: foundation wave 12 (records, traceability, dev setup, numbers)

Date: 2026-11-15. Branch: kiro/foundation. Reviewer: count-architect, one fresh context, relayed by the orchestrator (as in wave 11). The orchestrator wrote this file. Read-only. Nothing was run (no shell). `.env` not read. The reviewer cannot see its model name, so the model difference for `packages/core` is unconfirmed.

Orchestrator cross-checks (my own reading, not the reviewer's): `scripts/check.mjs` L33 prints `PASS|FAIL <id> <ms>` (confirms CA12-27); `README.md` L118 and L135 still say "server side only (planned)" and "the only place AI is called" (confirms CA12-21); `scripts/check-stages.mjs` L13 to L17 holds format, lint, typecheck, hygiene, unit in the `check` group.

## What I read

Full: `docs/evidence/reviews/wave-11-count-architect.md` (format only); `docs/facts.json`; `docs/TODO.md`; `docs/AFTER_HACKATHON.md`; `docs/evidence/rules/2026-11-15-official-rules.md`; `docs/evidence/foundation-checks-2026-11-14.md`; DECISIONS.md L225 to end (D92 to D102); `scripts/setup.mjs`, `seed-demo.mjs`, `setup.test.ts`, `seed-demo.test.ts`; `package.json`, `apps/web/package.json`, `.env.example`; foundation requirements.md R19 (L303 to L316).
Partly: DECISIONS.md (L1 to 75 in full, D76 to D91 only by heading matches); foundation tasks.md (search matches); requirements.md R4 to R6, R16, R18 (search); design.md L292 to 296 only; `scripts/check.mjs` exports and L18 to 35; README, kiro-journal, FRICTION_LOG (search); `coverage/index.html` summary.
Search only: AGENTS.md, `.kiro/steering/*.md`, `.kiro/agents/*.json`, `.kiro/specs/**` (except foundation), SECURITY.md, CONTRIBUTING.md, netlify.toml, ARCHITECTURE, RUNBOOK, RELIABILITY, ENGINEERING_COVERAGE, KIRO_WEEK1_PROMPTS.

## What I did not check

- design.md for R19 or R4/R6; R19 was compared to code and tests only.
- Whether `npm run setup`, `seed:demo`, `check` or `check:ci` actually run. Every pass claim is an owner statement or a file on disk.
- Whether the "Kiro setup prompt C1/C2" and "wave A" in the calendar exist anywhere.
- Whether `netlify/functions` has a `package.json` (the directory showed nothing; root `package.json` lists it as a workspace).
- T-id and F-id use in KIRO_USAGE.md, SUBMISSION_QA.md, RELIABILITY.md and specs other than foundation.
- D76 to D91 text in full; `.kiro/hooks`; any web page. External claims are judged only against the docs' own provenance.
- Wave 10 and wave 11 minors beyond the carried items.

## Findings

### 1. Records pass: ids

**CA12-01** | Info | `docs/DECISIONS.md` L3-15
Evidence: "D10 Name: Clawback Hour. D13 Pack Watcher Tier 3". D11 and D12 never appear. All other ids D1 to D102 appear once, in order. D100 sub-items (a) to (m) continuous. D101 uses (A) and (C) with Option B in prose; D102 uses (1) to (3). D97 to D99 headings lack the "Added <date>:" form.
Fix: add one line saying D11 and D12 were never issued. Do not renumber.

**CA12-02** | Minor | `docs/DECISIONS.md` D100; AGENTS.md L9, tech.md, security.md, ai-boundaries.md, `.env.example`; `docs/TODO.md`
Evidence: "D100b" in steering against "(b) Architecture amendment" in D100 and "D100 a, f" / "D100 b" in TODO.
Fix: choose one spelling and note it at the top of D100.

**CA12-03** | Info | `docs/facts.json`, `docs/FRICTION_LOG.md`
Evidence: F1 to F44 each once, in order. FRICTION_LOG uses S-nnn ids, no F ids. The F30 to F37 relabel is recorded only in kiro-journal.md (L251) and the F44 note.

**CA12-04** | Info | `docs/TODO.md`
Evidence: T-001 to T-109 each once. Suffix ids T-070a to T-070e, T-072a. T-010 sits after T-053. T-063 and T-066 say "(part of T-067)".

**CA12-05** | Minor | `docs/TODO.md` L93 (T-065)
Evidence: "record as the next free F-ids (F30 and F31 at 15 Nov 2026)". F30 and F31 are taken (FTC facts); next free is F45. F40 already covers a verified Regulation E 60-day fact for unauthorised transfers only. D99(d) still says "60-day rule from the statement date needs its own verified fact, T-065".
Fix: reword T-065 to "next free F-id" and say what F40 covers.

**CA12-06** | Minor | `docs/facts.json` (L2 `_policy`, F7, F14, F15, F19, F20, F37, F43)
Evidence: file is well-formed JSON by reading. (a) `_policy` defines only `verified-official` and `needs-official-url`, but F19, F20 and F43 use `news-report`. (b) F7 has a PIB URL in `source` but status `needs-official-url`; F4, F8, F12 have free text in `source`. (c) `usedIn` mostly plain tags, F43 annotated strings. (d) F15 (`verified-official`) and F37 (`needs-official-url`) record the same PSR figures from the same page, different status. (e) F10 and F39 both record 159. (f) F14 is `verified-official` with source takefive-stopfraud.org.uk; F10 and F39 use stopscamsuk.org.uk (industry bodies; pack-sources steering lists government, regulator, police or bank-of-record).
Fix: add `news-report` to `_policy`; one fact per claim or cross-reference F15/F37; decide whether industry-body pages count as official.

**CA12-07** | Info | `docs/facts.json` F24, `docs/DECISIONS.md` D100(m)
Evidence: F24 "default cloud model is gemini-3.5-flash-lite"; D100(m) picks `gemini-3.8-flash`. D100(m) is an owner decision citing F44, so no contradiction. Worth stating that F24 is the SDK default.

### 2. Traceability of D100(m), D101, D102 and the calendar

**CA12-08** | Minor | `docs/DECISIONS.md` D100(m)
Evidence: "models with a listed shutdown date inside the judging period (16 Dec 2026 to 29 Jan 2027) are avoided". The dates appear only in TODO T-093(c) (an open verification task). The rules file has no judging period. F29 dates trace (3.7-flash shuts 28 Jan 2027; 3.6-flash 19 Nov 2026).
Fix: add the judging dates to the rules file as "owner to re-read", or mark them in D100(m) as owner-supplied.

**CA12-09** | Minor | `docs/DECISIONS.md` D100(m)
Evidence: "gemini-4-argon is avoided because ... Blaze plan (F44), which conflicts with 'free of charge'". F27 says only that the Developer API is recommended for starting at no cost and not to quote quota figures. No fact says the project must stay free. F44 is `needs-official-url` and was read by the owner's chat assistant, not Kiro (D100(m) says so).
Fix: cite F27 and mark "free of charge" as an owner constraint.

**CA12-10** | Minor | `docs/DECISIONS.md` D100(m) vs `docs/TODO.md` T-093
Evidence: D100(m) "the code keeps a safe default with the same name"; T-093 "Model names are not hard-coded".
Fix: align; allow a fallback default, with Remote Config as the primary source.

**CA12-11** | Minor | `docs/DECISIONS.md` D100(g), `docs/TODO.md` T-093(e)
Evidence: the Firebase cut has "no Kiro or other third-party branding" with no fact or rules-file line behind it. T-093(e) lists the branding clause as unverified. The rules file says the video must be 3 minutes or less in English or with English subtitles; D100(g) narrows this to "English".
Fix: mark as owner assumption until T-093(e) is done.

**CA12-12** | Minor | `docs/DECISIONS.md` D100(g), `docs/TODO.md` T-093
Evidence: the rules file holds bonus names only. It lacks: Bonus Blog rule text and the "any third-party blog platform" correction (T-093(b)); the Social Blitz text; the 1 Dec Kiro credit deadline (T-093(a)); the 10,000 USD Firebase Grand prize (T-093(d)); the `THIRD_PARTY_NOTICES.md` requirement (looks like the project's own addition). T-093(b) says "read on the official page on 15 Nov 2026" yet the saved file lacks it.
Fix: add these as "owner to re-read" lines, or mark them unsaved.

**CA12-13** | Minor | `docs/DECISIONS.md` D100(j) vs rules file
Evidence: D100(j) the Devpost ticket "advised tagging the submitted commit"; rules file says it "confirmed ... that the submitted commit is tagged".
Fix: one wording.

**CA12-14** | Info | `docs/DECISIONS.md` D100(b), `docs/TODO.md` T-075
Evidence: D100(b) "AGENTS.md and tech.md still need this edit"; T-075 says they were edited on 15 Nov and AGENTS.md already says "(D100b)".
Fix: add a dated line to D100(b), not a rewrite.

**CA12-15** | Minor | `docs/DECISIONS.md` D99(d)
Evidence: "CFPB complaint if the bank does not resolve it". F16 and F40 do not mention a CFPB complaint step; only T-065 plans to find it.
Fix: mark "unverified, T-065".

**CA12-16** | Info | D101, `docs/AFTER_HACKATHON.md`
Evidence: signed mechanism traces to D89c, cards to D87, "owner approved 15 Nov 2026" is explicit. "About 6-8 hours" is an owner estimate. "Every alert cites ... (D48 cite-or-drop)" stretches D48 (about AI output). Option B agrees with AFTER_HACKATHON; its privacy bullets (three independent reports, 30-day expiry, salted hash) have no decision behind them but are marked future. AFTER_HACKATHON L3 says "FINAL LOCK (D86)" though the lock is D102; L5 is an empty bullet.
Fix: update the D86 reference; delete the empty bullet.

**CA12-17** | Minor | `docs/DECISIONS.md` D102 vs `docs/TODO.md` T-101, T-097, T-079
Evidence: D102 "No new features, decisions or documents until Tier 1 is live (24 Nov 2026)"; the same records pass adds docs: PRR checklist, RISK_REGISTER.md, PRD.md, gates.md (T-101), CHANGELOG.md (T-097), THIRD_PARTY_NOTICES.md (T-079). T-101 says "docs only, no features".
Fix: add a one-line exception in D102 for T-095 to T-108, or defer the new files.

**CA12-18** | Minor | `docs/DECISIONS.md` D102(2), the D102 dated note
Evidence: D102(2) says fast-check "already covers the same input space", an unsourced owner claim worded as a decision. The dated note about the chat assistant reading the official page matches the rules file ("Remote Config, Firestore, Authentication are encouraged examples only").
Fix: label as owner claim, untested.

**CA12-19** | Minor | `docs/TODO.md` "Locked calendar", T-067, T-027, T-086
Evidence: 21 Nov plans "aftercare spec (D98, D99)"; T-067 says the D98/D99 build "starts only after Tier 1 is live" and D102 freezes new work until 24 Nov. T-063 says Kiro refines spec first, then builds, so refinement may be allowed; this should be stated. T-027 says to "decide at the 24 Nov gate (T-086)", but T-086 is about Firebase only. Cut orders (Crew, Schedule, CLI v3, workflows) are marked owner approved with no D id. D100 says Firebase-only items first, D101 says "dropped first of all Tier 1.5", the calendar puts D101 in priority (5) next to D77, the widget and the Crew app: three "first" rules. "Wave A" and "Kiro setup C1/C2" are not defined in the files read. Clean traces: 16 Nov to T-104, T-019, T-108, T-085; 17 Nov to T-107; 20 Nov to T-105; 22 Nov to T-106; 24 Nov to T-086.
Fix: name one master cut order. Mark the 21 Nov D98/D99 item "spec refine only".

**CA12-20** | Info | `docs/TODO.md` T-038, `scripts/seed-demo.mjs`
Evidence: "5 Dec 3:30 am IST" equals 4 Dec 2:00 PM PT (22:00 UTC). D100(h) and T-083 give "3 Dec IST" as the project's own buffer. `BASE` 1_794_528_000_000 is 2026-11-13T00:00:00Z.

### 3. Stale server-side-AI wording against D100(b) (listed, not fixed)

**CA12-21** | Major (carried from wave 11 Info 5, raised) | multiple files
Evidence:
- `README.md` L118 `System_Ext(ai, "AI provider", "Optional, server side only (planned)")`; L135 `"Planned: the only place AI is called"`.
- `docs/ARCHITECTURE.md` L23 (same "server side only (planned)"), L44 (same "only place AI is called"), L103-105 `subgraph Netlify["Netlify Functions (planned)"]` with `Fn["Function: rate limit, 8 s timeout"] --> Schema["JSON schema check"]`.
- `.kiro/specs/foundation/requirements.md` L268 (R16.2): "the AI path (paste, `maskSensitive`, server function, schema check, user confirmation)".
- `.kiro/specs/foundation/design.md` L293-296: trust boundaries "Device, Netlify Functions, AI provider, Official channel"; "Flow B: pasted text to `maskSensitive` (planned) to function to schema check".
- `.kiro/specs/evidence-extractor/requirements.md` L6: "It runs in server functions only."
- `CONTRIBUTING.md` L11: "AI code lives only in `netlify/functions`."
- `docs/KIRO_WEEK1_PROMPTS.md` L18: "AI only in `netlify/functions`".
- `docs/ENGINEERING_COVERAGE.md` L15: "pure core, PWA, serverless AI boundary".
Why Major: AGENTS.md rule 3, tech.md, structure.md, security.md, ai-boundaries.md now say client adapter only. README and ARCHITECTURE are judge-facing. R16.2 is enforced by the `hygiene` stage for diagrams. T-075 says wording was "edited"; T-109 lists none of these files.
Fix (not applied): extend T-075 or T-109 to list every file; redraw Flow B as device to `apps/web/src/ai/` to the Firebase AI Logic provider; dated note in R16.2 and design.md.

**CA12-22** | Minor (T-109 tracks part) | multiple files
Evidence: `.env.example` L5-10 comment "No AI key sits on any server" but `AI_PROVIDER_API_KEY=`, `AI_DAILY_SPEND_CAP_USD=<number>`, `AI_KILL_SWITCH=<on-or-off>`, `AI_TIMEOUT_MS=<milliseconds>` follow (R6.2, requirements.md L114, requires these names). `docs/RUNBOOK.md` L10-18 "AI key leaked or failing ... Netlify → Environment variables → replace the key", "Spend cap reached". `docs/RELIABILITY.md` L17 "Spend cap hit / AI key fails ... Kill switch flips adapters". `.kiro/steering/reliability-error-handling.md` L26 "E-KILL-SWITCH | Spend cap hit or key failure". `.kiro/steering/tech.md` L27-28 "8 s timeout, rate limited" (fine for a client adapter). `.kiro/steering/security.md` L16 is correct.
Fix: decide per item under T-109.

**CA12-23** | Info | multiple files
Evidence: FRICTION_LOG S-008 and S-011 record the old rule as history. count-architect.json, structure.md L17-19, ai-boundaries.md L10, AGENTS.md L9 are correct. ai-boundaries.md `fileMatchPattern` still lists `netlify/functions/**` beside `apps/web/src/ai/**` (L3); acceptable. SECURITY.md L18 and CODEOWNERS list `netlify/functions` as a path in scope, not an AI claim.

### 4. Dev setup path against R19

| Req | Result | Evidence |
| --- | --- | --- |
| R19.1 step order | Met | `setupStages`: node-version, install (`npm ci`), seed (`npm run seed:demo`); test "steps run in order" |
| R19.1 browser only with `--e2e` | Met | `if (e2e) stages.push({id:'browser', ...})`; two tests |
| R19.1 `PASS\|FAIL <step> <ms>` | Met | reuses `runStages`; regex test |
| R19.1 final two lines | Met | `Run the app: npm run dev`, `Check the code: npm run check`, on success only; order test |
| R19.2 stop at first failure with next action | Met in tests | `Next: ...` per step; property test; real spawn paths not exercised |
| R19.2 twice gives same result | Met in tests | fake spawn |
| R19.3 never touches `.env`; no keys | Met | first line "Demo mode needs no keys."; tests check lines, commands and source |
| R19.4 core logs by `appendEvent` only | Met | one import; test forbids `sha256Hex`, `canonicalJson`; keys `name`, `fictional`, `config`, `log` |
| R19.5 deterministic; BOUND and GOLDEN_HOUR | Met in tests | fixed `BASE`, ids, offsets; no clock or random |
| R19.6 no real data; `DEMO-` | Met | helpline "0000", example.org; identifier-shape and brand tests |
| R19.7 `demo/cases/*.json` | Met | both exist; byte-equal test |
| tsx dev-only | Met | 4.23.15 exact in root devDependencies; test that no workspace lists it |
| P27 determinism | Met in tests | two runs, write-twice-compare |

**CA12-24** | Minor | `scripts/setup.mjs` `main()`
Evidence: npm version is read from `npm_config_user_agent`. Under `node scripts/setup.mjs` it is absent, `npm` is `null`, the node-version step fails. Tests accept `null` as failing. R19.1 names only `npm run setup`, so the spec is met.
Fix: fall back to `npm --version`, or word the message "run it with npm run setup".

**CA12-25** | Minor | `scripts/seed-demo.mjs`, `scripts/seed-demo.test.ts`, D93a, T-042
Evidence: R19.4 says `fictional: true`; D93a says `synthetic: true` plus a visible "SYNTHETIC DEMO" mark. T-042 open. Test pins `['config','fictional','log','name']`.
Fix: add `synthetic` with T-042 and update the key test.

**CA12-26** | Info | `.kiro/specs/foundation/tasks.md` 9.4 note
Evidence: R19.1 and R19.2 are proved only with a fake spawn. `npm run setup` is "optional because it runs `npm ci`". Real `npm ci`, browser step and Windows spawn path unverified.
Fix: one owner run of `npm run setup`, output pasted into the journal.

### 5. Numbers: test count and coverage

**CA12-27** | Minor | tasks.md L159, L167, L178, L253; kiro-journal L249; wave-11 night-watch L7; wave-11 count-architect L5; wave-11 verdict L14
Evidence: "PASS unit 12648 / 12254 / 10900" are stage durations in milliseconds, not test counts (`check.mjs` L33 prints `PASS|FAIL <id> <ms>`; R4.5). They differ because they are separate runs. No repo document states a test count (README, KIRO_USAGE, ENGINEERING_COVERAGE, facts.json, badge). The wave 12 task text says "unit 10900" as if a count; it is 10.9 s.
Fix: write "PASS unit <n> ms (duration)" in notes; take test counts only from the Vitest summary line. T-089 already asks for measured figures.

**CA12-28** | Info | wave-11 files, `coverage/index.html`
Evidence: 95.97% statements, 93.82% branches, 100% functions, 99.6% lines appear as owner-supplied and match the on-disk report (334/348, 243/259, 56/56, 253/254). `coverage/` is git-ignored (R2.4), so this is not repository evidence, and the report predates the 9.4 tests. No README, KIRO_USAGE or ENGINEERING_COVERAGE line claims a coverage percent.
Fix: re-record after the next full run and cite the report path.

**CA12-29** | Minor | `docs/evidence/foundation-checks-2026-11-14.md`, `.lighthouseci/`, tasks.md L127, L234, journal L248
Evidence: the 14 Nov file says "7 of 7 passed, including R13.8 offline reload and axe" and "Lighthouse CI ... All assertions passed" (performance 0.98, accessibility 1.00, 75,632 bytes), run by the human. `.lighthouseci/assertion-results.json` is `[]`; lhr files date from about 14 Nov. But tasks.md, the journal and the wave 11 verdict say check:ci, build, e2e, axe, Lighthouse "never run". The file has no commit id, so it cannot be tied to commit 5c1d0a4 or head.
Fix: add commit and date to the evidence file; in 3.3 and 8.4 say "e2e and lhci run by hand on 14 Nov; `check:ci` as a whole not run".

**CA12-30** | Major (carried from wave 11 Major 2) | tasks.md L125 (3.3), L222 (8.1), L235-236 (8.4); T-072 item (2)
Evidence: 3.3 and 8.1 unticked; no PR has run `ci.yml`; 8.4 needs `npm run check` and `npm run check:ci` output. The wave 11 Major 1 (R19 unmet) is resolved by code, tests and owner seed runs, but the note at tasks.md L234 still says "task 9.4 skipped so R19 is unmet".
Fix: run `npm run check:ci`, paste stage lines into 8.4; mark the 9.4 mention in 8.3 as superseded.

**CA12-31** | Minor | tasks.md 5.3, 5.5, 6.3, 9.4, 8.3, 8.4
Evidence: 5.3 backed only through the owner's relay of a `unit` stage line. 5.5 weakly backed (no per-test output). 9.4 backed for R19.4 to R19.7, weak for R19.1 and R19.2. 5.5's text says it folds through `decide` "(from 6.3)" and the task graph puts 6.3 before 5.5, but 6.3 is open while 5.5 is ticked. 8.3 and 8.4 are open (correct).
Fix: tick 6.3 with a note, or explain in 5.5 why it is ticked while 6.3 is open.

### 6. Open reasons for 3.3 and 6.2

**CA12-32** | Info | tasks.md L127 (3.3)
Evidence: the reason holds (no Verify line; owner-run `check` does not run build, budgets, e2e, lhci). Correction: e2e and lhci ran by hand on 14 Nov (CA12-29) and `apps/web/dist` exists; neither is `check:ci`. The runner test that `check:ci` runs `check` first was not seen.
Fix: keep open until `check:ci` runs once, then tick with stage lines.

**CA12-33** | Info | tasks.md L178 (6.2)
Evidence: the reason holds (Verify says "Show the red run"; `decide` and `applyAction` existed before the tests; a red run cannot be observed now). No owner decision is recorded on accepting this and rewriting the Verify line.
Fix: the owner records one of the two choices; Kiro does not rewrite the Verify line.

## Wave 11 findings carried

- Wave 11 Major 1 (R19 unmet): resolved in code and tests; see section 4.
- Wave 11 Major 2 (gates never run): carried as CA12-30; partial 14 Nov evidence in CA12-29.
- Wave 11 Info 5 (stale D100 wording): carried and raised to Major as CA12-21.
- Wave 11 Minor 3 (README present tense): README L15-16 now "you may want to tell the bank" with F5; L36 "Planned: a sealed case record". Fixed by reading; "Pure TypeScript core shared by all channels" not rechecked.
- Wave 11 Minor 4 (stale ticks): partly resolved.
- Wave 10 minors #6, #7, #10 and TITLE_EXEMPT: records say fixed or decided; code not rechecked.

## Counts

| Blocker | Major | Minor | Info |
| --- | --- | --- | --- |
| 0 | 2 (CA12-21, CA12-30) | 19 | 12 |

Minor ids: 02, 05, 06, 08, 09, 10, 11, 12, 13, 15, 17, 18, 19, 22, 24, 25, 27, 29, 31. Info ids: 01, 03, 04, 07, 14, 16, 20, 23, 26, 28, 32, 33. Slip: the reviewer first wrote 17 Minor, then 18, then 19; I recounted from the ids above and use 19 (33 findings in all).

## Reasons

- CA12-21: README, ARCHITECTURE, R16.2, design.md, the evidence-extractor spec and CONTRIBUTING.md still say AI runs only in Netlify functions, contradicting D100(b) and AGENTS.md rule 3. T-075 and T-109 do not list these files.
- CA12-30: `check:ci`, the CI workflow run (8.1) and final verification (8.4) have not run as a set.
- No Blocker. Core purity, hash chain and the R19 code and tests look right on reading.
- 12648, 12254 and 10900 are `unit` stage milliseconds; no document states a test count.

FAIL
