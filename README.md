# Clawback Hour

**Claw back from scams in the golden hour.**

Kiroween 2026 · Frankenstein · [Video (2:55)](https://youtu.be/e8JuUyuPdCM) · [Live app](https://clawback-hour.netlify.app) · [Judges, 60 s](https://clawback-hour.netlify.app/judge) · [JUDGES.md](JUDGES.md)

A first-hour emergency kit for people in India right after an online scam: one calm step per screen, with the 1930 helpline one tap away.

[![CI](https://github.com/DataAnalyst-glitch/clawback-hour/actions/workflows/ci.yml/badge.svg)](https://github.com/DataAnalyst-glitch/clawback-hour/actions/workflows/ci.yml)

![Pasting a message, the on-device AI filling the fields, and the person confirming each value](docs/screenshots/kiroween-demo.gif)

**Example:** money just left your account after a fake parcel message. Paste the message; the app proposes the amount and the reference, you confirm each value, and they go into what to say on the 1930 call and into the complaint packet.

**Why Frankenstein (Kiroween 2026):** a hash-chained case log, an on-device model, a consent-gated cloud model and official country packs, parts that should not fit, joined into one installable app.

Judges, 60 seconds: [clawback-hour.netlify.app/judge](https://clawback-hour.netlify.app/judge) · paths in [JUDGES.md](JUDGES.md). The same app was also entered in #BuildHybridAI 2026 (frozen at tag firebase-submission).

India's official figure (F3 in [`docs/facts.json`](docs/facts.json)): more than Rs 8,189 crore saved through 1930 in more than 23.61 lakh complaints till 31 Dec 2025 ([PIB, 11 Feb 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441)). This is not a promise of recovery.

Clawback Hour is a first-hour emergency kit for people targeted by an online scam in India. It walks them through the first hour after money leaves their account, one calm step per screen, and keeps the helpline in reach. A small AI helps read a pasted message, but it never decides: you confirm every value, and the app never submits anything for you.

| Quick links | |
| --- | --- |
| Kiroween video (2:55) | [Watch on YouTube](https://youtu.be/e8JuUyuPdCM) |
| #BuildHybridAI video (frozen at tag firebase-submission) | [Watch on YouTube](https://youtu.be/lrI5cvOYUUk) |
| Pack Watcher | [Live preview outside Crew, real 28 Nov report](https://dataanalyst-glitch.github.io/clawback-pack-watcher/) |
| Live app | [clawback-hour.netlify.app](https://clawback-hour.netlify.app) · [For judges (60 s)](https://clawback-hour.netlify.app/judge) |
| For judges | [JUDGES.md](JUDGES.md) (Kiroween 2026 and #BuildHybridAI criteria, with evidence links) |
| Hybrid AI | [docs/HYBRID_AI.md](docs/HYBRID_AI.md) (#BuildHybridAI judges: start here) |
| Sample data | [docs/SAMPLE_DATA.md](docs/SAMPLE_DATA.md) (made-up pastes and drill URLs) |
| CI | [ci.yml runs](https://github.com/DataAnalyst-glitch/clawback-hour/actions/workflows/ci.yml) · [PR #74 run 46165256364](https://github.com/DataAnalyst-glitch/clawback-hour/actions/runs/46165256364) |

## See it

Four frames from the demo video. The full set is listed in [docs/README.md](docs/README.md#screenshots).

| | | | |
| --- | --- | --- | --- |
| <img src="docs/screenshots/02-on-device-ai-17s.jpg" alt="The app shows the badge Filled by on-device AI in 17.1 s" width="220"> | <img src="docs/screenshots/03-cite-and-confirm.jpg" alt="AI values marked Suggested. Please check it., each with a Confirm button" width="220"> | <img src="docs/screenshots/05-one-tap-helpline.jpg" alt="The Call 1930 and Report online bar beside the phone dialer and cybercrime.gov.in" width="220"> | <img src="docs/screenshots/08-hybrid-ai-design.jpg" alt="Diagram: mask on the device, Gemini Nano on the device, the person taps to allow, then the cloud model sees masked text" width="220"> |
| On-device AI fills the fields | You confirm each AI value | One tap to the helpline | How the hybrid AI is designed |

## The problem

Many victims tell family first, and the family often does not know what to say on 1930, what goes in each portal field, or what to write to the bank.
People then search online, and the first "help" they find can be a recovery scammer.
In 2025, 24,02,579 financial cyber fraud complaints were reported on India's national portal ([PIB, 11 Feb 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441), F2 in [`docs/facts.json`](docs/facts.json)).

## What it does

Clawback Hour is the first-hour emergency kit for online-scam victims in India. It is not your fault. You were targeted by professionals.

- **Six steps for India**, one per screen: tell someone you trust, keep your evidence, call the cyber crime helpline (1930), save your acknowledgement number, contact your bank, file the complaint online. Code: [`apps/web/src/ritual/`](apps/web/src/ritual/), pack: [`packages/packs/in.json`](packages/packs/in.json).
- **A case card and a complaint packet** with who to contact, what to say, the deadlines from the country pack, and what to type in each portal field. You send it yourself. The app never submits anything for you.
- **A Case Seal** that shows whether the saved case still matches its hash chain. Code: [`apps/web/src/case/seal-screen.tsx`](apps/web/src/case/seal-screen.tsx).
- **Help after the first hour.** The case stays on your device with the next step, the dates to know and the packet, ready when you come back. No reminders are built.
- **Check before you pay.** If you answer "No, not yet" at the first question, you get a short tick list of red flags (rushed, asked for an OTP, asked to install an app, and others). Nothing is saved, and the app never tells you something is safe.
- **Cannot call? Report online.** A short message for a family member, which holds the helpline and the portal name and no identifier. You send it yourself.
- **An installable app, English and Telugu.** The 1930 call button is one tap from every screen, even offline or with the AI down. Text sizes A, A+ and A++, read aloud on the device and 48 px tap targets, designed for older adults and people who cannot read (D116), checked in CI at 360 px with A++ in English and Telugu. UK and US are official reporting contacts only (data-only preview).

We never call you and never ask for money. No promise of recovery: these steps give you the best chance, and no outcome is assured.

![Clawback Hour share image](apps/web/public/share.png)

> **Why it is different**
>
> - Most scam tools try to stop a scam before it happens. Clawback Hour is for the hour after it already has.
> - The case is a hash-chained log on your device, so an edit is detected. No account and no server copy.
> - AI helps but never decides. A small model on the device is tried first. The masked text goes to the cloud only if you tap for it. Every value the AI proposes has to quote your own message, or it is dropped, and you confirm each value.
> - If AI is off, slow or wrong, you fill the fields by hand and the helpline stays in reach.

## How the hybrid AI works

```mermaid
flowchart LR
  Paste["Pasted message"] --> Mask["1. Mask on the device"]
  Mask --> Dev["2. On-device model"]
  Dev -->|ready| Cite["Cite-or-drop, then you confirm"]
  Dev -->|not ready| Consent{"3. You tap: use cloud help?"}
  Consent -->|yes| Cloud["4. Cloud model, masked text only"]
  Cloud --> Cite
  Consent -->|no| Manual["Manual path: you fill the fields, 1930 stays"]
  Dev -.->|off, slow or bad output| Manual
  Cloud -.->|off, slow or bad output| Manual
```

Masking is plain code, not AI. The cloud is used only after your tap. Details, limits and live evidence: [docs/HYBRID_AI.md](docs/HYBRID_AI.md).

## By the numbers

Counted on 28 Nov 2026. Test and build numbers come from one CI run and one owner session in Chrome (owner reports); nothing here is a Lighthouse score.

| Number | Value | Source |
| --- | --- | --- |
| Tests passed in CI | 3307 tests in 269 files | [CI run 46165256364](https://github.com/DataAnalyst-glitch/clawback-hour/actions/runs/46165256364), PR #74 (owner report) |
| End-to-end tests passed | 174 | [same CI run](https://github.com/DataAnalyst-glitch/clawback-hour/actions/runs/46165256364) |
| Entry JavaScript | 80.40 kB gzip, budgets PASS (budget: under 200 KB, [tech.md](.kiro/steering/tech.md)) | [same CI run](https://github.com/DataAnalyst-glitch/clawback-hour/actions/runs/46165256364) |
| Files precached by the service worker | 26, covering every page asset | [HYBRID_AI.md, live evidence](docs/HYBRID_AI.md#live-evidence) (owner report, real Chrome) |
| On-device AI fill, live site | 17.1 s on 28 Nov (14.7 to 17.7 s on 25 and 26 Nov) | [HYBRID_AI.md, live evidence](docs/HYBRID_AI.md#live-evidence) (owner reports) |
| Cloud AI fill, live site | 3.1 s on 26 Nov | [HYBRID_AI.md, live evidence](docs/HYBRID_AI.md#live-evidence) (owner report) |
| Specs | 18 | [`.kiro/specs`](.kiro/specs) |
| Hooks | 11 files (7 enabled, 4 disabled) | [`.kiro/hooks`](.kiro/hooks) |
| Coven agents | 8 (two older drafts also sit in the folder) | [`.kiro/agents`](.kiro/agents) |
| Steering files | 22 | [`.kiro/steering`](.kiro/steering) |
| Decisions | Latest is D148 | [`docs/DECISIONS.md`](docs/DECISIONS.md) |
| Friction-log entries | 80 (F-001 to F-079) | [`docs/FRICTION_LOG.md`](docs/FRICTION_LOG.md) |
| MCP server and Power | 1 server with 3 tools; 1 Power | [`mcp/pack-validator`](mcp/pack-validator/), [`power/clawback-pack-builder`](power/clawback-pack-builder/) |
| Commits and merged PRs | 146 commits on `dev`; 64 merged PRs (63 by the owner, 1 by Dependabot). Counted by GitHub on 29 Nov 2026 | [Commits on dev](https://github.com/DataAnalyst-glitch/clawback-hour/commits/dev), [merged PRs](https://github.com/DataAnalyst-glitch/clawback-hour/pulls?q=is%3Apr+is%3Amerged) (owner report) |

## Try it in 2 minutes

No login and no key. All text below is made up.

1. Open the [live app](https://clawback-hour.netlify.app), pick India, and reach the details step. Paste `Your parcel is held. Pay 499 to ref 123456789012 today.` The device model is tried first. If it is not ready, a panel shows the exact masked text and waits for your tap.
2. Open [`/?drill=ai-down`](https://clawback-hour.netlify.app/?drill=ai-down). The drill makes the AI return an invalid answer, so you fill the fields by hand and the 1930 button stays on screen. [`/?drill=slow`](https://clawback-hour.netlify.app/?drill=slow) does the same for an AI that never answers.
3. Open [`/judge`](https://clawback-hour.netlify.app/judge). Run the Lab with a preset, then tap "Try to change the case" in the Seal demo.

More pastes and what to expect: [docs/SAMPLE_DATA.md](docs/SAMPLE_DATA.md).

## Built with Kiro in 3 lines

- Kiro wrote the specs, most of the code and tests, the hooks and the steering files, and eight least-privilege Coven agents (our name for the custom Kiro agents) split the work so that no agent approves its own change.
- Real failures decided which Kiro feature came next. Examples: hook H9 after the Windows sandbox blocked bare `npm`, and a property test that found a masking bug in CI.
- Four Kiro parts keep the country packs current, each with one job: see [How the packs stay current](#how-the-packs-stay-current).
- The honest record, with friction and the cases where Kiro was wrong, is in [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md).

## Deep dive

Everything below is the full record: what Kiro caught, the proof table, architecture, accessibility, scope and how to run it.

## Built with Kiro, in detail

Built with Kiro for Kiroween 2026 (Frankenstein category: parts that should not fit, joined into one working whole). The parts are a hash-chained case log, an on-device model, a consent-gated cloud model and official country packs in one installable app. Full answers to the judges' questions are in [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md#the-judges-questions-answered).

I started Clawback Hour with steering and specs on 6 Nov, and the Kiro command sandbox joined the repo on 13 Nov. Early on, one chat took several roles (planner, coder, tester), and nothing stopped it from checking its own work. The full story, with the evidence for each step, is in [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md#my-kiro-journey).

**Numbers (recounted 28 Nov; commits and PRs counted by GitHub on 29 Nov):** 146 commits on `dev`, 64 merged PRs (63 by the owner, 1 Dependabot), 18 specs, 11 hook files (7 enabled), 8 Coven agents, 22 steering files, decisions up to D148, 80 friction-log entries (the 26 Nov figure of 147 counted the rows of two tables), 1 MCP server (3 tools), 1 Power. Sources: [specs](.kiro/specs) · [hooks](.kiro/hooks) · [agents](.kiro/agents) · [steering](.kiro/steering) · [MCP server](mcp/pack-validator/) · [Power](power/clawback-pack-builder/).

**What Kiro caught**

1. **Paise spoken as a rounded rupee.** The first review round (night-watch, fresh context) found that 25000.50 was spoken as 25,001. A test came first, then the fix. Evidence: [review file](docs/evidence/reviews/2026-11-26-smoke-fixes-review.md), commit 522db0f, [`apps/web/src/ritual/format-amount.test.ts`](apps/web/src/ritual/format-amount.test.ts).
2. **A secret could cross the cut.** The safety review found that pasted text was cut to 2000 characters before it was masked, so a card number at the cut could reach the model. Masking now runs on the full paste first, then the cut. Evidence: [FRICTION_LOG.md, F-043 and F-044](docs/FRICTION_LOG.md), [`apps/web/src/ai/mask-before-cut.test.ts`](apps/web/src/ai/mask-before-cut.test.ts).
3. **A property test found what local runs missed.** A CI random seed showed that `maskSensitive` gave a different result when run twice on a shrunk input. The case is pinned as a fixed example. Evidence: [FRICTION_LOG.md, F-036](docs/FRICTION_LOG.md), [`packages/core/src/mask-sensitive.prop.test.ts`](packages/core/src/mask-sensitive.prop.test.ts).
4. **A hook stopped the wrong command.** Hook H9 blocks bare `npm` and `npx` in the Windows sandbox and fired live for the first time on 26 Nov 2026 (owner report). Evidence: [`.kiro/hooks/h9-block-bare-npm.json`](.kiro/hooks/h9-block-bare-npm.json), [`scripts/hooks/block-bare-npm.test.ts`](scripts/hooks/block-bare-npm.test.ts).
5. **No test was bent to fit.** web-weaver stopped on a model test that no longer matched the spec, and the owner chose the spec rule. The test followed the spec, not the code. Evidence: [FRICTION_LOG.md, F-058](docs/FRICTION_LOG.md), [`apps/web/src/ritual/session.model.prop.test.ts`](apps/web/src/ritual/session.model.prop.test.ts).

Kiro did not catch everything. Our own MCP check said PASS for the India pack while the real validator failed (F-064), and the owner's walk of the hero path found a silent drop of unconfirmed values that 113 unit tests missed (F-057). Both are in [FRICTION_LOG.md](docs/FRICTION_LOG.md).

**Kiro Crew.** The Pack Watcher is its own Kiro Crew app in [DataAnalyst-glitch/clawback-pack-watcher](https://github.com/DataAnalyst-glitch/clawback-pack-watcher). It runs in Kiro Crew 0.13.1 on a weekly Monday 09:00 cron. It was verified in Kiro Crew 0.13.1 on Windows on 2 Dec 2026 (owner report): install checks 10.1 to 10.5 passed, and [CI run 46753982441](https://github.com/DataAnalyst-glitch/clawback-pack-watcher/actions/runs/46753982441) passed 540 tests ([screenshot](https://github.com/DataAnalyst-glitch/clawback-pack-watcher/blob/main/docs/media/hero-light.png)). Its first real run on 28 Nov 2026 found that the PIB link answers 302 REDIRECT, and `telemanas.mohfw.gov.in` gave no answer. Checked by hand on 2 Dec 2026, that site opened, so the link in the pack stays (owner report). [Live preview outside Crew, real 28 Nov report](https://dataanalyst-glitch.github.io/clawback-pack-watcher/).

### How the packs stay current

A wrong helpline or an old deadline can hurt a victim, so four Kiro parts keep the country packs current. Each has one job and hands its result to the next. The owner starts each step; nothing merges on its own.

| Part | Its one job | Gets | Hands on |
| --- | --- | --- | --- |
| Pack Watcher (Kiro Crew) | Every Monday, checks each official link in the packs | the pack files with their source links | a report of moved, failed or old links |
| Pack Builder (Kiro Power) | Updates a pack from official sources, in the exact shape | the report and the owner's request | an edited pack |
| pack-validator (MCP server) | Checks the pack shape, wording and deadlines | the edited pack | PASS, or errors back to the Power |
| Review agent (safety-reviewer or night-watch) | Blocks unsafe or unsourced advice | a pack that passed the validator | PASS to merge, or FAIL back to the Power |

```mermaid
flowchart LR
  Watcher["Pack Watcher (Kiro Crew, weekly)"] -->|report| Owner(("Owner"))
  Owner -->|asks Kiro| Power["Pack Builder (Kiro Power)"]
  Power -->|edited pack| Validator["pack-validator (MCP)"]
  Validator -->|errors| Power
  Validator -->|PASS| Review["Review agent"]
  Review -->|FAIL| Power
  Review -->|PASS| Merge["Merge, live app"]
  Merge -->|new links| Watcher
```

Real runs: on 26 Nov 2026 the validator's `check_deadlines` found 5 of 10 India sources older than 90 days; the Power updated them, and night-watch gave FAIL, then PASS after the source fixes (commit 74325e1, [F-076](docs/FRICTION_LOG.md)). On 28 Nov 2026 the Watcher's first run flagged the PIB link (302 redirect). A contributor can use the same Power to start a pack for their own country: [`power/clawback-pack-builder`](power/clawback-pack-builder/).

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

## For judges

One set of paths (60 seconds, 3 minutes, 10 minutes) with what you should see at each step: [JUDGES.md](JUDGES.md).

## Engineering depth

CI result: [run 46165256364 on PR #74](https://github.com/DataAnalyst-glitch/clawback-hour/actions/runs/46165256364) passed 3307 tests in 269 files and 174 e2e tests. Entry JavaScript was 80.40 kB gzip and the budgets passed (owner report, 28 Nov 2026). On the same day the live site served `index-Rxi1YLTI.js`, and a reload moved an old bundle to the new one (owner report, real Chrome). The "Verified (CI), 22 Nov 2026" rows below were first checked on [PR #62](https://github.com/DataAnalyst-glitch/clawback-hour/pull/62) and are covered by the later runs. Status words are explained in [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md).

| Risk | Guard | Proof | Status (date) |
| --- | --- | --- | --- |
| A person sends more money before they pause | Pause Gate asks first if money was already sent: [`apps/web/src/gate/`](apps/web/src/gate/) | [`e2e/hero-path.spec.ts`](e2e/hero-path.spec.ts) | Verified (CI), 22 Nov 2026 |
| An OTP or card number reaches a model or a log | Secrets are masked before text is cut or sent: [`packages/core/src/mask-sensitive.ts`](packages/core/src/mask-sensitive.ts) | [`mask-sensitive.prop.test.ts`](packages/core/src/mask-sensitive.prop.test.ts), [`mask-before-cut.test.ts`](apps/web/src/ai/mask-before-cut.test.ts) | Verified (CI), 22 Nov 2026 |
| The AI invents a value | Every AI value has to quote the input, or it is dropped: [`apps/web/src/ai/cite.ts`](apps/web/src/ai/cite.ts) | [`cite.prop.test.ts`](apps/web/src/ai/cite.prop.test.ts), [`evals.test.ts`](apps/web/src/ai/evals/evals.test.ts) | Verified (CI), 22 Nov 2026 |
| A saved case is edited without notice | The case is a hash-chained log; an edit is detected: [`packages/core/src/verify-chain.ts`](packages/core/src/verify-chain.ts) | [`verify-chain.prop.test.ts`](packages/core/src/verify-chain.prop.test.ts), [`seal-view.prop.test.ts`](apps/web/src/case/seal-view.prop.test.ts) | Verified (CI), 22 Nov 2026 |
| A wrong helpline or deadline ships | Country packs are checked by a validator: [`packages/packs/src/validate-pack.ts`](packages/packs/src/validate-pack.ts) | [`validate-pack.prop.test.ts`](packages/packs/src/validate-pack.prop.test.ts) | Verified (CI), 22 Nov 2026 |
| The app acts for the person | The app never submits to any authority: [`apps/web/src/ritual/`](apps/web/src/ritual/) | [`no-submit.test.ts`](apps/web/src/ritual/no-submit.test.ts) | Verified (CI), 22 Nov 2026 |
| AI is down or slow and the person is stuck | AI down or slow gives the manual path with the helpline: [`apps/web/src/ritual/ai-ports.ts`](apps/web/src/ritual/ai-ports.ts) | [`e2e/ritual-failure.spec.ts`](e2e/ritual-failure.spec.ts) | Verified (CI), 22 Nov 2026 |
| No network when the person needs 1930 | The 1930 button and first steps load offline: [`apps/web/src/ritual/helpline-bar.tsx`](apps/web/src/ritual/helpline-bar.tsx) | [`e2e/ritual-failure.spec.ts`](e2e/ritual-failure.spec.ts), [`e2e/shell.spec.ts`](e2e/shell.spec.ts) | Tested in CI. Service worker active with 26 precached files covering every page asset, in real Chrome (28 Nov 2026, owner report). Airplane-mode check passed on 30 Nov 2026 (owner report, Android Chrome, installed PWA): the case resumed and Call 1930 opened the dialer |
| Injected script or device access | Strict CSP, Trusted Types, no camera or location: [`apps/web/security-headers.mjs`](apps/web/security-headers.mjs) | [`security-headers.test.ts`](apps/web/security-headers.test.ts), [`trusted-types-csp.test.ts`](apps/web/trusted-types-csp.test.ts) | Verified (CI), 22 Nov 2026. In real Chrome the Trusted Types CSP blocked an injected Netlify script (28 Nov 2026, owner report) |
| A reader cannot check the claims quickly | `npm run judge-demo` prints one line per check: [`scripts/judge-demo.mjs`](scripts/judge-demo.mjs) | [`judge-demo.test.ts`](scripts/judge-demo.test.ts) | Test verified (CI), 22 Nov 2026. Owner run on 4 Dec 2026: 5 of 5 checks passed ([record](docs/evidence/2026-12-03-owner-checks.md)) |

## How a change reaches production

1. Work lands on `dev` through a pull request. CI runs on every pull request ([`ci.yml`](.github/workflows/ci.yml)), and Netlify builds a deploy preview.
2. When `dev` is ready, a release pull request goes to `main`. It merges only with the owner's OK and a green CI run.
3. Netlify publishes `main` to production.
4. If a deploy breaks the site, the one-click rollback in Netlify (Deploys, pick the last good deploy, Publish deploy) is described in [`docs/RUNBOOK.md`](docs/RUNBOOK.md). A rollback drill was run on 4 Dec 2026: the older deploy was published, then the latest one again, and the site answered each time ([record](docs/evidence/2026-12-03-owner-checks.md)).

Example: [PR #74](https://github.com/DataAnalyst-glitch/clawback-hour/pull/74), whose CI run 46165256364 is in the numbers table above.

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
- A first manual TalkBack pass was done on 30 Nov 2026 (owner report, Android Chrome): headings and every button were read by name. It is not a full audit. NVDA and a wider walk are still open. The statement says which checks are automated.
- Telugu was first drafted with AI. I reviewed it as a native speaker on 22 Nov 2026, and I approved the seal-crack Telugu strings on 25 Nov 2026.
- Privacy: no account, no server copy of the case, no OTP, PIN or card number stored, AI optional. Notice: [`docs/PRIVACY.md`](docs/PRIVACY.md). Threat model: [`SECURITY.md`](SECURITY.md).

## Scope

What to know before you rely on it:

- UK and US are data-only drafts: official reporting contacts (Report Fraud, IC3) plus draft steps, with no full flow. The helplines 159, 101 and 7726 and the own-bank contact are not yet officially sourced. The packs' status is draft.
- In the India pack, the contacts and the 3-working-day deadline carry official sources. The steps "tell", "evidence" and "save-ack", the "report as soon as possible" deadline, the scam fact cards and the packet field list are still marked "needs-official-url" in [`packages/packs/in.json`](packages/packs/in.json). Treat them as general guidance.
- AI output is a draft. You confirm every value, and the app never says a check means a message is genuine.
- A case saved by an older app version is not migrated. The app then shows "We could not open your saved case."
- Family mode and sending a sealed copy to another phone are not built. No promise of recovery: these steps give you the best chance, and no outcome is assured.

## Roadmap

Full list: [`docs/ROADMAP.md`](docs/ROADMAP.md). None of this is promised.

- **Now:** a full screen-reader audit (a first TalkBack pass is done, owner report 30 Nov 2026). More user drills (one friend, with a made-up scenario and not a victim, finished all 6 steps alone on 30 Nov 2026, owner report). Official sources for the pack items marked "needs-official-url", and for the own-bank contact (it cites the RBI circular on liability, not the bank's phone line).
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
