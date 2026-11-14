# Clawback Hour to-do list

Every item has an ID. Say "T-0xx done" to close one. This file and docs/REPO_CLEANUP.md are scaffolding: they are archived and removed from main before the repo goes public (T-068). Scope is locked at D100; new ideas go to `AFTER_HACKATHON.md`.
Status: Open, Doing, Done. Last updated 15 Nov 2026.

## Week 1 (14-20 Nov): foundation and Kiro setup
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-001 | Foundation spec: run waves 6-12, then PR to main | foundation spec | Doing (waves 1-2 done, 3-5 running) |
| T-002 | Check typescript-eslint supports TypeScript 7.0.2 before the lint task; else pin the newest supported TypeScript | wave 1-2 review | Open |
| T-003 | Verify the `.env.example` write once when the foundation creates it | permissions | Open |
| T-004 | Hooks H1-H6 | KIRO_WEEK1_PROMPTS 4 | Open |
| T-005 | Agent team with two-key rule (architect, implementer, test-author, safety-reviewer, critic-judge, pack-researcher) | D90a | Open |
| T-006 | Remake the imported agents and the Power inside Kiro | prompt 5b | Open |
| T-007 | STRIDE threat model, including the device-lock/app-PIN question | prompt 6b | Open |
| T-008 | Refine and run specs one at a time: golden-hour-ritual, evidence-extractor, country-packs, recovery-shield, safe-word, aftercare, i18n-toggle | prompt 6 | Open |
| T-009 | Decide runtime AI provider, API key and monthly cap (not Kiro credits) | scope notes | Open |
| T-040 | Apply D92: Kiro adds the three rules (AI never does money/date maths, unknown is not zero, resume per AI stage) to ai-boundaries.md and reliability-error-handling.md, and as requirements plus property tests in evidence-extractor and recovery-shield specs | D92 | Open |
| T-041 | Save redacted Kiro session transcripts (about 8 key sessions) in docs/evidence/transcripts/ with an index in KIRO_USAGE.md; start now with steering review, permissions, foundation spec | D93b | Open |
| T-042 | SYNTHETIC DEMO mark on all demo screens/data/video frames plus a test that fails without it (Kiro adds in the demo/judge-mode work) | D93a | Open |
| T-043 | Surface parity test: the same fixtures through app, share-to-check, before-you-pay, Stitch View, MCP and demo give the same verdict class; one verdict function in core | D94a | Open |
| T-044 | README "Known limitations" section written from the D94(b) list, each limit linked to its decision or test; tick it in SUBMISSION_QA | D94b | Open |
| T-045 | README "Five engineering rules" table (AI is not final authority; evidence first; least privilege; fail secure; human approval), each row linked to the decision, steering file or test that enforces it (D48/D92a, D90g, D90a + permissions, D92b, AGENTS rule 1/D94) | Nov 13 review | Open |
| T-046 | Output guard `guardOutput` in core (8 checks, fail closed) as requirements and property tests in evidence-extractor, aftercare and recovery-shield specs; add rules 9-11 to ai-boundaries.md | D95a, D95d | Open |
| T-047 | Guard drills: 60+ hostile cases in the classes of D95b, CI gates, weekly dated log in docs/evidence/guard-drills/, feed AI_EVAL_REPORT | D95b, D95c | Open |
| T-048 | Storage durability: persist() request, backup nudge, missing/corrupt storage message with import path, iOS clearing note; tests with cleared and corrupted storage | D96a | Open |
| T-049 | Browser matrix: feature-detect Trusted Types in apps/web/src/trusted-types.ts (check right after foundation wave 7), Playwright WebKit and Firefox smoke tests in check:ci, README support matrix | D96b | Open |
| T-050 | Telugu font subset WOFF2, loaded for te only, precached, font budget in size gate, one real low-end phone check with screenshot | D96c | Open |
| T-051 | Data-protection: PRIVACY.md mapping to DPDP/GDPR principles, plain-language notice before first AI use with manual-mode skip, provider no-retention setting recorded, privacy contact in README | D96d | Open |
| T-052 | Pack freshness: last-verified date shown, banner when older than 90 days, CI check for verified date and official URL on Tier 1 facts | D96e | Open |
| T-053 | Optional expert read-through of India steps and Telugu text, recorded in docs/evidence/expert-review.md | D96f | Open |
| T-010 | Daily: read credits panel, send the number; Claude logs it in the journal | credits-budget | Doing |

