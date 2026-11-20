# Clawback Hour to-do list

Every item has an ID. Say "T-0xx done" to close one. This file and docs/REPO_CLEANUP.md are scaffolding: they are archived and removed from main before the repo goes public (T-068). Scope is locked at D102 (D101 was the one reopening, 15 Nov 2026); new ideas go to `AFTER_HACKATHON.md`.
Status: Open, Doing, Done. Last updated 16 Nov 2026 (master plan records; earlier passes F2 to F4 on 15 Nov).

## Week 1 (14-20 Nov): foundation and Kiro setup
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-001 | Foundation spec: run waves 6-12, then PR to main | foundation spec | Doing (waves 1-2 done, 3-5 running) |
| T-002 | Check typescript-eslint supports TypeScript 7.0.2 before the lint task; else pin the newest supported TypeScript | wave 1-2 review | Open |
| T-003 | Verify the `.env.example` write once when the foundation creates it | permissions | Open |
| T-004 | Hooks H1-H6. Note (15 Nov 2026, owner schedule): 16 Nov morning, "Kiro setup prompt C1"; each hook needs proof that it fired (a screenshot or a journal line). Note: configured 15 Nov 2026 (C1); proof pending (owner). Note (15 Nov 2026): H1 fired (blocked a .env.test write) and H5 fired (session-start line added), both observed in chat; one screenshot saved at docs/evidence/kiro-usage/h1-h5-h4-fired-15nov.png, other screenshots pending (owner). H4 fired but vitest failed to load in the IDE hook environment (owner's terminal run passed); H3 runs the same runner and was never proven. H3 and H4 disabled; `npm run check` stays an owner or CLI step. H2 and H6 not yet seen | KIRO_WEEK1_PROMPTS 4 | Open |
| T-005 | Agent team with two-key rule (architect, implementer, test-author, safety-reviewer, self-review agent (not built; grim-judge covers this), pack-researcher) | D90a | Open |
| T-006 | Remake the imported agents and the Power inside Kiro | prompt 5b | Open |
| T-007 | STRIDE threat model, including the device-lock/app-PIN question. Note (15 Nov 2026): this is the STRIDE table inside docs/SECURITY.md (D82d) named in the production-readiness documents item T-101; one item, not two. `docs/SECURITY.md` has no STRIDE table yet | prompt 6b | Open |
| T-008 | Refine and run specs one at a time: golden-hour-ritual, evidence-extractor, country-packs, recovery-shield, safe-word, aftercare, i18n-toggle. Note (16 Nov 2026, country-packs task 7.3): independent review done as read at fc401b5; night-watch, count-architect and the safety-review skill all ended FAIL and grim-judge's verdict is FAIL, with 7 items to fix before the pull request (see `docs/evidence/reviews/country-packs-verdict-2026-11-16.md`). country-packs stays "implemented, awaiting fixes and a green CI run"; no PR yet. Update (16 Nov 2026, content fixes): verdict items 1, 2, 3, 5 and 6 (code and tests) and the content part of item 4 (fact cards F-01 to F-05, scope phrase F-08) are written, not run; item 7 (status "draft", D106) is NOT applied and waits for the owner decision T-146; re-review is T-145. Update (16 Nov 2026): T-146 was decided (GB draft, IN ready) and the re-review of commit 1741062 ended PASS WITH CONDITIONS as read; three test-only conditions are T-148; no pull request and no CI run yet. Update (16 Nov 2026, golden-hour-ritual, branch kiro/ritual-spec): golden-hour-ritual written, built Tier 1 (9 of 23 Tier 1 tasks: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.5, 2.6, 4.1), reviewed as read (night-watch, count-architect, safety-review skill and grim-judge all FAIL, see `docs/evidence/reviews/golden-hour-ritual-verdict-2026-11-16.md`), not yet run; fix wave 7.1 to 7.6 and owner decisions D-1 to D-7 are open; R5 OPEN, voice deferred; the spec was built on 16 Nov, ahead of its 18 Nov calendar day (owner ordered it) | prompt 6 | Open |
| T-009 | Decide runtime AI provider, API key and monthly cap (not Kiro credits) | scope notes | Open |
| T-040 | Apply D92: Kiro adds the three rules (AI never does money/date maths, unknown is not zero, resume per AI stage) to ai-boundaries.md and reliability-error-handling.md, and as requirements plus property tests in evidence-extractor and recovery-shield specs | D92 | Open |
| T-041 | Save redacted Kiro session transcripts (about 8 key sessions) in docs/evidence/transcripts/ with an index in KIRO_USAGE.md; start now with steering review, permissions, foundation spec | D93b | Open |
| T-042 | SYNTHETIC DEMO mark on all demo screens/data/video frames plus a test that fails without it (Kiro adds in the demo/judge-mode work). Note (F3, 15 Nov 2026, wave 12 CA12-25): fixed in 19fcae9 for the data part only; `scripts/seed-demo.mjs` writes `synthetic: true` and the test pins the key list. The visible mark and the test that fails without it stay open | D93a | Open |
| T-043 | Surface parity test: the same fixtures through app, share-to-check, before-you-pay, Stitch View, MCP and demo give the same verdict class; one verdict function in core | D94a | Open |
| T-044 | README "Known limitations" section written from the D94(b) list, each limit linked to its decision or test; tick it in SUBMISSION_QA. Note (15 Nov 2026): also a "non-goals" part linking D102 (see T-098) | D94b | Open |
| T-045 | README "Five engineering rules" table (AI is not final authority; evidence first; least privilege; fail secure; human approval), each row linked to the decision, steering file or test that enforces it (D48/D92a, D90g, D90a + permissions, D92b, AGENTS rule 1/D94) | Nov 13 review | Open |
| T-046 | Output guard `guardOutput` in core (8 checks, fail closed) as requirements and property tests in evidence-extractor, aftercare and recovery-shield specs; add rules 9-11 to ai-boundaries.md | D95a, D95d | Open |
| T-047 | Guard drills: 60+ hostile cases in the classes of D95b, CI gates, weekly dated log in docs/evidence/guard-drills/, feed AI_EVAL_REPORT | D95b, D95c | Open |
| T-048 | Storage durability: persist() request, backup nudge, missing/corrupt storage message with import path, iOS clearing note; tests with cleared and corrupted storage | D96a | Open |
| T-049 | Browser matrix: feature-detect Trusted Types in apps/web/src/trusted-types.ts (check right after foundation wave 7), Playwright WebKit and Firefox smoke tests in check:ci, README support matrix | D96b | Open |
| T-050 | Telugu font subset WOFF2, loaded for te only, precached, font budget in size gate, one real low-end phone check with screenshot | D96c | Open |
| T-051 | Data-protection: PRIVACY.md mapping to DPDP/GDPR principles, plain-language notice before first AI use with manual-mode skip, provider no-retention setting recorded, privacy contact in README | D96d | Open |
| T-052 | Pack freshness: last-verified date shown, banner when older than 90 days, CI check for verified date and official URL on Tier 1 facts | D96e | Open |
| T-053 | Optional expert read-through of India steps and Telugu text, recorded in docs/evidence/expert-review.md | D96f | Open |
| T-010 | Daily: read credits panel, send the number; Claude logs it in the journal. Note (15 Nov 2026): also record "Est. Credits Used" at the end of every spec (D90f) | credits-budget | Doing |

## Week 2 (21-27 Nov): Tier 1 content and live
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-011 | Facts F4, F7, F8, F12 need official URLs | facts.json | Open |
| T-012 | Add generic "fake crypto-exchange refund" pattern to shield examples and Tactic Highlighter fixtures (no brand names) | Nov 8 to-do | Open |
| T-013 | Check scam-type branching (D7) covers fake job interviews that ask to install an app or run code | Nov 8 to-do | Open |
| T-014 | Traceability script `npm run trace` and docs/TRACEABILITY.md | D90b | Open |
| T-015 | Weekly spec health checks (`/spec analyze_requirements`), saved under docs/evidence/spec-health/ | D90c | Open |
| T-016 | Dev-time MCP: Playwright MCP, Chrome DevTools MCP, GitHub MCP. Note (15 Nov 2026, owner schedule): 17 Nov morning, "Kiro setup prompt C2", together with the Firebase/Netlify MCP or Power | D90d | Open |
| T-017 | Async agent backlog on Kiro Web; Kiro Android app signs in on this account (tested 13 Nov); use only for small safe tasks; CI and review stay the gate | D90e | Open |
| T-018 | Category decision: stranger test decides Frankenstein or Costume Contest | D44 | Open |
| T-019 | Tier 1 live on Netlify by 24 Nov. Note (15 Nov 2026): make the first Netlify deploy of the empty shell right after the foundation merge (planned 16 Nov) | plan | Open |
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
| T-027 | D84 Crew Pack Watcher (a small Kiro Crew app, stays in plan): paste the official rules text from the Devpost rules page first; Windows needs WSL (one-time setup). Note (15 Nov 2026): the owner decides on 24 Nov at the same review as the gate (T-086); T-086 itself covers Firebase only, so the Crew decision is recorded separately in the journal; the eligibility notes are in docs/evidence/rules/2026-11-15-official-rules.md (owner to re-read in a browser) | D84, D97g | Open |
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
| T-036 | Blog and social posts with #KiroweenHackathon26 (submission task) | submission | Open |
| T-037 | Optional: LinkedIn profile and a project website (submission task) | submission | Open |
| T-038 | Submit on 3 Dec IST (deadline 5 Dec 3:30 am IST) | plan | Open |

## Spare time
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-039 | Oyez side entry, only in spare time | plan | Open |

## Added 14 Nov (tooling and process, D97)
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-054 | Workflow recipes in .kiro/workflows/ (feature-pipeline style: implementer, test-author, two independent reviewers) used from wave 7 on. Note (15 Nov 2026, owner schedule): 17 Nov morning, "Kiro setup prompt C2" | D97b | Open |
| T-055 | Pre/Post Compaction hook that saves a copy of the conversation (feeds T-041 transcripts). Note (15 Nov 2026, owner schedule): 16 Nov morning, "Kiro setup prompt C1"; needs proof that it fired (a screenshot or a journal line). Note: configured 15 Nov 2026 (C1); proof pending (owner) | D97c | Open |
| T-056 | Run Analyze Requirements on the 19 foundation requirements, log findings | D97d | Open |
| T-057 | Record real runs as they happen (agent team, workflows, reviews) into docs/evidence/video/; no staged re-enactments. Note (15 Nov 2026): recording of real runs starts 16 Nov; waves 1 to 11 were not recorded and will not be re-enacted (D97e) | D97e | Open |
| T-058 | Safety-review rules packaged as a skill/Power (ties to D85). Note (15 Nov 2026, owner schedule): 16 Nov morning, "Kiro setup prompt C1"; needs proof that it fired or loaded (a screenshot or a journal line). Note: configured 15 Nov 2026 (C1); proof pending (owner) | D97f | Open |
| T-059 | Overnight helpers night-janitor and ghost-scribe: reports only in docs/evidence/overnight/ | D97a | Open |
| T-060 | The Coven costume sheet (docs/COVEN.md + SVGs) used in README, Devpost and the AI-team video shot; add journal line that SVGs were drafted outside Kiro | D97h | Drafted, journal line open |
| T-061 | judge-demo scorecard prints pass as "treat" and fail as "trick" (text only; checks themselves unchanged); Kiro does it | D97h | Open |
| T-062 | Video cold-open title card (5 s, dark): "The first hour is the golden hour", then calm screens | D97h | Open |
| T-063 | (part of T-067) D98: extend aftercare and Your Situation specs with the Money Restoration track (Kiro refines spec first, then builds; Tier 1.5) | D98 | Open |
| T-064 | D98: verify MRM/GRM portal URLs, the Rs 50,000 rule and the 90-day lien rule from PIB/MHA/I4C pages and record them in docs/facts.json (the owner or Claude pastes official pages; unverified lines are not shown) | D98b | Open |
| T-065 | D99: find the official CFPB/FTC page for the 60-day notice window and the CFPB complaint step; record each as the next free F-id in docs/facts.json (F30 and F31 are taken by FTC facts; the next free id was F45 on 15 Nov 2026). Note (15 Nov 2026, wave 12 CA12-05): F40 already records a verified 60-day report window, for unauthorised transfers only (Regulation E 1005.6); it does not cover payments a victim was tricked into making, and it does not cover a CFPB complaint step, so those two parts stay open | D99d | Open |
| T-066 | (part of T-067) D99: pack `followUp` milestones for in/gb/us as data via the pack-builder Power (Kiro), only from facts marked verified-official; spec update with D98 (T-063) | D99a | Open |
| T-067 | Build D98 (Money Restoration) and D99 (follow-up tracker) together: one spec `follow-up-tracker`, one PR; covers T-063 and T-066; starts only after Tier 1 is live; verified-official facts only | D98, D99 | Open |
| T-068 | Pre-submission repo clean-up per docs/REPO_CLEANUP.md: archive branch, remove scaffolding, wording scrub (names, emails, paths), final checks, then make public | REPO_CLEANUP | Open |
| T-069 | Pre-flight check by Claude at the start of every session (see docs/REPO_CLEANUP.md); the owner can say "pre-flight" any time to trigger it | REPO_CLEANUP | Doing |

| T-070 | Deferred re-review items: (1) name redaction in transcripts; (2) document depth cap 128 in requirements/design (R7.5, P3) plus a boundary test at 128/129; (3) ESLint no-console check for main.tsx; (4) test title format `<spec-slug> R<x.y>` in transcripts.test.ts; (5) register-worker null-policy handling and a register-worker test for E-SW-REGISTER (see T-049); (6) over-redaction of password-line and pkg@latest | waves 1-6 re-review | Open |
| T-070a | (under T-070, from wave-7 review 2026-11-14) parseLog totality for in-process objects (Proxy, getters, sparse arrays): no throw, bounded work (read-event.ts, parse-log.ts) | foundation | Open |
| T-070b | (under T-070) Config changes may strand saved logs with E-TRANSITION-DENIED (unverified): add a test and decide how the user is told | foundation | Open |
| T-070c | (under T-070) Privacy of free-string FACT_CONFIRMED.value: confirm masking upstream (maskSensitive) before it reaches core (unverified) | foundation | Open |
| T-070d | (under T-070) Unkeyed chain cannot detect tail truncation or a full recompute: the seal must cover headHash and `at` order | foundation | Open |
| T-070e | (under T-070) design.md L205-211 and error table: update applyAction order (validate, verifyChain, duplicate check, reduce, decide, append); E-EVENT-INVALID also raised by verifyChain for repeated ids; E-CHAIN-BROKEN also for non-array input | foundation | Done |
| T-071 | Wave 8 review leftovers (docs/evidence/reviews/wave-8-review-2026-11-14.md): (1) loosen the hard-coded check-stage list in scripts/check-ci.test.ts "check keeps its stages" test; (2) `decide` has no property test yet (6.2, wave 7 task still unchecked); (3) confirm R10.x wording against requirements.md; (4) confirm scripts/check.test.ts covers the R4.5 line format and exit code; (5) R4.2 unverified (typecheck in workspaces, hygiene, no network); (6) decide.test.ts is characterisation of existing code, not red-first; (7) save the night-watch and count-architect reports as files | foundation | Open |
| T-072 | Wave 9 review leftovers (docs/evidence/reviews/wave-9-review-2026-11-14.md): (1) write task 6.2 tests (P14 to P19, `case-machine.prop.test.ts` and `case-machine.model.prop.test.ts`), then close 5.5 [Status (1): Done 15 Nov 2026 (owner ran npm run check: unit stage passed; seed run twice gave identical files). 5.5 ticked in the foundation tasks; 6.2 stays unticked because no red run was ever seen]; (2) confirm action SHAs vs version comments and that the first PR run of ci.yml passes (task 8.1) [Status (2): still Open on 15 Nov 2026. The owner-run facts do not cover ci.yml, so this is not marked Done; Kiro cannot confirm either part]; (3) tasks.md boxes for 5.3 and 6.3 look stale (code exists), tick after a real run; (4) `codeql.yml` uses unpinned tags, pin to SHAs (R5.2 covers ci.yml only); (5) README line 16-17 says the bank "must" be told within 3 working days, reword per legal-safety rule 2 unless quoting RBI (15 Nov 2026: reworded to "you may want to tell the bank within 3 working days of its message" with a pointer to `docs/facts.json` F5; code written, owner runs checks); (6) confirm `fc.pre` in apply-action.prop.test.ts R10.2 does not discard too many cases; (7) read test/log-fixtures.ts and test/fc.ts for night-watch (unverified in wave 9) | foundation | Open |
| T-072a | Wave 10 leftovers (docs/evidence/reviews/wave-10-review-2026-11-14.md): (1) task 9.4 was SKIPPED because `seed-demo.mjs` cannot run under plain `node` against TypeScript core. DECIDED 15 Nov 2026 (owner): `tsx` 4.23.15 (MIT) is approved as an exact-pinned devDependency and is installed. Status: code written, owner runs checks. Written, not run: `scripts/seed-demo.test.ts` (P27), `scripts/setup.test.ts`, `scripts/seed-demo.mjs`, `scripts/setup.mjs`, and the root scripts `dev`, `preview`, `setup`, `seed:demo`. `demo/cases/*.json` does not exist yet: the owner generates it with `npm run seed:demo` [Status (1): Done 15 Nov 2026 (owner ran npm run check: unit stage passed; seed run twice gave identical files). `demo/cases/hero-golden-hour.json` and `demo/cases/just-opened.json` now exist and `git status --short` showed them as `A ` with no second letter after two runs. Task 9.4 ticked]; (2) `TITLE_EXEMPT` holds `scripts/transcripts.test.ts`. DECIDED 15 Nov 2026 (owner): the exemption is approved with its recorded reason, the list stays at one entry, and it is removed with T-070 item 4. Status: code written, owner runs checks [Status (2): Done 15 Nov 2026 (owner ran npm run check: unit stage passed; seed run twice gave identical files). The exemption stays until T-070 item 4]; (3) 6.4: 90% coverage threshold simulation not done (human step); (4) human runs the 6.2, 6.4, 9.1, 9.5 tests and `npm run format` (long lines likely in `case-machine.prop.test.ts`); (5) look once at the rendered `docs/ARCHITECTURE.md` on GitHub (Mermaid C4 is not parsed by any tool); (6) `fc.pre` discard rates in the 6.2 tests unmeasured; (7) 8.2: `docs/ENGINEERING_COVERAGE.md` not updated, nothing proven by a run | foundation | Open |

## Added 15 Nov (Firebase hybrid AI and the second #BuildHybridAI entry, D100)
Kiroween stays the main goal. Tasks marked OWNER TASK are done by the project owner, not by Kiro. T-073 to T-077 and T-078 stay in force even if the 24 Nov gate drops Firebase (D100 i). T-009 stays open until the quota and spend settings are recorded under T-073.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-073 | Firebase project setup, AI Logic and App Check, all through Kiro (spec, tasks, code). App Check debug token for development only, never committed or shipped. Set up the Firebase MCP server and agent skills in Kiro if supported; record the result either way in docs/KIRO_USAGE.md and docs/kiro-journal.md. Record quota and spend settings | D100 a, f | Open |
| T-074 | AI adapter module (apps/web/src/ai/): on-device first for triage, Tactic Highlighter, Reply Decoder; cloud on masked text for Incident Narrator and the optional narrative sentence; inference-source badge on every AI output. Target: Tier 1 plus hybrid AI working by 28 Nov. Note (19 Nov 2026, pumpkin-smith; written, targeted unit tests pass in Kiro's sandbox, never run in a browser): the evidence-extractor port is written (`apps/web/src/ai/firebase-port.ts`, `firebase-runtime.ts` as the only SDK file, loaded with import()); config from the five public names; App Check with reCAPTCHA Enterprise and auto refresh; debug token from the dev server env or a hand-set localStorage key only; on-device only until cloud consent (`consent.ts`, UI is T-218); Remote Config kill switch `ai_kill_switch` and model name `ai_model_name` with the code default `gemini-3.8-flash`; answer source and latency reported for the badge (UI is T-220); SDK errors mapped to existing codes. Still open: adapter tests by web-weaver (D126), the consent screen, the badge UI, the Reply Decoder and Narrator uses, a browser run on the live domain, and the reCAPTCHA Trusted Types check | D100 c, l, h | Open (partly done) |
| T-074 (note 19 Nov 2026, second pass after the owner's live test, F-049; pumpkin-smith; written, targeted unit tests only, no browser run) | Added: reCAPTCHA-only `default` Trusted Types policy (`apps/web/src/recaptcha-trusted-types.ts`, created in `firebase-runtime.ts` before App Check; `default` added to the CSP trusted-types list in `security-headers.mjs`); on-device availability gate with English input and output (`E-AI-NO-DEVICE` when not ready and no consent); Remote Config read at runtime start, bounded to 3 s, kill switch `ai_kill_switch`; each setup step bounded to 3.5 s and ends in "not available"; one App Check token before any cloud call. Still open: web-weaver tests for these (list in the journal), a second live browser test, reCAPTCHA Trusted Types check in a browser | D100 c, l, h, D124 | Open (partly done) |
| T-075 | Update AGENTS.md hard rule 3 and .kiro/steering/tech.md for the client-side adapter; check ai-boundaries.md, security.md and the D96d notice wording in the same pass. Note (15 Nov 2026, records pass): the stale AI-location wording was edited in AGENTS.md rule 3, tech.md, structure.md, ai-boundaries.md rule 1 and the count-architect prompt (no test or check matched the old wording). Still open: security.md ("Keys live only in Netlify environment settings", per-function rate limit and spend cap), the ai-boundaries.md fileMatchPattern (lists netlify/functions, not apps/web/src/ai), `.env.example` ("AI provider (server-only, netlify/functions)"), the D96d notice wording and the D70 kill-switch wording | D100 b | Open (partly done) |
| T-076 | Deterministic on-device PII masking (patterns and validators, no AI) with property tests: no identifier reaches a cloud request or a share artifact | D100 k, D57 | Open |
| T-077 | Cloud-fallback test (no Nano means cloud, must always work), plus offline and rate-limit fallback tests (fixtures and the offline 1930 path); add rows to docs/RELIABILITY.md | D100 d | Open |
| T-078 | AI evaluation report, on-device vs cloud, measured numbers only (accuracy, latency p50 and p95, offline success, bytes sent per case, on-device share, leak recall per identifier type); unmeasured cells say "not measured"; extends T-023 | D100 e | Open |
| T-079 | THIRD_PARTY_NOTICES.md | D100 g | Open |
| T-080 | Pull T-068 repo clean-up and the public release (T-030) forward to 29 Nov; T-068 and T-030 keep their ids and wording | D100 g, h | Open |
| T-081 | Firebase Devpost page: English description, how Firebase AI Logic is used, "built during the period" summary, disclosure of pre-existing work (project started 7 Nov, Firebase period began 11 Nov) | D100 g | Open |
| T-082 | Firebase video cut: 3 minutes maximum; language per the rules (English, or with English subtitles; owner to decide which); no Kiro or other third-party branding, same real footage as the Kiroween cut | D100 g | Open |
| T-083 | Tag firebase-submission on 30 Nov and kiroween-submission on the Kiroween submission day (3 Dec IST), on the submitted commits | D100 g, j | Open |
| T-084 | OWNER TASK: ask the Firebase organisers whether a PWA or TWA counts as the Android platform; save the answer as a file. Until answered, platform is Web (Chrome) | D100 j | Open |
| T-085 | OWNER TASK: check Gemini Nano readiness on the owner's own PC: Chrome 139 or newer, the Prompt API flag, free disk space; report what happens. Note (15 Nov 2026): planned 16 Nov as an early-setup owner task | D100 a | Open |
| T-086 | OWNER TASK: 24 Nov Go/No-Go gate review. Go only if Tier 1 is live, kiro/foundation is merged to main, and the web hybrid path works; otherwise drop Firebase and submit only to Kiroween | D100 i | Open |

## Added 15 Nov (proof and verification for D92, D100 and D57; no new product features, D99 scope lock respected)
These tasks prove what is already built or locked. Only measured numbers may appear anywhere. Tasks marked OWNER TASK are done by the project owner, not by Kiro.
| ID | Item and acceptance criterion | Source | Status |
| --- | --- | --- | --- |
| T-087 | OWNER TASK: Gemini Nano live proof. Record a real on-device inference with the inference-source badge reading on-device, and a real offline run with the network off. Done when both clips and a short note (browser version, date) are saved under docs/evidence/ and used in the video | D100 a, e | Open |
| T-088 | Evaluation set of 100 to 200 labelled synthetic cases (identifier types and scam message types for India, the UK and the US) and a measured report under docs/evidence/eval/: accuracy, latency p50 and p95, leak recall per identifier type, bytes sent to the cloud per case, share served on-device. Done when every number in the report comes from a run, unmeasured cells say "not measured", and T-078 and T-023 link to it | D100 e, D57 | Open |
| T-089 | README "Proof" section (test counts, coverage, evaluation numbers, guard-drill results, all measured and linked to files or CI runs) and README "Inspired by real cases" section linking the sources of F19 and F20 as illustrative news reports (no victim names or villages; demo data is synthetic only). Done when no figure is hand-typed and both sections are in the SUBMISSION_QA check | D65, D80, D100 | Open |
| T-090 | Guard drills and harness. (a) AI-off drill: with AI fully disabled every step, phone number and link still shows. (b) Hybrid chaos drills: offline, Nano still downloading, Nano missing, App Check failure, quota exhausted; each ends in a working cloud, fixture or offline path with the correct badge. (c) Output claim-verifier: every phone number, URL, amount and date in an AI output exists in the verified packs or the user's own input, otherwise the output is blocked. (d) Prompt-injection drill: a scam message that instructs the AI cannot change the output rules. (e) Kiro hooks run the guard tests on file save (hook logic in scripts/hooks, D62). (f) Results saved under docs/evidence/. Done when each drill has a test and a dated result file; builds on T-046, T-047, T-077 | D92, D95, D100 d | Open |
| T-092 | OWNER TASK: after Tier 1 is live, decide the Kiroween category (Frankenstein or Costume Contest) with an honest theme-fit story, using the T-018 stranger test. Done when the choice and its reason are written in docs/DECISIONS.md or the journal; T-018 keeps its id | T-018, D44 | Open |
| T-093 | Rules verification on the official pages, each result saved as a dated note: (a) the Kiroween Kiro credit request deadline (listed as 1 Dec 2026); (b) CORRECTED 15 Nov 2026: the 2026 blog post rule on the official Devpost page says a public post on ANY third-party blog platform that states it was written for the Kiroween 2026 hackathon, published inside the submission period, with its URL added to the submission form. The earlier dev.to and `#kiro` tag assumption is not a rule. The social post rule: a post that starts with #KiroweenHackathon26, published inside the submission period, link in the form. Both: read on the official page on 15 Nov 2026; owner to re-read in a browser. Then ghost-scribe drafts the post; (c) Kiroween judging runs 16 Dec to 29 Jan, so the tagged commit stays untouched; (d) the Firebase Grand prize amount (the Devpost page says 10,000 USD; one third-party site said 30,000 USD, probably the total) (18 Nov 2026) the owner pasted the official rules text; the Grand prize amount is listed there; browser re-read still due; (e) the Firebase branding clause. Model names are not hard-coded: use Remote Config (one fallback default for when Remote Config is unreachable is allowed, D100(m)) and verify the current Gemini model id at build time (facts F28 and F29 apply). Done when each of (a) to (e) says confirmed or unverified with a source URL; OWNER TASK for the Devpost form steps | D100 g, j, D97, D80g | Open |
| T-094 | UK and US official-source research: crystal-ball writes docs/evidence/research/DATE-uk.md (police fraud reporting, 159, bank reimbursement rules) and docs/evidence/research/DATE-us.md (FTC ReportFraud, FBI IC3, CFPB unauthorised-transfer rules, wire recall). Every contact, step and deadline carries source.url and source.asOf; unverified items are listed, not guessed. Verified items then go into docs/facts.json with new F-ids and later into the packs. Done when both notes exist and the facts are added; feeds T-065 and T-066 | D9, D99, D35 | Open |

## Added 15 Nov 2026 (records pass: owner decisions D101 and D102, schedule and production readiness)
Scope lock returns at D102. These items come from owner decisions of 15 Nov 2026; nothing here adds a feature beyond D101. Tasks marked OWNER TASK are done by the project owner, not by Kiro. Existing tasks that already cover an item were updated above (T-007, T-019, T-044, T-085) instead of duplicated; THIRD_PARTY_NOTICES is T-079 and the five-person drill is D73.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-095 | Data migration: add a schema version to the case log and a test that an older saved log still opens after an update (case data lives only on the device). Priority 1 of the 15 Nov additions | D81c, D89a, D96a | Open |
| T-096 | Error boundary per screen with "Continue safely", plus the corrupt or missing storage message with an import path. Fold it into the evidence of T-048. Every feature spec gets an "error states + tests" section | reliability steering, D96a, T-048 | Open |
| T-097 | CHANGELOG.md and version 1.0.0 at submission, with the tags from T-083 | D70, T-083 | Open |
| T-098 | README "Known limitations / non-goals" gets D102 (no crash reporting, no separate fuzzing, no server database), linked from the limitations list. Extends T-044 | D102, T-044 | Open |
| T-099 | D101 implementation: curated alert feed (signed static JSON, reuses D89c and the D87 cards, owner reviews each alert, matching on the device) and peer-to-peer alert card (extends D87 "Forward to family"; link or QR, offline check on the recipient's phone). Tier 1.5, about 6-8 hours, LAST in the cut order. Wording: "curated alerts from public reports and official sources", never "community-detected" or "real-time". Option B is not built (AFTER_HACKATHON.md) | D101 | Open |
| T-100 | Investment / "money app" scam card upgrade, content only, inside the country-packs spec: new red flags (daily returns, small early payouts to build trust, withdrawal blocked); an "after payouts stop" section that cites official sources only (call 1930, keep screenshots and receipts, report together); one synthetic demo case with no real names or places; cite F43 as context; never says "this is a scam", only "these signs are present". About 1 hour | D87, D7, F43 | Open |
| T-101 | Production-readiness documents (docs only, no features): (a) PRR checklist with an evidence, reviewer and date column and the GO / CONDITIONAL GO / NO-GO rule; (b) the STRIDE table inside docs/SECURITY.md (D82d; this is T-007, updated, not duplicated); (c) docs/RISK_REGISTER.md; (d) docs/PRD.md one-pager with non-goals; (e) two or three SLOs in docs/RELIABILITY.md; (f) docs/evidence/gates.md logging gates G1 to G10. Prompts follow after the Kiro setup | D82d, D70, T-007 | Open |
| T-102 | Spec reconciliation: before each feature spec is refined or built, reconcile its requirements with D1 to D102 and run `/spec analyze_requirements` on it (see T-056), because the older specs mention voice intake, Hindi, judge login and WhatsApp as core | DECISIONS.md header note, D90c, T-056 | Open |
| T-103 | OWNER TASK: check the Kiro IDE for steering warnings ("steering documents Kiro could not fully use") and send a screenshot. Due 15 Nov night | steering review | Open |
| T-104 | Kiro Web early evidence: one small docs-review pull request opened through Kiro Web on 16 Nov (extends D64) | D64 | Open |
| T-105 | Kiro CLI v3 real use: run the small safe-word spec with `/spec run` in the CLI on 20 Nov and write the IDE-versus-CLI differences in `docs/kiro-journal.md` | D90c, D97 | Open |
| T-106 | Kiro Web Schedule job for the weekly guard drill and pack-freshness check that opens a dated PR (the implementation method for D95c). Only after guard drills exist; planned 22 Nov | D95c, D96e | Open |
| T-107 | "Approve for me": turn it on 17 Nov only after the hooks are proven and only with the sandbox on. The H1 hook (block writes to `.env*`) must be active first. Caveat (wave 13, 15 Nov 2026): H1 matches only `fs_write`, `str_replace` and `fs_append`, so it does NOT cover shell writes, and it was not re-tested live after the F1 rewrite. The T-113 H1 re-test is a precondition for this task | D14, D75 sandbox note, wave 13 N-02, NW12-01 | Open |
| T-108 | OWNER TASK: create the Firebase project and the App Check debug token (never committed). The Nano check is T-085 and the first Netlify deploy is in T-019. (18 Nov 2026, owner report) Firebase project, web app, AI Logic with the Gemini Developer API, and App Check enforced with a reCAPTCHA Enterprise key for the production domain are done; the App Check debug token is still open. | D100 a, T-073 | Open |

## Locked calendar (owner approved 15 Nov 2026)
| Date | Plan |
| --- | --- |
| 15 Nov | Fix wave A done; records pass; steering check (owner, T-103) |
| 16 Nov | Kiro setup C1 (hooks, compaction hook, safety-review skill); Kiro Web docs-review PR (T-104); wave 12 independent review; foundation PR to main; first Netlify deploy of the shell (T-019); Firebase console and App Check debug token (owner, T-108); Nano check (owner, T-085) (16 Nov 2026, master plan: the country-packs spec was started early, on 15 to 16 Nov instead of 17 Nov; the build is committed as 8383c6f and `npm run check` passed on the owner's PC on 16 Nov; independent review 7.3, the PR and CI are still pending; the owner tasks T-108, T-085, T-019 and T-104 are still open) |
| 17 Nov | Kiro setup C2 (workflows, dev-time MCP, Firebase/Netlify MCP or Power); "Approve for me" on (T-107); country-packs spec (facts T-011 and T-064 checked first) (16 Nov 2026, master plan: the country-packs spec moved to 16 Nov; 17 Nov is C2 plus T-126, T-127 and T-128; T-113 H1 re-test before T-107) (16 Nov 2026, D105: also T-136, the edge-value test audit, and T-137, the owner decision on agents running `npm run test` in the sandbox, at C2) (16 Nov 2026, D107 to D109: also T-151 to T-155, the H7 trial, the D108 proof, the spec-run master prompt test and the `/autonomous` test with the custom agents; T-137 is answered by D108) |
| 18 Nov | golden-hour-ritual spec |
| 19 Nov | evidence-extractor spec and the AI adapter (T-073, T-074, T-076) |
| 20 Nov | recovery-shield and safe-word specs (safe-word through the CLI, T-105) |
| 21 Nov | aftercare spec: spec refine only (D98, D99; the build starts only after Tier 1 is live, T-067, D102), and the i18n-toggle spec |
| 22 Nov | Integration, e2e, failure drills, judge-demo, live deploy (T-019), Web Schedule job (T-106) |
| 23 Nov | Buffer and the Firebase hybrid proof (T-087, T-077) |
| 24 Nov | Go/No-Go gate (T-086) |
| 29 Nov | Proof screenshots due at the latest (owner, T-113) |
| 30 Nov to 3 Dec | Submission cleanup pass (T-068, T-034, T-035, T-036, T-038); Firebase tag on 30 Nov (T-083) |

The order of specs is a draft. Each spec's own dependencies may adjust it.

Rules for the calendar:
- Every spec starts with a reconcile step (T-102).
- When a feature works, save a 20-second real footage clip (D97e).
- Cut order: see the master cut order below. It is the only cut order; other files point here.
- Freeze: no new features, decisions or documents until Tier 1 is live (D102; process-only exceptions are listed in D102 and D103).

## Master plan (owner approved 16 Nov 2026)
Recorded from the owner's chat approval of 16 Nov 2026 (D104 and the dated notes in `docs/DECISIONS.md`). It orders the Locked calendar above and does not replace it. All tiers (1, 1.5, 2) are planned and reviewed at the 22 Nov and 24 Nov gates. Nothing here is verified yet. Deadlines in IST are as the owner gave them and need a browser re-read (T-093).
| Date | Plan | T-IDs |
| --- | --- | --- |
| 16 Nov | Finish country-packs: independent review 7.3, PR, CI green, merge. This records pass. Owner tasks the same day | T-108, T-085, T-019, T-104; T-084 (ask the Firebase organisers); T-116 (read the first PR run's CI logs) (16 Nov 2026, owner report: country-packs merged to main as b0149dc on 16 Nov 2026 via PR #37; CI run 43769760984 green for ci and CodeRabbit; the CodeQL analyze failure is the known private-repo limit, T-119; not seen by Kiro) |
| 17 Nov | C2 setup: workflows, dev-time MCP, Firebase/Netlify MCP or Power; the pack-validator MCP server, then the Power packaged from it; the workflow recipe. The T-113 H1 re-test comes before T-107 ("Approve for me") | T-016, T-054, T-126, T-127, T-128, T-133 (H1 part), T-113, T-107, T-058 (16 Nov 2026, D105: also T-136, T-137) (16 Nov 2026, D107 to D109: also T-151 to T-155; the first spec-run prompt is level 1 of the autonomy ladder below) |
| 18 Nov | Specs per the Locked calendar. First real run of the workflow recipe on 18 Nov | T-128, T-129, T-131 |
| 19 to 21 Nov | Hybrid AI and the P1 fix with its e2e test; afternoons: Verified Helpline tools and the Power | T-074, T-073, T-201, T-216, T-127 |
| 22 Nov | Integration, Kiro depth items, judge demo | T-221, T-223, T-229 |
| 23 Nov | Design, samples first (D119) | D119 |
| 24 Nov | Go/No-Go and the first production merge (D122) | T-086, T-227 |
| 25 to 27 Nov | Video, README, Devpost drafts | T-231, T-224, T-225 |
| 28 Nov | Blog, social post, startup page, testing instructions | T-035, T-036, T-232, T-224 |
| 29 Nov | Freeze, truth pass, repo public (owner approval), `v1.0.0` merge | T-199, T-030, T-226 |
| 30 Nov | #BuildHybridAI submit and tag | T-083 |
| 3 Dec | Kiroween submit | T-038 |

Note (18 Nov 2026, owner decisions D121 to D126): the rows from 19 Nov to 3 Dec above replace the earlier rows (18 to 21 Nov specs per the calendar; 22 Nov integration and live deploy; 23 Nov buffer and hybrid proof; 24 Nov Go/No-Go and the Tier 1.5 / Tier 2 review; 25 to 29 Nov proof, repo public, videos, blog and social post; 30 Nov Firebase submit; 30 Nov to 3 Dec cleanup and Kiroween submit). The earlier rows are in git history. Production merges follow D122.

Per spec: one prompt (two if the spec is large), then `npm run check` run by the owner, then independent review, then one commit and one push; edge-value test rule and standing compliance gates (D105). A final full check (`npm run check:ci`, a full independent review, proof screenshots, repo cleanup) runs at the end. Kiro never runs `git commit` or `git push` (D103).

## Autonomy ladder (owner approved 16 Nov 2026)
Process only; see D109 in `docs/DECISIONS.md`. Nothing here is proven yet.
| Level | When | What |
| --- | --- | --- |
| 0 | Today | The owner pastes prompts |
| 1 | From 17 Nov | One spec-run prompt per spec: pre-flight, requirements reconcile, design, tasks, code and tests, `npm run test` (D108), independent review agents, records, then STOP. The owner runs `npm run check`, commits, pushes and reports failures (T-153) |
| 2 | Only after T-107 is proven | Kiro CLI `/autonomous` with the sandbox on, a Kiro Web schedule job for docs drift (T-106) and a Crew watcher (D84) (T-155) |

Always the owner's decisions: commit and push; scope changes; new dependencies; edits to steering, agents or hooks; and "approve for me" before the hooks are proven.
Open question: `/autonomous` switches to the Default agent, so how the custom agents behave must be tested on 17 Nov (T-154).

## Master cut order (owner approved 15 Nov 2026; one list, wave 12 CA12-19)
Work is cut from the bottom of this list first. Items inside one row keep the order written in that row.
1. Tier 1 and the video. Never cut.
2. Kiro variety: hooks, the compaction hook, the skill, the steering check, agents, MCP. Never cut hooks, the compaction hook, the skill or the steering check. The Kiro extras inside this row are cut in this order: Schedule, then CLI v3, then workflows. The Crew app is not in this row; it is listed once, in row 5.
3. Firebase hybrid, only if the 24 Nov gate says Go (D100(i)). Inside it, the Firebase-only items in D100(g) go first; D100 (a) to (f), (k) and (l) never.
4. D87 cards and D98/D99 (D98 and D99 ship together or not at all, and go before Tactic Highlighter D51).
5. D77, the D86 widget, D101 and the Crew app. D101 is dropped first of all Tier 1.5 work, so it is cut before anything else in this row.
Note (F3, 15 Nov 2026): the Crew app now appears once in this list, in row 5. The earlier second mention in row 2 was removed so the list has one place per item; the owner can move it if they disagree.
Note (16 Nov 2026, owner approved): Tier 1 now means what the Kiroween video shows; the rest of the old Tier 1 list moves to Tier 1.5 or `docs/AFTER_HACKATHON.md`. See D115 in `docs/DECISIONS.md` for the hero path and the list. This note adds no feature.

## Added 15 Nov 2026 (final fix pass)
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-109 | Reconcile server-side-AI leftovers with D100(b), after the Tier 1 spec work: AI_DAILY_SPEND_CAP_USD, AI_KILL_SWITCH, AI_TIMEOUT_MS and the two rate-limit variables in .env.example and R6.2 (needs a guard change too); the "rate limited" wording in AGENTS.md and tech.md; the E-RATE-LIMIT and E-KILL-SWITCH rows in docs/RELIABILITY.md and reliability-error-handling.md. Decide per item whether it still applies when AI runs client-side with App Check and Remote Config. Docs and config only. Pass F2 (15 Nov 2026, wave 12 CA12-21), files FIXED: `README.md` (system context and container diagrams), `docs/ARCHITECTURE.md` (context, containers, Flow B), `.kiro/specs/foundation/requirements.md` R16.2 (dated note), `.kiro/specs/foundation/design.md` (dated note), `.kiro/specs/evidence-extractor/requirements.md` (introduction line), `CONTRIBUTING.md` (rule 5), `docs/KIRO_WEEK1_PROMPTS.md` (prompt 1), `docs/ENGINEERING_COVERAGE.md` (row 6). Files LEFT OPEN: `.env.example` AI variables and R6.2 (CA12-22); `docs/RUNBOOK.md` L10-18 and `docs/RELIABILITY.md` L17 (Netlify key, spend cap); `.kiro/steering/reliability-error-handling.md` L26 (E-KILL-SWITCH row); `.kiro/steering/security.md` rate-limit and spend-cap wording and the `ai-boundaries.md` fileMatchPattern (T-075); `docs/ENGINEERING_COVERAGE.md` rows 9, 11 and 13 ("Netlify Functions with strict JSON schema", "secrets only in Netlify", "same-origin functions"), which may still be right for non-AI functions and need an owner decision; `docs/DECISIONS.md` D96(d) and D70 notice and kill-switch wording. Nothing was run or verified by Kiro | D100 b, R6.2 | Open |

## Added 15 Nov 2026 (fix pass F2, records only)
Already covered by an existing item, so no new id: the steering-warnings screenshot is T-103; the Kiro Web docs-review PR is T-104; the CLI `/spec run` for safe-word on 20 Nov is T-105.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-110 | evidence-extractor spec pass on 19 Nov (do not edit criteria before then). Findings from the hook H6 check of `.kiro/specs/evidence-extractor/requirements.md` on 15 Nov 2026: R2.1 and R2.2 are not testable (no observable result, no field formats); R3.1 does not define the flag; R3.2 and R3.3 are vague, and "unconfirmed" should be "Proposed"; R4.1 has no observable result; R4.2 has no behaviour on violation; R4.4 uses undefined terms ("beyond the request", "evidence vault"); R1.1 has no confidence range or type; there is no requirement for cite-or-drop (D48); there are no criteria for E-AI-INVALID, E-AI-TIMEOUT, E-RATE-LIMIT or the 2-retry limit; the properties cite "Req 3.2" without the spec slug (use `evidence-extractor R3.2`); "OTP-like code" is undefined. Also reconcile with D92, D95 and T-040 and T-046 | H6 check 15 Nov, T-102 | Open |
| T-111 | OWNER TASK: confirm the builder and reviewer models in the IDE. The IDE shows "Auto", so the model names are not visible to Kiro. The two-key rule for `packages/core` and the AI boundary needs reviewers on a different model from the builder (agent-team.md). Open since wave 12 | wave 12 verdict, agent-team.md | Open |
| T-112 | OWNER TASK: clarify the credits. The owner reports about 392 of about 4,000 credits used (unverified; read from the account panel). The IDE status bar shows "Kiro Free 0 / 50" at the same time (see F-004). Find which counter is right and record both in the journal. T-010 stays the daily read | owner statement 15 Nov, F-004, T-010 | Open |
| T-113 | OWNER TASK: proof screenshots, due by 29 Nov at the latest, saved under `docs/evidence/kiro-usage/`: H1 re-test after the hardening in F1, H2, H6, compaction (pre and post), and the skill (loaded). Extends T-004, T-055 and T-058 | owner statement 15 Nov, T-004, T-055, T-058 | Open |
| T-114 | OWNER TASK: one real run of `npm run setup` (the real `npm ci`, browser step and Windows spawn path), with the output pasted into the journal. R19.1 and R19.2 are proved only with a fake spawn so far | wave 12 CA12-26 | Open |
| T-115 | OWNER TASK: keep at least 5 GB free on C: (about 8 GB free on 15 Nov 2026, owner statement). The Kiro CLI install first failed with exit code 112 (disk full). Check before each large install or build | owner statement 15 Nov, F-019 | Open |

## Added 15 Nov 2026 (fix pass F4, after wave 13, records only)

| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-116 | OWNER TASK: identify the flaky test. One full-suite run at 3b80185 had 1 failed of 445; reruns passed (445 of 445, and 15 reruns of `vitest run scripts` all passed). The failing test was not identified. Read the CI logs of the first PR run; if it fails, fix before merge. Note (16 Nov 2026, records): a test-wrapper bug in `packages/core/src/canonical-json.prop.test.ts` was found and fixed on 16 Nov (a generated key "s" overwrote the bad part), and a regression test was added. Whether this is the flaky test of this item is NOT confirmed; the link stays open until the failing test is identified | owner statement 15 Nov, wave 13 CA12-30 | Open |
| T-117 | After the specs (Minor): add the missing stages to `npm run check`: pack validator, locale parity, copy lint, secret scan, dependency audit, AI eval suite, traceability. Until then `tech.md` (Gates) says they are planned | wave 13 N-03, NEW-04, NW12-SI1 | Open |
| T-118 | After the specs (Minor): make `checkTestTitles` in `scripts/hygiene.mjs` check each `test(` and `it(` title, not one title per file | wave 13 N-01 | Open |

## Added 15 Nov 2026 (country-packs step 2; content with no home spec, owner decision 11)
These are NOT built in the country-packs spec. The "suggested home" is the orchestrator's suggestion; the owner decides.
| ID | Item | Source | Suggested home | Status |
| --- | --- | --- | --- | --- |
| T-121 | D77 scam types (AI impersonation, fake government APK) and the compromised-phone stop-loss rule: pack scam scripts and cards | D77, product.md | recovery-shield spec | Open |
| T-122 | D86 CEIR contact (no verified-official fact in `docs/facts.json` yet; needs a source first) | D86 | a pack-content follow-up after T-094 style research | Open |
| T-123 | D87 Scam Alert Cards ("never" lines, forward to family, pressure check) | D87 | a new spec `scam-alert-cards` (Tier 1.5, after Tier 1) | Open |
| T-124 | T-100 remaining parts: "after payouts stop" section (needs a schema field and official sources) and the synthetic demo case | T-100, D93a | demo-mode spec (case) and a later pack schema change (section) | Open |
| T-125 | Country-packs follow-ups from the 7.1 review (`docs/evidence/reviews/2026-11-15-country-packs-7-1-night-watch.md`): brand names as red-flag keywords; English-only contact names, `own-bank` value and labels (message keys for them); native review of te and hi (T-020); `spam-7726` typed `phone`; `asOf` meaning; decide whether `bank-block` stays critical (changed to critical by the orchestrator per D4) | wave 7.1 | country-packs owner review | Open |

## Added 15 Nov 2026 (evening, after PR #34 merged; records only)
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-119 | CodeQL note for T-068 and T-080: the CodeQL "analyze" job failed on PR #34 because code scanning is not enabled for the private repo ("Code scanning is not enabled for this repository"). It is not a required check. Expected to work once the repo is public. Re-check the first run after the repo goes public; evidence in `docs/evidence/pr-34-ci-2026-11-15.md` | owner statement 15 Nov, T-068, T-080 | Open |
| T-120 | Append the CI run ids (and the commit each ran at) of the next pull request to `docs/evidence/pr-34-ci-2026-11-15.md`, or to a new dated file if the next PR needs its own. The run ids so far are owner statements | owner statement 15 Nov | Open |

## Added 16 Nov 2026 (master plan, owner approved in chat; records only, D104)
Process and dev-time tooling only; no product feature and no change to the D102 scope lock. Nothing here is built or verified yet. Existing items are linked, not duplicated: T-016, T-054, T-058, T-065, T-070c, T-084, T-085, T-086, T-104 to T-107, T-109, T-111, T-113, T-116 to T-118, T-019, T-108 and N-07 (review finding N-07 of wave 13: names in committed transcripts need a manual read; it belongs to T-070 item 1).
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-126 | Item (a): dev-time `pack-validator` MCP server (Node) in `mcp/`, with tests, registered in `.kiro/settings/mcp.json` with `autoApprove` listing only named read-only tools (never `"*"`), and made part of `npm run check`. Planned 17 Nov. Dev tooling only, not shipped in the web app. Links T-016 and T-065 (pack facts). Update (16 Nov 2026, owner statement, not seen by Kiro): restored by D114, small, 17 Nov (the D111 C2 cut had put it at risk; the D111 limit of about 20% of a day still applies). Now a real custom MCP server named `clawback-pack-validator` with tools `validate_pack`, `lint_copy` and `check_deadlines`, reusing `packages/core` and `packages/packs`; pumpkin-smith calls `validate_pack` after pack edits and night-watch calls `lint_copy`; screenshot evidence under `docs/evidence/kiro-usage/`. A second server `clawback-chain-verify` only if time remains | D104, D114, T-016 | Open |
| T-127 | Item (b): Power packaged from T-126 in the Agent Plugins format (`plugin.json`, optional `mcp.json`, `skills/`); the legacy `POWER.md` format still works. Planned 17 Nov, after T-126. Links T-058 (safety-review skill) and the existing `power/clawback-pack-builder` | D104, T-058 | Open |
| T-128 | Item (c): workflow recipe `clawback-feature-pipeline` in `.kiro/workflows/` with five roles: implementer, test-author, two independent reviewers, grim-judge. Extends T-054. Written 17 Nov; first real run 18 Nov. Note (16 Nov 2026): recipe written 16 Nov (markdown, not machine-validated); Crew/JSON workflow conversion and first real run 18 Nov | D104, T-054 | Open |
| T-129 | Item (d): agent-permission adversarial tests. For each custom agent, a test or dated drill shows it cannot do what its role forbids (for example, night-watch cannot write, pumpkin-smith cannot edit tests). Results saved as dated evidence | agent-team.md, D90a | Open |
| T-130 | Item (e): steering with-and-without experiment. Run one small task with a steering rule on and off and record the difference as a dated evidence file (fills the KIRO_USAGE row "Steering: which rule changed output most") | KIRO_USAGE, D90 | Open |
| T-131 | Item (f): grim-judge reads the source files named in the reviews, not only the two reviewer reports. Needs a change to the agent prompt (a steering and agent file, so Kiro stops and asks first, D103) | agent-team.md, factory-line.md | Open |
| T-132 | Item (g): evidence folder structure. Every new evidence file under `docs/evidence/` carries date, command, result and commit hash. Existing evidence files are immutable and are not edited. Links N-07 (name check before committing transcripts) and T-041 | factory-line.md, T-041 | Open |
| T-133 | Item (h): screenshots of hooks H2 and H6 firing, saved under `docs/evidence/kiro-usage/`. The H1 re-test (T-113) comes first and before T-107. Hook file triggers fire only for changes made by the agent, not for manual editor edits (Kiro docs, checked 16 Nov 2026), so trigger them through the agent. Extends T-004 and T-113 | T-004, T-113, T-107 | Open |
| T-134 | Item (i): external audit triage CH-01 to CH-16. One table, one row per finding with status and linked T-ID; the table lives in a new dated file. The findings themselves are not in this repo yet, so none are listed here. Owner supplies the audit text; link existing items (for example T-109, T-117, T-118) where they match | owner statement 16 Nov | Open |
| T-135 | Item (j): eligibility note. Keep branch `kiro/foundation-history` as proof of build history. Disclose any work done before 30 Oct 2026 in the submission text (extends T-081). Tags `firebase-submission` (30 Nov) and `kiroween-submission` are T-083. Owner re-reads the official rules (T-093) | T-081, T-083, T-093 | Open |

## Added 16 Nov 2026 (D105: edge-value test rule and compliance gates, owner approved; process only)
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-136 | Apply the edge-value test rule (D105, `factory-line.md` gate 2) to the existing property tests in `packages/core` and `packages/packs`. Audit result: list each file checked and the result (edge values present or added, snapshot helper exact, examples list present). Planned 17 Nov. Done when the list exists with one line per file; result pending. Note (16 Nov 2026): audit written 16 Nov, see evidence file `docs/evidence/reviews/edge-value-audit-2026-11-16.md`; fixes (if any) are a separate test-author task. Packs gaps closed 16 Nov (owner statement: the packs edge-value tests and the two substring fixes are written and `npm run check` passed on the owner's PC, PASS unit 19279; not seen by Kiro), core event-log gaps remain and wait until after the 24 Nov Go/No-Go, except core parts that the spec being built uses (D111). Any fix to a test file is done by the test author (web-weaver) and run by the owner | D105, no-spec-gaming.md | Open |
| T-137 | OWNER DECISION: may agents run `npm run test` inside the sandbox to shorten the fix loop? This is a security decision under D75 (sandbox); today agents cannot run commands and the owner runs checks (D103). Decide at C2 on 17 Nov and record the answer in `docs/DECISIONS.md` or the journal. Note (16 Nov 2026, owner statement, not seen by Kiro): closed 16 Nov. The proof attempt was made and failed: `npm run test` by an agent was blocked in the sandbox (PSSecurityException), and `npm.cmd run test` hung with no output and was cancelled. Answer: no, agents do not run tests; the owner runs `npm run test` and `npm run check` (D108 amendment, F-026) | D105, D75, D103, T-107, D108 | Closed 16 Nov 2026 (owner decision) |

## Added 16 Nov 2026 (country-packs 7.3 review: items that can wait, proposed by grim-judge)
Source: `docs/evidence/reviews/country-packs-verdict-2026-11-16.md`, section "Can wait". Records only; the seven "Fix before the pull request" items are in that file, not here. Existing items T-117, T-125, T-020 and T-065 already cover the other waiting items.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-138 | Verify RBI working-day wording and holiday data for the India pack and record it in `docs/facts.json`. Owner decision 7 in country-packs `design.md` (Saturday and Sunday are weekends, empty holidays, `checkWithBank`) stays in force until then | night-watch M3, grim-judge | Open |
| T-139 | GB contact sources: official sources for 159, 101 and 7726, and the owner call on whether industry-body pages count as official (F14). Links T-125 | safety F-04, F-07, grim-judge | Open |
| T-140 | State the F5 scope (unauthorised transactions from a third-party breach) in the India `deadline.bankZeroLiability` text, with an official source | safety F-08, grim-judge | Open |
| T-141 | Country-packs validator hardening: future `lastVerified`, ASCII-only digit scan, key leaking into an issue path, unbounded `anchorAt`, array copy in `validateRef`, DST for GB, the two-outcome assertion in `compute-deadline.prop.test.ts` (decide the intended behaviour, then assert it exactly), shared-object mutation in `registry.ts`, `PACK-META-5` rule id for a draft pack in `to-machine-config.ts`, duplicate scam-script source issues | night-watch m3 to m10, grim-judge | Open |
| T-142 | Registry test independence: compare `REGISTRY_FILES` and `BUNDLED`, add a synthetic fourth pack test for R6.1, and have an author other than the builder write the shared fixtures | night-watch m12, count-architect 7 to 10, grim-judge | Open |

## Added 16 Nov 2026 (country-packs content fixes after the 7.3 review; D106)
Source: `docs/evidence/reviews/country-packs-verdict-2026-11-16.md` and `country-packs-safety-review-2026-11-16.md`. Nothing here is verified by a run yet.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-143 | Native review of the Hindi pack text in `packages/packs/in.json` (companion to T-020 for Telugu). The neutral fact-card sentences and the new `deadline.bankZeroLiability` text in te and hi are AI drafts written on 16 Nov 2026 and not traced word by word to a native speaker | safety F-12, T-020 | Open |
| T-144 | Minor safety findings from the 7.3 review, one list: F-09 (`deadline.report1930` "next few minutes" wording rests on F7, still needs-official-url); F-10 (US `wire-recall` deadline marker; F30, F31 and F42 exist, F30 and F31 are not yet verified-official; links T-065); F-11 (real brand names as red-flag keywords: Microsoft, AnyDesk, IRS, PayPal, FedEx, CBI; owner call, links T-125); F-13 (GB `deadline.appClaim` does not mention the claim limits of F15; F37 duplicates F15's page); F-14 (GB and US have no Telugu block; accepted for data-only packs); F-15 (`asOf` meaning differs: the RBI circular date 2017-07-06 is not a verification date) | safety F-09 to F-15 | Open |
| T-145 | Re-run the safety review (skill `safety-review`, fresh agent) on the changed pack lines: the fact cards in `in.json` (en, te, hi), `gb.json` and `us.json`, and the new `deadline.bankZeroLiability` text. Then night-watch and count-architect on the changed lines, then grim-judge. Result (16 Nov 2026, re-review at commit 1741062, reading only): safety re-review PASS, count-architect PASS, night-watch FAIL (only because it did not see the owner decision recorded in D106's amendment), grim-judge PASS WITH CONDITIONS (`docs/evidence/reviews/country-packs-verdict-rereview-2026-11-16.md`). Three test-only conditions are tracked as T-148. A green CI run on a pull request is still required | verdict "Next commands" | Done as a reading review; conditions open (T-148) |
| T-146 | OWNER DECISION: D106 says IN and GB are "draft" until no critical step or helpline carries a marker, but `registry.prop.test.ts` ("at least one registered pack is ready") would fail and no country would be listed. Options for the owner: (a) keep IN "ready" and record that D106 applies from release time; (b) change the test with a recorded reason (an agent may not weaken it); (c) source the IN critical steps first. Until decided, `in.json` and `gb.json` stay "ready" in the data. Also unfixed for lack of a verified official source: GB 101 and 7726 (`police-scotland`, `spam-7726`), GB 159 as primary, and the IN steps `tell`, `evidence`, `confirm`, `save-ack`. Result (16 Nov 2026, owner decision, see the D106 amendment in `docs/DECISIONS.md`): "ready" means app-showable (every claim sourced or neutral, every helpline contact has an official URL, lastVerified within 90 days). By reading, IN meets this (six contacts, all on hosts in `official-domains.ts`; lastVerified 2026-11-06), so IN stays "ready". `gb.json` status was set to "draft" (the only field changed); `us.json` was already "draft". The registry, `listCountries`, `toMachineConfig` and the pack-view tests were read: none requires GB to be ready, and IN satisfies "at least one ready pack". Not run. The stricter release gate is T-147 | D106, verdict item 7, safety F-06, F-07 | Closed by owner decision, awaiting the owner's check run |

## Added 16 Nov 2026 (release gate, from the D106 amendment)
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-147 | Release gate, target 28 Nov 2026: before submission, clear every `needs-official-url` marker or document why not; the release-mode validator (`validatePack` with `mode: 'release'`) must pass for the packs that ship; non-draft `meta.version`. This is stricter than "ready" (app-showable). Wiring the release check into `npm run check` stays T-117. Links T-065 (official US sources) and T-144 | D106 amendment, T-065, T-117 | Open |

## Added 16 Nov 2026 (country-packs re-review, T-145 result)
Source: `docs/evidence/reviews/country-packs-verdict-rereview-2026-11-16.md`. Reading proof only; nothing run.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-148 | Three test-only conditions before the pull request, no assertion changed: (1) retitle mislabelled tests so each requirement ID matches `requirements.md`: `validate-meta.prop.test.ts:130,150,164,285-314`, `validate-pack.prop.test.ts:556,569`, `validate-ref-formats.prop.test.ts:200`; (2) replace the remaining JSON round trips with `structuredClone`: `registry.prop.test.ts:48`, `pack-view.prop.test.ts:225,228`, `to-machine-config.prop.test.ts:102,104,279,288`; (3) add edge-value fixed examples for `validateMessages`, `validateRefFormats` and `validatePack` (`__proto__` and `constructor` keys, empty-string keys, emoji, very long text, deep nesting). Then `npm run check` by the owner, then night-watch and count-architect on the changed lines only. Update (16 Nov 2026, pumpkin-smith): all three written, not run (retitles in validate-meta, validate-pack, validate-ref-formats and the validate-source header; `structuredClone` snapshots in registry, pack-view and to-machine-config tests; edge-value blocks for validateMessages, validateRefFormats and validatePack; the agreement property now also covers the deadline and asap roles). T-148 is Done once the owner's `npm run check` is green | verdict re-review fix items 1 to 3, D105 | Written, awaiting owner check |
| T-149 | Waiting items from the re-review: (a) OWNER DESIGN CALL: let `contactViews` and `deadlineViews` keep good items when one message fails, so the helpline view is never dropped (`pack-view.ts:55,83`); (b) agreement property should also generate the `count` and `asap` roles and its title should say "contact texts"; (c) R10.3 tests overlap the META-5 tests and no test covers a `phone` helpline whose value has no digits; (d) a text with a role mismatch and a stray brace raises PACK-MSG-2 twice (`validate-text.ts:258-261`); (e) a note under R1.1 that markers are allowed in build mode, written by the owner. Links T-141, T-142, T-147. Update (16 Nov 2026): (b) is done in T-148 (agreement property for the deadline and asap roles, title says "contact texts"); (e) is done (owner wording appended to the reconcile notes in `.kiro/specs/country-packs/requirements.md`). T-149 keeps only (a), (c) and (d) open | night-watch N1, N2, N4, N5; first-verdict item 7(b) | Open ((a), (c), (d)) |
| T-150 | Core tests: audit the JSON round trips in `canonical-json.prop.test.ts:52,251`, `reduce-case.prop.test.ts:97`, `parse-log.prop.test.ts:15`, `case-machine.model.prop.test.ts:243`, `verify-chain.dup.test.ts:60` (foundation spec; some may test JSON semantics on purpose) | grim-judge re-review claim 2 | Open |

## Added 16 Nov 2026 (D107 to D109: gate check contract, agents run tests, autonomy ladder; process only)
Process only, no product feature, D102 scope lock respected. OWNER TASK means the owner does it. Nothing here is run or verified yet. T-137 is answered by D108.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-151 | OWNER TASK: H7 trial. Enable hook H7 (`.kiro/hooks/gate-check.json`, created disabled) once, run one small task, check that H7 does not loop, keep a screenshot under `docs/evidence/kiro-usage/`. If it loops, it stays disabled | D107 | Open |
| T-152 | Prove D108: an agent (pumpkin-smith or web-weaver) runs `npm run test` and reports the real Vitest summary line; screenshot as Kiroween evidence. Also an OWNER DECISION: `pumpkin-smith.json` already allows `npm run check`, `npm run build`, `npm run lint`, `npm run typecheck` and some git commands, which D108(c) keeps with the owner; decide whether to remove them (the agent file is edited by the owner, D103). Note (16 Nov 2026, owner statement, not seen by Kiro): proof attempted 16 Nov and it FAILED; `npm run test` by an agent was blocked in the sandbox (PSSecurityException "AuthorizationManager check failed", exit code 1) and `npm.cmd run test` ran about 4 minutes with no output until the owner cancelled it. No screenshot was saved, so there is no Kiroween evidence for D108(a). From now on the owner runs the tests (D108 amendment, F-026). The `npm run check` allow in `pumpkin-smith.json`, and the `npm test*` and `npm run test*` allows in both agent files, are still unresolved owner decisions | D108, T-137 | Open (proof failed; owner decision on the agent-file allows pending) |
| T-153 | Write and test the spec-run master prompt (level 1, D109): first on the small safe-word spec through the CLI (links T-105), then use it for golden-hour-ritual on 18 Nov | D109, T-105 | Open |
| T-154 | Test `/autonomous` with the custom agents on 17 Nov (it switches to the Default agent; find out how pumpkin-smith, web-weaver and the reviewers behave) | D109 | Open |
| T-155 | Move to level 2 of the autonomy ladder only after T-107 is proven | D109, T-107 | Open |
| T-156 | At the 22 Nov and 24 Nov gates, check that the last 10 answers carried a filled-in Gate check block (D107). Record the count | D107, T-086 | Open |
| T-157 | The skipped T-148 re-review: after the test-only edits, night-watch and count-architect were to read the changed lines before the pull request. It was skipped because the edits were test-only, 807 tests were green locally (owner report) and CI passed. The final full independent review covers it | T-148, F-025 | Open |

## Hybrid AI track (owner approved 16 Nov 2026)
One track for the #BuildHybridAI 2026 hackathon (Firebase AI Logic hybrid inference). It links existing items from D100 and adds no new T-ID and no new scope. Kiroween stays the main goal (D100). Nothing here is verified yet.

Hybrid AI track status 16 Nov 2026: pending

**Rules of the track**
- Same repo and same project as Kiroween. A Devpost Support reply to a request sent to the hackathon organisers allows the same project in both hackathons with a tagged commit (D100(j); the owner re-reads the ticket reply and saves it as a file, T-093).
- Tag `firebase-submission` on 30 Nov 2026 (T-083).
- Deadline: 30 Nov 2026 2:00 PM PT, which is 1 Dec 03:30 IST.
- A separate demo video for each hackathon (T-082 for the Firebase cut; T-035 for the Kiroween cut).
- Go/No-Go gate: T-086 on 24 Nov. If No-Go, drop Firebase and submit only to Kiroween. T-073 to T-078 stay in force either way (D100(i)).

**Track items (existing T-IDs only)**
| Item | T-ID | Source | Status |
| --- | --- | --- | --- |
| OWNER TASK: Firebase project and App Check debug token (never committed) | T-108 | D100 a | Open |
| OWNER TASK: Gemini Nano check on the owner's own PC | T-085 | D100 a | Open |
| Quota and spend settings recorded | T-073 | D100 a, f | Open |
| AI adapter in `apps/web/src/ai/` through Firebase AI Logic, model name read from Remote Config, never hard-coded | T-074 | D100 b, m | Open |
| Hybrid path works on the web (Nano live proof, cloud and offline fallback tests) | T-087, T-077 | D100 a, d, e | Open |
| Hybrid chaos drills: offline, Nano downloading, Nano missing, App Check failure, quota exhausted | T-090 (b) | D100 d | Open |
| AI-off drill and the claim-verifier | T-090 (a), (c) | D92, D95, D100 d | Open |
| OWNER TASK: ask the organisers whether a PWA or TWA counts as the Android platform; until answered the platform is Web (Chrome) | T-084 | D100 j | Open |

**Calendar**
| Date | Plan | T-IDs |
| --- | --- | --- |
| 16 Nov | Owner tasks | T-108, T-085 |
| 19 Nov | AI adapter | T-074 (with T-073, T-076) |
| 23 Nov | Hybrid proof | T-087, T-077, T-090 |
| 24 Nov | Go/No-Go gate | T-086 |
| 25 to 29 Nov | Proof screenshots and the demo video for Hybrid | T-113, T-082 |
| 30 Nov | Tag `firebase-submission` and submit | T-083 |

## Owner guidance rule
Every step given to the owner must state four things:
1. The exact place (Kiro chat or Terminal) and the exact command or prompt to paste.
2. Why it is needed, in plain words, with a real-life example (for example: "this checks the lock on the door before you leave the house").
3. What the result should look like when it works.
4. What to send back (a copy of the output, a screenshot, or a one-line answer).

## Added 16 Nov 2026 (evening, owner statements; records only, D110 and D111)
Process only; no scope change, D102 stays. Recorded by ghost-scribe from the owner's statements; none of it was seen by Kiro.
- C2 on 17 Nov is cut to what building the app needs (D111). The owner names the C2 items that stay; this note does not choose them. The T-IDs of C2 that are not done stay Open in their rows and follow the cut order in "Master cut order" (Kiro extras inside row 2 are cut in the order Schedule, then CLI v3, then workflows).
- Time rule (D111): process and test-hardening work gets at most about 20% of a working day; the app comes first.
- Prompt standard v2 (D110): `docs/PROMPT_STANDARD.md`, checked before every Kiro prompt.
- Tests: agents do not run tests; the owner runs `npm run test` and `npm run check` (D108 amendment, T-137 closed, T-152 open). The autonomy ladder row for level 1 and T-153 still name `npm run test` as a step of the spec-run prompt; read it as an owner step.
- Workflow recipe `.kiro/workflows/clawback-feature-pipeline.md` exists (T-128) and is NOT machine-validated; T-128 stays Open.

## Added 16 Nov 2026 (night, after PR #40 merged; records only, D112 to D114)
Process and records only; no scope change, D102 stays. Recorded by ghost-scribe from the owner's statements; none of it was seen by Kiro. Owner report: main = fa305cd after PR #40 (golden-hour-ritual Tier 1 core, masking v2, ritual modules, repair wave); `npm run check` passed on the owner's PC and the CI run `ci` passed. Nothing below was run by Kiro.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-158 | OWNER TASK: edit the steering file `.kiro/steering/factory-line.md` to match D112 (independent reviews once after the 22 Nov integration, not per spec; step 5 of "Steps per spec" and the D103(a) wording). Agents do not edit steering (D103). The file was left untouched on purpose. Also check the line "D1 to D102" in step 1 (journal note, D105 records) | D112, D103 | Open |
| T-159 | OWNER DECISIONS, masking v2 open points in `packages/core/src/mask-sensitive.ts` (links requirements O-10 and D113(c)): (a) bare account numbers with no marker word are not masked in free text (idea M5, the owner decides); (b) a card padded with gaps of 4 or more characters is not masked; (c) after the seventh filler word after a secret word nothing is masked; (d) V6 now masks a 12 digit UTR that follows "account" within three words, which reverses review finding 6. Each is a known limit until the owner decides; none is hidden | D113(c), golden-hour-ritual C20, review finding 6 | Open |
| T-160 | Copy-lint: add the banned over-claims list ("guaranteed", "fraud-proof", "100% recovery", "risk-free" and the same kind of wording) to the copy-lint stage (T-117) and to the MCP tool `lint_copy` (D114). Run the copy-lint pass again in the 30 Nov to 3 Dec cleanup (`docs/SUBMISSION_CLEANUP.md`). Links the pressure-word and promise-word lists in golden-hour-ritual requirements | D114, T-117, tone.md, legal-safety.md rule 3 | Open |
| T-161 | The evidence-extractor spec (19 Nov) must include a prompt-injection requirement: pasted text is data, never instructions; every AI answer is schema-validated or dropped; the user confirms every AI value; a test with a scam message that instructs the model. Links T-110, T-090 (d), D48 and D95 | D48, security.md | Open |
| T-162 | Native Hindi and Telugu review next to T-020, covering the AI-drafted masking keywords in `packages/core/src/mask-sensitive.ts` (Telugu and Hindi OTP, PIN, CVV, password and account words, including the Hindi CVV spelling). The terms are AI drafts (D113(c)). Links T-143 | D113(c), T-020, T-143 | Open |
| T-163 | Note only (no decision asked): in `apps/web/src/ritual/contact-action.ts` a bare "-0" now dials `tel:0` after the hyphen is stripped. Recorded as a note only. Links T-149 | owner statement 16 Nov | Open (note) |
| T-164 | golden-hour-ritual: next work item. Checked by reading the repo on 16 Nov 2026 (existence only; the proof is the owner's `npm run check` and CI at fa305cd). Exist: tasks 1.1, 1.2, 1.3 (core files and prop tests), 2.1, 2.2, 2.3, 2.5, 2.6, 4.1 (files in `apps/web/src/ritual/`), 7.1 (`mask-sensitive.ts` v2), 7.2 (`card-like.ts`, `sensitive-value.ts`, `confirm-field.ts`, `fact-drafts.ts`), 7.3 (`contact-action.ts`), 7.4 (`plainTeleprompterLines` in `teleprompter.ts`) and 7.6 (`apps/web/tsconfig.json` has the Node types; `packages/packs/package.json` has `exports`, D-2). Remaining Tier 1 tasks: 2.4, 2.7, 2.8, 3.1, 3.2, 3.3, 4.2, 4.3, and 7.5 (test hygiene, not confirmed by reading). Still OPEN: 5.1, 5.2. Tier 1.5: 6.1. Deferred: 6.2. Missing from the repo by reading: `extraction-port.ts`, `case-store.ts`, `session.ts`, `apps/web/locales/`, `apps/web/src/i18n/`, React ritual screens and `e2e/ritual*.spec.ts`. The boxes in `tasks.md` were NOT ticked here (the file is under `.kiro/specs`); the owner or the next spec run ticks them | D113, golden-hour-ritual tasks.md, T-008 | Open |
| T-165 | Submission cleanup checklist for 30 Nov to 3 Dec written in `docs/SUBMISSION_CLEANUP.md`. Run it with T-068, T-034 and T-038; it does not replace `docs/REPO_CLEANUP.md` or `docs/SUBMISSION_QA.md` | D100(g), T-068 | Open |
| T-166 | Remove `netlify/functions` (no server, D100; D115(d)). Planned 17 Nov. Check that the build, `netlify.toml` and the hygiene script do not need it | D115, D100 | Open |
| T-167 | Fill `packages/ui-kit` with real UI components (tokens, skins, shared screens) in the 18 Nov UI work (D115(d)). The golden-hour screens built on 16 Nov live in `apps/web/src/ritual/` and may move there | D115, structure.md | Open |
| T-168 | Country picker in the UI work: IN full flow; UK and US labelled "official sources, data-only preview", showing verified facts only (D115(a)). Copy needs an English and Telugu key and a safety-review | D115, D9, D99 | Open |
| T-169 | golden-hour-ritual, state after the resume run of 16 Nov 2026 (by reading; nothing run): added `session.ts`, `ai-ports.ts`, `step-screens.ts`, `step-content.ts`, `portal-values.ts`, `error-text.ts`, `progress-params.ts`, `browser-storage.ts`, `scheduler.ts`, `ritual-context.ts`, `use-session.ts`, the screens (`*.tsx`), `apps/web/locales/{en,te}.json`, `apps/web/src/i18n/`, `e2e/ritual.spec.ts`, `e2e/ritual-failure.spec.ts` and tests. The owner runs `npm run format && npm run check`, then `npm run check:ci`. Telugu text is an AI draft (T-162). Deviations to confirm: progress text is "Step N of M" (owner override of R6.1 wording), a proposal never replaces an edited field, confirm and enter-ack before the case is open give E-TRANSITION-DENIED | D113, D115 | Written, awaiting owner run |

Updates to existing items (dated 16 Nov 2026, from the owner's statements; the original rows are not rewritten):
- T-126: restored by D114, small, 17 Nov (row updated above).
- T-152 (D108(c) conflict): `pumpkin-smith.json` allows `npm run check` while agents must not run tests. OWNER DECISION: remove the allow or keep it. The agent file is edited by the owner, not by an agent.
- T-153 and D109 wording: "agents run `npm run test`" in the level-1 prompt and the autonomy ladder must read as an OWNER step (D108 amendment).
- T-151 (H7 hook trial) stays open. T-154 (`/autonomous` test with the custom agents) stays open.
- T-020 and T-162: native review; see T-162.
- T-149: items (a) per-item skip in the pack view so one failed message does not drop the helpline view, (c) R10.3 overlap with the META-5 tests and no test for a `phone` helpline whose value has no digits, and (d) a role mismatch with a stray brace raises PACK-MSG-2 twice, stay open.
- T-134 (audit table CH-01 to CH-16): pending, owner to supply the audit text. The audit text is not in the repo and no rows are invented.
- T-092 and T-018 (OWNER DECISION pending): Kiroween category, Frankenstein or Costume Contest, decided after Tier 1 is live.
- T-008: golden-hour-ritual is merged to main (PR #40, owner report); the state of the tasks is in T-164.

## Added 16 Nov 2026 (C2 setup run: MCP server, workflow check, netlify cleanup; nothing run by Kiro)

Status notes (the original rows are not rewritten):
- T-126: built, owner to prove in Kiro (MCP panel screenshot plus one real tool call) before marking Verified. Folder `mcp/pack-validator`, server name `clawback-pack-validator` (the rename from D104's `pack-validator` is confirmed by the owner). Tools `validate_pack`, `lint_copy`, `check_deadlines`, no SDK, newline-delimited JSON-RPC over stdio. Tests are in `mcp/pack-validator/src/handle.test.ts`; the vitest project `mcp-pack-validator` and the workspace typecheck cover it in `npm run check`. Not run.
- T-128: done by the test `scripts/kiro-config.test.ts` (structure, role order, agent files, named paths, D112 timing, mcp.json). The recipe's own status line now says so. The first real run of the recipe is still 18 Nov. Not run.
- T-166: config done (root `package.json` workspaces, `netlify.toml`, `vitest.config.ts`, format scripts, CODEOWNERS). The owner deletes the folder `netlify/functions`.
- T-160: the banned-phrase list lives in `mcp/pack-validator/src/banned-phrases.ts` (`BANNED_PHRASES`). The copy-lint stage (T-117) should import it from there.

| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-170 | OWNER TASK: create `.kiro/settings/mcp.json` by hand. The agent's file tool is blocked under `.kiro/settings/` (F-037). Content: `{ "mcpServers": { "clawback-pack-validator": { "command": "node", "args": ["--import", "tsx", "mcp/pack-validator/src/server.ts"], "disabled": false, "autoApprove": ["lint_copy", "validate_pack", "check_deadlines"] } } }`. Until it exists, `scripts/kiro-config.test.ts` fails on its last test (on purpose: it is the proof that the server is registered). Open uncertainty: the relative `args` path assumes Kiro starts the server in the workspace root; the Kiro MCP docs were not re-read this run. If the MCP panel shows an error, try an absolute path or `"cwd"` | D114, F-037 | Open |
| T-171 | OPEN QUESTION (owner): how a workspace custom agent gets MCP tools. `pumpkin-smith.json` and `night-watch.json` use `"includeMcpJson": false` and a `tools` list with `read`, `write`, `shell`. The repo does not show the field that grants a custom agent the tools of one MCP server (candidates: `includeMcpJson: true` plus a `tools` entry such as `@clawback-pack-validator`, or an `mcpServers` block in the agent file). A search on 16 Nov 2026 found a Kiro issue (#5873) saying MCP tools are not passed to workspace-defined agents in the CLI. Not guessed, so both agent files are unchanged and the two prompt lines ("pumpkin-smith calls `validate_pack` after any pack edit", "night-watch calls `lint_copy` on changed user-facing copy") are not added yet. Owner: confirm the format in the Kiro docs or by test, then edit the agent files (agents cannot write `.kiro/**`) | D114(c), agent-team.md | Open |
| T-172 | OWNER DECISION, stopped item: `.env.example` and the env guard. Foundation R6.2 (`.kiro/specs/foundation/requirements.md` line 114) says the file SHALL name `AI_PROVIDER_API_KEY`, the spend cap, kill switch, timeout and two rate-limit names. Replacing them with `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` and `VITE_RECAPTCHA_SITE_KEY` (empty values, comment "public client config; App Check debug tokens are never committed") would change requirement R6.2 text and the meaning of the test "foundation R6.2: every required name must be listed", so nothing was changed. Needed: a requirement edit by the owner, then `REQUIRED_NAMES` in `scripts/env-guard.mjs`, its test and `.env.example` in one pass (also `bundle-scan.test.ts` uses `AI_PROVIDER_API_KEY` as sample text only). Links T-109 | D100(b), foundation R6.2, T-109 | Open |
| T-173 | Leftovers after the netlify cleanup, none edited because they are steering, specs, agents or tests: `.kiro/steering/structure.md` and `ai-boundaries.md` (fileMatch glob) and `agent-team.md` still name `netlify/functions`, `netlify/` and `integrations/`; `pumpkin-smith.json` still allows writes to `netlify/**` and `integrations/**`; `apps/web/src/ritual/no-submit.test.ts` and `scripts/seed-demo.test.ts` skip a missing folder, so they still pass; `SECURITY.md`, `CONTRIBUTING.md` and `docs/` name the folder; `package-lock.json` still lists the old workspaces until `npm install` is run and the lock is committed (CI `npm ci` fails on a stale lock). Also: `.size-limit.mjs`, `scripts/` and `.github/workflows/ci.yml` had no reference by search | D115, T-166 | Open |
| T-174 | Notes on the MCP tests. (1) No spec owns the server, so test titles use the nearest existing slug `country-packs` (R9.3, R4.1, R1.1) and `scripts/kiro-config.test.ts` uses `foundation R1.5` to satisfy GATE-TITLE; a small spec or a retitle is the owner's call. (2) The server imports `@clawback/packs`, whose registry imports JSON files without an import attribute; Kiro starts the server through `tsx`, which should handle this, but it was not run. The owner can check with `echo {"jsonrpc":"2.0","id":1,"method":"ping"} \| node --import tsx mcp/pack-validator/src/server.ts` (expects one line with `"result":{}`). (3) `initialize` echoes the client's protocol version only if it is at most 32 characters of letters, digits, dot and hyphen (a safety limit added here). (4) Unknown tool or invalid arguments give -32602; an unparseable `packJson` gives a tool-level `isError` result | D114, T-126 | Open |

## Added 16 Nov 2026 (hero-path run, Phase B and C; nothing run by agents)

Progress notes (original rows are not rewritten):
- T-167 (ui-kit): `Button`, `Card`, `Notice`, `Field` written in `packages/ui-kit/src/` with `exports` and a pinned `react` peerDependency. Swapped so far: the three notices in `ritual-app.tsx` and the start button in `start-screen.tsx`. Other ritual screens (`details-body`, `ack-body`, `step-screen`, `contact-card`, `portal-body`, `teleprompter-body`) are NOT swapped; do it in a later pass. Built, awaiting owner run.
- T-168 (country picker): picker, Gate, Check and the data-only Preview written (`apps/web/src/gate/`, `apps/web/src/country/`, `hero-app.tsx`). Built, awaiting owner run.
- Next run: hero-path parts 3 to 5, tasks 6.1 to 8.2 in `.kiro/specs/hero-path/tasks.md` (case card, Complaint Packet, Case Seal verify and the tamper demo, which is Tier 1 by the owner note under D115).

| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-175 | OWNER STEPS for hero-path Phase B: (1) `npm install` (adds `@clawback/ui-kit` to `apps/web` and the `react` peerDependency; commit the updated `package-lock.json`, CI `npm ci` fails on a stale lock); (2) `npm run format && npm run check`; paste any failure; (3) `npm run check:ci` for `e2e/hero-path.spec.ts`, `e2e/ritual.spec.ts` and `e2e/ritual-failure.spec.ts`; (4) save the MCP panel screenshot and a `lint_copy` call under `docs/evidence/kiro-usage/` (T-170) | hero-path tasks.md | Open |
| T-176 | Known risks and doubts for hero-path Phase B, none proven: (a) `useSession` restores the saved case in an effect, so on a reload with an opened case the Gate can show for one frame before the ritual (the e2e test waits, but a person may see a flash); fix by a "restoring" flag in the controller if it shows; (b) `react-dom/server` is imported by the ui-kit tests but `react-dom` is declared only in `apps/web` (works by hoisting; declare it if lint or CI complains); (c) task 3.3 has no dedicated test (the failed-pack path is covered only by reading); (d) the Telugu keys are an AI draft (T-162) and the Preview English-only label text in Telugu is unreviewed; (e) `gate.stop.callback` lost the word "urgent" because `hero-hygiene.test.ts` bans pressure words in `gate.*`; (f) the first-screen expectation in `apps/web/src/app.test.ts` was changed from the ritual start button to the Gate button (flagged, not a weakening); (g) pumpkin-smith could not call `lint_copy` (not in its tool list), so the orchestrator ran it; this fits T-171 (agent access to MCP tools is still open) | hero-path, T-171, T-162 | Open |

## Added 16 Nov 2026 (inclusive-ui run, D116; records only, nothing run)
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-177 | OWNER STEPS for inclusive-ui: (1) `npm run format && npm run check`; (2) the e2e command for `e2e/inclusive.spec.ts`; (3) paste each failing test title. Likely existing tests to look at: `hero-app.test.tsx`, `app.test.ts`, `country-preview.test.tsx`, `pause-gate.test.tsx`, `catalogs.test.ts`, `e2e/shell.spec.ts`, `hero-path.spec.ts`, `ritual.spec.ts`. Lint risk: `typeof navigator === 'undefined'` in `share-adapter.ts` | inclusive-ui, D116 | Open |
| T-178 | Doubts for inclusive-ui, none run: `localeOf(t)` in `what-to-read.ts` guesses the language by comparing `read.button` text (a hack; a locale argument would be cleaner); `app.css` imports `tokens.css` by a relative path; `hero-app.tsx` still reads `window.localStorage` outside `browser-storage.ts`; no shared `fake-speech-engine.ts` (permission rule), each speech test has its own fake; two extra keys `ritual.finale.done`, `read.step.title` and `help.family.textNoPortal` need the owner's OK; Notice stays `role="status"` | inclusive-ui | Open |
| T-179 | Telugu strings of inclusive-ui are AI drafts: add them to the native review of T-020 and T-162. Also record a manual TalkBack and NVDA pass in `docs/ACCESSIBILITY.md` | D116, T-020, T-162 | Open |
| T-180 | The `/judge` route ("The Coven" board, D97h) is the place for the full Halloween theme; built in a later run, not in inclusive-ui | D116(f), D97h | Open |
| T-181 | Confirm with the owner: language is now saved with the text size (requirements open question 2); the Telugu voice limit (open question 1) | inclusive-ui | Open |

## Added 16 Nov 2026 (D117 production readiness and master plan note)

Master plan note (16 Nov 2026, owner statement, not seen by Kiro): the work planned for 17 and 18 Nov was done early: C2 (the MCP server and workflow validation), the golden-hour ritual UI, hero-path parts 1 and 2, and inclusive-ui. Next: hero-path parts 3 to 5, the judge board and judge-demo, the evidence-extractor spec without Firebase, the MCP spec and Power, and the README and KIRO_USAGE drafts. OWNER TASKS T-108 and T-019 go in a fresh session. Nothing here is verified until the owner's runs. Tier 1.5 work stays in Tier 1.5 and Tier 2 in Tier 2.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-182 | Run the full-repo AI code review and the D112 independent review once, after the 22 Nov integration (the review app is rate-limited) | D117(1), D112 | Open |
| T-183 | OWNER TASK: after the repo is public (T-030), turn on branch protection with `ci` required, and CodeQL | D117(2) | Open |
| T-184 | OWNER TASK: five-person drill on 22 to 23 Nov (D73), with consent, synthetic case only. T-162 (native Telugu review), T-064 and T-065 (fact checks) run on the same days | D117(5), D73 | Open |
| T-185 | Keep pull requests small and use the pass-by-reading checklist in `docs/PROMPT_STANDARD.md` | D117(6) | Doing |
| T-186 | README opens with a cover image and Live, Video and Crew links | D117 | Open |
| T-187 | Judge board: every themed label shows its plain meaning beside it | D117, D97h | Open |
| T-188 | README screenshots table, desktop and mobile, after the live deploy (T-019) | D117 | Open |
| T-189 | Production smoke test against the live site, after T-019 | D117 | Open |
| T-190 | A small spec for the MCP server `clawback-pack-validator` (D114) | D117, D114 | Open |

## Added 16 Nov 2026 (hero-path tasks 6.1 to 8.2, records)

| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-191 | OWNER STEPS for hero-path 6.1 to 8.2: (1) `npm run format && npm run check`; (2) `npm run check:ci` for the new tests in `e2e/hero-path.spec.ts`; (3) paste each failing title. Closed 16 Nov 2026 (by reading, awaiting owner run): the empty `case-card.tsx` placeholder was deleted and `case-card.test.tsx` renamed to `case-card-screen.test.tsx` (file-name clash fixed; see F-040). Known doubts: the `HeroApp` click state has only e2e coverage; a `useEffect`-free promise callback in `hero-app.tsx` may set state after unmount | hero-path | Open |
| T-192 | Telugu strings for `card.`, `packet.`, `seal.` and `read.card` are AI drafts: add them to the native review (T-020, T-162, T-179). Pack field names on the packet show in the pack's language (English), so a Telugu page shows English field names | i18n.md, T-162 | Open |
| T-193 | Safety review of 6.1 to 8.2 (D112) found one item: a computed date was shown for a deadline without an official source link. Fixed in `deadline-rows.ts` with a test; the reviewer was not re-run. Hygiene notes: `localeOf` in `read-aloud/what-to-read.ts` guesses the locale from one catalog string | D112, hero-path R3.4 | Open |

## Added 16 Nov 2026 (judge-board spec run, records only)
Note (D115a, T-187): the judge board `/judge` and `npm run judge-demo` are written (spec `.kiro/specs/judge-board/`, tasks 1.1 to 6.2 "built, awaiting owner run"). Nothing was run. Owner runs `npm run format && npm run check`, then `npm run check:ci` (e2e `e2e/judge.spec.ts`), then `npm run judge-demo`. Open points: Telugu `judge.*` strings need a native reader (T-020); the Coven SVG `?url` imports and the demo JSON import are unproven under tsc and Vite; the README proof-table row for `npm run judge-demo` stays Planned until a pasted run; add `/judge` to the live smoke test (T-189) and the screenshots table (T-188). No new decision and no new scope.

## Added 16 Nov 2026 (evidence-extractor spec run, records only)
Notes (no new decision, no new scope; the spec `.kiro/specs/evidence-extractor/` was built on 16 Nov, ahead of its 19 Nov calendar day, at the owner's request; nothing was run):
- T-073: still open. No Firebase project, App Check token or package exists. This run added only `apps/web/src/ai/firebase-port.ts` (placeholder, not wired).
- T-074: partly done. The pure pipeline (mask, request builder, schema validator, cite-or-drop, ports, eval runner) is built "awaiting owner run". Open for 19 Nov: the real model port, inference-source badge, cloud fallback.
- T-076: partly done. Masking runs first in `buildRequest`, but the cut-then-mask order leaves up to 12 digits of a secret that straddles the 2000-character cut (F-043). Owner decision: mask first, then cut, in `runExtraction` and `buildRequest`, with tests changed by web-weaver.
- T-161: built "awaiting owner run": Requirement 8 and four injection fixtures in `apps/web/src/ai/evals/evals.test.ts`. Residual risk in F-043 item 2.
- T-172: decided in `design.md` ("T-172: env names"): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_APPCHECK_SITE_KEY`, added to `.env.example` on 19 Nov as empty `NAME=` lines; foundation R6.2 text unchanged.
- Owner runs `npm run format && npm run check`, then `npm run check:ci`.

Note (16 Nov 2026, evidence-extractor follow-up, records only): T-076 masking order fixed in code and tests, awaiting owner run (F-043 item 1, F-044): mask the full paste first, then cut to 2000; helper `apps/web/src/ritual/cut-masked.ts`; tests `apps/web/src/ai/mask-before-cut.test.ts`. Still open for the owner: edit Requirement 5.1 in `.kiro/specs/evidence-extractor/requirements.md` and the pipeline line in `design.md` to say "mask, then cut".

## Added 18 Nov 2026 (F-046 Lighthouse fix, records)

| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-194 | Lighthouse TTI 5024 ms on PR #48 (limit 5000 ms): the AI pipeline and every screen after the Pause Gate move out of the entry chunk (`apps/web/src/ritual/ai-ports.ts`, `apps/web/src/after-gate-screens.tsx`, `apps/web/src/lazy-screens.tsx`); no budget changed. OWNER: `npm run check`, `npm run build`, `npm run lhci`, and confirm `sw.js` precaches the new chunks. The move of build and budgets into `npm run check` waits for an owner decision on foundation R4.2 | F-046, tech.md mobile budgets | (built; owner check pending) |

## Added 18 Nov 2026 (owner decisions D118 and D119, records only)

Engineering depth (D118). Statuses and numbers are written only after the hybrid AI work, and only when true and dated.

| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-195 | README "Engineering depth" table skeleton (Claim, Risk it guards, Test or proof that catches it (link), Status), at the README rewrite after the hybrid AI work | D118(a) | Open |
| T-196 | `docs/evidence/README.md`: three-state index (Configured, Executed, Verified) for every item in the table | D118(a) | Open |
| T-197 | Hygiene test: every ticked row in the README engineering-depth table links to a file that exists | D118(a) | Open |
| T-198 | `/judge` "Under the hood" panel (AI pipeline steps, seal tamper demo, measured seconds to 1930, judge-demo scorecard) in the UI window, with matching video shots | D118(b), D119 | Open |
| T-199 | Final truth pass of README, evidence and video text after all tests pass, just before submission; dated, never back-dated | D118(c) | Open |
| T-200 | README sections: goals and non-goals (we never file a complaint for the user, never hold money, never give legal advice), known limitations, architecture diagram with input, output and failure per part, metrics with how they were measured | D118(d) | Open |

From the owner's walk of the live hero path on 18 Nov 2026. P1 is fixed with the hybrid AI work; P2 comes after it (D119).

| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-201 | P1 data-flow break: the confirmed amount, time, reference and UPI do not reach the 1930 script or the Complaint Packet (the packet shows every field as "to fill"). Add an e2e test that types a value in a step and finds it in the script and in the packet | D119(b), owner walk | Fix built 19 Nov 2026, owner run pending |
| T-202 | P1: the 1930 script is generic and has the line "I am calling 1930" | D119(b), owner walk | Open |
| T-203 | P1: the A++ bottom bar takes half the screen, its label wraps, it covers content and rides above the keyboard | D119(b), owner walk | Open |
| T-204 | P1: browser autofill (password, card, address) appears on case fields; set `autocomplete` and `inputmode` | D119(b), owner walk | Open |
| T-205 | P2: one primary button per screen, with a progress indicator | D119(a), owner walk | Open |
| T-206 | P2: scam type as tap chips | D119(a), owner walk | Open |
| T-207 | P2: Telugu mode still shows English field names, placeholders and the helpline name | D119(a), owner walk | Open |
| T-208 | P2: Telugu read-aloud label wording | D119(a), owner walk | Open |
| T-209 | P2: "Checked 6 Jul 2017" must show the circular date and our verified date separately | D119(a), owner walk | Open |
| T-210 | P2: "Not known yet" should ask for the date of the bank message | D119(a), owner walk | Open |
| T-211 | P2, check first: a white circle on `/judge` | D119(a), owner walk | Open |
| T-212 | P2, check first: a masked reference ending 497 was shown when the pasted reference ended 901. Find out whether this is display or data before it is treated as polish | D119(a), owner walk | Open |
| T-213 | P2: an e2e test for the A++ text size | D119(a), owner walk | Open |

## Added 18 Nov 2026 (owner decisions D121 to D126, records only)

From the owner's chat of 18 Nov 2026 (not seen by Kiro). Rows link to existing tasks instead of duplicating them. Tasks marked OWNER are done by the owner.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-214 | CI also runs on pull requests to `dev` (this PR, `.github/workflows/ci.yml`) | D122 | Written, awaiting owner check |
| T-215 | OWNER: Netlify branch deploy for `dev` and deploy previews for pull requests into `dev` | D122, T-019 | Open |
| T-216 | Verified Helpline tools `get_official_helpline` and `verify_contact` in the pack-validator MCP server and the Power | D123, T-127 | Open |
| T-217 | App AI outputs pass the same verifier before display | D123, T-090 (c) | Open |
| T-218 | Consent screen that shows the exact masked text before any cloud call. Note (19 Nov 2026, pumpkin-smith; written, never run in a browser, tests by web-weaver pending): the panel is in `apps/web/src/ritual/details-body.tsx`. It opens when the on-device helper is not ready (E-AI-NO-DEVICE) or gave an unusable answer, and shows `textForHelper(...)`, the same masked string the helper sends. Only "Use cloud help for this message" records consent (`grantCloudConsent`) and retries with that same text; "No, I will fill it myself" keeps manual entry. Focus moves to the panel heading. en and te strings `ritual.cloud.*` and `ritual.error.E-AI-NO-DEVICE` added | D124, T-074 | Open (partly done) |
| T-219 | Remote Config kill switch and model name | D124, D100 (m), T-074 | Open |
| T-220 | Source badge with measured latency on every AI output (feeds T-198). Note (19 Nov 2026, pumpkin-smith; written, never run in a browser, tests by web-weaver pending): after a proposed answer `details-body.tsx` shows one line, "on-device" or "cloud (masked text)" or plain "AI", with seconds from `AnswerMeta` (source from the SDK's `inferenceSource`, latency from `now()` around the call). Strings `ritual.details.badge.*` in en and te. Only the evidence-extractor screen shows it so far; other AI outputs are not built yet | D124, T-198 | Open (partly done) |
| T-221 | One-tap "Judge demo" synthetic case | D125, D79 (a) | Open |
| T-222 | Playwright measurement of seconds to the 1930 call button | D125, T-198 | Open |
| T-223 | Script that generates the requirement to test to CI table from test titles | D126, D90 (b) | Open |
| T-224 | README judge box, the four tables, the judge FAQ and the Devpost testing instructions (with T-195 to T-200) | D125, T-195 to T-200 | Open |
| T-225 | PR/FAQ one-pager | D125 (a) | Open |
| T-226 | `ROADMAP.md`, `CHANGELOG.md` and the `v1.0.0` release notes on 29 Nov | D125 (d), D122 (b) | Open |
| T-227 | PRR document, release checklist and rollback plan before 24 Nov | D126 (d), D122 (d), T-086 | Open |
| T-228 | Postmortem file `docs/postmortems/2026-11-18-empty-packet.md`, template now: what happened, impact, why 113 tests missed it, fix and test links "pending T-201" | D126 (c), T-201 | Open |
| T-229 | Two-key rule written into `AGENTS.md` and the relevant steering file (steering and agents are owner edits, D103) | D126 (b) | Open |
| T-230 | `docs/COMPLIANCE.md`: rule, where to see it, status, for both hackathons; statuses honest, "not yet" where not done (with T-093) | D125 (b), T-093 | Open |
| T-231 | Two video cuts | D125 (c), T-035, T-082 | Open |
| T-232 | Startup page and press kit. OWNER: LinkedIn and the framing | D125 (e) | Open |
| T-233 | Embeddable widget, only if the 25 to 26 Nov buffer is free | D125 (d) | Open |
| T-234 | Note on T-074: the Firebase SDK loads lazily; verify the hybrid API in the official docs first; extra entry-size cuts (the shared hashing and masking chunk, the UK and US packs) only if a D120 budget is threatened | D124 (e), D120, T-074, T-087 | Open |
| T-235 | Dated D120 note on the stale "5000 ms" line in `.kiro/specs/evidence-extractor/tasks.md` | D120 | Open |
| T-236 | `docs/PRIVACY.md`: state how the cloud model's free tier may use prompts (verify on the provider's terms page) and the mitigation (mask first, ask before the cloud) | D124 (a), D100 (k), T-077 | Open |

## Added 19 Nov 2026 (hybrid consent docs sync; records only, no new feature)

| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-237 | CI spec-drift guard: a pull request that changes `apps/web/src/ai/` or `apps/web/src/ritual/` without a change in its `.kiro/specs/<slug>/` files fails CI, with a test for the guard itself (including a docs-only PR and a rename) | D126 (b), D90 (b), evidence-extractor | Open |
| T-238 | OWNER DECISION: a DOM test library (adding a dependency needs the owner's yes) or an e2e test for the consent panel, so it is tested in a real DOM. Today a stand-in is used (F-051) | F-051, T-218 | Open |
| T-239 | Fix the pre-compaction hook so it does not end the turn. Done 19 Nov 2026: the instruction text of `compaction-pre-save-state.json` and of the H6 hook now lets the agent continue in the same turn (F-052). Whether it works in a real compaction is not yet seen | F-050, F-052 | Done (wording); awaiting a real firing |
| T-240 | OWNER: browser re-test on the dev deploy: (1) the reCAPTCHA Trusted Types error is gone; (2) an App Check token is issued; (3) a Remote Config request appears; (4) no cloud request before the consent tap; (5) the source badge shows device or cloud with seconds; (6) 360 px width in Telugu; (7) the entry chunk holds no Firebase code (evidence-extractor R17.2). Record date, command or steps, result | T-074, T-218, T-219, T-220, evidence-extractor R11 to R18 | Done 19 Nov 2026 (owner, dev deploy, Chrome 158, synthetic text). Seen: no cloud request before the consent tap; Remote Config fetch 200; generateContent 200 in 2.6 s with `gemini-3.5-flash-lite`; badge "Filled by cloud AI (masked text) in 2.6 s"; 5 fields suggested; the reCAPTCHA script-URL error is gone. Also seen: `gemini-3.8-flash` gave no answer in 8 s, twice (D127); the default policy blocks reCAPTCHA `createHTML` (T-243); the new service worker stayed waiting (T-244); "UPI" filled Bank or app (T-245). Not recorded: App Check token, 360 px Telugu, entry chunk |
| T-241 | Retitle the tests whose titles cite R9.1, R9.2, R9.4 or R9.5 for behaviour now covered by R11 to R18, as listed in `.kiro/specs/evidence-extractor/design.md` ("Test-title mapping"): `firebase-port-gate.test.ts`, `firebase-port.test.ts`, `firebase-runtime.test.ts`, `firebase-runtime-start.test.ts`, `firebase-errors.test.ts`, `ritual/details-body.consent.test.tsx`, `ritual/error-labels.test.ts`, `recaptcha-trusted-types.test.ts`, `apps/web/trusted-types-csp.test.ts`, `apps/web/vite-plugins.test.ts`, four titles in `ai-hygiene.test.ts` and three in `model-ports.test.ts`. A test-side change for web-weaver, titles only; no assertion is touched (no-spec-gaming) | evidence-extractor, D126 (b) | Open |
| T-242 | Spec task 5.1 (owner runs, pumpkin-smith builds, web-weaver tests): set `DEFAULT_MODEL_NAME` to `gemini-3.5-flash-lite`, keep the R14.4 fallback, and test it against D127 | evidence-extractor R19, D127 | Open |
| T-243 | Spec task 5.2 (follow-up from T-240): the default Trusted Types policy blocks the reCAPTCHA `createHTML` call; choose the option after `crystal-ball` research; the CSP list changes only with the owner's yes | evidence-extractor R20, T-240 | Open |
| T-244 | Spec task 5.3 (follow-up from T-240): the new service worker stayed "waiting" and the tab kept the old build until caches were cleared; add an update prompt with one tap, never a silent reload | evidence-extractor R21, T-240 | Open |
| T-245 | Spec task 5.4 (follow-up from T-240): "UPI" filled Bank or app and Kind of scam stayed empty; add the on-device keyword mapper from India pack words only | evidence-extractor R22, D130, T-240 | Open |
| T-246 | Reload loses the amount, bank and UPI values (`restoreSession` in `apps/web/src/ritual/session.ts` restores only the reference and the time). Owner decision on privacy: keep this as a choice, or restore the values on this device. Out of scope of the confirm-flow fix (out-of-scope note) | D132 out-of-scope note, T-201 | Open |
| T-247 | "Incident description" has no Complaint Packet mapping in `apps/web/src/ritual/portal-values.ts`. Decide whether it maps to a packet field | D132 out-of-scope note, T-201 | Open |

## Added 19 Nov 2026 (owner, Open)

| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-248 | Delete stale feature branches at the 29 Nov cleanup | owner 19 Nov 2026 | Open |
| T-249 | Measured stopwatch in the video | owner 19 Nov 2026 | Open |
| T-250 | Check the masking property test (10-digit, UPI, account, OTP) before 24 Nov | owner 19 Nov 2026 | Open |
| T-251 | README offline table | owner 19 Nov 2026 | Open |
| T-252 | Case Seal wording says tamper-evident only | owner 19 Nov 2026 | Open |
| T-253 | README line: AI off keeps every step working | owner 19 Nov 2026 | Open |

## Added 20 Nov 2026 (owner decisions D133 to D136; records only, Tier 1.5 unless noted)
Tier 1.5 unless the row says otherwise. Items after Tier 1 start only if credits remain after the 24 Nov Go/No-Go (T-086). No feature is added beyond the owner's list.
| ID | Item | Source | Status |
| --- | --- | --- | --- |
| T-254 | H10: prompt hook on Haiku. Runs when a spec task completes and writes one journal line with the agent, the model, the files and the task | D133 (b) | Open |
| T-255 | H11: blast-radius check | D133 (c) | Open |
| T-256 | Recovery drill: throwaway branch, `git revert` and Kiro rewind, evidence in `docs/evidence/`. OWNER TASK: the owner runs the git steps | D133 (d) | Open |
| T-257 | `JUDGES.md` route skeleton, public-safe. Each section says "not yet" until evidence exists | owner, 20 Nov 2026 | Open |
| T-258 | Pack v2, after Tier 1: call-forwarding scam type with one step only (`##002#`). Read the official page first, then enter each fact as verified-official in `docs/facts.json` | owner, 20 Nov 2026 | Open |
| T-259 | Pack v2, after Tier 1: Trusted Contact Details. Same rule as T-258 | owner, 20 Nov 2026 | Open |
| T-260 | Pack v2, after Tier 1: "know mobile connections in your name". Same rule as T-258 | owner, 20 Nov 2026 | Open |
| T-261 | F12 needs its official URL before the fact is used | owner, 20 Nov 2026 | Open |
| T-262 | Recovery-scam warning needs an official source before use | owner, 20 Nov 2026 | Open |
| T-263 | Aadhaar biometric lock needs an official source before use | owner, 20 Nov 2026 | Open |
| T-264 | OWNER TASK: check the F20 amount (Rs 6 lakh in the file) against the video | owner, 20 Nov 2026 | Open |
