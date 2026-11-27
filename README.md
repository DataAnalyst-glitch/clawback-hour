# Clawback Hour

**Claw back from scams in the golden hour.**

[![CI](https://github.com/DataAnalyst-glitch/clawback-hour/actions/workflows/ci.yml/badge.svg)](https://github.com/DataAnalyst-glitch/clawback-hour/actions/workflows/ci.yml)

The first-hour emergency kit for online-scam victims in India, built for the golden hour, when an immediate 1930 report can still stop the money being siphoned off.

Verified steps to 1930 and the bank, a tamper-evident case file, and AI that helps but never decides. UK and US: official reporting contacts as a data-only preview.

Most scam tools try to stop a scam before it happens. Clawback Hour is for the hour after it already has.

**Judges, 60 seconds:** open [/judge](https://clawback-hour.netlify.app/judge) and press the Seal tamper demo to watch the seal break; then [walk the live app](https://clawback-hour.netlify.app) as a victim. · [Live app](https://clawback-hour.netlify.app) · Demo video: added on submission day · [JUDGES.md](JUDGES.md) · [Architecture](docs/ARCHITECTURE.md)

Built with Kiro for Kiroween 2026 (Frankenstein category).

Frankenstein because it stitches together an on-device model and a cloud model, a hash-chained tamper-evident case file, an offline PWA, official-source country packs checked by our own MCP server, and English and Telugu in one calm flow.

![Clawback Hour share image](apps/web/public/share.png)

## Built with Kiro, in numbers

Counted 26 Nov 2026: 131 commits (7 to 26 Nov 2026), 21 merged PRs, 17 specs, 10 hooks, 8 Coven agents, 23 steering files, 145 decisions, 147 friction-log rows, 1 MCP server (3 tools), 1 Power.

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

## The problem in 30 seconds

Many victims tell someone, often family. But the family may not know what to do either: what to say on 1930, what goes in which field of the cybercrime portal, what to write to the bank, or that the bank's time limits can matter. For some unauthorised electronic transactions, an RBI circular (6 Jul 2017, listed in [`docs/facts.json`](docs/facts.json) as F5) sets zero customer liability when the bank is told within 3 working days of its message. It may not apply to your case, so ask your bank. People then search online, and the first "help" they find can be a recovery scammer. In 2025, 24,02,579 financial cyber fraud complaints were reported on India's national portal ([PIB, 11 Feb 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441), F2 in `docs/facts.json`).

**Clawback Hour is what the family opens:** the first-aid book for the hour after a scam. It is not your fault. You were targeted by professionals.

## How it helps

1. **Six steps for India**, one per screen: tell someone you trust, keep your evidence, call the cyber crime helpline (1930), save your acknowledgement number, contact your bank, file the complaint online. Code: [`apps/web/src/ritual/`](apps/web/src/ritual/), pack: [`packages/packs/in.json`](packages/packs/in.json).
2. **A top bar on every screen** with Back, the step you are on, and Home. Home never deletes your case. Code: [`apps/web/src/nav/top-app-bar.tsx`](apps/web/src/nav/top-app-bar.tsx).
3. **A case card** with who to contact, what to say, and the deadlines from the country pack. Code: [`apps/web/src/case/`](apps/web/src/case/).
4. **A complaint packet** that lists what to type in each portal field. You send it yourself. The app never submits anything for you.
5. **A Case Seal** with a "Sealed" stamp. It shows whether the saved case still matches its hash chain. Code: [`apps/web/src/case/seal-screen.tsx`](apps/web/src/case/seal-screen.tsx).
6. **Install app** button, so it opens like a normal app. Code: [`apps/web/src/install-button.tsx`](apps/web/src/install-button.tsx).

The 1930 call button stays on every screen. We never call you and never ask for money.

## Hybrid AI in one paragraph

Pasted messages are masked on the device first (OTP, PIN, card numbers). A small model on the device (Gemini Nano in Chrome) is tried first. Only if you tap "Use cloud help for this message" does the masked text go to a cloud model through Firebase AI Logic, protected by App Check, with Remote Config holding a kill switch and the model name. Every value the AI proposes has to quote text from your own message, or it is dropped, and you confirm each value yourself. If AI is off, slow or returns bad output, you fill the fields by hand: plain steps. Code: [`apps/web/src/ai/`](apps/web/src/ai/). Diagram: [Architecture, flow B](docs/ARCHITECTURE.md).

Hybrid AI: how it works and where to see it -> [docs/HYBRID_AI.md](docs/HYBRID_AI.md)

## For judges: 2-minute path

No login and no key. Details and what to look for are in [JUDGES.md](JUDGES.md).

1. Open the app and walk the path: the Pause Gate, the six steps, the case card, the packet, the Seal.
2. Open `/judge` (the "For judges" link in the footer): the Lab (hostile pastes are masked), the Seal tamper demo and the pack Ledger.
3. Try the Failure Drill: `/?drill=ai-down` and `/?drill=slow` show the manual path with the helpline in reach.

## Proof table

CI result: 3125 unit tests and 161 e2e tests passed on [PR #62](https://github.com/DataAnalyst-glitch/clawback-hour/pull/62), merged to dev on 22 Nov 2026 (my report). Status words are explained in [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md).

| Claim | Code | Test | Status |
| --- | --- | --- | --- |
| Pause Gate asks first if money was already sent | [`apps/web/src/gate/`](apps/web/src/gate/) | [`e2e/hero-path.spec.ts`](e2e/hero-path.spec.ts) | Verified (CI) |
| Secrets are masked before text is cut or sent | [`packages/core/src/mask-sensitive.ts`](packages/core/src/mask-sensitive.ts) | [`mask-sensitive.prop.test.ts`](packages/core/src/mask-sensitive.prop.test.ts), [`mask-before-cut.test.ts`](apps/web/src/ai/mask-before-cut.test.ts) | Verified (CI) |
| Every AI value has to quote the input, or it is dropped | [`apps/web/src/ai/cite.ts`](apps/web/src/ai/cite.ts) | [`cite.prop.test.ts`](apps/web/src/ai/cite.prop.test.ts), [`evals.test.ts`](apps/web/src/ai/evals/evals.test.ts) | Verified (CI) |
| The case is a hash-chained log; an edit is detected | [`packages/core/src/verify-chain.ts`](packages/core/src/verify-chain.ts) | [`verify-chain.prop.test.ts`](packages/core/src/verify-chain.prop.test.ts), [`seal-view.prop.test.ts`](apps/web/src/case/seal-view.prop.test.ts) | Verified (CI) |
| Country packs are checked by a validator | [`packages/packs/src/validate-pack.ts`](packages/packs/src/validate-pack.ts) | [`validate-pack.prop.test.ts`](packages/packs/src/validate-pack.prop.test.ts) | Verified (CI) |
| The app never submits to any authority | [`apps/web/src/ritual/`](apps/web/src/ritual/) | [`no-submit.test.ts`](apps/web/src/ritual/no-submit.test.ts) | Verified (CI) |
| AI down or slow gives the manual path with the helpline | [`apps/web/src/ritual/ai-ports.ts`](apps/web/src/ritual/ai-ports.ts) | [`e2e/ritual-failure.spec.ts`](e2e/ritual-failure.spec.ts) | Verified (CI) |
| The 1930 button and first steps load offline | [`apps/web/src/ritual/helpline-bar.tsx`](apps/web/src/ritual/helpline-bar.tsx) | [`e2e/ritual-failure.spec.ts`](e2e/ritual-failure.spec.ts), [`e2e/shell.spec.ts`](e2e/shell.spec.ts) | Tested in CI, pending browser check |
| Strict CSP, Trusted Types, no camera or location | [`apps/web/security-headers.mjs`](apps/web/security-headers.mjs) | [`security-headers.test.ts`](apps/web/security-headers.test.ts), [`trusted-types-csp.test.ts`](apps/web/trusted-types-csp.test.ts) | Verified (CI); real-browser check pending |
| Top bar, radio cards, one main button per screen | [`apps/web/src/nav/`](apps/web/src/nav/), [`apps/web/src/country/`](apps/web/src/country/) | [`e2e/ui-final-polish.spec.ts`](e2e/ui-final-polish.spec.ts) | Verified (CI) |
| `npm run judge-demo` prints one line per check | [`scripts/judge-demo.mjs`](scripts/judge-demo.mjs) | [`judge-demo.test.ts`](scripts/judge-demo.test.ts) | Test verified (CI); no run by me recorded |

## How Kiro is used

Full answers to the judges' questions, with evidence, are in [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md#the-judges-questions-answered).

- **Specs first.** Requirements, design and tasks live in [`.kiro/specs/`](.kiro/specs/); the last spec, ui-final-polish, ran tests first, then code in waves.
- **Steering and hooks.** Rules in [`.kiro/steering/`](.kiro/steering/) (tone, safety, legal limits, testing) and hooks in [`.kiro/hooks/`](.kiro/hooks/).
- **A team of custom agents** in [`.kiro/agents/`](.kiro/agents/): one writes tests, another writes code and does not edit tests; the slips are logged. Reviewers read in a fresh context.
- **Our own MCP server** [`mcp/pack-validator`](mcp/pack-validator/) checks pack data and copy; a Kiro Power draft is in [`power/clawback-pack-builder`](power/clawback-pack-builder/).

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

The case on the device:

```mermaid
flowchart LR
  subgraph Device["Device (trust boundary)"]
    UI["Web app (apps/web)"] --> Act["applyAction (packages/core)"]
    Act --> Log[("Event log with hash chain")]
    Log --> Red["reduceCase (packages/core)"]
    Red --> UI
    Log --> Store[("Local case store")]
  end
  Server["No case data is stored on any server"]
  Device -.- Server
```

## Accessibility and privacy

- Target: WCAG 2.2 AA. Top bar, radio cards, 48 px targets, three text sizes up to A++, Telugu, focus kept clear of the bars, reduced motion. Statement: [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md).
- A manual screen-reader pass has not been done yet. The statement says which checks are automated.
- Privacy: no account, no server copy of the case, no OTP, PIN or card number stored, AI optional. Notice: [`docs/PRIVACY.md`](docs/PRIVACY.md). Threat model: [`SECURITY.md`](SECURITY.md).

## Known limits

- UK and US are data-only: official contacts and steps, with no full flow.
- The on-device AI model is not proven in a real Chrome on my PC. The disk was too small for the model.
- No user drill has been run yet.
- Case data saved by an older app version is not migrated. The app then shows "We could not open your saved case."
- The automatic Telugu end-to-end walk does not cover the case screens. The language controls moved to the start screen, so the test matrix no longer walks the case in Telugu. I reviewed the Telugu text myself.
- In the India pack, the contacts and the 3-working-day deadline carry official sources. The steps "tell", "evidence" and "save-ack", the "report as soon as possible" deadline, the scam fact cards and the packet field list are still marked "needs-official-url" in [`packages/packs/in.json`](packages/packs/in.json). Treat them as general guidance; official sources are added after the hackathon. Some figures in [`docs/facts.json`](docs/facts.json) are marked the same way and are not quoted here.
- Telugu was first drafted with AI. I reviewed it as a native speaker on 22 Nov 2026, and I approved the seal-crack Telugu strings on 25 Nov 2026.
- AI output is a draft. You confirm every value, and the app never says a check means a message is genuine.
- Offline use and install are tested in CI and are pending a browser check on the deployed app.
- Family mode and exporting a sealed copy to another phone are not built.
- No promise of recovery. These steps give you the best chance, and no outcome is assured.
- The own-bank contact cites the RBI circular, which covers liability rather than the bank's phone line.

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

**Kiro** did most of the building, inside the Kiro IDE. Kiro wrote the specs in `.kiro/specs/`, most of the code, the tests (unit, property and end-to-end), the steering files in `.kiro/steering/`, the hooks in `.kiro/hooks/`, the eight Coven agents in `.kiro/agents/`, the MCP server `mcp/pack-validator`, a Power draft in `power/clawback-pack-builder`, and the working records. The details, with evidence and the friction each part caused, are in [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md).

I, Venkateswara Rao Pathuri, had the idea, made every decision, gave every approval, ran the deploys and ran the live tests.

Claude was used outside the repo as a planning and review assistant; it also opened and merged pull requests and co-authored some commit messages. It did not write app code.

## Licence

MIT. See [`LICENSE`](LICENSE).
