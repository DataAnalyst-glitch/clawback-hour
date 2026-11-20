---
inclusion: always
---

# Product: Clawback Hour (scope locked 7 Nov 2026)

**Tagline:** Claw back from scams in the golden hour.

Clawback Hour guides a scam victim through the first hour after money leaves their account, then
tracks the case across cyber cell, bank and escalation. India is the full pack; US and UK are
data-only packs. Decisions D1-D90 (FINAL LOCK at D90) are in `docs/DECISIONS.md` and override older text in specs.

## Tiers
- **Tier 1 (must):** panic triage (3 taps), Golden Hour ritual, evidence extractor (paste, validate,
  user confirms), recovery-scam shield, Case Board ("Seance Ring"), Case Seal, wa.me share, coaching and what-to-expect cards, scam-type branching, not-paid-yet branch,
  India pack full, US/UK packs data-only, login-less start, English + Telugu.
- **Also Tier 1 (added 7 Nov):** Complaint Packet, Your Situation rules engine, Incident Narrator, AI grounding check + eval suite (D45, D46, D48, D49).
- **Tier 1.5:** before-you-pay check, share-to-check, Spirit Pages + A6 card, Drill mode, follow-through (.ics + letters), Reply Decoder, Tactic Highlighter (D42, D47, D50, D51), guardian read-only link (not built, D115).
- **Tier 2:** lean WhatsApp bot (flag), Hindi, Kiro Crew Pack Watcher as its own small Kiro Crew app in a separate repo (D84), state packs (official sources only), Ask About My Case (D52).
- **Tier 3:** none (the Pack Watcher moved to Tier 2, D84).
- **Kiro tooling (added 8 Nov, D53-D59, no user-facing features):** pack-builder Power, MCP server (1.5), Workflows recipes, custom agents safety-reviewer and pack-researcher, property tests, keyless judge demo; Kiro Crew Pack Watcher is Tier 2 (D84).
- **Judging readiness (added 8 Nov, D60-D70):** Franken-Stack with named technologies, proof table, KIRO_USAGE.md, testable hook scripts, commit/PR hygiene, submission QA, error handling with an offline-safe helpline and a Failure Drill switch, reliability tests, deployment readiness (CI gates, previews, health endpoint, kill switch, runbook). Seal tamper demo is Tier 1.5.
- **Final additions (8 Nov, D71-D74):** judge-demo command, Judge Lab "Try to break it" with a canary, five-person drill, pitch fixes. **Scope frozen at D75:** hero flow first; no new decisions unless the owner reopens scope.
- **D76 (scope reopened once):** Stitch View is Tier 1 (one case shown five ways incl. MCP JSON); Seams provenance trail is Tier 1.5; Spirit Pages keep real Teletext limits. Scope frozen again.
- **D77 (scope reopened once more):** link/APK check against a bundled open-source phishing blocklist snapshot plus an APK red-flag rule (Tier 1.5); content: AI impersonation and fake government APK scam types, compromised-phone stop-loss rule, hero case of a fake e-challan APK. Scope frozen again.
- **D78-D79 (scope reopened 12 Nov):** Pause Gate first screen (already sent? -> 5 red-flag ticks, never says "safe"; Tier 1); Try/Reset demo, escalation triggers, idempotency, real CI test badge (Tier 1). Principle: "AI suggests, rules decide, the person approves." Scope frozen again.
- **D80 (12 Nov, Kiro evidence and safety steering):** auto-counted Kiro numbers, smart new-pack hook, safety + no-spec-gaming steering, "Where Kiro got it wrong" section, `validate_pack` MCP tool used by Kiro at dev time (Tier 1.5), golden-hour reason in first 20s of video, blog and social posts (submission task). Scope frozen again.
- **D81 (13 Nov):** Kiro refines the existing tech.md + structure.md, a self-review agent (not built; grim-judge covers this), README "Why no login or database" + Known limitations, .env.example and blog-post rules. Scope frozen again.
- **D82 (13 Nov):** Delete my case, 90-day reminder retention, sealed case export/import (RPO last step, RTO one import), STRIDE threat model in the root SECURITY.md. Scope frozen again.
- **D83-D86 (13 Nov):** repo hygiene; Crew Pack Watcher (Tier 2, own repo); MCP on npm; widget + `/api/v1` + plugin bundle (Tier 1.5); Chakshu/CEIR/UPI dispute/159/IdentityTheft.gov in packs; read aloud EN/TE (Tier 1.5); shame-free first words (Tier 1). D87 Scam Alert Cards (IN/US/UK, forward to family, digital-arrest tick, isolation breaker, bank pressure-check API; replaces Pass the Flame); D88 mobile-first installable PWA with low-end budgets and simple UX. D89 build depth: event-sourced hash-chained case log, state machine with model-based property tests, strict CSP + Trusted Types (Tier 1); signed packs, SBOM + provenance (Tier 1.5). D90 Kiro depth: least-privilege agent team with two-key review, traceability as code (CI fails without tests), weekly spec health, dev-time Playwright/DevTools/GitHub MCP, async Kiro Web backlog, metrics ledger. **FINAL LOCK at D90**; new ideas go to docs/AFTER_HACKATHON.md.
- **Dropped:** haunted map, live call/SMS detection, deepfake detection, callback IVR.

## AI rule (D48)
Every AI claim must quote text present in the input (cite or drop); drafted text may contain only numbers, dates and names from confirmed facts. AI output is shown as Proposed until the user confirms.

## Principles
1. Calm over clever; one step per screen. 2. Prepare, never submit. 3. Dignity, no blame.
4. Verified facts only, with truth labels (entered / calculated / official source).
5. Works on a bad phone; list is canonical, ring is a view. 6. No promises of recovery.

## Hackathon context
Kiroween 2026, Frankenstein category (Costume-grade UI). Deadline 4 Dec 2026, 2:00 PM PT.
The Halloween theme decorates function only (see design-system.md).

Day-one rules checklist: `docs/DAY_ONE_RULES.md` (follow from the first session).