## Week 2 (21-27 Nov): Tier 1 content and live
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-011 | Facts F4, F7, F8, F12 need official URLs | facts.json | Open |
| T-012 | Add generic "fake crypto-exchange refund" pattern to shield examples and Tactic Highlighter fixtures (no brand names) | Nov 8 to-do | Open |
| T-013 | Check scam-type branching (D7) covers fake job interviews that ask to install an app or run code | Nov 8 to-do | Open |
| T-014 | Traceability script `npm run trace` and docs/TRACEABILITY.md | D90b | Open |
| T-015 | Weekly spec health checks (`/spec analyze_requirements`), saved under docs/evidence/spec-health/ | D90c | Open |
| T-016 | Dev-time MCP: Playwright MCP, Chrome DevTools MCP, GitHub MCP | D90d | Open |
| T-017 | Async agent backlog on Kiro Web; Kiro Android app signs in on this account (tested 13 Nov); use only for small safe tasks; CI and review stay the gate | D90e | Open |
| T-018 | Category decision: stranger test decides Frankenstein or Costume Contest | D44 | Open |
| T-019 | Tier 1 live on Netlify by 24 Nov | plan | Open |
| T-020 | i18n-toggle: Telugu error messages need native review | foundation spec | Open |

## Week 3 (28 Nov - 1 Dec): hardening and Tier 1.5
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-021 | Mutation testing (Stryker) on packages/core | D91b | Open |
| T-022 | Supply-chain gates: gitleaks, licence check, npm audit, OpenSSF Scorecard | D91b | Open |
| T-023 | AI eval report docs/AI_EVAL_REPORT.md | D91b | Open |
| T-024 | Game-day drill (AI down, offline, bad pack) with blameless write-up | D91b | Open |
| T-025 | OpenAPI docs for the Netlify Functions (after code exists) | Nov 13 to-do | Open |
| T-026 | Storybook component catalogue (only if Tier 1 is done) | Nov 13 to-do | Open |
| T-027 | D84 Crew Pack Watcher (Best Kiro Crew App bonus, stays in plan): paste official bonus rules from the Devpost rules page first; Windows needs WSL (one-time setup) | D84, D97g | Open |
| T-028 | npm account for D85 | D85 | Open |
| T-029 | Tier 1.5 in cut order; feature freeze 1 Dec | plan | Open |

## Week 4 (1-3 Dec): submit
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-030 | Make repo public, MIT licence visible, branch protection (require Code Owners review), private vulnerability reporting | D83, D91 | Open |
| T-031 | Verify the sample "recovery" numbers before the video | video plan | Open |
| T-032 | Delete stale feature branches on GitHub | cleanup | Open |
| T-033 | Regenerate README and KIRO_USAGE.md from evidence; KIRO_METRICS.md | D90f, D90g | Open |
| T-034 | SUBMISSION_QA checklist | docs | Open |
| T-035 | Demo video (voiceover, order why-Kiro-how-innovation, AI-team shot from real runs saved in docs/evidence/video/) | video plan | Open |
| T-036 | Blog post and social posts with #KiroweenHackathon26 | bonus prizes | Open |
| T-037 | Optional: LinkedIn profile and website for Best Startup bonus | prizes | Open |
| T-038 | Submit on 3 Dec IST (deadline 5 Dec 3:30 am IST) | plan | Open |

## Spare time
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-039 | Oyez side entry, only in spare time | plan | Open |

