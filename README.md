# Clawback Hour

**Claw back from scams in the golden hour.**

[![CI](https://github.com/DataAnalyst-glitch/clawback-hour/actions/workflows/ci.yml/badge.svg)](https://github.com/DataAnalyst-glitch/clawback-hour/actions/workflows/ci.yml)

[Live app](https://clawback-hour.netlify.app) · Video: added on submission day · [For judges (60 s)](https://clawback-hour.netlify.app/judge) · [JUDGES.md](JUDGES.md)

[#BuildHybridAI judges: start at docs/HYBRID_AI.md](docs/HYBRID_AI.md)

## The problem

Many victims tell family first, and the family often does not know what to say on 1930, what goes in each portal field, or what to write to the bank.
People then search online, and the first "help" they find can be a recovery scammer.
In 2025, 24,02,579 financial cyber fraud complaints were reported on India's national portal ([PIB, 11 Feb 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441), F2 in [`docs/facts.json`](docs/facts.json)).

## What it does

Clawback Hour is the first-hour emergency kit for online-scam victims in India. It is not your fault. You were targeted by professionals.

- **Six steps for India**, one per screen: tell someone you trust, keep your evidence, call the cyber crime helpline (1930), save your acknowledgement number, contact your bank, file the complaint online. Code: [`apps/web/src/ritual/`](apps/web/src/ritual/), pack: [`packages/packs/in.json`](packages/packs/in.json).
- **A case card and a complaint packet** with who to contact, what to say, the deadlines from the country pack, and what to type in each portal field. You send it yourself. The app never submits anything for you.
- **A Case Seal** that shows whether the saved case still matches its hash chain. Code: [`apps/web/src/case/seal-screen.tsx`](apps/web/src/case/seal-screen.tsx).
- **An installable app, English and Telugu.** The 1930 call button stays on every screen. UK and US are official reporting contacts only (data-only preview).

We never call you and never ask for money. No promise of recovery: these steps give you the best chance, and no outcome is assured.

![Clawback Hour share image](apps/web/public/share.png)

> **Why it is different**
>
> - Most scam tools try to stop a scam before it happens. Clawback Hour is for the hour after it already has.
> - The case is a hash-chained log on your device, so an edit is detected. No account and no server copy.
> - AI helps but never decides. A small model on the device is tried first. The masked text goes to the cloud only if you tap for it. Every value the AI proposes has to quote your own message, or it is dropped, and you confirm each value.
> - If AI is off, slow or wrong, you fill the fields by hand and the helpline stays in reach.

## Built with Kiro

Built with Kiro for Kiroween 2026 (Frankenstein category: parts that should not fit, joined into one working whole). The parts are a hash-chained case log, an on-device model, a consent-gated cloud model and official country packs in one installable app. Full answers to the judges' questions are in [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md#the-judges-questions-answered).

I started Clawback Hour with steering and specs on 6 Nov, and the Kiro command sandbox joined the repo on 13 Nov. Early on, one chat took several roles (planner, coder, tester), and nothing stopped it from checking its own work. The full story, with the evidence for each step, is in [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md#my-kiro-journey).

**Numbers (counted 26 Nov):** 131 commits (7 to 26 Nov 2026), 21 merged PRs, 17 specs, 10 hooks, 8 Coven agents, 23 steering files, 145 decisions, 147 friction-log rows, 1 MCP server (3 tools), 1 Power. Sources: [specs](.kiro/specs) · [hooks](.kiro/hooks) · [agents](.kiro/agents) · [steering](.kiro/steering) · [MCP server](mcp/pack-validator/) · [Power](power/clawback-pack-builder/).

**What Kiro caught**

1. **Paise spoken as a rounded rupee.** The first review round (night-watch, fresh context) found that 25000.50 was spoken as 25,001. A test came first, then the fix. Evidence: [review file](docs/evidence/reviews/2026-11-26-smoke-fixes-review.md), commit 522db0f, [`apps/web/src/ritual/format-amount.test.ts`](apps/web/src/ritual/format-amount.test.ts).
2. **A secret could cross the cut.** The safety review found that pasted text was cut to 2000 characters before it was masked, so a card number at the cut could reach the model. Masking now runs on the full paste first, then the cut. Evidence: [FRICTION_LOG.md, F-043 and F-044](docs/FRICTION_LOG.md), [`apps/web/src/ai/mask-before-cut.test.ts`](apps/web/src/ai/mask-before-cut.test.ts).
3. **A property test found what local runs missed.** A CI random seed showed that `maskSensitive` gave a different result when run twice on a shrunk input. The case is pinned as a fixed example. Evidence: [FRICTION_LOG.md, F-036](docs/FRICTION_LOG.md), [`packages/core/src/mask-sensitive.prop.test.ts`](packages/core/src/mask-sensitive.prop.test.ts).
4. **A hook stopped the wrong command.** Hook H9 blocks bare `npm` and `npx` in the Windows sandbox and fired live for the first time on 26 Nov 2026 (owner report). Evidence: [`.kiro/hooks/h9-block-bare-npm.json`](.kiro/hooks/h9-block-bare-npm.json), [`scripts/hooks/block-bare-npm.test.ts`](scripts/hooks/block-bare-npm.test.ts).
5. **No test was bent to fit.** web-weaver stopped on a model test that no longer matched the spec, and the owner chose the spec rule. The test followed the spec, not the code. Evidence: [FRICTION_LOG.md, F-058](docs/FRICTION_LOG.md), [`apps/web/src/ritual/session.model.prop.test.ts`](apps/web/src/ritual/session.model.prop.test.ts).

Kiro did not catch everything. Our own MCP check said PASS for the India pack while the real validator failed (F-064), and the owner's walk of the hero path found a silent drop of unconfirmed values that 113 unit tests missed (F-057). Both are in [FRICTION_LOG.md](docs/FRICTION_LOG.md).

**Kiro Crew.** The Pack Watcher is its own Kiro Crew app in [DataAnalyst-glitch/clawback-pack-watcher](https://github.com/DataAnalyst-glitch/clawback-pack-watcher). It runs in Kiro Crew 0.13.1 on a weekly Monday 09:00 cron. Its first real run on 28 Nov 2026 found that the PIB link answers 302 REDIRECT and that `telemanas.mohfw.gov.in` is UNREACHABLE (owner report).

### From spec to live app

How the work moves from a spec to the live app. Each box links to its evidence.

```mermaid
flowchart LR
  Spec["Spec"] --> Hooks["Hooks"]
  Hooks --> Agents["Agents: two-key review"]
  Agents --> Sandbox["Sandbox"]
  Sandbox --> CI["CI gates"]
  CI --> Live["Live app"]
  click Spec ".kiro/specs" "Kiro specs"
  click Hooks ".kiro/hooks" "Kiro hooks"
  click Agents ".kiro/agents" "Coven agents"
  click Sandbox ".kiro/settings/sandbox.json" "Sandbox settings"
  click CI ".github/workflows" "CI workflows"
  click Live "docs/KIRO_USAGE.md" "How Kiro was used"
```

Evidence: [specs](.kiro/specs) · [hooks](.kiro/hooks) · [agents](.kiro/agents) · [sandbox](.kiro/settings/sandbox.json) · [CI](.github/workflows) · [how Kiro was used](docs/KIRO_USAGE.md)

**Layout shift (CLS).** On the home page, Lighthouse CLS was 0.142 because the display controls appeared after the first paint. The shifted element pointed to the cause, and the fix in seal-crack R7.1 brought CLS to 0 in 3 runs. The fix shipped in [PR #65](https://github.com/DataAnalyst-glitch/clawback-hour/pull/65) with CI green, and the full record is in [F-072](docs/FRICTION_LOG.md).

## Hybrid AI in one paragraph

Pasted messages are masked on the device first (OTP, PIN, card numbers). A small model on the device (Gemini Nano in Chrome) is tried first. Only if you tap "Use cloud help for this message" does the masked text go to a cloud model through Firebase AI Logic, protected by App Check, with Remote Config holding a kill switch and the model name. Every value the AI proposes has to quote text from your own message, or it is dropped, and you confirm each value yourself. If AI is off, slow or returns bad output, you fill the fields by hand: plain steps. Code: [`apps/web/src/ai/`](apps/web/src/ai/). Diagram: [Architecture, flow B](docs/ARCHITECTURE.md).

Hybrid AI: how it works and where to see it -> [docs/HYBRID_AI.md](docs/HYBRID_AI.md)

## For judges: 2-minute path

No login and no key. Details and what to look for are in [JUDGES.md](JUDGES.md).

1. Open the app and walk the path: the Pause Gate, the six steps, the case card, the packet, the Seal.
2. Open `/judge` (the "For judges" link in the footer): the Lab (hostile pastes are masked), the Seal tamper demo and the pack Ledger.
3. Try the Failure Drill: `/?drill=ai-down` and `/?drill=slow` show the manual path with the helpline in reach.

## Engineering depth

CI result: 3125 unit tests and 161 e2e tests passed on [PR #62](https://github.com/DataAnalyst-glitch/clawback-hour/pull/62), merged to dev on 22 Nov 2026 (my report). Status words are explained in [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md).

| Risk | Guard | Proof | Status (date) |
| --- | --- | --- | --- |
| A person sends more money before they pause | Pause Gate asks first if money was already sent: [`apps/web/src/gate/`](apps/web/src/gate/) | [`e2e/hero-path.spec.ts`](e2e/hero-path.spec.ts) | Verified (CI), 22 Nov 2026 |
| An OTP or card number reaches a model or a log | Secrets are masked before text is cut or sent: [`packages/core/src/mask-sensitive.ts`](packages/core/src/mask-sensitive.ts) | [`mask-sensitive.prop.test.ts`](packages/core/src/mask-sensitive.prop.test.ts), [`mask-before-cut.test.ts`](apps/web/src/ai/mask-before-cut.test.ts) | Verified (CI), 22 Nov 2026 |
| The AI invents a value | Every AI value has to quote the input, or it is dropped: [`apps/web/src/ai/cite.ts`](apps/web/src/ai/cite.ts) | [`cite.prop.test.ts`](apps/web/src/ai/cite.prop.test.ts), [`evals.test.ts`](apps/web/src/ai/evals/evals.test.ts) | Verified (CI), 22 Nov 2026 |
| A saved case is edited without notice | The case is a hash-chained log; an edit is detected: [`packages/core/src/verify-chain.ts`](packages/core/src/verify-chain.ts) | [`verify-chain.prop.test.ts`](packages/core/src/verify-chain.prop.test.ts), [`seal-view.prop.test.ts`](apps/web/src/case/seal-view.prop.test.ts) | Verified (CI), 22 Nov 2026 |
| A wrong helpline or deadline ships | Country packs are checked by a validator: [`packages/packs/src/validate-pack.ts`](packages/packs/src/validate-pack.ts) | [`validate-pack.prop.test.ts`](packages/packs/src/validate-pack.prop.test.ts) | Verified (CI), 22 Nov 2026 |
| The app acts for the person | The app never submits to any authority: [`apps/web/src/ritual/`](apps/web/src/ritual/) | [`no-submit.test.ts`](apps/web/src/ritual/no-submit.test.ts) | Verified (CI), 22 Nov 2026 |
| AI is down or slow and the person is stuck | AI down or slow gives the manual path with the helpline: [`apps/web/src/ritual/ai-ports.ts`](apps/web/src/ritual/ai-ports.ts) | [`e2e/ritual-failure.spec.ts`](e2e/ritual-failure.spec.ts) | Verified (CI), 22 Nov 2026 |
| No network when the person needs 1930 | The 1930 button and first steps load offline: [`apps/web/src/ritual/helpline-bar.tsx`](apps/web/src/ritual/helpline-bar.tsx) | [`e2e/ritual-failure.spec.ts`](e2e/ritual-failure.spec.ts), [`e2e/shell.spec.ts`](e2e/shell.spec.ts) | Tested in CI, 22 Nov 2026; pending browser check |
| Injected script or device access | Strict CSP, Trusted Types, no camera or location: [`apps/web/security-headers.mjs`](apps/web/security-headers.mjs) | [`security-headers.test.ts`](apps/web/security-headers.test.ts), [`trusted-types-csp.test.ts`](apps/web/trusted-types-csp.test.ts) | Verified (CI), 22 Nov 2026; real-browser check pending |
| A reader cannot check the claims quickly | `npm run judge-demo` prints one line per check: [`scripts/judge-demo.mjs`](scripts/judge-demo.mjs) | [`judge-demo.test.ts`](scripts/judge-demo.test.ts) | Test verified (CI), 22 Nov 2026; no run by me recorded |

## Architecture

Pure TypeScript core (case log, hash chain, state machine) shared by a React PWA. Country packs are versioned JSON with an official source for every value. AI proposes; validators dispose. All diagrams and flows are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

System context:

```mermaid
C4Context
  title Clawback Hour: system context
  Person(victim, "Person who was targeted", "Uses the app on a phone")
  System(app, "Clawback Hour", "Installable web app. The case stays on the device")
  System_Ext(helpline, "Official channels", "1930, cybercrime.gov.in, the bank's official number")
  System_Ext(ai, "Firebase AI Logic", "Optional cloud model, only after the person agrees")
  Rel(victim, app, "Follows steps")
  Rel(victim, helpline, "Calls or reports; the person sends it, not the app")
  Rel(app, ai, "Masked text only, after consent")
```

Containers:

```mermaid
C4Container
  title Clawback Hour: containers
  Person(victim, "Person who was targeted")
  System_Boundary(device, "Device") {
    Container(web, "Web app (apps/web)", "React, Vite, PWA", "Screens, service worker, install button")
    Container(core, "Core (packages/core)", "TypeScript, no I/O", "Event log, hash chain, state machine, masking")
    Container(packs, "Packs (packages/packs)", "JSON data", "India, US and UK packs bundled with the app")
    ContainerDb(store, "Local case store", "Browser storage", "The case stays on this device")
    Container(aiAdapter, "AI adapter (apps/web/src/ai)", "TypeScript", "The only place AI is called")
  }
  System_Ext(firebaseAi, "Firebase AI Logic", "App Check and Remote Config")
  Rel(victim, web, "Uses")
  Rel(web, core, "Calls")
  Rel(web, packs, "Loads")
  Rel(web, store, "Saves and restores")
  Rel(web, aiAdapter, "Masked text only")
  Rel(aiAdapter, firebaseAi, "HTTPS, after consent")
```

Trust boundary, and what each part does when it fails (details: [docs/RELIABILITY.md](docs/RELIABILITY.md)):

```mermaid
flowchart LR
  subgraph Device["Device: trust boundary. The case stays inside."]
    UI["Web app (apps/web)<br/>If it fails: a calm error screen with Continue safely"]
    Core["Core (packages/core)<br/>If it cannot read an older case: a clear message"]
    Log[("Hash-chained case log<br/>If edited: the Seal shows a mismatch")]
    Store[("Local case store<br/>If full or blocked: download your case card")]
    Packs["Packs (packages/packs)<br/>Bundled with the app, work offline"]
    Adapter["AI adapter (apps/web/src/ai)<br/>If it fails: manual fields, helpline stays"]
    UI --> Core --> Log --> Store
    UI --> Packs
    UI --> Adapter
  end
  Adapter -. "masked text, only after you tap" .-> Cloud["Firebase AI Logic (outside)<br/>If it fails: manual path"]
  UI -. "you call or report yourself" .-> Official["1930, cybercrime.gov.in, your bank (outside)"]
  Server["No case data is stored on any server"]
```

## Accessibility and privacy

- Target: WCAG 2.2 AA. Top bar, radio cards, 48 px targets, three text sizes up to A++, Telugu, focus kept clear of the bars, reduced motion. Statement: [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md).
- A manual screen-reader pass has not been done yet. The statement says which checks are automated.
- Telugu was first drafted with AI. I reviewed it as a native speaker on 22 Nov 2026, and I approved the seal-crack Telugu strings on 25 Nov 2026.
- Privacy: no account, no server copy of the case, no OTP, PIN or card number stored, AI optional. Notice: [`docs/PRIVACY.md`](docs/PRIVACY.md). Threat model: [`SECURITY.md`](SECURITY.md).

## Scope

What to know before you rely on it:

- UK and US are data-only: official contacts and steps, with no full flow.
- In the India pack, the contacts and the 3-working-day deadline carry official sources. The steps "tell", "evidence" and "save-ack", the "report as soon as possible" deadline, the scam fact cards and the packet field list are still marked "needs-official-url" in [`packages/packs/in.json`](packages/packs/in.json). Treat them as general guidance.
- AI output is a draft. You confirm every value, and the app never says a check means a message is genuine.
- A case saved by an older app version is not migrated. The app then shows "We could not open your saved case."
- Family mode and sending a sealed copy to another phone are not built. No promise of recovery: these steps give you the best chance, and no outcome is assured.

## Roadmap

Full list: [`docs/ROADMAP.md`](docs/ROADMAP.md). None of this is promised.

- **Now:** a browser check of offline use and install on the deployed app. A first user drill. A Telugu walk of the case screens, which the automatic test does not cover. Official sources for the pack items marked "needs-official-url", and for the own-bank contact (it cites the RBI circular on liability, not the bank's phone line).
- **Next:** moving older saved cases to the new format.
- **Later** (none of it is built):
  - Hindi.
  - State packs from official sources.
  - Sealed export to another phone.
  - Family mode: roadmap: designed, next after launch.
  - Aftercare: roadmap: specified, next after launch.
  - Recovery shield: roadmap: specified, next after launch.
  - Safe word: roadmap: specified, next after launch.

## Run it locally

Node 24 and npm 11 (see `.nvmrc`). On Windows PowerShell use `npm.cmd` and `npx.cmd`.

```
npm ci
npm run dev
$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm.cmd run check
```

No key is needed. Without Firebase settings the AI stays off and the manual path works. Fictional demo cases are in [`demo/cases`](demo/cases/). Contributing: [`CONTRIBUTING.md`](CONTRIBUTING.md). Third-party notices: [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

## Notices

Clawback Hour is not a law firm or a bank. This is not legal advice. It is an independent project, not affiliated with any government, bank or police body. We never ask for your OTP, PIN or password, and never submit anything on your behalf. We never call you and never ask for money.

## Who built this

**Kiro** did most of the building, inside the Kiro IDE. Kiro wrote the specs in `.kiro/specs/`, most of the code, the tests (unit, property and end-to-end), the steering files in `.kiro/steering/`, the hooks in `.kiro/hooks/`, the eight Coven agents in `.kiro/agents/`, the MCP server `mcp/pack-validator`, the Power in `power/clawback-pack-builder`, and the working records. The details, with evidence and the friction each part caused, are in [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md).

I, Venkateswara Rao Pathuri, had the idea, made every decision, gave every approval, ran the deploys and ran the live tests.

Outside the repository I used a general AI assistant for planning and review.

## Licence

MIT. See [`LICENSE`](LICENSE).
