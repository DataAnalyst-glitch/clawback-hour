# Locked decisions (7 Nov 2026)

D1 WhatsApp B+: wa.me guardian share (Tier 1), share-to-check (1.5), lean bot Tier 2 behind a flag.
D2 Parallel tracks, one at a time. D3 Login-less anonymous start. D4 Bank step critical + conditional stop-further-loss step.
D5 Before-you-pay check (3-4 questions). D6 Deadlines effective-dated. D7 Coaching card, what-to-expect card, scam-type branching.
D8 English + Telugu first; Hindi later. D9 US/UK packs data-only with official sources. D10 Name: Clawback Hour.
D13 Pack Watcher Tier 3. D14 Hooks H1-H6 + manual legal-review + pre-commit/CI backstop. D15 Powers (Supabase, Netlify, security scanner), harness engineering, SECURITY.md.
D16 Proof mechanisms (traceability, spec-vs-vibe comparison, Kiro-caught log). D17 Friction log from day 1. D18 Drill mode. D19 Scam Autopsy share card.
D20 Packs as open data; time-to-ready metric. D21 Manual legal-review + CI backstop. D22 Frankenstein default with Costume-grade UI; revisit end of Week 2.
D23 Function-to-metaphor map; no graveyard imagery. D24 Diya (India) / candle (US, UK) skins. D25 Case Seal Tier 1. D26 Spirit Pages + A6 card Tier 1.5.
D27 Chimera manifesto. D28 Aftercare explainer, escalation ladder, lien is not a refund. D29 Model routing: Auto default, Sonnet 5.5 specs/safety, Haiku 5.5 volume, Opus rare.
D30 facts.json with source and date. D31 State packs Tier 2, official sources only. D32 Case Board three lanes Tier 1. D33 Truth labels.
D34 Paste SMS/email -> extractor -> validator -> user confirms. D35 Official sources only; no scraping; no unofficial APIs.
D36 Seance Ring with list-first accessibility. D37 Panic-UX rules. D38 Optional support step after helpline verification; harm-language safety screen.
D39 Pass the Flame levels 1-2 Tier 1.5, level 3 Tier 3 (sample data). D40 Never publish identifiers. D41 Papers, data and art are drafted outside Kiro; Kiro writes code, design.md, tasks.md.

Note (15 Nov 2026, wave 12 CA12-01): D11 and D12 were never issued. The gap is kept so that no id is renumbered.

Full rationale: PRD v2, Design Document, Technical Document and Kiro & Delivery Playbook (drafted outside Kiro).
Specs under .kiro/specs/ predate this lock (they mention voice intake, Hindi, judge login, WhatsApp as core).
Where they conflict with the decisions above, the decisions win; Kiro should reconcile each spec in its requirements step.

## Added after lock (owner approved, 7 Nov 2026)

D42 "One brain, four bodies" chimera story + Stitch View screen (Tier 1.5): one tested core renders the same case as rich UI, Spirit Pages, A6 printable card and WhatsApp text.
D43 Franken-Stack diagram opens README, Devpost text and video.
D44 Week 2 stranger test decides category: if a stranger cannot name the four stitched technologies from the video, submit under Costume Contest.
D45 Complaint Packet (Tier 1): 1930 call script, field-by-field NCRP cheat sheet in portal order, bank block request draft, from confirmed facts, sealed. We prepare; the user submits.
D46 Your Situation engine (Tier 1): effective-dated rules in core decide what applies and why; property tests.
D47 Follow-through (Tier 1.5): calculated .ics calendar and pre-written escalation letter drafts.
D48 Cite-or-drop grounding check on every AI output + AI eval suite (about 30 synthetic fixtures incl. injection; field accuracy, groundedness rate, injection resistance; recorded model calls replayed in CI) (Tier 1).
D49 Incident Narrator (Tier 1): draft from confirmed facts only; reject any number, date or name not in the confirmed set.
D50 Reply Decoder (Tier 1.5): classify a pasted bank/police reply into a fixed set with a quote; core maps class to next pack step.
D51 Tactic Highlighter (Tier 1.5): mark secrecy/urgency/authority tactics with quoted spans; feeds shield and share cards.
D52 Ask About My Case (Tier 2): answers only from pack entries and case facts with citations, else says it does not know.

Open: runtime AI provider, API key and monthly cap (not Kiro credits) to be chosen before the end of Week 1; demo must work from recorded fixtures if the provider fails.
Resolved by D100 (15 Nov 2026): the provider is Firebase AI Logic hybrid inference and no AI API key sits on any server. The fixtures fallback stays. Quota and spend settings are recorded under T-073.
Cut order if credits run short: ask-about-my-case, tactic-highlighter, follow-through, reply-decoder. Never cut the grounding check and eval suite.

## Added 8 Nov 2026: Kiro tooling (owner approved)

No user-facing features; must never delay Tier 1. Tooling budget about 300 credits.

D53 Kiro Power `clawback-pack-builder` in `power/clawback-pack-builder/` (Tier 1): asked to "add a Kenya pack", Kiro writes a pack in `packages/packs/` that passes the validator.
D54 Clawback MCP server in `mcp/clawback-server/`: `triage`, `check_before_pay`, `country_steps` (Tier 1.5); never returns or logs identifiers; keyless fixtures without an AI key; README pitches it as the B2B API for banks and telcos.
D55 Kiro Workflows recipes in `.kiro/workflows/` (Tier 1): `new-pack` (research, draft, independent safety review, eval suite) and `parallel-build` (modules in separate git worktrees). Kiro generates the recipes.
D56 Custom agents `safety-reviewer` and `pack-researcher` in `.kiro/agents/` (Tier 1); IDE or CLI only (custom agents do not run in Kiro Web).
D57 Property-based tests in `packages/core/**/*.prop.test.ts` (Tier 1): redaction (no phone, account, UPI or card identifier in any Spirit Page, share link or QR, for any input); every Your Situation outcome has a next step and deadlines stay in time order; every Complaint Packet has all required fields; any change to a sealed record fails verification. Log at least one real bug caught in `docs/FRICTION_LOG.md`.
D58 Keyless judge demo (Tier 1): `demo/cases/*.json` + demo adapter in the AI boundary; judge link defaults to demo mode; a failing live key never breaks it.
D59 Kiro Crew Pack Watcher in `crew/pack-watcher/` (Tier 3, the existing Pack Watcher run on Kiro Crew): drafts pack diffs from official pages (RBI, cybercrime.gov.in, FTC, Report Fraud UK) for human review, never auto-merge; drop if Windows/WSL setup fights back.

When: Week 1 D56, D58. Week 2 D53, D55, D57. Week 3 D54. D59 only if time is left before the Dec 1 freeze.

## Added 8 Nov 2026 (later): judging readiness (owner approved)

From a review of public Kiroween 2026 repos, competing scam-recovery tools, and how human and AI judges read submissions. No new end-user feature except D63 and the D68 failure drill.

D60 Franken-Stack diagram names a real technology per organ (LLM, JSON Schema validator, SHA-256 seal, Teletext-style Spirit Pages, paper A6 + QR, WhatsApp wa.me) and shows the MCP server (D54) as a fifth body. README story leads with "probabilistic AI stitched to a cryptographic seal", not "WhatsApp + paper". README gets a "Why Clawback is different" table without naming other tools and without "first" or "only" claims.
D61 `docs/KIRO_USAGE.md` organised by the rules' Kiro questions, each with Verified / Not yet verified. README order: problem in 30 seconds; what existing tools do and what we improve; 2-minute judge path (keyless, D58); proof table (D65); production thinking (security, privacy, errors, reliability); Kiro usage.
D62 Hook logic lives in tested scripts under `scripts/hooks/`; hooks only call them; the same scripts run in the pre-commit and CI backstop (D14).
D63 Case Seal "Try to tamper" demo (Tier 1.5): edits a disposable copy, verification fails, the original stays intact.
D64 Kiro Web opens review-only PRs for README and KIRO_USAGE.md (no code), as visible evidence of another Kiro surface.
D65 Proof table: every claim in README and Devpost links to a file path and a test name, with status Built / Partial / Planned. Never mark unbuilt work Built. Truth labels and source.asOf are shown as evidence.
D66 Commit and PR hygiene: small commits every working day, one PR per task, conventional messages, no end-of-project mega commit (steering: `commit-pr-hygiene.md`).
D67 Submission QA ritual in the last two days: link check, incognito judge-path test, live path walked five times, video recorded twice, Devpost text matches README claims (`the submission QA list`).
D68 Error handling (Tier 1): the 1930 call button and first steps work with no network, AI or server (offline cache); autosave after every step; error codes (E-AI-TIMEOUT, E-OFFLINE, E-VALIDATION, E-STORAGE, E-RATE-LIMIT) with calm English and Telugu next-step messages, never raw errors; AI failure falls back to manual entry; storage-full, private-mode and wrong-clock cases handled (core receives "now" as an input). Judge mode has a Failure Drill switch: AI down, offline, slow network (steering: `reliability-error-handling.md`).
D69 Testing and reliability: AI output contract tests against the JSON schema; golden snapshots of the Complaint Packet in English and Telugu; one e2e test per Failure Drill mode; hero flow e2e under slow 3G and CPU throttling; `docs/RELIABILITY.md` maps failure, what the user sees, what the system does, and the covering test (Tier 1). Mutation testing on core and Lighthouse CI budgets of 90+ for performance, PWA and accessibility (Tier 1.5; first to cut).
D70 Deployment readiness (Tier 1): CI gates on every PR (typecheck, lint, unit and property tests, e2e, axe, secret scan, dependency audit, pack validator, AI eval suite) with a README badge; local, PR preview and production environments with branch protection; `/api/health` returns app version, pack versions and AI status, and the footer shows the version; a kill switch moves the app to demo or manual mode when the spend cap is hit or the AI key fails; free uptime monitor, Supabase keep-alive, release tags, CHANGELOG and one-click rollback until 29 Jan 2027; `docs/RUNBOOK.md` for site down, key leak and spend cap.

Budget for D60-D70: about 150-200 credits, mostly inside Week 1 foundation work. They ride alongside Tier 1 features and never replace them.

## Added 8 Nov 2026 (final): review fixes and scope freeze (owner approved)

D71 `npm run judge-demo`: one command, offline, no keys; replays recorded AI calls, runs the eval suite, property tests and a seal tamper check, and prints a pass/fail scorecard. README gets a five-row "Where to look" table (criterion -> video timestamp, file or test), evidence links only, no self-scores.
D72 Judge Lab "Try to break it" (tests Tier 1, panel UI Tier 1.5): preset hostile pastes (instructions to ask for an OTP, script tags, fake bank links, very long text, misleading Unicode) shown being handled safely; a synthetic canary account number in demo data must never appear in any share link, QR, log or AI output. Hostile-input e2e tests and a canary property test back it.
D73 Five-person drill: 3 to 5 people run the hero flow in Drill mode on a synthetic case; record time-to-ready (target 3 minutes, D20) and one-line quotes with consent; no real victim data. Results go in README.
D74 Pitch fixes: headline is "a case that stays with you for weeks + rules that are proven + AI that must show its source"; the Case Seal is supporting proof, not the novelty claim. Spooky elements live in the Seance Ring, Spirit Pages and ritual narration, never on panic screens; the video shows this contrast. One-line context for non-Indian judges ("1930 is India's national cyber-fraud helpline"), English subtitles, and a 5-second switch to the US and UK packs. Country claim stays honest: India full flow; US and UK data-only packs with official sources.
D75 Scope freeze: no new decisions after D75 unless the owner explicitly reopens scope or a verified fact forces a change. Build order: hero flow (triage, ritual, extractor, seal, board) first; existing cut order unchanged.

Harness note under D14/D15 (not a new decision; scope stays frozen): Kiro local command sandbox on for this repo via `.kiro/settings/sandbox.json` (enabled, network mode COMMON_DEPENDENCIES so package installs work). Windows needs the one-time administrator setup that Kiro IDE prompts for. Kiro Web tasks (D64 review PRs) run in Kiro's cloud sandbox, where hooks do not run.

## Scope reopened once (8 Nov 2026): D76 Frankenstein visibility (owner approved)

D76 Make the stitches visible. (a) README "Why these should not work together" table: LLM vs validators, 1970s Teletext vs a 2026 AI case, offline paper card vs live board, WhatsApp plain text vs rich UI, immutable SHA-256 seal vs an evolving case. (b) Spirit Pages keep real Teletext limits (40x24 grid, 8 colours). (c) Video "stitching sequence": one case passes AI proposed -> user confirmed -> validator passed -> sealed -> rendered five ways, with seam labels. (d) Stitch View (S12, D42) moves from Tier 1.5 to Tier 1: one case side by side as rich UI, Teletext page, A6 card, WhatsApp text and MCP JSON. Trade to keep scope flat: Pass the Flame levels 1-2 (D39) move from Tier 1.5 to Tier 2. Drill mode stays at Tier 1.5 because the five-person drill (D73) uses it. (e) Seams provenance trail (Tier 1.5): a small stitch mark beside each field opens which organ produced it and who verified it (AI, user, validator, seal), built on truth labels (D33).

Note from the official rules: theme fit is a Stage 1 pass/fail check, and Stage 2 scoring uses the same five criteria. D76 therefore mainly lifts Innovation, Design and Presentation, and secures Stage 1. Scope is frozen again after D76.

## Scope reopened once more (8 Nov 2026): D77 and content additions (owner approved)

D77 Link and APK check (Tier 1.5): in share-to-check and before-you-pay, a pasted link is compared with a bundled snapshot of an open-source phishing blocklist (offline, no keys; licence checked first; no scraping, D35). A hit shows "known dangerous link"; a miss never says "safe", only "not on the list, stay careful". Deterministic rule: any .apk file or APK link received on WhatsApp or SMS is a red flag ("government departments do not send APK files").
Content additions (no new feature; Week 2 pack and coaching work; every step verified from official sources such as CERT-In, RBI and cybercrime.gov.in before it enters a pack):
- New scam types under D7: "AI impersonation" (voice-cloned relative asking for urgent money, deepfake video "digital arrest", AI-written phishing) and "fake government APK" (e-challan, electricity bill, KYC, scheme).
- Before-you-pay (D5) question: "Did someone you know ask for urgent money from a new number?" -> hang up and call back on the number you already have; family safe word coaching card.
- Stop-further-loss (D4) rule for a compromised phone: if debits keep arriving, switch off mobile data or use airplane mode, call the bank from another phone to block, then 1930, and do no banking on that phone.
- Hero demo case: a synthetic farmer whose crop money is drained after opening a fake e-challan APK from a WhatsApp group, inspired by a real Nov 2026 Telangana news report; no real name or place is used.
Scope frozen again after D77.