## Added 14 Nov (tooling and process, D97)
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-054 | Workflow recipes in .kiro/workflows/ (feature-pipeline style: implementer, test-author, two independent reviewers) used from wave 7 on | D97b | Open |
| T-055 | Pre/Post Compaction hook that saves a copy of the conversation (feeds T-041 transcripts) | D97c | Open |
| T-056 | Run Analyze Requirements on the 19 foundation requirements, log findings | D97d | Open |
| T-057 | Record real runs as they happen (agent team, workflows, reviews) into docs/evidence/video/; no staged re-enactments | D97e | Open |
| T-058 | Safety-review rules packaged as a skill/Power (ties to D85) | D97f | Open |
| T-059 | Overnight helpers night-janitor and ghost-scribe: reports only in docs/evidence/overnight/ | D97a | Open |
| T-060 | The Coven costume sheet (docs/COVEN.md + SVGs) used in README, Devpost and the AI-team video shot; add journal line that SVGs were drafted outside Kiro | D97h | Drafted, journal line open |
| T-061 | judge-demo scorecard prints pass as "treat" and fail as "trick" (text only; checks themselves unchanged); Kiro does it | D97h | Open |
| T-062 | Video cold-open title card (5 s, dark): "The first hour is the golden hour", then calm screens | D97h | Open |
| T-063 | (part of T-067) D98: extend aftercare and Your Situation specs with the Money Restoration track (Kiro refines spec first, then builds; Tier 1.5) | D98 | Open |
| T-064 | D98: verify MRM/GRM portal URLs, the Rs 50,000 rule and the 90-day lien rule from PIB/MHA/I4C pages and record them in docs/facts.json (Ram or Claude pastes official pages; unverified lines are not shown) | D98b | Open |
| T-065 | D99: find the official CFPB/FTC page for the 60-day notice window and the CFPB complaint step; record as the next free F-ids (F30 and F31 at 15 Nov 2026) | D99d | Open |
| T-066 | (part of T-067) D99: pack `followUp` milestones for in/gb/us as data via the pack-builder Power (Kiro), only from facts marked verified-official; spec update with D98 (T-063) | D99a | Open |
| T-067 | Build D98 (Money Restoration) and D99 (follow-up tracker) together: one spec `follow-up-tracker`, one PR; covers T-063 and T-066; starts only after Tier 1 is live; verified-official facts only | D98, D99 | Open |
| T-068 | Pre-submission repo clean-up per docs/REPO_CLEANUP.md: archive branch, remove scaffolding, wording scrub (names, emails, paths), final checks, then make public | REPO_CLEANUP | Open |
| T-069 | Pre-flight check by Claude at the start of every session (see docs/REPO_CLEANUP.md); Ram can say "pre-flight" any time to trigger it | REPO_CLEANUP | Doing |

| T-070 | Deferred re-review items: (1) name redaction in transcripts; (2) document depth cap 128 in requirements/design (R7.5, P3) plus a boundary test at 128/129; (3) ESLint no-console check for main.tsx; (4) test title format `<spec-slug> R<x.y>` in transcripts.test.ts; (5) register-worker null-policy handling and a register-worker test for E-SW-REGISTER (see T-049); (6) over-redaction of password-line and pkg@latest | waves 1-6 re-review | Open |
| T-070a | (under T-070, from wave-7 review 2026-11-14) parseLog totality for in-process objects (Proxy, getters, sparse arrays): no throw, bounded work (read-event.ts, parse-log.ts) | foundation | Open |
| T-070b | (under T-070) Config changes may strand saved logs with E-TRANSITION-DENIED (unverified): add a test and decide how the user is told | foundation | Open |
| T-070c | (under T-070) Privacy of free-string FACT_CONFIRMED.value: confirm masking upstream (maskSensitive) before it reaches core (unverified) | foundation | Open |
| T-070d | (under T-070) Unkeyed chain cannot detect tail truncation or a full recompute: the seal must cover headHash and `at` order | foundation | Open |
| T-070e | (under T-070) design.md L205-211 and error table: update applyAction order (validate, verifyChain, duplicate check, reduce, decide, append); E-EVENT-INVALID also raised by verifyChain for repeated ids; E-CHAIN-BROKEN also for non-array input | foundation | Done |
| T-071 | Wave 8 review leftovers (docs/evidence/reviews/wave-8-review-2026-11-14.md): (1) loosen the hard-coded check-stage list in scripts/check-ci.test.ts "check keeps its stages" test; (2) `decide` has no property test yet (6.2, wave 7 task still unchecked); (3) confirm R10.x wording against requirements.md; (4) confirm scripts/check.test.ts covers the R4.5 line format and exit code; (5) R4.2 unverified (typecheck in workspaces, hygiene, no network); (6) decide.test.ts is characterisation of existing code, not red-first; (7) save the night-watch and count-architect reports as files | foundation | Open |
| T-072 | Wave 9 review leftovers (docs/evidence/reviews/wave-9-review-2026-11-14.md): (1) write task 6.2 tests (P14 to P19, `case-machine.prop.test.ts` and `case-machine.model.prop.test.ts`), then close 5.5; (2) confirm action SHAs vs version comments and that the first PR run of ci.yml passes (task 8.1); (3) tasks.md boxes for 5.3 and 6.3 look stale (code exists), tick after a real run; (4) `codeql.yml` uses unpinned tags, pin to SHAs (R5.2 covers ci.yml only); (5) README line 16-17 says the bank "must" be told within 3 working days, reword per legal-safety rule 2 unless quoting RBI; (6) confirm `fc.pre` in apply-action.prop.test.ts R10.2 does not discard too many cases; (7) read test/log-fixtures.ts and test/fc.ts for night-watch (unverified in wave 9) | foundation | Open |
| T-072a | Wave 10 leftovers (docs/evidence/reviews/wave-10-review-2026-11-14.md): (1) task 9.4 SKIPPED: `seed-demo.mjs` cannot run under plain `node` against TypeScript core (extensionless imports, no `tsx`, no build); owner decides: add an exact-pinned TS runner, or give core a build, or run the seed through Vitest; then write the P27 tests first and add `demo/cases/*.json`; (2) `TITLE_EXEMPT` holds `scripts/transcripts.test.ts`: owner confirms, or retitle with a real ID (T-070 item 4); (3) 6.4: 90% coverage threshold simulation not done (human step); (4) human runs the 6.2, 6.4, 9.1, 9.5 tests and `npm run format` (long lines likely in `case-machine.prop.test.ts`); (5) look once at the rendered `docs/ARCHITECTURE.md` on GitHub (Mermaid C4 is not parsed by any tool); (6) `fc.pre` discard rates in the 6.2 tests unmeasured; (7) 8.2: `docs/ENGINEERING_COVERAGE.md` not updated, nothing proven by a run | foundation | Open |

