# Clawback Hour

**Claw back from scams in the golden hour.**

[![CI](https://github.com/DataAnalyst-glitch/clawback-hour/actions/workflows/ci.yml/badge.svg)](https://github.com/DataAnalyst-glitch/clawback-hour/actions/workflows/ci.yml)

Clawback Hour guides a scam victim through the first hour after money leaves their account, then tracks
the case across cyber cell, bank and escalation. India is the full pack; the US and UK are data-only packs.

> Kiroween 2026 · Category: Frankenstein · Status: work in progress
> Demo video: _(YouTube link)_ · Live app: _(URL)_

## The problem in 30 seconds
Victims do tell someone, usually family. But the family does not know what to do either: what to say on 1930,
what goes in which field of the cybercrime portal, what to write to the bank, or that you may want to tell the bank within
3 working days of its message, because RBI says liability can then be zero (RBI circular, asOf 6 Jul 2017; `docs/facts.json` F5). So they search online, and the first "help" they find is often a
recovery scammer. **Clawback Hour is what the family opens:** the first-aid book for the hour after a scam.

_(Statistics are added only from `docs/facts.json` entries marked verified-official.)_

## How it helps, in plain words
1. **Tell us what happened** (three taps). It is not your fault; scammers are professionals.
2. **Do the next right thing now:** call 1930 with a ready script, block the money at the bank, stop further loss.
3. **Keep a case card** that says who to contact, how, and what to say at each step, with deadlines, for weeks.
4. **Family mode (planned, not built yet):** a son or daughter can follow and guide a parent's case from their own phone (read-only link).

## What we do differently
A case that stays with you for weeks, rules that are proven, and AI that must show its source. India has the full flow; the US and UK have data-only packs with official sources.

## What existing tools do, and what we improve
| Typical scam-help tool | Clawback Hour |
| --- | --- |
| A one-time checklist | A case tracked for weeks across cyber cell, bank and escalation (Case Board) |
| Static advice | Effective-dated rules engine that decides what applies and why, with property tests |
| AI text you must trust | Cite-or-drop: every AI claim quotes your own input or an official source, plus an eval suite |
| A downloadable summary | Planned: a sealed case record anyone can verify (SHA-256 Case Seal) |
| One country, one language | Country packs as open data, English and Telugu, and a Kiro Power to add a new country |

## For judges: 2-minute path
No login and no key. Everything below works offline after the first visit.

1. Run `npm run judge-demo`. It runs a fixed set of tests (masking, seal and chain, pack validation, the Judge Lab
   presets, the tamper demo) and prints one line per check: "Treat (passed)" or "Trick (failed)". The exit code is 0
   only when every check passed. _(Written, not yet run by the owner. See the proof table.)_
2. Open `/judge` in the app (the "For judges" link in the footer). Try the Lab (hostile pastes are masked), the Seal
   (a changed copy of a sample case fails while the original passes), the Ledger (the three bundled packs are
   validated) and the Drill (`/?drill=ai-down`, `/?drill=slow`). The Coven section shows the agent team and the repo
   paths of the specs, steering, hooks, agents, MCP server and workflow.
3. Go back to the app and walk the hero path: Pause Gate, golden hour, case card, Complaint Packet and Case Seal.

## Where to look (for judges)
| Criterion | Evidence |
| --- | --- |
| Potential Impact | _(video timestamp; five-person drill results)_ |
| Technological Implementation | `npm run judge-demo` scorecard; proof table below |
| Design | _(video timestamp: panic screens vs Seance Ring)_ |
| Innovation | Rules engine with property tests; cite-or-drop; Judge Lab |
| Presentation | _(video link)_ |

## Five-person drill
_(3-5 people, synthetic case, Drill mode: time-to-ready and one-line quotes. Planned.)_

## The chimera
1970s-style text pages with a 2026 AI case assistant. An exorcism ritual with a cybercrime complaint procedure.
Probabilistic AI with deterministic validators. A SHA-256 hash with a hand-drawn sigil.

One brain, four bodies: the same tested core renders a case as a rich UI, as text pages for slow phones, as a printable card and as a WhatsApp message. An MCP server is the fifth body: the same core as an API (Planned: not built yet).

### Why these should not work together
| This organ | Stitched to | Why they clash |
| --- | --- | --- |
| LLM (probabilistic) | Validators (deterministic) | One guesses, the other proves |
| 1970s Teletext page (40x24 grid, 8 colours) | A 2026 AI case assistant | Fifty years apart |
| Paper A6 card (offline, frozen) | Live Case Board | One never changes, the other changes daily |
| WhatsApp plain text | Rich UI | No formatting vs full interface |
| SHA-256 seal (immutable) | A victim's case (always evolving) | Unchangeable vs editable |

Stitch View shows one case in all five bodies side by side: rich UI, Teletext page, A6 card, WhatsApp text and MCP JSON.

_(Franken-Stack diagram: LLM · JSON Schema validator · SHA-256 seal · Teletext-style Spirit Pages · paper A6 + QR · WhatsApp wa.me · MCP.)_

## Proof table
Every claim links to code and a test. Status is honest: Built, Partial or Planned.

| Claim | Code | Test | Status |
| --- | --- | --- | --- |
| 3-tap panic triage | _(path)_ | _(test)_ | Planned |
| Cite-or-drop grounding on every AI output | _(path)_ | _(eval suite)_ | Planned |
| No identifier ever appears in a share link or QR | _(path)_ | _(property test)_ | Planned |
| Case Seal detects any edit | _(path)_ | _(property test)_ | Planned |
| 1930 button works offline | _(path)_ | _(e2e failure drill)_ | Planned |
| Hostile pastes are handled safely; the canary never leaks | _(path)_ | _(hostile-input e2e, canary property test)_ | Planned |
| `npm run judge-demo` passes offline with no keys | _(path)_ | _(scorecard)_ | Planned |

## Production thinking
- **Security:** threat model and controls in [`SECURITY.md`](SECURITY.md).
- **Privacy:** local-first; never stores OTP, PIN, CVV, passwords, card numbers or raw pasted messages.
- **Errors:** every failure has a code and a calm next step; AI is optional (`.kiro/steering/reliability-error-handling.md`).
- **Reliability:** failure modes and their tests in `docs/RELIABILITY.md`; runbook in `docs/RUNBOOK.md`.
- **Accessibility and privacy:** `docs/ACCESSIBILITY.md` (WCAG 2.2 AA target), `docs/PRIVACY.md` (plain-language notice).
- **Engineering coverage:** 25-dimension map in `docs/ENGINEERING_COVERAGE.md`. Contributing: `CONTRIBUTING.md`.

## Safety notice
Independent project; not affiliated with any government, bank or police body. Not legal advice. No promise of
recovery. We never ask for your OTP, PIN or password, and never submit anything on your behalf.

## How Kiro is used
Specs in `.kiro/specs`, steering in `.kiro/steering`, hooks in `.kiro/hooks`, custom agents in `.kiro/agents`, workflow recipes in `.kiro/workflows` (the folder exists and its structure is checked by `scripts/kiro-config.test.ts`; the recipe has not been run yet, T-128), a dev-time MCP server `clawback-pack-validator` in `mcp/pack-validator` (built; verification pending until a real Kiro tool call is captured, T-126), and a Kiro Power in `power/clawback-pack-builder` that lets anyone add their country's pack (Partial: a legacy `POWER.md` draft exists and is not yet proven; the plugin-format Power is Planned, T-127). Judge-facing summary: `docs/KIRO_USAGE.md`. Daily notes: `docs/kiro-journal.md`.
Friction we hit: `docs/FRICTION_LOG.md`. Files drafted outside Kiro are listed in the journal.

## Architecture
A pure TypeScript `core` (case log, hash chain, state machine) is built. Planned: every channel shares it. Planned: country differences live in versioned JSON packs with
an official source for every value (the starter packs are drafts; sources are not yet verified). AI proposes;
validators dispose.

Status: the web shell and the core exist. Storage, functions, AI, family links and packs code are **Planned**.
All diagrams, flows B and C and the component view are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

System context:

```mermaid
C4Context
  title Clawback Hour: system context
  Person(victim, "Person who was targeted", "Uses the app on a phone")
  System(app, "Clawback Hour", "Installable web app. The case stays on the device")
  System_Ext(helpline, "Official channels", "1930, cybercrime.gov.in, the bank's official number")
  System_Ext(ai, "AI provider (Firebase AI Logic)", "Optional, called from the device (planned, D100b)")
  Rel(victim, app, "Follows steps")
  Rel(victim, helpline, "Calls or reports; the person sends it, not the app")
  Rel(app, ai, "Masked text only (planned)")
```

Containers:

```mermaid
C4Container
  title Clawback Hour: containers
  Person(victim, "Person who was targeted")
  System_Boundary(device, "Device") {
    Container(web, "Web shell (apps/web)", "React, Vite, PWA", "Built: empty installable shell")
    Container(core, "Core (packages/core)", "TypeScript, no I/O", "Built: event log, reducer, state machine")
    ContainerDb(store, "Device storage", "Browser storage", "Planned: the case log")
    Container(aiAdapter, "AI adapter (apps/web/src/ai)", "TypeScript", "Planned: the only place AI is called")
  }
  System_Ext(firebaseAi, "Firebase AI Logic", "AI provider, called from the device (planned)")
  Rel(victim, web, "Uses")
  Rel(web, core, "Will call (planned: the shell does not import core yet)")
  Rel(web, store, "Saves and restores (planned)")
  Rel(web, aiAdapter, "Masked text only (planned)")
  Rel(aiAdapter, firebaseAi, "HTTPS (planned)")
```

Flow A, the case on the device:

```mermaid
flowchart LR
  subgraph Device["Device (trust boundary)"]
    UI["Web shell (apps/web), not wired to core yet (planned)"] -.-> Act["applyAction (packages/core)"]
    Act --> Log[("Event log with hash chain")]
    Log --> Red["reduceCase (packages/core)"]
    Red -.-> UI
    Log --> Store[("Device storage (planned)")]
  end
  Server["No case data is stored on any server"]
  Device -.- Server
```

## Licence
MIT. See `LICENSE`.
