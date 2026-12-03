# For judges

Clawback Hour guides a scam victim through the first hour after money leaves their account. Built with Kiro for Kiroween 2026 (Frankenstein) and also entered in #BuildHybridAI.

**Why Frankenstein:** a hash-chained case log, an on-device model, a consent-gated cloud model and official country packs, parts that should not fit, joined into one installable app.

**What Kiro caught:** a review agent found paise spoken as a rounded rupee; a safety review found that a card number could reach the model before masking; hook H9 stopped a wrong command live. Evidence: [README, Built with Kiro in detail](README.md#built-with-kiro-in-detail).

Links: [Kiroween video (2:55)](https://youtu.be/e8JuUyuPdCM) · [#BuildHybridAI video (frozen at tag firebase-submission)](https://youtu.be/lrI5cvOYUUk) · [README](README.md) · [Live app](https://clawback-hour.netlify.app) · [Hybrid AI](docs/HYBRID_AI.md) · [Sample data](docs/SAMPLE_DATA.md) · [Architecture](docs/ARCHITECTURE.md) · [How Kiro was used](docs/KIRO_USAGE.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Privacy](docs/PRIVACY.md)

All data is fictional. No login and no key. Pick the path that fits your time.

## 60-second path

1. Open [/judge](https://clawback-hour.netlify.app/judge) (the app footer link is "For judges").
   You should see the Judge Lab page with the Lab, the Seal and the Ledger.
2. In "The Seal (change the case, see it fail)", tap "Try to change the case".
   You should see "The changed copy fails the check." and "The original still passes."

## 3-minute path

1. Open the [live app](https://clawback-hour.netlify.app), pick India, and answer "Have you already sent money, an OTP or a code?" with "Yes, I have".
   You should see one main button on the screen and the 1930 call button.
2. Walk the six steps. Use Back, then Home.
   You should see the top bar with Back, the step and Home. Home keeps your case.
3. On the details step, paste this made-up message: `Your account is blocked. Share OTP 111111 now.`
   You should see the code masked before anything else shows it.
4. Open the case card, the complaint packet and the Seal.
   You should see the "Sealed" stamp.

## 10-minute path

1. Do the 3-minute path first.
   You should see the "Sealed" stamp at the end.
2. On the details step, use the helper on the pasted message. If the device model is not ready, a consent panel offers cloud help on the masked text.
   You should see that the cloud is used only after you tap to allow it. If the helper is not available, you should see the manual path. Each proposed value waits for you to confirm it.
3. Open `/judge`. Run the Lab with a preset, the Seal tamper demo and the Ledger.
   You should see the Lab result for the preset, the Seal check fail on the changed copy, and the Ledger result for the three country packs.
4. Open `/?drill=ai-down`.
   You should see the manual path, with the 1930 button still in reach.
5. Switch the language to Telugu and go back to the same step.
   You should see the same step and your inputs unchanged.
6. Open the Evidence_Link of any row in the tables below.
   You should see a file that exists in this repository.

What to look for:
- A calm screen with one main button, and the 1930 call button on every screen.
- Masking happens first. AI values have to quote your own text, or they are dropped. You confirm each one.
- AI is optional. The device model runs first. The cloud is used only after you tap to allow it.
- Telugu was first drafted with AI. I reviewed it as a native speaker on 22 Nov 2026. Offline use and install are tested in CI. In real Chrome the service worker is active with 26 precached files covering every page asset (28 Nov 2026, owner report). The airplane-mode check passed once on 30 Nov 2026 (owner report, Android Chrome, installed PWA; [record](docs/evidence/2026-11-30-owner-checks.md)).

CI: [run 46165256364 on PR #74](https://github.com/DataAnalyst-glitch/clawback-hour/actions/runs/46165256364) passed 3307 tests in 269 files and 174 e2e tests. Entry JavaScript was 80.40 kB gzip and the budgets passed (28 Nov 2026, owner report). The live site served `index-Rxi1YLTI.js`, and a reload moved an old bundle to the new one. In real Chrome the Trusted Types CSP blocked an injected Netlify script.

Done on 4 Dec 2026 ([record](docs/evidence/2026-12-03-owner-checks.md)): the final `npm run judge-demo` run (5 of 5 checks passed), a rollback drill on Netlify, and an uptime monitor on the home page (UptimeRobot, HTTP check every 5 minutes, email alert to the owner; owner report). There is no `/api/health` endpoint. Still open: a full screen-reader audit (a first TalkBack pass was done on 30 Nov 2026, owner report). The demo video is linked above. No Lighthouse score is claimed.

## Kiroween rules and where to see them

| Rule | Where you can see it |
| --- | --- |
| Frankenstein category: parts that should not fit, joined into one working whole | A hash-chained case log, an on-device model, a consent-gated cloud model and official country packs in one installable app: [README](README.md), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Built with Kiro | [`.kiro/specs/`](.kiro/specs/), [`.kiro/steering/`](.kiro/steering/), [`.kiro/hooks/`](.kiro/hooks/), [`.kiro/agents/`](.kiro/agents/); the story is in [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md) |
| Working app you can open | [Live app](https://clawback-hour.netlify.app), no login and no key |
| Open source repository with a licence | [`LICENSE`](LICENSE) (MIT), [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) |
| Demo video | [Kiroween video (2:55)](https://youtu.be/e8JuUyuPdCM); [#BuildHybridAI video (frozen at tag firebase-submission)](https://youtu.be/lrI5cvOYUUk) |
| Project made in the submission period | See "Built in the period" in the Notes below, and the commit log |
| Written description of how Kiro was used | [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md), [`docs/kiro-journal.md`](docs/kiro-journal.md), [`docs/FRICTION_LOG.md`](docs/FRICTION_LOG.md) |

## Test it with made-up data

All values below are fictional. Copy and paste them. Do not use a real number, name or account.

| Where | Paste this | You should see |
| --- | --- | --- |
| Details step, pasted message | `Your account is blocked. Share OTP 111111 now.` | The code `111111` masked before anything else shows it |
| Details step, pasted message | `Sent Rs 5000 to demo.user@example.test on 01 Jan 2026. Ref 000000000000.` | The helper proposes the amount, the date and the reference only if they quote your text. You confirm each one |
| Details step, reference field | `12345` | A calm hint that the number looks short, and your input stays |
| Address bar | `/?drill=ai-down` | The manual path, with the 1930 button in reach |
| Seal tamper demo on `/judge` | Tap "Try to change the case" | "The changed copy fails the check." and "The original still passes." |

These are test inputs only. If one does not behave as written, that is a real finding: tell us.

## Kiroween 2026 criteria

Each row links to the evidence. The limits stay in the row.

| Criterion | Evidence_Link |
| --- | --- |
| Potential Impact | [README, the problem](README.md#the-problem); official facts with sources in [`docs/facts.json`](docs/facts.json) (F1, F2, F5). No user drill results are recorded |
| Technological Implementation | [README proof table](README.md#engineering-depth); [`packages/core/src/`](packages/core/src/); [`apps/web/src/ai/`](apps/web/src/ai/) |
| Design | [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md); [`e2e/ui-final-polish.spec.ts`](e2e/ui-final-polish.spec.ts). A first TalkBack pass was done on 30 Nov 2026 (owner report); it is not a full audit |
| Innovation / Idea | Hash-chained local case log ([`packages/core/src/verify-chain.ts`](packages/core/src/verify-chain.ts)); cite-or-drop ([`apps/web/src/ai/cite.ts`](apps/web/src/ai/cite.ts)); on-device model first, cloud only after consent ([`apps/web/src/ai/consent.ts`](apps/web/src/ai/consent.ts)) |
| Presentation | [Kiroween video (2:55)](https://youtu.be/e8JuUyuPdCM) |

## #BuildHybridAI criteria

| Criterion | Evidence_Link |
| --- | --- |
| Technological Implementation | On-device model first, cloud only after consent, App Check and Remote Config: [`apps/web/src/ai/consent.ts`](apps/web/src/ai/consent.ts), [`firebase-runtime.ts`](apps/web/src/ai/firebase-runtime.ts), [flow B](docs/ARCHITECTURE.md). Tests in CI. The Firebase path ran live on the deployed site on 26 Nov 2026 (owner report): consent panel, cloud fill in 3.1 s, App Check (reCAPTCHA Enterprise) on the live domain. On-device AI filled the fields in 17.1 s on 28 Nov 2026 (owner report; 14.7 to 17.7 s on 25 and 26 Nov). Goals, alternatives and the invariants: [`docs/HYBRID_AI.md`](docs/HYBRID_AI.md) |
| Design | Consent panel and source badge: [`details-body.consent.test.tsx`](apps/web/src/ritual/details-body.consent.test.tsx); manual path when AI is off: [`e2e/ritual-failure.spec.ts`](e2e/ritual-failure.spec.ts) |
| Potential Impact | [README, the problem](README.md#the-problem); [`docs/facts.json`](docs/facts.json) |
| Quality of the Idea | Masked text only; the person decides when the cloud is used; every value has to quote the input ([`docs/PRIVACY.md`](docs/PRIVACY.md)) |

## Kiro features

Details and evidence: [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md). Limits are stated in each row.

| Feature | Evidence_Link |
| --- | --- |
| Kiro IDE | [`.kiro/`](.kiro/). CI checks the code written in it (my report) |
| Kiro CLI | [`docs/FRICTION_LOG.md`](docs/FRICTION_LOG.md) F-019. Used, by my report |
| Kiro Web | Used for brainstorming the idea and scope (my report). No saved file, so no evidence in the repository |
| Kiro Crew | Claimed, owner report. The Pack Watcher is its own Kiro Crew app in [DataAnalyst-glitch/clawback-pack-watcher](https://github.com/DataAnalyst-glitch/clawback-pack-watcher), run in Kiro Crew 0.13.1 on a weekly Monday 09:00 cron. Verified in Kiro Crew 0.13.1 on Windows on 2 Dec 2026 (owner report): install checks 10.1 to 10.5, [CI run 46753982441](https://github.com/DataAnalyst-glitch/clawback-pack-watcher/actions/runs/46753982441) with 540 tests, [screenshot](https://github.com/DataAnalyst-glitch/clawback-pack-watcher/blob/main/docs/media/hero-light.png). Its first real run on 28 Nov 2026 found that the PIB link answers 302 REDIRECT, and `telemanas.mohfw.gov.in` gave no answer; it opened when checked by hand on 2 Dec 2026, so the pack link stays. [Live preview outside Crew, real 28 Nov report](https://dataanalyst-glitch.github.io/clawback-pack-watcher/). Its code is not in this repository |
| Custom agents | [`.kiro/agents/`](.kiro/agents/), [`docs/COVEN.md`](docs/COVEN.md). Review verdicts are reading proof, not run proof |
| Hooks | [`.kiro/hooks/`](.kiro/hooks/), [`scripts/hooks/`](scripts/hooks/). Used: H1, H2, H5, H6, and H9 (first live firing on 26 Nov 2026, owner report). CI covers the H1 and H9 logic |
| Spec-driven vs vibe coding | [`.kiro/specs/ui-final-polish/tasks.md`](.kiro/specs/ui-final-polish/tasks.md), [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md) |
| Steering | [`.kiro/steering/`](.kiro/steering/). Some rules have tests |
| MCP (our own server) | [`mcp/pack-validator/`](mcp/pack-validator/) |
| Property tests | [`packages/core/src/mask-sensitive.prop.test.ts`](packages/core/src/mask-sensitive.prop.test.ts). Run in CI |
| Powers | [`power/clawback-pack-builder/POWER.md`](power/clawback-pack-builder/POWER.md). The owner installed it and Kiro used it for a real India pack update on 26 Nov 2026 (D145, commit 74325e1; owner report for the install). See [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md) |
| Agent skill | [`.kiro/skills/safety-review/SKILL.md`](.kiro/skills/safety-review/SKILL.md) |

Least privilege by design. Kiro agents, in the IDE and in Kiro CLI, worked inside Kiro's command sandbox, which keeps git and system shell scripts out of an agent's reach. I kept it on and split duties the way a release pipeline does: agents wrote specs, code and tests; I ran the targeted tests and the full quality gate in my own terminal. I made every commit and push in my own terminal; pull requests were merged through the GitHub API with my approval. CI on a clean machine gave the final proof. Three levels of verification, and no AI agent ever pushed code.

## Provenance

| Type | What | Where |
| --- | --- | --- |
| Real | India pack only: helpline numbers, portal names and the 3-working-day deadline from official pages, each with a source and date. The steps "tell", "evidence" and "save-ack", the "report as soon as possible" deadline, the scam fact cards and the packet field list are still marked "needs-official-url" | [`packages/packs/in.json`](packages/packs/in.json), [`docs/facts.json`](docs/facts.json) |
| Synthetic | Demo cases and test canaries. No real victim data and no real brand names | [`demo/cases`](demo/cases/), tests under [`apps/web/src/`](apps/web/src/) |
| Data-only | UK and US packs (status draft): official reporting contacts (Report Fraud, IC3) plus draft steps, no full flow. 159, 101, 7726 and the own-bank contact are not yet officially sourced | [`packages/packs/gb.json`](packages/packs/gb.json), [`packages/packs/us.json`](packages/packs/us.json) |
| AI draft | Telugu text (first drafted with AI; reviewed by me as a native speaker on 22 Nov 2026; the seal-crack strings approved by me on 25 Nov 2026), Hindi pack text and the AI helper's proposals | [`apps/web/locales/te.json`](apps/web/locales/te.json), [`packages/packs/in.json`](packages/packs/in.json) |
| Drafted outside Kiro | Early planning notes, brought in as records and listed by day | [`docs/kiro-journal.md`](docs/kiro-journal.md) |

## Notes

- **Dual entry.** The same repository is entered in Kiroween 2026 and in #BuildHybridAI. Kiroween is the main entry.
- **Built in the period.** The first work in this repository is dated 6 Nov 2026 (the first entry in the journal), after the 30 Oct 2026 start of the period. The build history is in the commit log and [`docs/kiro-journal.md`](docs/kiro-journal.md).
- Clawback Hour is not a law firm or a bank. This is not legal advice.
- We never call you and never ask for money.