## Added 15 Nov (Firebase hybrid AI and #BuildHybridAI bonus entry, D100)
Kiroween stays the main goal. Tasks marked OWNER TASK are done by the project owner, not by Kiro. T-073 to T-077 and T-078 stay in force even if the 24 Nov gate drops Firebase (D100 i). T-009 stays open until the quota and spend settings are recorded under T-073.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-073 | Firebase project setup, AI Logic and App Check, all through Kiro (spec, tasks, code). App Check debug token for development only, never committed or shipped. Set up the Firebase MCP server and agent skills in Kiro if supported; record the result either way in docs/KIRO_USAGE.md and docs/kiro-journal.md. Record quota and spend settings | D100 a, f | Open |
| T-074 | AI adapter module (apps/web/src/ai/): on-device first for triage, Tactic Highlighter, Reply Decoder; cloud on masked text for Incident Narrator and the optional narrative sentence; inference-source badge on every AI output. Target: Tier 1 plus hybrid AI working by 28 Nov | D100 c, l, h | Open |
| T-075 | Update AGENTS.md hard rule 3 and .kiro/steering/tech.md for the client-side adapter; check ai-boundaries.md, security.md and the D96d notice wording in the same pass | D100 b | Open |
| T-076 | Deterministic on-device PII masking (patterns and validators, no AI) with property tests: no identifier reaches a cloud request or a share artifact | D100 k, D57 | Open |
| T-077 | Cloud-fallback test (no Nano means cloud, must always work), plus offline and rate-limit fallback tests (fixtures and the offline 1930 path); add rows to docs/RELIABILITY.md | D100 d | Open |
| T-078 | AI evaluation report, on-device vs cloud, measured numbers only (accuracy, latency p50 and p95, offline success, bytes sent per case, on-device share, leak recall per identifier type); unmeasured cells say "not measured"; extends T-023 | D100 e | Open |
| T-079 | THIRD_PARTY_NOTICES.md | D100 g | Open |
| T-080 | Pull T-068 repo clean-up and the public release (T-030) forward to 29 Nov; T-068 and T-030 keep their ids and wording | D100 g, h | Open |
| T-081 | Firebase Devpost page: English description, how Firebase AI Logic is used, "built during the period" summary, disclosure of pre-existing work (project started 7 Nov, Firebase period began 11 Nov) | D100 g | Open |
| T-082 | Firebase video cut: 3 minutes maximum, English, no Kiro or other third-party branding, same real footage as the Kiroween cut | D100 g | Open |
| T-083 | Tag firebase-submission on 30 Nov and kiroween-submission on the Kiroween submission day (3 Dec IST), on the submitted commits | D100 g, j | Open |
| T-084 | OWNER TASK: ask the Firebase organisers whether a PWA or TWA counts as the Android platform; save the answer as a file. Until answered, platform is Web (Chrome) | D100 j | Open |
| T-085 | OWNER TASK: check Gemini Nano readiness on the owner's own PC: Chrome 139 or newer, the Prompt API flag, free disk space; report what happens | D100 a | Open |
| T-086 | OWNER TASK: 24 Nov Go/No-Go gate review. Go only if Tier 1 is live, kan/foundation is merged to main, and the web hybrid path works; otherwise drop Firebase and submit only to Kiroween | D100 i | Open |

