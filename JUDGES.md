# For judges

**If you have 60 seconds:** open [/judge](https://clawback-hour.netlify.app/judge) and run the Seal tamper demo.

Clawback Hour guides a scam victim through the first hour after money leaves their account. Built with Kiro for Kiroween 2026 (Frankenstein) and also entered in #BuildHybridAI.

Links: [README](README.md) · [Live app](https://clawback-hour.netlify.app) · Demo video: added on submission day · [Architecture](docs/ARCHITECTURE.md) · [How Kiro was used](docs/KIRO_USAGE.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Privacy](docs/PRIVACY.md)

Three steps, about two minutes. All data is fictional. No login and no key.

1. Open the app, pick India, and answer "Have you already sent money, an OTP or a code?" with "Yes, I have". Walk the six steps. The top bar shows Back, the step and Home. Home keeps your case.
2. On the details step, paste this made-up message: `Your account is blocked. Share OTP 111111 now.` The code is masked before anything else reads it. Then open the case card, the complaint packet and the Seal (you will see the "Sealed" stamp).
3. Open `/judge` (footer link "For judges"). Try the Lab, the Seal tamper demo and the Ledger. Then open `/?drill=ai-down` to see the manual path with the 1930 button still in reach.

What to look for:
- A calm screen with one main button, and the 1930 call button on every screen.
- Masking happens first. AI values have to quote your own text, or they are dropped. You confirm each one.
- AI is optional. The device model runs first. The cloud is used only after you tap to allow it.
- Telugu was first drafted with AI. I reviewed it as a native speaker on 22 Nov 2026. Offline use and install are tested in CI and pending a browser check.

CI: 3125 unit tests and 161 e2e tests passed on PR #62 (22 Nov 2026, my report).

## Kiroween 2026 criteria

| Criterion | Evidence_Link | Status_Word |
| --- | --- | --- |
| Potential Impact | [README, the problem](README.md#the-problem-in-30-seconds); official facts with sources in [`docs/facts.json`](docs/facts.json) (F1, F2, F5). No user drill results are recorded | Partial |
| Technological Implementation | [README proof table](README.md#proof-table); [`packages/core/src/`](packages/core/src/); [`apps/web/src/ai/`](apps/web/src/ai/) | Verified (CI) |
| Design | [`docs/ACCESSIBILITY.md`](docs/ACCESSIBILITY.md); [`e2e/ui-final-polish.spec.ts`](e2e/ui-final-polish.spec.ts). A manual screen-reader pass has not been done | Partial |
| Innovation / Idea | Hash-chained local case log ([`packages/core/src/verify-chain.ts`](packages/core/src/verify-chain.ts)); cite-or-drop ([`apps/web/src/ai/cite.ts`](apps/web/src/ai/cite.ts)); on-device model first, cloud only after consent ([`apps/web/src/ai/consent.ts`](apps/web/src/ai/consent.ts)) | Built, CI-tested |
| Presentation | Demo video: added on submission day | Pending |

## #BuildHybridAI criteria

| Criterion | Evidence_Link | Status_Word |
| --- | --- | --- |
| Technological Implementation | On-device model first, cloud only after consent, App Check and Remote Config: [`apps/web/src/ai/consent.ts`](apps/web/src/ai/consent.ts), [`firebase-runtime.ts`](apps/web/src/ai/firebase-runtime.ts), [flow B](docs/ARCHITECTURE.md). Tests in CI; a real-browser check of the Firebase path is pending | Partial |
| Design | Consent panel and source badge: [`details-body.consent.test.tsx`](apps/web/src/ritual/details-body.consent.test.tsx); manual path when AI is off: [`e2e/ritual-failure.spec.ts`](e2e/ritual-failure.spec.ts) | Verified (CI) |
| Potential Impact | [README, the problem](README.md#the-problem-in-30-seconds); [`docs/facts.json`](docs/facts.json) | Partial |
| Quality of the Idea | Masked text only; the person decides when the cloud is used; every value has to quote the input ([`docs/PRIVACY.md`](docs/PRIVACY.md)) | Built, CI-tested |

## Kiro features

Configured = the file exists. Executed = used in a session and recorded. Verified = a CI or owner run covers it. Details and evidence: [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md).

| Feature | Configured | Executed | Verified | Evidence |
| --- | --- | --- | --- | --- |
| Kiro IDE | Yes | Yes | Partly (CI checks the code written in it, my report) | [`.kiro/`](.kiro/) |
| Kiro CLI | Yes (my report) | Yes (my report) | No | [`docs/FRICTION_LOG.md`](docs/FRICTION_LOG.md) F-019 |
| Kiro Web | No | Yes (my report: brainstorming of the idea and scope; no saved file) | No | None in the repository |
| Kiro Crew | No | No | No | Not claimed |
| Custom agents | Yes | Yes | No (review verdicts are reading proof) | [`.kiro/agents/`](.kiro/agents/), [`docs/COVEN.md`](docs/COVEN.md) |
| Hooks | Yes | Yes (H1, H2, H5, H6) | Partly (H1 and H9 logic by CI) | [`.kiro/hooks/`](.kiro/hooks/), [`scripts/hooks/`](scripts/hooks/) |
| Spec-driven vs vibe coding | Yes | Yes | Partly (ui-final-polish spec, CI green) | [`.kiro/specs/ui-final-polish/tasks.md`](.kiro/specs/ui-final-polish/tasks.md), [`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md) |
| Steering | Yes | Yes | Partly (some rules have tests) | [`.kiro/steering/`](.kiro/steering/) |
| MCP (our own server) | Yes | Yes | No | [`mcp/pack-validator/`](mcp/pack-validator/) |
| Property tests | Yes | Yes | Yes (CI) | [`packages/core/src/mask-sensitive.prop.test.ts`](packages/core/src/mask-sensitive.prop.test.ts) |
| Powers | Yes (draft) | No | No | [`power/clawback-pack-builder/POWER.md`](power/clawback-pack-builder/POWER.md) |
| Agent skill | Yes | Yes | No | [`.kiro/skills/safety-review/SKILL.md`](.kiro/skills/safety-review/SKILL.md) |

Least privilege by design. Kiro agents, in the IDE and in Kiro CLI, worked inside Kiro's command sandbox, which keeps git and system shell scripts out of an agent's reach. I kept it on and split duties the way a release pipeline does: agents wrote specs, code and tests; I ran the targeted tests and the full quality gate in my own terminal. I made every commit and push in my own terminal; pull requests were merged through the GitHub API with my approval. CI on a clean machine gave the final proof. Three levels of verification, and no AI agent ever pushed code.

## Provenance

| Type | What | Where |
| --- | --- | --- |
| Real | Helpline numbers, portal names and the 3-working-day deadline from official pages, each with a source and date. The steps "tell", "evidence" and "save-ack", the "report as soon as possible" deadline, the scam fact cards and the packet field list are still marked "needs-official-url" | [`packages/packs/in.json`](packages/packs/in.json), [`docs/facts.json`](docs/facts.json) |
| Synthetic | Demo cases and test canaries. No real victim data and no real brand names | [`demo/cases`](demo/cases/), tests under [`apps/web/src/`](apps/web/src/) |
| Data-only | UK and US packs: official contacts and steps, no full flow | [`packages/packs/gb.json`](packages/packs/gb.json), [`packages/packs/us.json`](packages/packs/us.json) |
| AI draft | Telugu text (first drafted with AI; reviewed by me as a native speaker on 22 Nov 2026; the seal-crack strings approved by me on 25 Nov 2026), Hindi pack text and the AI helper's proposals | [`apps/web/locales/te.json`](apps/web/locales/te.json), [`packages/packs/in.json`](packages/packs/in.json) |
| Drafted outside Kiro | Early planning notes, brought in as records and listed by day | [`docs/kiro-journal.md`](docs/kiro-journal.md) |

## Notes

- **Dual entry.** The same repository is entered in Kiroween 2026 and in #BuildHybridAI. Kiroween is the main entry.
- **Built in the period.** Not verified here: I keep the dated list of any work from before 30 Oct 2026 and state it in the submission text. The build history is in the commit log and [`docs/kiro-journal.md`](docs/kiro-journal.md).
- Clawback Hour is not a law firm or a bank. This is not legal advice.
- We never call you and never ask for money.