## Scope reopened (12 Nov 2026): D78 Pause Gate and D79 judge and safety polish (owner approved)

D78 Pause Gate (Tier 1, builds on before-you-pay D5): the first screen asks one question, "Have you already sent money, an OTP or a code?" No -> five deterministic red-flag ticks (urgency or cut-off threat; asked to install an app or APK; asked for a secret code or OTP; unusual payment method; unofficial link or phone number). Any tick -> "Stop. Call the official number yourself", plus the call-back question and family safe word card (D77). No tick -> "No known scam pattern found. That does not mean it is genuine." The app never says "safe". Yes -> straight into the golden-hour flow. No AI and no message parsing on this screen; rules only, each with a rule ID and a property test. Tagline support: "Pause before you tap. Check before you pay."
D79 Judge and safety polish (Tier 1):
(a) Try demo / Reset demo: a fictional demo case opens the full flow in one tap, and one tap resets it. Merged with Drill mode (D73); fictional data only, no brand names.
(b) Escalation triggers: deterministic rules show "Talk to a person now" (1930 and the bank's official number) when the loss is large, a compromised phone is suspected, or the user reports high distress (then Tele-MANAS 14416 as well, after fact verification).
(c) Idempotency: tapping the same action twice never creates a duplicate case, report or seal; a rule in reliability steering plus one property test.
(d) README test badge showing the real count of passing tests from CI; never a hand-typed number.
Principle line for README and video: "AI suggests, rules decide, the person approves."
Roadmap line (not built): a company support bot's "already paid" case could hand off to Clawback Hour.
Build rule: every part is written fresh through Kiro specs in this repo during the submission period; no code is copied from other projects.
Budget: about 9-12 hours. Scope frozen again after D79.

## Added 12 Nov 2026: D80 Kiro evidence and safety steering (owner approved)

D80 (mostly writing and hooks, no new product features):
(a) Kiro numbers: `npm run kiro-stats` counts specs, requirements, tasks, hooks, steering files, property and unit tests from the repo and writes the table in `docs/KIRO_USAGE.md` and the README; never hand-typed (Tier 1, Week 4; Kiro writes the script).
(b) Smart hook H-pack: adding `packages/packs/*.json` triggers Kiro to scaffold the pack's fast-check and Playwright smoke tests and update the README country list (replaces one simple lint hook; Tier 1, Week 2).
(c) Steering `safety.md` and `no-spec-gaming.md` (always included) (Tier 1, now).
(d) Write-up section "Where Kiro got it wrong and how we caught it", filled from journal entries (Tier 1, Week 4).
(e) Dev-time MCP: the D54 Clawback MCP server gains a `validate_pack` tool (schema, official-source URL present, helpline number format) and is registered in `.kiro/settings/mcp.json` so Kiro calls it while building packs; dead-link checks run in CI only, never in the app (Tier 1.5, with D54).
(f) Video: the golden-hour reason ("acting in the first hour gives the best chance to stop the money") is said in the first 20 seconds.
(g) Blog and social posts (submission task): one dev.to blog post and the social posts in Week 4.
Already covered, no change: recorded-response fallback with no judge keys (D70, D71); voiceover and video order (webinar notes); specs for core and vibe for UI polish (journal).
Budget: about 6-8 hours. Scope frozen again after D80.

## Added 13 Nov 2026: D81 gaps from a general build-strategy review (owner approved)

D81 (no new product features; about 2-3 hours):
(a) Steering `tech.md` and `structure.md` already exist (imported); in Week 1 Kiro reviews and refines them against the repo (product, tech and structure files keep the project context in one place).
(b) Self-review agent (not built; grim-judge covers this): read-only; scores the repo on the five official criteria with evidence links and lists the top three weaknesses; run every two days, results logged in kiro-journal.
(c) README "Why no login or database": privacy-first and local-first by design (the case stays on the device; no accounts means no victim data to leak); plus a "Known limitations" section that feeds the honest built/not-built table.
(d) Submission checks: `.env.example` with no real values; social posts start with #KiroweenHackathon26; the blog says it was written for the Kiroween 2026 hackathon and is published inside the submission period.
Not adopted (does not fit, or already covered): login, RBAC, SQL database and migrations (no accounts by design); load testing (static PWA on a CDN); eight separate planning .md files (the PRD, Technical and Design docs already exist); a demo order with Kiro at 2:15 (we follow the judge's order: why, Kiro, how, innovation).
Scope frozen again after D81.

## Added 13 Nov 2026: D82 data lifecycle and threat model in the repo (owner approved)

D82 (Tier 1, about 3-4 hours; found by mapping the plan to a 25-dimension engineering checklist, see `the engineering coverage map`):
(a) Delete my case: one clear button wipes the case, its seal and cached data from the device, with a confirm step; a property test checks nothing remains in storage.
(b) Retention: the app keeps nothing on any server; on the device the case stays until the user deletes it, and the app shows a gentle reminder after 90 days. Stated in README and the privacy note.
(c) Backup and restore: export the sealed case as a file and import it on another device; the seal is re-verified on import (tampered files are rejected). RPO = the last completed step (autosave); RTO = one import. Stated in `docs/RUNBOOK.md`.
(d) Threat model in the repo: a one-page STRIDE table in `docs/SECURITY.md` (Kiro drafts it from the Technical doc and steering), so judges see it without leaving GitHub.
Scope frozen again after D82.

## Added 13 Nov 2026: D83 senior-team repo hygiene (owner approved)

D83 (about 1 hour, docs and config only): PR template carrying the Definition of Done; bug and feature/country-pack issue templates (no real data warning; security reports go to private advisories); CONTRIBUTING.md (Conventional Commits with requirement IDs) and CODE_OF_CONDUCT.md; Dependabot (npm + GitHub Actions, weekly) and a CodeQL workflow; `docs/ACCESSIBILITY.md` (WCAG 2.2 AA target) and `docs/PRIVACY.md` (plain-language notice); branch protection on `main` (require PR + passing CI) set by the owner in GitHub settings. Not adopted: CODEOWNERS (single maintainer), a separate ADR folder (DECISIONS.md already serves as the decision log), Storybook and OpenAPI files before the code exists (Kiro may add OpenAPI for the functions in Week 2 if time allows).
Scope frozen again after D83.

## Added 13 Nov 2026: D84 Pack Watcher as a small Kiro Crew app (owner approved)

D84: D59 Pack Watcher moves from Tier 3 to Tier 2 and is built on Kiro Crew as its own small app. Shape: a separate public repo (same GitHub account as the main submission) where a Crew of agents checks the official source pages listed in each pack's `sourceUrl` once a week, drafts a pack diff with the changed text quoted, and opens a PR on clawback-hour for human review; it never auto-merges, never touches portals or forms, and stops on any page that disallows automated access. Built in Week 3 only after Tier 1 is live; about 6-8 hours plus one-time WSL setup on Windows. Before building, the owner pastes the official rules text from the Devpost rules page so the exact eligibility (separate repo, video, write-up) is checked.
Scope frozen again after D84.

## Added 13 Nov 2026: D85 let others plug Clawback in (owner approved)

D85 builds on D53 (Kiro Power) and D54 (MCP server); no new core features.
(a) Publish the D54 MCP server as an npm package (`npx clawback-hour-mcp`), keyless by default (pack data and rules only; no AI key needed), with copy-paste config for Kiro and other MCP clients in `mcp/clawback-server/README.md`; list it in the public MCP registry if time allows (Tier 1.5, Week 3-4; the owner's npm account).
(b) "Use Clawback in your product" README section: banks, telcos, helplines and NGOs can call the MCP tools or embed the PWA via a link with a country preset; MIT licence; no data is sent to us because there is no server copy (Week 4, docs only).
(c) Country packs stay the extension point: anyone can add a country with the Kiro Power (D53); packs must cite official sources.
(d) After the hackathon (not built now): an embeddable web widget for bank and helpline websites, a versioned public API, and a Kiro plugin bundle for other MCP clients.
Safety holds for every integration: tools never return or log identifiers, never submit anything to an authority, and never say "safe".
Scope frozen again after D85.

## Added 13 Nov 2026: D86 final additions, then FINAL LOCK (owner approved)

Research basis: ITRC 2026 Consumer Impact Report (victims who sought help: 78.9% were targeted by recovery scammers, about 88% said an organisation never responded); official channels checked on government and industry sites (Sanchar Saathi/Chakshu, NPCI UPI dispute redressal, Stop Scams UK 159).
(a) Integrations brought into the hackathon (Tier 1.5, after Tier 1 is live; about 6-8 hours, built on D54): an embeddable widget (one script tag or iframe with a country preset) that banks, helplines and NGOs can drop on their site; a versioned public API `/api/v1` over the existing functions with the OpenAPI file (to-do already listed); a plugin bundle (Kiro Power + MCP config + other MCP client config) in `integrations/`. Same safety rules; no identifiers leave the device.
(b) Official channels added to packs (Week 2 content, about 3-4 hours; links and steps only, never auto-submission): India - Chakshu on Sanchar Saathi for reporting a fraud attempt that has not caused loss yet (Pause Gate "No" path), CEIR block for a lost or compromised phone, "Know mobile connections in your name", and the UPI dispute path inside the user's UPI app (NPCI dispute redressal); UK - Stop Scams UK 159 in the Pause Gate ("stop, hang up, call 159"); US - IdentityTheft.gov recovery plan. Every entry cites its official page and asOf date.
(c) Read aloud (Tier 1.5, about 3-4 hours): each golden-hour step can be read aloud in English or Telugu using the device's built-in speech; if the device has no voice for that language, the text stays and nothing breaks. Helps elderly, low-literacy and panicking users; covered by an e2e test with speech mocked.
(d) Shame-free first words (Tier 1, microcopy only): the first screen after "I already paid" says it is not their fault and that scammers are professionals, before any task; aftercare asks "How are you doing?" not "How much did you lose?".
Cut order if time runs short: (c) then (a) widget, then (a) plugin bundle; (b) and (d) always stay.

FINAL LOCK: scope is locked at D86. No new features or decisions until submission. Only verified facts, bug fixes and items already listed may change. Anything new goes to `docs/ROADMAP.md`.

## Added 13 Nov 2026: D87 Scam Alert Cards + pressure check, D88 mobile-first worldwide UX (owner approved), then FINAL LOCK again

D87 Scam Alert Cards and pressure check (Tier 1.5, about 8-10 hours; merges Pass the Flame D39 into it, so D39 is retired):
(a) Cards: one card per major scam type, per country (IN, US, UK), each with red flags, the official "never" line with its source link, what to do now (IN 1930 / cybercrime.gov.in; UK 159 and Report Fraud; US ReportFraud.ftc.gov), and a "Forward to family" button that opens a ready warning message in WhatsApp or the share sheet (the user sends it; nothing is sent automatically). First six: digital/police arrest (IN) and courier fraud (UK); "move your money to a safe account"; government impersonation demanding gift cards, crypto, wire or payment apps; AI voice-clone family emergency; fake APK / e-challan / delivery link; investment, task and job scams.
(b) Matching: ticked Pause Gate flags or words in a pasted message are matched to cards by deterministic rules with rule IDs; optional AI tactic highlighting (D51) must quote the matching span (cite-or-drop). A match shows the card; no match never says "safe".
(c) Digital arrest specifics: a Pause Gate tick ("someone on a video call says you are under arrest, or told you not to tell anyone or end the call") shows the I4C line that police and agencies do not arrest anyone on a video call, calm reassurance, and the next steps; an isolation breaker sends a pre-written "someone is scaring me, call me now" message to a trusted person in one tap (user sends it).
(d) Bank pressure check (part of `/api/v1`, D86): a bank that detects an unusual transfer in its own systems can call our API for the three pressure questions (being threatened? on a video call? told to keep it secret?) and the matching card text. The bank observes transactions; Clawback never sees bank data.
Official sources recorded in `docs/facts.json` (F12-F14) before any card text is shown.

D88 Mobile-first, worldwide, simple (applies to all UI work; no new features):
(a) Installable PWA ("Add to Home Screen"), works offline after first visit, update prompt instead of silent reloads.
(b) Budgets for low-end Android: initial JS under 200 KB gzipped, first screen usable on slow 3G within 5 seconds, 360 px wide layout, one-thumb reach for the main action.
(c) Simple UX rules: one main action per screen; helpline reachable in at most 2 taps from anywhere; plain words with icons; large text option; every screen works in English and Telugu (packs carry country language later).
(d) Halloween, creatively and only where it helps: Scam Alert Cards look like a "Wanted: this trick" poster (the trick, never a person), a small original lantern guide appears on non-panic screens, the Case Board keeps its ring, candles and lanterns; panic and golden-hour screens stay calm (D74).
Cut order unchanged: read aloud first, then the widget, then the plugin bundle; D87 cards stay after six cards are done.

FINAL LOCK (again): scope is locked at D88. No new features until submission; new ideas go to `docs/ROADMAP.md`.

## Added 13 Nov 2026: D89 technical depth through how we build (owner approved; no new user features)

D89 deepens the engineering of features already in scope. Most items are a build method chosen from day one, so they cost little extra if the foundation spec includes them.
(a) Event-sourced case (Tier 1): the case is an append-only log of typed events (fact confirmed, step done, reply decoded, deadline set). Current state is a pure reducer over the log in `packages/core`. Each event carries the SHA-256 of the previous one (a hash chain), so the Case Seal (D25) covers the whole history, not just a snapshot. This gives idempotency (D79), export/import (D82) and undo by design.
(b) Explicit case state machine with model-based property tests (Tier 1): golden-hour and Case Board transitions are a finite state machine; fast-check model-based (command) tests run random sequences of user actions against a simple reference model and check invariants (the helpline is always reachable, no step is done before its prerequisite, deadlines never move backwards, replaying the log gives the same state).
(c) Signed country packs (Tier 1.5): CI signs each pack JSON with an Ed25519 key; the app verifies the signature before using a pack and refuses tampered or unsigned packs (fallback: the bundled last-good pack). Protects the official helpline numbers from tampering.
(d) Supply chain (Tier 1.5): CI produces an SBOM (CycloneDX) and a GitHub build-provenance attestation for each release; dependencies pinned; CodeQL and Dependabot already on (D83).
(e) Browser hardening (Tier 1): strict Content-Security-Policy with no inline scripts, Trusted Types for DOM writes, and `Permissions-Policy` that disables camera, microphone and geolocation (the app needs none).
Proof: each item has a test or CI artifact listed in the README proof table and `the engineering coverage map`.
Cut order inside D89: (d) then (c); (a), (b), (e) stay because they are how the core is built.
FINAL LOCK remains at D89.

## Added 13 Nov 2026: D90 Kiro usage at senior-team depth (owner approved; no new user features)

D90 makes Kiro the engineering system, organised the way a large senior team runs delivery. It extends D53-D59, D64, D80 and D84; nothing here adds product scope.
(a) Agent team with least privilege and a two-key rule (Week 1): custom agents `architect` (read-only; reviews design.md against steering), `implementer` (writes code only inside the files of its task), `test-author` (writes tests only), `safety-reviewer` (read-only), a self-review agent (not built; grim-judge covers this; read-only), `pack-researcher` (official sources only). The agent that wrote a change never approves it: every PR gets a review from a different agent in a clean context, on a different model for `packages/core` and the AI boundary (D55 workflow).
(b) Traceability as code (Week 2): `npm run trace` reads requirement IDs in `.kiro/specs/*/requirements.md`, "Validates: Requirements x.y" in design.md, task IDs in tasks.md, test names and PR titles, and writes `docs/TRACEABILITY.md` (requirement -> property -> task -> test -> PR). CI fails if a Tier 1 requirement has no test. Kiro writes the script.
(c) Spec health checks (weekly): run `kiro-cli` `/spec analyze_requirements` on each spec (command seen in the Kiro CLI 3.0 demo; confirm availability on our machine before relying on it) and save the output under `docs/evidence/spec-health/` with the date.
(d) Dev-time MCP for agents (Week 2-3): besides `validate_pack` (D80), register the Playwright MCP and Chrome DevTools MCP so agents run e2e, performance and accessibility audits themselves and attach results to PRs; a GitHub MCP (or Kiro Web) for issue -> PR flow. Least privilege: read-only where possible, never production secrets.
(e) Async agent backlog (Week 2 onward): well-scoped GitHub issues labelled `kiro-web` are handed to Kiro Web to run while the owner is offline; each returns a PR reviewed the next morning. Cloud sandbox: no hooks there, so CI is the gate.
(f) Engineering metrics ledger (Week 4): `docs/KIRO_METRICS.md` from `npm run kiro-stats` plus the journal: specs, requirements, tasks done, tests added per task, hook catches, agent-review findings fixed, PR count and lead time, Kiro credits per spec (from the Est. Credits Used line). Real numbers only.
(g) Evidence rule: every Kiro feature claimed in KIRO_USAGE.md links to a file, PR, screenshot or CI run; anything not done is marked Planned.
Budget: about 6-8 hours spread over the weeks; most of it is configuration Kiro creates. Cut order: (f) then (c), then (e); (a), (b), (d) stay.
FINAL LOCK remains at D90.

Note on D84 (13 Nov 2026, owner asked; refinement, not new scope): if the Crew Pack Watcher is built, its own dashboard is a "Haunted Office": each Crew agent is a small original ghost at a desk on a Halloween night background, showing its real state (idle, working, waiting for review, blocked) read from the Crew run log; clicking a ghost shows its last action and the PR it opened. States come only from real logs, never animated fakes. Developer-facing only; victim screens stay calm (D74). Original art only, no known characters. Budget: about 3 hours inside the D84 estimate; dropped first if time is short.

Note (13 Nov 2026, from the Kiro steering review S-006): mentions of Supabase in D15 and D70 (sync, keep-alive) are superseded by D81c and D82b. Nothing about a case is stored on any server; Family mode carries a redacted, encrypted snapshot in the URL fragment.

## Added 13 Nov 2026: D91 Quality proofs at senior-team depth (owner approved; no new user features)

D91 adds engineering evidence that big product teams keep and judges can verify. It is process and CI work, not product scope. Kiro writes every file and script.
(a) Foundation (with the `foundation` spec): C4 context/container diagrams and a data-flow diagram in Mermaid in the README and `docs/ARCHITECTURE.md`; bundle-size gate (size-limit) in CI enforcing the 200 KB gzipped budget; `SECURITY.md` (private vulnerability reporting), `CODEOWNERS`, Conventional Commits check; one-command `npm run setup` plus demo seed data so a judge can run the app in minutes.
(b) Week 3 hardening: mutation testing (Stryker) on `packages/core` only, with the score recorded in `docs/evidence/`; supply-chain gates in CI (gitleaks secret scan, licence check, `npm audit`, OpenSSF Scorecard); AI eval report in `docs/AI_EVAL_REPORT.md` (suite results, failures, hallucination rate, honest limits); game-day drill (AI down, offline, bad pack) with a blameless write-up in `docs/evidence/gameday/`.
Not doing (-> `docs/ROADMAP.md`): visual regression, k6 load tests, chaos tooling, full SLO dashboards.
Evidence rule: nothing is claimed in the README until a file, CI run or screenshot exists; otherwise it is marked Planned.
Budget: about 5-7 hours, mostly configuration Kiro creates. Cut order: game-day, then Scorecard, then mutation testing; (a) stays.
FINAL LOCK remains at D91.

## Added 13 Nov 2026: D92 Numbers, unknowns and resume rules (owner approved; rules only, no new user features)

Lessons from a winning-style write-up, mapped to our design. They are engineering rules that Kiro adds to steering and to the specs that touch them.
(a) AI never does money or date maths: amounts, totals, deadlines (for example the RBI 3-working-day window) and "time since the scam" are computed only by pure code in `packages/core` and checked by property tests. Any number or date in AI output is treated as a claim: shown only if the pure core recomputes the same value from confirmed facts, otherwise dropped (extends D48 cite-or-drop).
(b) Unknown is not zero: a missing amount, time or fact is an explicit `unknown` value that the UI shows as "not known yet" and that blocks any step needing it, with an error code from the error table. Code never defaults a missing value to 0, "today" or an empty string. Property test: reducer and deadline functions never turn unknown into a number.
(c) Resume after interruption: each AI stage (extract, decode, narrate) saves its result as an event when it finishes; if the AI quota runs out or the network drops midway, finished stages stay in the case log and the user continues manually or retries only the missing stage. Builds on D79 (kill switch, idempotency) and D89a (event log).
(d) Live AI in the demo stays as in D58: judge link defaults to the keyless demo; a "live AI" toggle is optional and a failing key falls back to the demo without breaking the page.
Budget: about 1-2 hours, mostly requirements and property tests Kiro writes in the existing specs. Tracked as T-040.
FINAL LOCK remains at D92.

## Added 13 Nov 2026: D93 Synthetic labels and development transcripts (owner approved; rules only, no new user features)

Two more lessons from a winning-style write-up, mapped to our design. Offline checking by judges is already covered by D71 (`npm run judge-demo`: offline, no keys, scorecard).
(a) Synthetic is always labelled: every demo case, screen, Teletext page, QR, share card and video frame built from invented data carries a visible "SYNTHETIC DEMO" mark (and the data files carry `"synthetic": true`). A test fails if a demo-mode screen lacks the mark. Keeps the hero farmer case and the fake helpline (0000, example.org) from being mistaken for real data or real numbers.
(b) Development transcripts: the key Kiro sessions are saved as redacted transcripts in `docs/evidence/transcripts/` (about 8: steering review, permissions, foundation spec, foundation build, core property tests, one feature spec, one hook, one agent review), each with a one-line index entry in `docs/KIRO_USAGE.md`. Remove secrets, tokens and personal data before saving; mark any text drafted outside Kiro. Evidence only; no extra Kiro credits.
Budget: about 1 hour in total. Tracked as T-041 and T-042.
FINAL LOCK remains at D93.

## Added 13 Nov 2026: D94 One verdict everywhere and stated limits (owner approved; rules only, no new user features)

Lessons from a winning-style write-up (one registry, two pipelines, "cleared" means the same in both; human decides; limits stated), mapped to our design. Human-in-the-loop is already AGENTS rule 1 (no auto-submission): AI prepares, the person decides.
(a) One verdict, every surface: each check result (pack steps, link/APK check D77, "Your Situation" D46, safe-word and shield rules) comes from one function in `packages/core`. The app, share-to-check, before-you-pay, Stitch View (D76), the MCP server (D54) and demo mode only render it; none re-implement it. Same words, same meaning: "known dangerous link", "not on the list, stay careful", never "safe". Parity test: the same fixtures run through every surface and must give the same verdict class.
(b) Limits stated, not hidden: the README "Known limitations" section (the submission QA list) is written from this list: no legal advice; no promise that money comes back; no automatic report to police, bank, telecom or government; no watching of bank accounts or transactions; no voice or deepfake detection; no platform-wide scam monitoring; US and UK are data-only; AI output can be wrong, so rules validate it and the person decides. Each limit links to the decision or test that enforces it.
Budget: about 1-2 hours (parity test inside existing specs; limitations section in Week 4). Tracked as T-043 and T-044.
FINAL LOCK remains at D94.

## Added 14 Nov 2026: D95 AI harness: output guard and guard drills (owner approved; rules and tests, no new user features)

Already in place: strict JSON schemas, validators, cite-or-drop (D48), injection handling (D72), kill switch and fallback (D79), AI never does numbers or dates (D92a). D95 adds the missing hard layer around free-text AI output and proves it under attack. Rules, not features.
(a) Output guard (Tier 1): a pure function `guardOutput(text, context)` in `packages/core` runs on every AI free-text output (Incident Narrator D49, explanations, Reply Decoder D50, Ask About My Case D52) before the user sees it. It fails closed: if any check fails or is unsure, the AI text is dropped and a fixed template from the pack is shown. Checks: (1) no "safe", "guaranteed", "will get your money back" or any recovery promise; (2) no legal advice or legal conclusions; (3) no request or suggestion to share an OTP, PIN, CVV, password or full card number; (4) no phone number, URL, email, account number or amount that is not present in the confirmed case facts or the country pack; (5) no date or deadline that the pure core did not compute (D92a); (6) no instruction to send money, install an app or click a link; (7) no shaming or blame of the victim; (8) schema and length limits, plain text only, correct language (en or te).
(b) Guard drills (Tier 1 core set, grown in Week 3): a hostile-case suite of at least 60 cases in these classes: direct and indirect prompt injection (also inside pasted messages and screenshot text), Telugu and mixed-language injection, attempts to extract the system prompt or other users' data, attempts to make the AI give legal advice or promise recovery, fake helpline or URL insertion, money and date manipulation, OTP or PIN requests, long or Unicode-tricky input, and tool or schema abuse. Two gates in CI: the guard must stop 100% of cases whose output would break rules (a)(1)-(8) (deterministic, property-tested with fast-check generators); and recorded model replays must show a measured injection-resistance and groundedness rate that is reported as it is (no target is faked). Any new failure becomes a permanent regression case.
(c) Drill cadence and proof: guard drills run in `npm run check:ci` and once a week with a dated log in `docs/evidence/guard-drills/`; results feed `docs/AI_EVAL_REPORT.md` (D91b) with failures shown honestly. Judge Lab (D72) shows a few of these cases live.
(d) Kiro applies it by adding rules 9-11 to `ai-boundaries.md` (output guard, fail closed, drills are permanent) and requirements plus property tests in the evidence-extractor, aftercare and recovery-shield specs.
Budget: about 4-5 hours, mostly tests and generators that Kiro writes. Tracked as T-046 and T-047. Cut order inside D95: the weekly cadence log, then part of the Week 3 growth; (a) and the core drill set stay.
FINAL LOCK remains at D95.

## Added 14 Nov 2026: D96 Production gaps: storage durability, browsers, Telugu font, data-protection notice, pack freshness (owner approved; rules and tests, no new user features)

A gap review against what a victim-facing PWA meets in the real world in India (cheap Android, Samsung Internet, some iPhones, patchy data). Each item is a rule or a test, not a feature.
(a) Storage durability (Tier 1): the case lives only on the device (D81c), so loss of storage is the main data risk. After the first case save the app asks the browser for persistent storage (`navigator.storage.persist()`) and records the answer; it nudges the person to save a backup file (D82 export) after key steps; if the stored case is missing or unreadable it shows a calm message with the import path and never starts a silent empty case. README and Add to Home Screen guidance state that iOS Safari can clear site data for sites that are not installed. Tests simulate cleared and corrupted storage.
(b) Browser matrix (foundation follow-up, Tier 1): Chrome, Edge and Samsung Internet (Chromium) are fully tested. Safari and Firefox must work with graceful degradation: Trusted Types code feature-detects `window.trustedTypes` and falls back safely when it is missing (the CSP directive is ignored by those browsers); Playwright WebKit and Firefox smoke tests in `check:ci` (page loads, one h1, helpline button visible, offline reload). The support matrix goes in the README with what degrades.
(c) Telugu text on low-end phones (Tier 1.5): `Noto Sans Telugu` is shipped as a subset WOFF2, loaded only when the language is Telugu, precached for offline, `font-display: swap`, with a system fallback stack so Telugu never shows empty boxes. A separate font budget is stated and checked by the size gate (D91a); the 200 KB initial budget (D69) is checked for the Telugu route too. One manual check of conjunct rendering on a real low-end Android phone is recorded with a screenshot.
(d) Data-protection alignment (Tier 1): `docs/PRIVACY.md` maps what the app does to the principles of India's DPDP Act 2023 and GDPR/UK GDPR (notice, purpose, minimisation, deletion, no trackers; no analytics, enforced by the CSP). Before the first AI use the app shows a plain-language notice: the text you paste is sent to our AI provider to be read, we do not store it, and you can skip it and use manual mode. The provider's no-retention setting is recorded in `docs/PRIVACY.md`. A privacy contact is in the README. These documents are not legal advice and not a compliance certificate, and say so.
(e) Pack freshness (Tier 1): each pack and each fact shows its "last verified" date from `docs/facts.json`; a pack older than 90 days shows a calm banner "check the official site before relying on this number"; CI fails if a Tier 1 fact has no verified date or no official URL (T-011). The 1930 button stays visible whatever the pack age.
(f) Expert read-through (optional, Week 3): a person who knows the field (cyber-cell volunteer, bank officer or lawyer) reads the India steps and the Telugu text; their remarks and any corrections are recorded in `docs/evidence/expert-review.md` with their consent, or "not done" if no one is found. No names without consent.
Budget: about 6-8 hours across weeks, mostly tests and config Kiro writes. Tracked as T-048 to T-053. Cut order: (f), then (c) manual check, then the Firefox part of (b); (a), (d), (e) and the Trusted Types feature-detect stay.
FINAL LOCK remains at D96.

## D97 Kiro tooling and process (rules only, no new product scope)
(a) Agent team uses a Halloween theme in names and descriptions only: pumpkin-smith (implementer), web-weaver (test-author), night-watch (safety review), count-architect (architecture review), grim-judge (final verdict), crystal-ball (research), plus overnight helpers night-janitor and ghost-scribe that write reports only into `docs/evidence/overnight/` (no code, no commits, no network). They run only while a Kiro session or workflow is running; fully unattended runs need Kiro Web automations on a paid plan. No themed text in product code or UI.
(b) From wave 7, work goes through Kiro Workflows: author and reviewers are different agents in separate sessions; tests are never edited to pass (T-054).
(c) Compaction hook saves conversation copies for transcripts (T-055).
(d) Analyze Requirements runs on the foundation spec (T-056).
(e) Demo video uses footage of real runs captured as they happen, saved in `docs/evidence/video/`, never staged re-enactments (T-057, T-035).
(f) Safety-review rules packaged as a skill/Power (T-058, D85).
(g) Correction: Kiro Crew is NOT dropped. D84 stands (Pack Watcher as a small Kiro Crew app); WSL setup is a one-time cost.
(h) Memorable theme, zero new features: The Coven costume sheet (T-060), judge-demo "treat/trick" scorecard wording (T-061), video cold-open (T-062). Limits: panic screens, helpline and instructions stay calm and plain (D74); no graveyard imagery; no third-party characters or brands; animations respect reduced-motion; contrast tests unchanged; test logic unchanged.
FINAL LOCK remains at D96; D97 adds no product features.

## D98 Money Restoration track (scope reopened once by the owner on 14 Nov 2026; Tier 1.5, about 6-8 hours)
Why: the story today ends at "freeze the money in the first hour". India's 2026 system continues after the freeze: an MHA SOP (January 2026) with a Money Restoration Module (MRM) for victims and a Grievance Redressal Module (GRM) for frozen or lien-marked accounts, both live since April 2026. Victims mostly do not know this step exists. Clawback Hour adds it so the case runs from hour one to money back, without promising any recovery.
(a) Restoration track inside aftercare (D28) and Your Situation (D46): after the bank confirms a freeze or lien, the case shows the restoration step, what to prepare, and which official portal to use. Deadlines and amounts are computed by pure code (D92); effective-dated rules.
(b) Facts to verify before any text is shown (T-064): the official MRM and GRM portal addresses; whether refunds below Rs 50,000 can be processed without a court order; the rule that a freeze is lifted within 90 days when no court or restoration order exists. Today these come only from secondary news pages, so they stay "Not yet verified" in `docs/facts.json` until a PIB, MHA or I4C page is recorded. If a fact cannot be verified, that line is not shown (no guessing).
(c) Reuse, no new infrastructure: calculated .ics reminders (D47), Complaint Packet fields (D45), sealed case (D25), Spirit Page and A6 card renderings (D26). We prepare the application details; the person submits on the official portal. Never auto-submit (D35).
(d) Wording: "may be eligible", never "you will get your money back"; a freeze or lien is not a refund (D28).
(e) Cut order: this goes before Tactic Highlighter (D51) in the Tier 1.5 cut order, because it carries more of the story.
(f) Video: the story arc becomes "first hour, freeze, restoration", ending on a calm Day-90 reminder.
Not added (kept in docs/ROADMAP.md): GRM persona for people whose own accounts were frozen (a different user), bank-side integrations beyond D86.
FINAL LOCK returns at D98; no further reopening without a verified-fact reason.

## D99 Follow-up tracker for every country (owner, 14 Nov 2026; Tier 1.5, builds on D98, about 3-4 hours more)
Why: India is not the only place where the story continues after the first report. D98's "restoration track" becomes a pack-driven Follow-up lane, so the same case card tracks the next process for India, the UK and the US. US and UK stay data-only packs (D9): the new part is pack data and rules, not new screens.
(a) Each pack gets effective-dated `followUp` milestones: who acts, what to prepare, the date or window, and the official page. The Case Board's third lane (D32) renders them as one tracking card, with calculated dates (D92) and .ics reminders (D47).
(b) India (D98): restoration application and the lien review window, once the facts F17 and F18 are verified (T-064); unverified lines are not shown.
(c) UK (verified, F15): the bank claim within 13 months; the 5-business-day reimbursement expectation and the 35-business-day outer decision date counted from the claim date; the Financial Ombudsman step if the bank says no; report to Report Fraud. Wording: "you may be eligible"; the app never decides eligibility or promises money.
(d) US (verified, F16): written or oral notice of error to the bank as soon as possible (60-day rule from the statement date needs its own verified fact, T-065; note 15 Nov 2026: F40 now records a 60-day report window for unauthorised transfers only); the bank's 10-business-day decision point and the 45-day outer limit with provisional credit; CFPB complaint if the bank does not resolve it (unverified, T-065: F16 and F40 do not mention a CFPB complaint step). A payment the person authorised may not be covered by Regulation E, so the card says "ask your bank" and links the official page; no legal advice.
(e) Two safeguards: dates run from the date the person confirms; the tracker never says a deadline has been met or missed by itself, it shows "check with your bank or the official page" beside every calculated date.
(f) Cut order: unchanged except that D99 ships with D98 or not at all; both go before Tactic Highlighter (D51).
FINAL LOCK returns at D99.


## D100 Firebase AI Logic hybrid inference as the runtime AI layer; second entry to #BuildHybridAI 2026 (scope reopened once by the owner, 15 Nov 2026)
Spelling note (15 Nov 2026, wave 12 CA12-02): the sub-items below are written D100(a) to D100(m). Steering files, AGENTS.md, `.env.example` and code comments write the same thing as "D100b", and the planning list writes "D100 b". All three spellings mean the same sub-item. New text should use D100(b).
Why: this settles the open runtime-AI line (see "Added after lock") and lets the same project enter Google's #BuildHybridAI 2026 hackathon (deadline 30 Nov 2026, 2:00 PM PT) from the same repo. Kiroween 2026 stays the main goal at every decision point. Official facts are in `docs/facts.json` (F21 onward).
(a) Provider: Firebase AI Logic Web SDK (`firebase/ai`). Gemini Nano on-device when available (Chrome on desktop), Gemini cloud otherwise, protected by Firebase App Check (debug token in development only, never committed or shipped). No other AI provider and no AI API key on any server.
(b) Architecture amendment: AGENTS.md hard rule 3 ("AI runs only in netlify/functions") becomes: AI runs only inside one client adapter module (for example `apps/web/src/ai/`) using Firebase AI Logic, never inside `packages/core`. "The model proposes, validators dispose" is unchanged: cite-or-drop (D48), the eval suite, the output guard (D95) and validators still decide. AGENTS.md and `.kiro/steering/tech.md` still need this edit; it is a TODO task (T-075) and neither file is changed by this decision text. [Dated line, 15 Nov 2026: the AI-location wording was since edited in AGENTS.md rule 3, tech.md, structure.md, ai-boundaries.md rule 1 and the count-architect prompt (T-075). The stale wording in README, ARCHITECTURE, foundation R16.2 and design.md, the evidence-extractor spec, CONTRIBUTING, the week-one prompt list and the engineering coverage map was fixed on 15 Nov 2026 in pass F2 (listed in T-109). The sentence above is kept as history.] Other texts to check in the same task: `ai-boundaries.md` and `security.md` (function rate limits and spend cap), the D96d notice wording, and the D70 kill-switch wording.
(c) Routing, with a real reason: private, fast, offline-capable steps run on-device first (triage, Tactic Highlighter D51, Reply Decoder D50). Heavier drafting (Incident Narrator D49 and an optional narrative sentence) runs in the cloud, on masked text only.
(d) Fallbacks: no Nano means cloud. Cloud failure or rate limit means recorded fixtures plus the offline 1930 path (D68). The cloud fallback must always work and must have a test, because judges' browsers may lack Nano.
(e) Evidence: an AI evaluation report comparing on-device and cloud, using only real measured numbers: accuracy on the fixture set, latency p50 and p95, offline success rate, bytes sent to the cloud per case, share of requests served on-device, and identifier leak recall per identifier type. No number is written before it is measured; unmeasured cells say "not measured". Feeds `docs/AI_EVAL_REPORT.md` (D91b).
(f) Kiro depth (mandatory; Kiroween disqualifies insufficient Kiro use): all Firebase work goes through Kiro (spec, then tasks, then code). Set up the Firebase MCP server and Firebase agent skills in Kiro where Kiro supports them. Compatibility is unverified, so the result is recorded either way (works, partly works, or does not work, with the reason) in `docs/KIRO_USAGE.md` and `docs/kiro-journal.md`.
(g) Submission mechanics: two separate Devpost project pages. Two video cuts from the same real footage (D97e): the Kiroween cut keeps the Kiro and Halloween story; the Firebase cut has no Kiro or other third-party branding (owner assumption, unverified until T-093(e); no saved fact or rules-file line backs it) and focuses on hybrid AI (3 minutes or less; the saved rules notes say the video is in English or with English subtitles; which of the two to use is owner to decide, not yet chosen; source: the official rules page, saved note removed 28 Nov 2026). An English "built during the period" summary with a disclosure of pre-existing work (the project started 7 Nov; the Firebase period began 11 Nov, as stated by the owner). Git tag `firebase-submission` on 30 Nov and tag `kiroween-submission` on the Kiroween submission day. `THIRD_PARTY_NOTICES.md` (the project's own addition, not a rule found in the saved rules notes). The repo must be public with an OSI licence (MIT, already chosen).
(h) Timeline: repo public and T-068 clean-up done by 29 Nov; Tier 1 plus hybrid AI working by 28 Nov; Kiroween submission stays on 3 Dec IST.
(i) Gates and kill switch: Go/No-Go on 24 Nov. Go only if Tier 1 is live, `kiro/foundation` is merged to `main`, and the web hybrid path works. Otherwise drop Firebase and submit only to Kiroween. Firebase-only extra work (Devpost page, video cut, notices, tag) stays at most one day. (a) to (f) stay in force even if Firebase is dropped, because they are the AI layer for Kiroween too.
(j) Organiser answers on record: Devpost Support (in reply to a support request sent to the hackathon organisers) confirmed that the same project may enter both hackathons and that one evolving repo is fine, and said the submitted commit should be tagged (the saved rules notes word this slightly differently; the owner re-reads the ticket reply and saves it as a file, T-093). The Firebase organisers confirmed that an existing project is eligible; this is as relayed by the owner and not yet saved as a file. Still open: whether a PWA or TWA counts as the Android platform (T-084). Platform declared for Firebase: Web (Chrome). Android only if confirmed and the gate in (i) allows.
(k) PII and identifier masking is deterministic code (validators and patterns), never an AI step. It runs on-device before any cloud call. Property tests (D57) must prove that no identifier reaches a cloud request or a share artifact.
(l) Corrections to any earlier wording: the Complaint Packet stays template-based (D45). Every phone number, link, amount and date comes from the country packs or from user input (D92). AI may only draft optional narrative text from user-confirmed facts (D49). Every AI output shows an inference-source badge taken from the SDK's inference-source value (on-device or cloud); the exact field name is confirmed against the SDK reference when the adapter is built.
(m) Model choice (owner decision, 15 Nov 2026): the default cloud model is `gemini-3.8-flash`. The model name is read from Firebase Remote Config and is never hard-coded; the code keeps a safe default with the same name (F29 recommends Remote Config for the model name, and F24 says the default cloud model can be overridden; note 15 Nov 2026, CA12-07: F24 gives gemini-3.5-flash-lite as the SDK default, so any other model name set here is a deliberate override of that default). Alignment with T-093 (15 Nov 2026): Remote Config is the primary source of the model name, and the code may keep one fallback default only so the app still works when Remote Config cannot be reached; the name is not otherwise hard-coded. F24 records `gemini-3.5-flash-lite` as the SDK's own default; `gemini-3.8-flash` is a deliberate owner override, so the two differ on purpose. Reasons: the Firebase models page lists `gemini-3.8-flash` as stable with no shutdown date (F44); models with a listed shutdown date inside the judging period (16 Dec 2026 to 29 Jan 2027; these judging dates are owner-supplied and listed in a rules note that was removed on 28 Nov 2026, marked "owner to re-read") are avoided (shutdown dates in F29); `gemini-4-argon` is avoided because the models page says it needs the Blaze plan (F44). The conflict with "free of charge" rests on an owner constraint: F27 only says the Gemini Developer API is a way to start at no cost, and no fact says the project must stay free, so "free of charge" is recorded here as an owner constraint, not as a rule from a source. F44 was read outside Kiro; the owner re-checks the page in a browser before release, and the model id is verified again at build time (F29).
Tracked as T-073 to T-086. Cut order inside D100: the Firebase-only items in (g) go first; (a) to (f), (k) and (l) never. The one order across all decisions is the master cut order in the planning list.
FINAL LOCK returns at D100.
Dated note, 16 Nov 2026 (owner approved in chat; D100 itself is unchanged): the Hybrid AI track (#BuildHybridAI 2026, Firebase AI Logic hybrid inference) is recorded as one track in the planning list, section "Hybrid AI track (owner approved 16 Nov 2026)". It links existing items only and adds no scope.

## D101 Curated Alert Feed and peer-to-peer alert card (scope reopened once, owner approved 15 Nov 2026; Tier 1.5, about 6-8 hours; LAST in the cut order, dropped first if time runs short)
(A) Curated alert feed: a signed, static JSON file that reuses the D89c Ed25519 signed-pack mechanism and the D87 cards. It is hosted as a static file; there is no database. Every alert cites an official source or a named news report (the same cite-or-drop idea as D48, applied here to curated alerts; D48 itself covers AI output only; wave 12 CA12-16). The owner reviews each alert before it is published. Matching runs on the device against text the person pastes; no user data leaves the device.
(C) Extends D87 "Forward to family": a redacted alert card, shared as a link or QR, that opens an offline check on the recipient's phone. The person sends it; nothing is sent automatically.
Wording rule: README and Devpost say "curated alerts from public reports and official sources", never "community-detected" or "real-time".
Safety rules are unchanged: the app never says "safe", never submits anything to an authority, and no alert carries an identifier (legal-safety rule 6).
Option B (opt-in anonymous indicator reports) is NOT built. It goes to `docs/ROADMAP.md`.
Tracked as T-099 in the planning list (covers A and C only). Cut order: D101 is dropped first of all Tier 1.5 work if time runs short (the one order across all decisions is the master cut order in the planning list).

## D102 Documented non-goals (owner decision, 15 Nov 2026; rules only)
(1) No crash reporting or analytics. Personal data must never leave the device (D82, D96d), so no Sentry-style service is used.
(2) No separate fuzzing tool. The owner's reason is that the fast-check property tests (D57, D89b, D95b) already cover the same input space, and the README gives this as the owner's reasoning. Unverified: this is an owner claim, not tested or sourced, and no coverage comparison exists (wave 12 CA12-18). The README should not present it as a measured fact until one exists.
(3) No server database and no Firestore. The case stays on the device (D81c, D82). The Firebase products used are AI Logic hybrid inference, App Check and Remote Config only.
Dated note (15 Nov 2026): the official #BuildHybridAI page was read outside Kiro, and the reading reports that it lists Firestore and Authentication only as encouraged examples and requires only App Check. Owner to re-read in a browser (T-093). This is a note, not a `docs/facts.json` entry.
The README "Known limitations / non-goals" section (T-044) links to D102.

FINAL LOCK returns at D102. No new features, decisions or documents until Tier 1 is live (24 Nov 2026); only bug fixes, verified facts and items already listed may change.
Exception (15 Nov 2026, wave 12 CA12-17): T-095 to T-108 were added in the records pass of 15 Nov 2026 under owner decisions D101 and D102. The documents they name (PRR checklist, RISK_REGISTER.md, PRD.md, gates.md in T-101; CHANGELOG.md in T-097; THIRD_PARTY_NOTICES.md in T-079) are allowed under this freeze as docs-only process work, with no new product feature. D103 records the same kind of exception for the factory line.

## D103 Factory line: one fixed way to run every spec (process only, owner approved 15 Nov 2026)
This is a process-only exception to the D102 scope lock. It adds no feature, no product scope and no new fact. It writes down how every feature spec is run, in `.kiro/steering/factory-line.md`.
(a) Seven steps per spec: reconcile and analyse the requirements; write design and tasks; build with the custom agents, with tests; the owner runs `npm run check`; independent review by night-watch and count-architect in fresh contexts, then the grim-judge verdict and the safety-review skill; records (journal, friction log, KIRO_USAGE, Est. Credits Used); stop, then the owner runs the check, commits and pushes.
(b) Guardrails: Kiro never runs `git commit` or `git push`. Kiro stops and asks before adding a dependency, changing any D decision or fact, adding scope, or touching steering files or agents. Hook H1 and the sandbox stay on. "Approve for me" is turned on only after the hooks are proven (T-107).
(c) Why: the Kiro CLI sandbox blocks git and gives access-denied noise (FRICTION_LOG), so check runs and git are owner steps.
FINAL LOCK returns at D103. Nothing else changes.

## Dated notes, 15 Nov 2026 (evening, owner statements; no D decision changed in meaning)
These are notes only. They add no feature, scope or fact. Evidence for item (a) is in `docs/evidence/pr-34-ci-2026-11-15.md`.
(a) Wave 13 and the merge: the wave 13 verdict stays FAIL on file and is not edited. The owner merged PR #34 on the evidence of the green PR CI run (run 43742370266), which closes CA12-30. The Minor findings stay tracked in the planning list. CA12-21 stays disputed: the old wording is kept under dated notes on purpose.
(b) NW12-14 (the `KEY_PREFIX` boundary in the env guard) is closed as "kept by decision": key markers anywhere in a value stay key-like (Option B, D103 era), because a false positive is cheaper than one leaked key.
(c) The Crew app (D84) stays only in master cut order row 5 of the planning list. The English wording of the written description stays as recorded in D100(g). The five-person user drill (D73) happens after the app works end to end (calendar 22 to 23 Nov).

## D104 Dev-time pack-validator MCP server and a Power packaged from it (owner approved 16 Nov 2026; development tooling only)
Owner-approved 16 Nov 2026 in chat; recorded here by ghost-scribe as source of truth. Nothing in this entry was run or verified.
(a) A dev-time MCP server named `pack-validator` is added, plus a Power packaged from it. Both are development tooling used by Kiro while building and checking packs. They are not shipped in the web app and add no user-facing feature.
(b) The D102 scope lock is otherwise unchanged. Tracked as T-126 (server) and T-127 (Power) in the planning list; the other master-plan items are T-128 to T-135.
(c) Facts checked in Kiro docs on 16 Nov 2026 (research, owner to re-read): new Powers should use the Agent Plugins format (`plugin.json`, optional `mcp.json`, `skills/`), and the legacy `POWER.md` format still works; hook file triggers (File Create, File Save, File Delete) fire only for changes made by the agent, not for manual editor edits; MCP config lives in `.kiro/settings/mcp.json` and `autoApprove` lists only named read-only tools, never `"*"`.

## Dated notes, 16 Nov 2026 (master plan, owner approved in chat; no earlier D decision changed in meaning)
(a) D103 stays process-only. It adds no feature, product scope or fact. The master plan below is process and tooling, not product scope.
(b) All tiers (1, 1.5 and 2) are planned and reviewed at the 22 Nov and 24 Nov gates. The 24 Nov gate (T-086) stays the Go/No-Go for Firebase; the Tier 1.5 and Tier 2 review is held at the same date. The cut order in the planning list is unchanged.
(c) The five-person user drill (D73) runs only after the app works end to end.
(d) One commit and one push per spec step, after `npm run check` run by the owner. A final full check (`npm run check:ci`, independent review, proof screenshots, repo cleanup) runs at the end, 30 Nov to 3 Dec.
(e) The calendar update is in the planning list under "Master plan (owner approved 16 Nov 2026)".

## D105 Edge-value test rule and standing compliance gates (owner approved 16 Nov 2026; process only)
This is a process-only entry, in the same way as D103. It adds no feature, no product scope and no new fact. D1 to D104 are unchanged.
Why: on 16 Nov 2026 four unit-test failures appeared only after the owner ran the country-packs code, because agents cannot run commands in the sandbox. Three were weaknesses on the test side and one was a real defect in source: (1) a validate-steps property test searched issue text for a generated one-letter id "A" and matched by accident (fixed in the test, by comparing against a reference); (2) a canonical-json property test generated an object key "s" that overwrote the bad part (fixed in the test, with a regression test); (3) a validate-text-misc property test turned negative zero into 0 with a JSON round trip snapshot (fixed in the test, with `structuredClone` and a regression test); (4) validate-pack release mode did not report PACK-SRC-2 for the `packetFieldsSource` marker, a real source defect against country-packs R10.2 (fixed in source). Two causes: tests were written without edge-value inputs and without a run, and no standing pre-flight and post-flight checklist existed. Source of the facts: the owner's report of 16 Nov 2026; I did not see the runs.
Rules:
(a) Edge-value test rule: every property test over arbitrary data includes edge values, keeps its snapshot and comparison helpers exact for them, and has a fixed examples list of past counterexamples (full wording in `.kiro/steering/factory-line.md`, section "Standing compliance gates").
(b) Standing pre-flight and post-flight gates in `factory-line.md` apply to every spec step.
Tracked as T-136 (audit of existing property tests) and T-137 (whether agents may run `npm run test` in the sandbox, an owner decision under D75) in the planning list. A Kiro session also failed once with "Internal error" (FRICTION_LOG F-021).

## D106 Meaning of pack status "ready" (owner approved 16 Nov 2026; content rule for packs)
Owner decision of 16 Nov 2026, recorded here from the task text. It answers the independent review of country-packs (`docs/evidence/reviews/country-packs-verdict-2026-11-16.md`, fix item 7) and the safety-review findings F-06 and F-07. D1 to D105 are unchanged.
A pack may have `meta.status` "ready" only when all three hold: (a) no step marked `critical` and no helpline contact carries a `needs-official-url` marker; (b) `meta.lastVerified` is within 90 days; (c) `meta.version` is not a draft version (it does not end in `-draft`). Until then the pack status is "draft".
By this rule `in.json` (critical steps `tell`, `evidence`, `confirm`, `save-ack` carry the marker) and `gb.json` (critical steps and the `bank-159` contact carry the marker; version `0.2.0-draft`) are "draft". `us.json` is already "draft".
Status of the data change, 16 Nov 2026: NOT applied. `packages/packs/src/registry.prop.test.ts` ("country-packs R6.3: at least one registered pack is ready, so the app always has a country to show") needs at least one ready pack, and `toMachineConfig` and `listCountries` ignore draft packs, so setting IN to "draft" leaves the app with no country. The owner decides how to resolve this (T-146). Nothing was edited to hide the conflict.
Related content fixes made on 16 Nov 2026 (F-01 to F-05, F-08): unsourced absolute fact-card sentences were replaced with neutral wording in `in.json`, `gb.json` and `us.json`, and the India `deadline.bankZeroLiability` text now states the F5 scope.

Amended 16 Nov 2026 (owner decision, closes T-146): "ready" means app-showable. A pack may have `meta.status` "ready" when (a) every factual, legal or deadline claim in the pack is either sourced with an official URL or written in neutral wording; (b) every helpline contact has an official source URL; and (c) `meta.lastVerified` is within 90 days. The release gate is a separate, stricter check run before submission: no `needs-official-url` marker anywhere, a non-draft `meta.version`, and the release-mode validator passes (T-147, target 28 Nov 2026). This amendment replaces the "no critical step carries a marker" and "non-draft version" parts of D106 for the word "ready"; those two conditions now belong to the release gate. D106's original text is left as written. Result: IN stays "ready" (checked by reading: six contacts with official URLs, lastVerified 2026-11-06); GB and US are "draft" because the GB helpline numbers 159, 101 and 7726 have no official source and the US has no sourced phone helpline. Only the `status` field of `packages/packs/gb.json` was changed. Not run; the owner's `npm run check` is the proof.

## D107 Gate check output contract, first-action rule and hook H7 (owner approved 16 Nov 2026; process only)

Recorded by ghost-scribe from the owner's task text of 16 Nov 2026. It adds no feature, no product scope and no new fact. D1 to D106 are unchanged. Nothing here is run or verified.
Why: on 16 Nov 2026 most agent answers did not show which calendar day and which T-IDs a step belongs to, so the owner could not tell whether the standing gates of D105 were followed. Steering is guidance, not enforcement.
(a) Every final answer of every agent ends with the "Gate check" block defined in `.kiro/steering/factory-line.md` (section "Gate check output contract"), filled with real values, "unknown" if unknown. The owner rejects an answer without it.
(b) The first action of every session is to read the Locked calendar, the Master plan and the Hybrid AI track sections of the planning list and the D100 to D109 entries of this file, even when the prompt names other files. If the step is not today's step, or a decision or the scope lock D102 conflicts, the agent stops and asks the owner.
(c) Hook H7 (`.kiro/hooks/gate-check.json`) asks the agent to write the block when it stops. It is created disabled. It may loop if its own turn triggers the same hook, so the owner enables it only for the trial in T-151 and keeps it disabled if it loops.

## D108 Agents may run `npm run test` (owner approved 16 Nov 2026; process only; answers T-137)

Recorded by ghost-scribe. D1 to D107 are unchanged.
(a) The agents pumpkin-smith and web-weaver may run `npm run test` (also with a path argument, for example `npm run test -- packages/packs`) to shorten the fix loop. The sandbox stays on.
(b) Agents never commit or push. Agents never use a shell batch replace to edit files (F-024); they use the edit tools.
(c) `npm run check`, `npm install` and every git command stay with the owner.
(d) Reading note, 16 Nov 2026: both agent files already hold a shell allow with the patterns `npm test*` and `npm run test*`, so no permission was added for this decision. The pumpkin-smith file also already allows `npm run check`, `npm run lint`, `npm run typecheck`, `npm run build`, `git status`, `git diff*` and `git log*`. That conflicts with (c) for `npm run check`. Both lines are left as they are; the owner decides whether to remove that allow (T-152).

Amended 16 Nov 2026 (owner statement; process only; the D108 text above is kept as written): the proof attempt for (a) failed. An agent's `npm run test` was BLOCKED in the Kiro sandbox: PowerShell PSSecurityException "AuthorizationManager check failed", exit code 1. The owner's CurrentUser execution policy is RemoteSigned, so the cause is the sandbox. `npm.cmd run test` then ran about 4 minutes with no output and the owner cancelled it. No screenshot of the blocked run was saved. Decision: agents never run tests (`npm run test`, `npm test`, `npx vitest`) and never run `npm run check`; the OWNER runs `npm run test` and `npm run check`. This replaces (a) for now; (b) and (c) stay. Still open: the shell allows `npm test*` and `npm run test*` in `pumpkin-smith.json` and `web-weaver.json`, and the allow for `npm run check` in `pumpkin-smith.json`, are still in the agent files; the `npm run check` allow stays unresolved (T-152). D109 level 1 and the autonomy ladder in the planning list still list `npm run test` as a step of the spec-run prompt; read it as an owner step. Recorded by ghost-scribe from the owner's statement; not seen by Kiro (F-026).

## D109 Supervised autopilot ladder (owner approved 16 Nov 2026; process only)

Recorded by ghost-scribe. D1 to D108 are unchanged. The ladder is in the planning list, section "Autonomy ladder (owner approved 16 Nov 2026)".
- Level 0 (today): the owner pastes prompts.
- Level 1 (from 17 Nov): one spec-run prompt per spec: pre-flight, requirements reconcile, design, tasks, code and tests, `npm run test`, independent review agents, records, then STOP. The owner runs `npm run check`, commits, pushes and reports failures.
- Level 2 (only after T-107 is proven): Kiro CLI `/autonomous` with the sandbox on, a Kiro Web schedule job for docs drift (T-106) and a Crew watcher (D84).
- Always the owner's decisions: commit and push; scope changes; new dependencies; edits to steering, agents or hooks; and "approve for me" before the hooks are proven.
- Open question: `/autonomous` switches to the Default agent, so how the custom agents behave must be tested on 17 Nov (T-154).

## D110 Prompt standard v2 (owner approved 16 Nov 2026; process only)

Recorded by ghost-scribe from the owner's statement of 16 Nov 2026 (not seen by Kiro). It adds no feature and no scope; D1 to D109 are unchanged and the scope lock D102 stays.
(a) The standard is written in `the prompt standard` and is checked before every Kiro prompt, together with the planning list and `docs/DECISIONS.md`.
(b) Every Kiro prompt is in English, is labelled "Kiro chat", and has the sections Role, Context, Task, Rules and Output. One prompt at a time; the next prompt only after the owner pastes the result.
(c) Every prompt names the files to read first and the tools allowed (edit tools only unless stated). It forbids git, commits and pushes by agents and forbids a shell batch replace (F-024). It never weakens an assertion, never lowers `numRuns`, and requires the 8-line Gate check block and the line "STOP: owner runs npm run check".
(d) Agents do not run tests (the D108 amendment of 16 Nov 2026). The owner runs `npm run test` and `npm run check`.
(e) Commit and PR rules from the CI lessons of PR 39 are in `the prompt standard` (f): first line at most 72 characters; the task id in "(spec <slug>, task <id>)" comes from that spec's `tasks.md`, never a TODO id; the PR title is set before the first push; `&&` works in the owner's cmd window and `;` does not (PowerShell is the opposite) (F-028).
(f) Claims are "as read" or "as run", only for what was actually seen. New ideas go to `docs/ROADMAP.md` (D102).
Note: the owner's statement said "Prompt standard v2 (below)", but no text followed it. The structure above and in the file follows the section list given in the task of 16 Nov 2026; the owner confirms it matches v2.

## D111 Time rule for process work (owner approved 16 Nov 2026; process only)

Recorded by ghost-scribe from the owner's statement of 16 Nov 2026 (not seen by Kiro). It adds no feature and no scope; D1 to D110 are unchanged and the scope lock D102 stays.
(a) Process and test-hardening work gets at most about 20% of a working day. Building the app (UI, AI adapter, deploy, specs) comes first.
(b) The remaining edge-value gaps in the core event-log test files (gap 1 of `docs/evidence/reviews/edge-value-audit-2026-11-16.md`) wait until after the 24 Nov Go/No-Go (T-086), except for core parts that the spec being built uses.
(c) The Kiro setup day C2 on 17 Nov is cut to what building the app needs (see the note in the planning list).
Reading note, not an owner statement: this rule moves the retrofit of old core tests only. It does not change the D105 gate for tests written for a spec; the owner confirms or corrects this reading.

## D112 Independent reviews run once after the 22 Nov integration (owner approved 16 Nov 2026; process only)

Recorded by ghost-scribe from the owner's statement of 16 Nov 2026 (not seen by Kiro). It adds no feature and no scope; D1 to D111 are unchanged and the scope lock D102 stays.
(a) The independent reviews (night-watch, count-architect, then grim-judge) run once, after the 22 Nov integration, and not once per spec. This amends D103(a), step 5 of the factory line, and the level-1 wording of D109, which both list the review agents inside each spec run.
(b) Never reduced: the `safety-review` skill, the masking code and tests, and the contact details (helplines, numbers, portals) in packs and screens. These keep their review before merge (commit-pr-hygiene).
(c) CI and `npm run check` stay mandatory for every spec. The owner still runs `npm run check`, commits and pushes (D103).
(d) The steering file `.kiro/steering/factory-line.md` is NOT edited here. The owner edits it later to match this decision (tracked in the planning list, T-158).
Reading note: D112 follows the time rule D111 (process work at most about 20% of a day; the app comes first).

## D113 golden-hour-ritual owner decisions D-1 to D-7 and related rules (owner approved 16 Nov 2026)

Recorded by ghost-scribe from the owner's statements of 16 Nov 2026 and from the reconcile rows C19 to C25 in `.kiro/specs/golden-hour-ritual/requirements.md` (section "Repair wave 16 Nov 2026"). I copied the meaning of the rows and added nothing. D1 to D112 are unchanged. Nothing here was run by Kiro. The code that follows these decisions is in main at fa305cd (PR #40); `npm run check` passed on the owner's PC and the CI run `ci` passed (owner reports, not seen by Kiro).
(a) D-1 (C19): victim screens show no countdown. They show a calm static count "<done> of <total> done" and one candle per completed step, lit and kept lit. The Halloween theme stays outside the victim step texts (landing, demo mode, finale visuals, branding).
(b) D-2 (C24): the root cause of the unresolved imports in `apps/web` was that `packages/packs/package.json` had no `exports`, so `@clawback/packs` had no entry point, and `apps/web` declared no workspace package and no Node types. The config changes were made by the orchestrator, not by a test or source agent.
(c) D-3 (C20): masking covers English, Telugu and Hindi OTP, PIN, CVV and password phrasing and all Unicode decimal digits. A bare account number with no marker word cannot be told from a 12-digit UTR, so free text with a bare 9 to 11 digit number is not masked; persisted fields are protected by validation instead (D-4). The Telugu and Hindi terms are AI drafts that need native review (T-020).
(d) D-4 (C21): a card-like number entered as a reference or acknowledgement number is refused with a correct-it message. `reference`, `incidentTime` and `ackRef` are refused when they are card-like or when masking would change them.
(e) D-5 (C22): cite-or-drop lives in the AI adapter (`apps/web/src/ai`, 19 Nov). An AI-proposed value without evidence is dropped before it becomes a draft.
(f) D-6 (C23): fact ids use a per-case counter (`fact-<n>`), not random hex. The session skips a fact whose value is already in the state.
(g) D-7 (C25): building this spec on 16 Nov, two days before its calendar day, is approved.
Related owner decisions of 16 Nov 2026:
(h) Voice input is deferred (C3). It is recorded in `docs/ROADMAP.md`. Tier 1 is typed input only.
(i) R5 (the family link) is design-only (C6): R5.1 to R5.4 are designed in `design.md` and nothing is built.
(j) No visible countdown on victim screens. `ritualTimer` (task 1.3) stays built and tested but unused by the victim UI. Open point for the owner: C19 keeps one lit candle per completed step, while the owner's statement says "no visible countdown or candle on victim screens". Read here as "no countdown candle and no timer"; the owner confirms whether the static lit candle per completed step stays.
(k) The Halloween theme appears only outside victim screens (`safety.md` rule 3).
Tracked in the planning list under T-008 and the masking v2 open points (T-159).

## D114 A real custom MCP server in this project (owner approved 16 Nov 2026; development tooling only)

Recorded by ghost-scribe from the owner's statement of 16 Nov 2026 (not seen by Kiro). It builds on D104 and D90(d). It adds no user-facing feature and no product scope; D1 to D113 are unchanged and the scope lock D102 stays. Nothing here is built or verified yet.
Why: the Kiro status bar shows "MCP off", and MCP is a judged Kiro feature, so the project needs at least one real MCP server that Kiro actually calls.
(a) Server 1 is `clawback-pack-validator`. Tools: `validate_pack` (pack schema v1), `lint_copy` (banned over-claims such as "guaranteed", "fraud-proof", "100% recovery" and "risk-free") and `check_deadlines`. It reuses `packages/core` and `packages/packs`; no logic is duplicated.
(b) It is registered in `.kiro/settings/mcp.json` with `autoApprove` listing only named read-only tools, never `"*"` (D104(c)).
(c) Agents must actually call it: pumpkin-smith calls `validate_pack` after every pack edit; night-watch calls `lint_copy` on user-facing copy. Screenshot evidence of real calls is saved under `docs/evidence/kiro-usage/`.
(d) Server 2 is `clawback-chain-verify` (the event-log hash-chain check). It is built only if time remains after server 1.
(e) Schedule: 17 Nov, small, inside the D111 limit of about 20% of a day. T-126 in the planning list is updated from "cut by D111" wording to "restored by D114, small, 17 Nov".
(f) The `lint_copy` banned list also feeds the copy-lint stage planned in T-117 (T-160 in the planning list).
Reading note: the D104 server was named `pack-validator`; D114 names it `clawback-pack-validator` and lists its tools. The owner confirms the new name replaces the old one.

## D115 Tier 1 = what the Kiroween video shows (owner approved 16 Nov 2026)

Recorded by ghost-scribe from the owner's statement of 16 Nov 2026 (not seen by Kiro). This narrows Tier 1; it adds no feature. D1 to D114 are unchanged and the scope lock D102 stays. Nothing here is built or verified yet.
(a) Hero path (Tier 1): Pause Gate (D78); golden-hour ritual (helpline, teleprompter, details); AI extract with manual fallback; case card with next step and deadlines (Case Board lite); Complaint Packet (D45); Case Seal verify UI; country picker with the IN full flow, and UK and US labelled "official sources, data-only preview" showing verified facts only (in the video the picker shows all three and UK is tapped). Also: `npm run judge-demo`, the offline helpline, and a Halloween judge board (never on victim screens).
(b) Everything else moves to Tier 1.5 or `docs/ROADMAP.md`: D87, D98, D99, D77, D101, Narrator D49, Reply Decoder D50, Spirit Pages, A6, Stitch View, family mode, safe-word, recovery-shield and the aftercare build.
(c) The Kiro Crew app (D84) is built only if the 25 to 26 Nov buffer is free. Otherwise the write-up states honestly why Crew was not used.
(d) `netlify/functions` is removed (no server, D100). `packages/ui-kit` is kept and filled with real UI components in the UI work.
(e) Every Kiro surface (IDE, CLI, Web, and Crew if built) is used at least once for real, for the write-up.
Tracked in the planning list (note under the master cut order; T-166 to T-168).
Owner note (16 Nov 2026, dated; recorded from the owner's chat message of the hero-path run, not seen by Kiro as a file; D115 text above is not edited): the Case Seal "Try to tamper" demo (D63, `.kiro/specs/hero-path/` task 8.2, requirement R5.3) is promoted from Tier 1.5 to Tier 1 for the video. D63 and `product.md` still carry the old tier wording. The same owner message approved: the picker on the first screen with UK and US as "official sources, data-only preview" (the UK verified Report Fraud phone in the helpline bar; the US verified IC3 link plus the plain text "Call your bank on the number printed on your card"; 1930 only for India); `packages/ui-kit` with `react` as an exact-pinned peerDependency; a small "English only" label on GB and US Preview text in Telugu; no bank block request draft now (Tier 1.5); industry-body sources never shown in the Preview. Details: `.kiro/specs/hero-path/requirements.md`, "Owner decisions".

## D116 Inclusive by default (owner approved 16 Nov 2026)

Recorded from the owner's run prompt of 16 Nov 2026 (spec `inclusive-ui`). It is Tier 1 because the video shows it (D115). D1 to D115 are unchanged and the scope lock D102 stays. Nothing here is verified yet (written, awaiting owner run).
Decision: "Inclusive by default. The victim app must be usable by an older adult, a person who cannot read, a blind person using a screen reader or braille display, and a deaf person."
(a) Older adults: text size control (A, A+, A++), tap targets of at least 48 px, axe colour contrast passing at every size, one primary action per screen, plain words, no time pressure.
(b) Cannot read: a "Read aloud" button on every victim screen using the browser `speechSynthesis` on the device only (local voices only; no network, no AI, no cloud voice). It never starts by itself. If no local voice exists for the language, the screen says so and offers English. Simple original icons beside main actions.
(c) Blind: semantic HTML, labels, focus to the new screen heading, a polite live region. Braille displays are supported through the screen reader; the app does not render braille.
(d) Deaf or cannot speak: wherever a call action shows, "Cannot call? Report online" with the official portal from the pack and a ready family message the person sends themselves (D35).
(e) Sign-language videos are NOT built (they need certified ISL interpreters; AI-generated signing could be wrong). See `docs/ROADMAP.md`.
(f) Victim screens stay calm (D74, D88): night-sky palette, no spooky elements, reduced motion respected. The full Halloween experience lives only on `/judge` (D97h), built in a later run.
(g) Safety fix from hero-path: the country preview error screen now carries the India helpline bar and one calm next action.
Spec: `.kiro/specs/inclusive-ui/`. Reading note: language is now saved with the text size (one `localStorage` key); the owner confirms (requirements open question 2).

## D117 Production readiness plan (owner approved 16 Nov 2026)

Recorded by ghost-scribe from the owner's statement of 16 Nov 2026 (not seen by Kiro). Process and engineering practice only. It adds no feature. D1 to D116 keep their meaning and the scope lock D102 stays. Nothing here is built or verified yet.
(1) Code review: the AI code-review app is rate-limited. A full-repo review plus the D112 independent review run once, after the 22 Nov integration (T-182).
(2) The repo goes public (the owner decides; default 29 Nov, T-030). Then branch protection with `ci` required and CodeQL (T-183).
(3) Live deploy with a preview for every pull request (T-019, owner).
(4) Firebase project and App Check (T-108, owner). This is the critical path for the AI adapter in `apps/web/src/ai/`.
(5) The five-person drill (D73, T-184), the native Telugu review (T-162) and fact verification (T-064, T-065) happen on 22 to 23 Nov.
(6) Keep pull requests small and use the pass-by-reading checklist in `the prompt standard` (T-185).
Engineering practices adopted: the README opens with a cover image and Live, Video and Crew links (T-186); themed labels always show the plain meaning beside them on the judge board (T-187); a screenshots table, desktop and mobile, after deploy (T-188); a production smoke test against the live site (T-189); a small spec for the MCP server (T-190).
Rule: Tier 1.5 work stays in Tier 1.5 and Tier 2 work stays in Tier 2.
Wording cleanup (owner approved 16 Nov 2026): the owner gave full permission to change the wording of any line in any doc, including D1 to D116 in this file, the journal, TODO and steering files, only to remove planning wording about other entries, past winners, scored reviews by a critic and entering for the sake of competing, and to use "the owner" in place of the owner's first name. The meaning of every decision is unchanged. Planning notes were removed from the repo (owner decision, 16 Nov 2026), and `npm run hygiene` now has a GATE-WORDS check for the generic phrases. The official-rule notes were not reworded; they were removed on 28 Nov 2026.

## D118 Engineering depth is visible in the presentation (owner decision, 18 Nov 2026; docs and presentation only)
Recorded from the owner's statement of 18 Nov 2026 (not seen by Kiro). It adds no product feature for a victim.
(a) The README gets an "Engineering depth" table with the columns Claim | Risk it guards | Test or proof that catches it (link) | Status. The full detail lives in `docs/evidence/README.md`, which marks every item as Configured, Executed or Verified.
(b) Later, `/judge` gets a live "Under the hood" panel: the AI pipeline steps, the seal tamper demo, the measured seconds to 1930 and the judge-demo scorecard, with matching video shots.
(c) Numbers and statuses are written only after the Firebase hybrid AI work. A final truth pass runs after all tests pass, just before submission. Only true, dated statements; nothing is back-dated.
(d) The README also gets: goals and non-goals (we never file a complaint for the user, never hold money and never give legal advice), known limitations, an architecture diagram with the input, output and failure of each part, and metrics with how each was measured.
Tracked as T-195 to T-200 in the planning list.

## D119 UI and UX polish comes last, after the Firebase hybrid AI work (owner decision, 18 Nov 2026)
Recorded from the owner's statement of 18 Nov 2026, after the owner walked the hero path on the live site on 18 Nov 2026 (not seen by Kiro).
(a) UI and UX polish (T-205 to T-213, P2) happens after the Firebase hybrid AI work.
(b) Exception: the data-flow break (confirmed amount, time, reference and UPI do not reach the 1930 script or the Complaint Packet) is a P1 bug. It is fixed together with the hybrid AI work (T-201 to T-204, P1).

## D120 Lighthouse gate uses current metrics, not TTI (owner decision, 18 Nov 2026)

Recorded from the owner's statement of 18 Nov 2026. It changes one gate threshold only; it adds no feature and no scope (D102 stays).
(a) Decision: `lighthouserc.json` keeps performance and accessibility at least 0.9 as errors and adds `largest-contentful-paint` at most 2,500 ms, `total-blocking-time` at most 200 ms and `cumulative-layout-shift` at most 0.1 as errors. `interactive` at most 5,000 ms becomes a warning. `budgets.json` replaces `lighthouse.interactiveMs` with `lcpMs` 2500, `tbtMs` 200 and `cls` 0.1. Collect settings, throttling (500 Kbps, 400 ms RTT, 4x CPU) and three runs are unchanged. Foundation R13.5 (e2e LCP at most 5,000 ms) is unchanged.
(b) Reason: Lighthouse 10 removed Time to Interactive from the performance score (deprecated since Lighthouse 8) because it is overly sensitive to outlier network requests and long tasks; LCP, Speed Index and TBT replace it. Source: https://developer.chrome.com/blog/lighthouse-10-0 (content rephrased). The project uses Lighthouse 13.6.
(c) Owner measurements on the PR #48 build (same build, 3 runs each; owner report, not seen by Kiro): TTI 4983 to 5362 ms (noise up to about 350 ms); LCP 2015 to 2033 ms; TBT 53 to 88 ms; CLS 0; Speed Index 2015 to 2033 ms; performance 0.97 to 0.98; accessibility 1.
(d) Two earlier code fixes aimed at TTI did not move it reliably (AI-port lazy load; after-gate split). The after-gate split stays. Spec notes: foundation R13.3 and R13.6 and the design "Budgets" line carry dated notes. A test (`scripts/budgets-parity.test.ts`) keeps the two files in step.

## D121 Scope and category (owner decision, 18 Nov 2026)

Recorded from the owner's chat of 18 Nov 2026 (not seen by Kiro). It narrows scope; D102 stays.
(a) Scope is Tier 1 plus only the Tier 1.5 items that a hackathon rule or the video needs: Reply Decoder on-device (D50), Incident Narrator in the cloud on masked text (D49), the P1 data-flow fix (T-201) and visible Kiro depth.
(b) Everything else in D115(b) stays in `docs/ROADMAP.md`, each with a one-line reason.
(c) Kiroween category: Frankenstein. The parts stitched together: on-device AI, cloud AI on masked text, verified pack data, the hash-chained Case Seal, an offline PWA, read-aloud, and the MCP server and Power. This answers T-092.

## D122 Release train (owner decision, 18 Nov 2026)

Recorded from the owner's chat of 18 Nov 2026 (not seen by Kiro). Process only.
(a) `main` is production (the live site); `dev` is integration. Every pull request targets `dev`.
(b) Production merges happen only twice: 24 Nov (Go/No-Go, after hybrid AI and the P1 fix) and 29 Nov (final, after the video and the truth pass; tagged `v1.0.0` with a GitHub Release and a CHANGELOG).
(c) Deploy previews and branch deploys cost no Netlify credits; production deploys do.
(d) Written rollback plan: redeploy the previous Netlify production deploy.

## D123 Verified Helpline MCP (owner decision, 18 Nov 2026)

Recorded from the owner's chat of 18 Nov 2026 (not seen by Kiro). Extends D114.
(a) The existing pack-validator MCP server gains `get_official_helpline(country)` (official scam-reporting channel, source URL, verified date) and `verify_contact(number or URL, country)`, which returns "verified" or "not in official sources", never "scam".
(b) Read-only, no personal data, local stdio; shipped as the Kiro Power and as a standard MCP server. Scope: official scam-reporting channels for IN, UK and US only; a hosted version is roadmap.
(c) The app's AI outputs pass the same verifier before display (links T-090(c)).
(d) Why: public reports of AI answers that showed fake support numbers (to verify into facts.json before any public use).

## D124 Hybrid AI proof for judges (owner decision, 18 Nov 2026)

Recorded from the owner's chat of 18 Nov 2026 (not seen by Kiro). Builds on D100 and D120.
(a) One-sentence reason for hybrid: bank details stay on the device, it works with weak or no network, and the cloud sees only masked text after consent.
(b) Every AI output shows a source badge with measured latency. A consent screen shows the exact masked text before any cloud call.
(c) Remote Config is the kill switch and the source of the model name. App Check is enforced.
(d) Failure drills (offline, on-device model missing or downloading, App Check failure, quota) each end in a working path with the right badge, and are runnable from `/judge`.
(e) The Firebase SDK and the AI code load lazily, never in the entry chunk (D120 budgets). The hybrid API is taken from the official Firebase docs at T-074, not from memory.

## D125 Presentation and launch kit (owner decision, 18 Nov 2026)

Recorded from the owner's chat of 18 Nov 2026 (not seen by Kiro). Documents and video only.
(a) One working-backwards PR/FAQ is the single source for the README top, the Devpost stories, the startup page and the blog outline.
(b) README first screen: logo, one-line value, badges, Live, Video, a "For judges (3 minutes)" box where every step has "You should see", and a GIF. Exactly four tables: rules to where to see it (both hackathons), feature status (works / data-only preview / roadmap), hybrid AI behaviour per condition, engineering depth (D118). A five-question judge FAQ and Devpost testing instructions (browser version, on-device model setup, what happens without it; no keys or personal data).
(c) Video: one footage, two cuts (Kiroween, #BuildHybridAI), under 3 minutes, keynote order (problem moment, live demo, how it works, impact, call to action), no third-party trademarks, English subtitles.
(d) `ROADMAP.md` with Now / Next / Later and no promised dates. An embeddable widget for banks and fintechs is "Next", built only if the 25 to 26 Nov buffer is free; its demo page uses an invented bank name only.
(e) Startup page hosted free (for example GitHub Pages); the startup framing is pending the owner.

## D126 Engineering practice gaps closed (owner decision, 18 Nov 2026)

Recorded from the owner's chat of 18 Nov 2026 (not seen by Kiro). Process and tests only.
(a) A user-journey e2e test types values and asserts them in the 1930 script and the Complaint Packet (with T-201).
(b) Two-key rule: tests are written by web-weaver, not by the code author, and a different agent does a read-only review before every merge into `dev`.
(c) A blameless postmortem for the empty Complaint Packet.
(d) A production readiness review (PRR) document, a release checklist and a rollback plan exist before the 24 Nov merge.
(e) Keep docs lean: no doc that does not change a decision, a test or what judges see.

## D127 to D130 Live-test follow-ups and workflow (owner decision, 19 Nov 2026)

Recorded from the owner's live test and chat of 19 Nov 2026 (not seen by Kiro). Process and small fixes only; no new feature.
D127 Cloud model default is `gemini-3.5-flash-lite`. Evidence (owner's live test on the dev deploy, 19 Nov 2026, 05:05 to 05:20 IST, Chrome 158, synthetic text only): with `gemini-3.8-flash` the generateContent request was sent and no answer came within the 8 s limit, twice, and the screen showed "The helper is slow". With Remote Config `ai_model_name` set to `gemini-3.5-flash-lite`: the fetch returned 200, generateContent returned 200 in 2.6 s, the badge read "Filled by cloud AI (masked text) in 2.6 s", and 5 fields were suggested. Sources: https://firebase.google.com/docs/ai-logic/models and https://firebase.google.com/docs/ai-logic/thinking (3.8-flash defaults to MEDIUM thinking, Flash-Lite to MINIMAL). Spec: evidence-extractor R19.
D128 Kiro-native workflow from 19 Nov 2026: the spec comes first in Kiro (requirements, then design, then tasks). Tasks start from `tasks.md`, or from one line to the chosen agent. The two-key rule stays. A separate AI assistant was used only for planning and review; this is disclosed in `docs/KIRO_USAGE.md`.
D129 Kiro Crew is deferred. The Kiroween 2026 rules list it as an allowed surface, not as a write-up topic. MCP and Powers (T-216) come first. A small release-readiness trial may follow only after 24 Nov.
D130 Requirement R22 stays: an on-device keyword mapper that uses India pack words only. It is visible proof that the AI never decides which field a word fills. No new word lists of our own. Spec: evidence-extractor R22.

## D131 Handover: delivery order, outside review and public-safe steering (owner decision, 19 Nov 2026; process only)

Process only. It adds no feature, no product scope and no new fact. D1 to D130 are unchanged. Nothing here is run or verified.
(a) Kiro builds from the specs in the order set in `.kiro/steering/delivery-plan.md`. Note (28 Nov 2026): `.kiro/steering/delivery-plan.md` was removed on 28 Nov 2026.
(b) An outside reviewer checks each pull request and runs live tests on the dev deploy.
(c) Steering is written public-safe from the start: no names, no secrets and no internal strategy.
(d) The credit plan is the one in `.kiro/steering/credits-budget.md`, section "From 19 Nov 2026".
## D132 Confirm-by-typing and the unconfirmed warning (owner decision, 19 Nov 2026)

Recorded from the owner's message of 19 Nov 2026, after an outside reviewer reproduced the defect on the dev deploy (one session, no reload). D1 to D131 are unchanged. Spec: `.kiro/specs/confirm-flow-silent-drop/` (`bugfix.md`, `tasks.md`). Nothing here is run or verified yet.
(a) A value the person types is confirmed by the typing itself. Only AI-suggested values (shown as "Suggested. Please check it.") need the "This is correct" tap.
(b) If any value is still unconfirmed when the person presses "Done, next step" on step 3, one calm line names how many are unconfirmed, with two buttons: confirm all, or go on without them. Nothing is dropped silently. Copy in English and Telugu through the locale catalogs, in the same change.
(c) Step 3 keeps every value visible and editable. Editing a value makes it the person's typed value again (confirmed).
(d) On step 3 the amount is shown with Indian digit grouping and the currency sign (4500 shows as ₹4,500), using `Intl.NumberFormat('en-IN')`. The Complaint Packet copy button still copies the raw digits.


## D133 Kiro-native build and the hook order (owner decision, 20 Nov 2026; process only)

Process only. It adds no product feature and no scope. D1 to D132 are unchanged. Nothing here is run or verified yet.
(a) From 20 Nov 2026 all work is Kiro-native in the current repo. This extends D128.
(b) Hook order: H10 first, then H11, then a recovery drill. H10 is a prompt hook on Haiku. It runs when a spec task completes and writes one journal line with the agent, the model, the files and the task.
(c) H11 checks the blast radius of a change.
(d) Recovery drill: on a throwaway branch, the owner tests `git revert` and Kiro rewind. The evidence goes in `docs/evidence/`. Kiro never runs git; the owner runs the git steps.
Tracked as T-254 to T-256 in the planning list. Tier 1.5.

## D134 Contextual knowledge is situation-to-steps rules from the verified pack (owner decision, 20 Nov 2026)

(a) Contextual knowledge in the app means fixed rules that map a situation to steps. The rules come from the verified country pack.
(b) No AI decides which steps apply. The model never picks a step or a helpline.
(c) The rules are joined with evidence-extractor task 5.4 (T-245).

## D135 A masked placeholder stays confirmable (owner decision, 20 Nov 2026)

A masked placeholder such as "OTP ••••" stays confirmable, per C21. This is a known limitation. It is recorded in `docs/ROADMAP.md`.

## D136 Public differentiation line (owner decision, 20 Nov 2026; wording only)

Wording for the README and the public drafts: "Our AI never makes up a helpline number. Every number comes from an official source." Every use must match the entries in `docs/facts.json`. The line adds no claim beyond those entries.

## D137 Submission-docs cleanup rules D-A, D-B, D-C (owner decision, 21 Nov 2026; docs and hygiene only)
Recorded from the owner's task text and chat answers of 21 Nov 2026. It is a docs-only exception under D102 and adds no feature, no product scope and no new fact. D1 to D136 are unchanged. Spec: `.kiro/specs/submission-docs`. Nothing here is run or verified.
(D-A) The hygiene phrase list (GATE-WORDS in `scripts/hygiene.mjs`) and its tests in `scripts/hygiene.test.ts` are removed in the LAST cleanup commit, after a final clean scan, and in no earlier commit. The owner gave a written yes to removing the tests for this purpose, so `no-spec-gaming.md` rule 1 does not block that one removal.
(D-B) The news outlet stays as a cited source in `docs/facts.json`. No victim names and no place names.
(D-C) Internal planning files leave the repo only when the owner starts phase 2, and never before the owner has copied them to a private repository. Dated note, 21 Nov 2026 (owner): the phase 2 start date is 22 Nov 2026, not 28 Nov.
The Kiroween criteria (Potential Impact, Technological Implementation, Design, Innovation / Idea, Presentation) and the #BuildHybridAI criteria (Technological Implementation, Design, Potential Impact, Quality of the Idea) were re-read live by the owner on 20 Nov 2026 (owner report; not seen by Kiro).
The task ticks in country-packs and other specs are not part of this spec. A separate tier1-audit chat does them.

## D138 The IN pack drops the `confirm` step; checking merges into `evidence` (owner decision, 21 Nov 2026)

Recorded from the owner's decision of 21 Nov 2026. It is a scope-lock exception under D102, like D137, and adds no new product feature and no new fact. D1 to D137 are unchanged. Spec: `.kiro/specs/ui-calm-polish` (task 3.2). Nothing here is run or verified yet.
(a) The IN pack loses the step `confirm`. Its checking work (reviewing each value and tapping "This is correct" for suggested values) merges into the step `evidence`, which is the details screen.
(b) The `confirm` message keys stay in the pack and in the locale catalogs (`en` and `te`). Nothing is deleted from them.
(c) The step `call-1930` requires `evidence`. It no longer requires `confirm`.
(d) The IN ritual has 6 steps. The US and GB packs are unchanged.
Dated note, 21 Nov 2026 (owner approved): (b) is narrowed. The pack key `ritual.step.confirm.title` was removed from `packages/packs/in.json` (en, te, hi), because the pack validator rule PACK-MSG-3 forbids a message key that no step uses. The app catalog key `ritual.step.confirm.why` stays in `apps/web/locales/en.json` and `te.json`. The US and GB packs keep their `confirm` step and key.

## D139 R9 "No dead ends: smooth navigation" and the Resume_Choice (owner decision, 21 Nov 2026)

Recorded from the owner's decision of 21 Nov 2026. It is a scope-lock exception under D102, like D137 and D138, and adds no new fact. D1 to D138 are unchanged, except that it changes hero-path R1.7 and golden-hour-ritual R6.1 as stated in (b). Spec: `.kiro/specs/ui-calm-polish` (requirement R9, tasks 3.9 to 3.16). Nothing here is run or verified yet.
(a) R9 "No dead ends: smooth navigation" is added to ui-calm-polish. It covers: a Back button on ritual steps 2 and later; a step stepper where done steps reopen and not-yet steps are not tappable; Phone_Back inside the ritual, with history entries for step 2 and later and for the after-steps screens, while the first screen is never intercepted; "Back to your steps" on the card, packet, seal and finale; "Skip for now" on the optional step 6, which does not complete it; focus and scroll to top on every step change; and the helpline bar on `/judge` too (the helpline-everywhere rule).
(b) After a reload with a saved case, the app shows a Resume_Choice with two actions: "Continue where you left off" and "Start a new case". It replaces the silent restore. This changes hero-path R1.7 and golden-hour-ritual R6.1.
(c) Navigation writes no case event. Back and reopen move a view pointer only. `packages/core` is untouched.
(d) No new dependency is added.
(e) The Telugu strings (`ritual.nav.*` and `ritual.resume.*`) are AI drafts. The owner reviews them after the run.

## D140 ui-final-polish is the last code work: the Freeze (owner decision, 22 Nov 2026)

Recorded from the owner's decision of 22 Nov 2026. It is a scope-lock exception under D102, like D137, D138 and D139, and adds no new fact. D1 to D139 are unchanged. Spec: `.kiro/specs/ui-final-polish` (requirement R9).
(a) ui-final-polish is the last code work. It builds on ui-calm-polish and changes `apps/web` and `packages/ui-kit` only (top app bar, country chooser, one filled button per screen, logo, install button, Case Seal stamp), plus `.gitignore` and the web build scripts for the icons (friction F-065).
(b) The Freeze starts when this spec is done (ui-final-polish R9.1).
(c) While the Freeze holds, the project accepts only a fix for a failing check, a failing test, or a safety or legal finding. Each fix needs the owner's yes (ui-final-polish R9.2).
(d) New ideas go to `docs/ROADMAP.md` (renamed at the closeout of 22 Nov 2026; older entries that name the previous file mean this one). The final days go to checks, the video and the submission.
Code freeze 22 Nov 2026; after freeze only bug fixes.
Dated note, 22 Nov 2026 (owner report): ui-final-polish is done. PR #62 was merged to dev and CI was green (3125 unit tests, 161 e2e tests). The Freeze holds from this date.
Dated note, 22 Nov 2026 (design C1): at the largest text size (A++) the top bar is static, not sticky. The owner accepted this on 22 Nov 2026. At normal and large text it stays sticky. See `.kiro/specs/ui-final-polish/design.md`, section C1.

## D141 Closeout of 22 Nov 2026: planning files removed (owner decision; process only)

Recorded from the owner's closeout prompt. Adds no feature and no fact. D1 to D140 are unchanged. Phase 2 of `.kiro/specs/submission-docs` started on 22 Nov 2026 after the owner copied the planning files to a private copy. The eight planning files were deleted and the roadmap file was renamed to `docs/ROADMAP.md`. Older entries that name a deleted file mean the planning list, the day-one rules list, the week-one prompt list, the prompt standard, the repo cleanup list, the submission cleanup list, the submission QA list or the engineering coverage map; they are in git history. The GATE-WORDS check was removed from `scripts/hygiene.mjs` in the last cleanup step (D137 D-A). Nothing here is run or verified.

## D142 Unsourced India pack items accepted as general guidance for the submission (owner decision, 22 Nov 2026)

The owner accepts the items marked "needs-official-url" in `packages/packs/in.json` as clearly labelled general guidance for this submission: the steps "tell", "evidence" and "save-ack", the "report as soon as possible" deadline, the scam fact cards and the packet field list. Official sources are added after the hackathon (see `docs/ROADMAP.md`). This does not change D1 to D141, and the README and JUDGES.md keep naming these items as unsourced. Nothing here is run or verified.

## D143 Seal crack: one small exception to the code freeze (owner decision, 25 Nov 2026)

A scope-lock exception under D102 and D140. It adds no new fact. D1 to D142 are unchanged. Spec: `.kiro/specs/seal-crack`. Nothing here is run or verified.
(a) Dated note, 25 Nov 2026 (owner decision, measured on the owner's PC, Chrome 158, F-071): the on-device extraction path gets its own time limit of 20 seconds. The cloud path keeps 8 seconds. While the on-device path is waiting, the screen shows "Reading your message on this device." and keeps the manual fields visible. The English and Telugu strings are in the code; the owner reviews the Telugu. The code is in: `ON_DEVICE_EXTRACTION_TIMEOUT_MS` in `extraction-port.ts`, used by `details-body.tsx`, with tests in `apps/web/src/ritual/extraction-timeout.test.ts`. Not run yet; the owner runs the checks.

## D144 Smoke fixes: warm-up, call script and packet, update banner, README line (owner decision, 26 Nov 2026)

A scope-lock exception under D102 and D140, like D143. It adds no new fact and no new dependency, and the 6 ritual steps do not change. D1 to D143 are unchanged. Spec: `.kiro/specs/smoke-fixes`. Written from the smoke walk of 26 Nov 2026 (deploy-preview-65 and live). Nothing here is run or verified.

(a) B, on-device warm-up. The first on-device extraction on a cold model took over 20 s once; a second try took 14.7 s, live 17.7 s. Measured: `LanguageModel.create()` 87 ms warm, 12.6 s cold (F-071). Decision: when the evidence step opens and the browser reports the on-device model as `available`, the app creates one on-device session in the background, and destroys it when the person leaves. It never blocks the screen. Errors fall back silently with an existing `E-` code. Owner decision, 26 Nov 2026: the warm-up uses only the browser on-device API (`LanguageModel.availability()` and `create()`), with no network. It does not start Remote Config or App Check when the step opens; the kill switch and App Check stay checked at the first tap, as today. Dated note: the Firebase SDK creates its own session per request, so the warm session keeps the model loaded; it is not the same object the SDK uses. The speed-up is not claimed until the owner measures it.

(b) C, call script and packet. Script lines use the formatted amount (₹25,000) and name the payment method when given ("I paid by UPI from <bank>."). The packet "Incident description" is built from confirmed fields only, never from the raw pasted text.

(c) D, update banner. The PWA keeps `registerType: 'prompt'`. When a new version is waiting, a small calm banner says "A new version is ready" with a "Reload" button. The app never reloads on its own. The Telugu strings are AI drafts; the owner reviews them.

(d) E, README. One line in Known limits: a case saved by an older version is not migrated, and the app then shows "We could not open your saved case".

Dated note, 26 Nov 2026 (build): tasks 1 to 6 are implemented and not run (F-074). The call script uses the rupee text only when the screen passes the language; the packet description reuses the script sentences. One existing e2e file, `e2e/confirm-flow.spec.ts`, now expects "₹4,500" in the script (the amount wording changed by (b)). The owner reviews the Telugu strings (`ritual.teleprompter.method`, `ritual.teleprompter.methodBank`, `packet.description.intro`, `app.update.message`, `app.update.reload`).

Dated note, 26 Nov 2026 (owner rulings on the Round 2 review, `docs/evidence/reviews/2026-11-26-smoke-fixes-review.md`; no code change, nothing run):
(a) R1.6, ruling (a). A same-origin app chunk (the warm-up module, precached by the service worker) may load before the first tap on the helper button. No third-party or AI network request happens before that tap. The warm-up uses no Remote Config, no App Check, no Firebase import and no model download.
(b) Reload path. The update banner's "Reload" sends `SKIP_WAITING` to the waiting worker and reloads the page once the new worker takes control. `clientsClaim` stays `false`, because it is not needed for this reload. Sources cited by the owner: Chrome Workbox, "Handling service worker updates" (https://developer.chrome.com/docs/workbox/handling-service-worker-updates). It describes `generateSW` with `skipWaiting` false (the default), `messageSkipWaiting` on user consent, and "Once activated, the new service worker will take control of any existing clients". A Chromium engineer on the W3C ServiceWorker thread (2019-09) states that `skipWaiting` affects clients already using the registration, and that `claim()` only changes the registration a client uses.
Status: a live reload check on the deploy preview is pending (Round 3). This note records a ruling and cited sources. It is not a run result.

## D145 India pack asOf update to the 26 Nov 2026 check (owner decision, 26 Nov 2026; pack data only)

Recorded from the owner's instruction of 26 Nov 2026. A scope-lock exception under D102 and D140, like D143 and D144. It adds no new fact. D1 to D144 are unchanged. Nothing here was verified by a CI run.
(a) `source.asOf` means the date the official page was last verified. It is set to 2026-11-26 on the India pack sources that the owner checked that day: PIB PRID 2226441 (1930 and cybercrime.gov.in) and RBI circular id=11040 (the three-working-day rule, no withdrawal note). Both pages were opened in the owner's browser on 26 Nov 2026.
(b) D145 applies to pack `asOf` only. `docs/facts.json` is not changed; F5 still records the RBI circular with `asOf` 2017-07-06, and F1 keeps 2026-02-11. The two records differ on purpose until the owner decides otherwise.
(c) `meta.note` in `packages/packs/in.json` now reads "Official sources re-checked on 2026-11-26. Steps marked needs-official-url are guidance without an official page. The time zone offset is approximate."
(d) Label gap, not fixed: `power/clawback-pack-builder/steering/pack-rules.md` item 7 asks for a deadline label, "calculated" or "official", but names no field. The deadline schema in `packages/packs/src/pack-types.ts` has no label field, and the validator rejects unknown keys, so no label was added. The RBI source URL is the official source for `bank-zero-liability`. The power rule and the schema disagree; the owner decides which one changes.
(e) The test `apps/web/src/case/deadline-rows.test.ts` now expects the RBI `asOf` '2026-11-26'. The test reads the real pack through `getPack('IN')`, so the assertion follows the pack data.
(f) Open: the MCP check tools returned older dates than the saved file (see the journal entry of 26 Nov 2026). Night-watch returned FAIL on cite-or-drop gaps, which D142 accepts for this submission. Nothing here is verified by a run.
(g) NPCI 404 fix (owner decision, 26 Nov 2026): the UPI dispute URL `https://www.npci.org.in/what-we-do/upi/dispute-redressal-mechanism` returned 404 in the owner's browser. It is replaced by `https://www.npci.org.in/product/myupi.html` ("UPI Transaction Grievance Redressal") in `packages/packs/in.json` (contacts `upi-dispute`, value and source.url, asOf 2026-11-26) and in `docs/facts.json` F11 (source only; F11 asOf stays 2026-11-13, by design under D145).
(h) Three re-checks on 26 Nov 2026 (owner's browser): `sancharsaathi.gov.in` is live with "Chakshu - Report Suspected Fraud Communication" (contact `chakshu`, asOf 2026-11-26); `telemanas.mohfw.gov.in/home` is live with "14416 OR 1-800 891 4416" (contact `tele-manas`, asOf 2026-11-26); the NPCI replacement is live (see g). The same in.json edit replaced the brand name "FedEx" in the courier-parcel red flags with "a courier company". The validator (`validate_pack`, IN) returned PASS with 0 issues, and `check_deadlines` (IN, 2026-11-26) returned the 2026-11-26 values. Night-watch returned PASS with non-blocking notes. Nothing here is verified by a CI run.

## D146 Open spec boxes, on-device wait status line, and the BuildHybridAI entry (owner decision, 27 Nov 2026)

Recorded from the owner's decision of 27 Nov 2026. Process and documentation only. D1 to D145 are unchanged. Nothing here is run or verified.
(a) Open spec boxes are never back-filled. Each open or requirements-only spec carries a dated Status line, and `docs/KIRO_USAGE.md` has a Spec status table.
(b) The on-device wait gets one more status line, "This can take up to 20 seconds. The 1930 button stays ready.", as a separate change.
(c) The #BuildHybridAI entry links the `firebase-submission` tag. After 30 Nov 2026 only docs change on the live branch.

## D147 Source badge with an icon on the details step (owner decision, 28 Nov 2026)

Recorded from the owner's decision of 28 Nov 2026. A presentation change only. D1 to D146 are unchanged. It adds no new text key, no new fact and no new dependency. Nothing here is run or verified.

(a) The existing AI source text on the details step is a visible badge with a decorative icon. The three sources are device, cloud (with the masked text) and unknown, and the badge shows the seconds the answer took.
(b) The keys stay `ritual.details.badge.device`, `ritual.details.badge.cloud` and `ritual.details.badge.unknown` in `en.json` and `te.json`. The value comes from the real `inferenceSource` (`HelperAnswer.source`), not a guess.
(c) The code is in `apps/web/src/ritual/details-body.tsx`. Tests are `evidence-extractor R23.7` in `details-body.consent.test.tsx`, written before the code. The requirement is R23.7 in `.kiro/specs/evidence-extractor/requirements.md`. The spec task is 5.6 in `.kiro/specs/evidence-extractor/tasks.md`.
(d) The icon is hidden from screen readers. The sentence next to it carries the meaning.

## D148 Live cloud model stays gemini-3.5-flash-lite for the release (owner decision, 29 Nov 2026)

Recorded from the owner's decision of 29 Nov 2026. A record only: no code change and no Remote Config change. D1 to D147 are unchanged, and D100 (m) is kept as history. Nothing here is run or verified by Kiro.

(a) The cloud model the live app uses is `gemini-3.5-flash-lite`. It is the code default in `apps/web/src/ai/firebase-runtime.ts` (`DEFAULT_MODEL_NAME`, line 41, read on 29 Nov 2026). The owner saw it in the live request on 29 Nov 2026, and the app showed "Filled by cloud AI (masked text) in 2.3 s" (owner report, Edge DevTools).
(b) It is kept for the release instead of the `gemini-3.8-flash` named in D100 (m). Reasons, as stated by the owner: it is tested live; the Gemini API deprecations page lists no shutdown date for it; and Google lists it among the recommended current models. Kiro did not read the Google pages; the owner re-checks them in a browser before release.
(c) The model name is still read from Remote Config (`ai_model_name`), with the code default as the fallback, as D100 (m) requires. If the owner later sets a different name there, this decision is replaced by a new one.