## Added 15 Nov (proof and verification for D92, D100 and D57; no new product features, D99 scope lock respected)
These tasks prove what is already built or locked. Only measured numbers may appear anywhere. Tasks marked OWNER TASK are done by the project owner, not by Kiro.
| ID | Item and acceptance criterion | Source | Status |
| --- | --- | --- | --- |
| T-087 | OWNER TASK: Gemini Nano live proof. Record a real on-device inference with the inference-source badge reading on-device, and a real offline run with the network off. Done when both clips and a short note (browser version, date) are saved under docs/evidence/ and used in the video | D100 a, e | Open |
| T-088 | Evaluation set of 100 to 200 labelled synthetic cases (identifier types and scam message types for India, the UK and the US) and a measured report under docs/evidence/eval/: accuracy, latency p50 and p95, leak recall per identifier type, bytes sent to the cloud per case, share served on-device. Done when every number in the report comes from a run, unmeasured cells say "not measured", and T-078 and T-023 link to it | D100 e, D57 | Open |
| T-089 | README "Proof" section (test counts, coverage, evaluation numbers, guard-drill results, all measured and linked to files or CI runs) and README "Inspired by real cases" section linking the sources of F19 and F20 as illustrative news reports (no victim names or villages; demo data is synthetic only). Done when no figure is hand-typed and both sections are in the SUBMISSION_QA check | D65, D80, D100 | Open |
| T-090 | Guard drills and harness. (a) AI-off drill: with AI fully disabled every step, phone number and link still shows. (b) Hybrid chaos drills: offline, Nano still downloading, Nano missing, App Check failure, quota exhausted; each ends in a working cloud, fixture or offline path with the correct badge. (c) Output claim-verifier: every phone number, URL, amount and date in an AI output exists in the verified packs or the user's own input, otherwise the output is blocked. (d) Prompt-injection drill: a scam message that instructs the AI cannot change the output rules. (e) Kiro hooks run the guard tests on file save (hook logic in scripts/hooks, D62). (f) Results saved under docs/evidence/. Done when each drill has a test and a dated result file; builds on T-046, T-047, T-077 | D92, D95, D100 d | Open |
| T-091 | Competitor benchmark (learning only, no copying, no new scope): crystal-ball reads the public repos and Devpost pages of Seance, COBOL Phoenix, Poltergeist Switch, GhostBridge, UMBRAL, Second Look and Roundabout and writes benchmark notes under docs/evidence/research/. Done when every claim in the notes has a source URL and a read date | D90a, D97a | Open |
| T-092 | OWNER TASK: after Tier 1 is live, decide the Kiroween category (Frankenstein or Costume Contest) with an honest theme-fit story, using T-091 notes and the T-018 stranger test. Done when the choice and its reason are written in docs/DECISIONS.md or the journal; T-018 keeps its id | T-018, D44 | Open |
| T-093 | Rules verification on the official pages, each result saved as a dated note: (a) the Kiroween Kiro credit request deadline (listed as 1 Dec 2026); (b) the 2026 Blog bonus rules (dev.to/kirodotdev, tag #kiro, link on the Devpost form, text materially different from the Devpost description), then ghost-scribe drafts the post; (c) Kiroween judging runs 16 Dec to 29 Jan, so the tagged commit stays untouched; (d) the Firebase Grand prize amount (the Devpost page says 10,000 USD; one third-party site said 30,000 USD, probably the total); (e) the Firebase branding clause. Model names are not hard-coded: use Remote Config and verify the current Gemini model id at build time (facts F28 and F29 apply). Done when each of (a) to (e) says confirmed or unverified with a source URL; OWNER TASK for the Devpost form steps | D100 g, j, D97, D80g | Open |
| T-094 | UK and US official-source research: crystal-ball writes docs/evidence/research/DATE-uk.md (police fraud reporting, 159, bank reimbursement rules) and docs/evidence/research/DATE-us.md (FTC ReportFraud, FBI IC3, CFPB unauthorised-transfer rules, wire recall). Every contact, step and deadline carries source.url and source.asOf; unverified items are listed, not guessed. Verified items then go into docs/facts.json with new F-ids and later into the packs. Done when both notes exist and the facts are added; feeds T-065 and T-066 | D9, D99, D35 | Open |

## Owner guidance rule
Every step given to the owner must state four things:
1. The exact place (Kiro chat or Terminal) and the exact command or prompt to paste.
2. Why it is needed, in plain words, with a real-life example (for example: "this checks the lock on the door before you leave the house").
3. What the result should look like when it works.
4. What to send back (a copy of the output, a screenshot, or a one-line answer).
