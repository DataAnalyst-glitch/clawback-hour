# Reliability: failure modes and how they are handled

Each row: what fails, what the user sees, what the system does, and the test that covers it.

Status words (truth pass, 22 Nov 2026):
- **Verified (CI)**: the named test file exists and runs in the CI gate. CI run 46165256364 on PR #74 passed 3307 tests in 269 files and 174 e2e tests, with entry JavaScript at 80.40 kB gzip and budgets PASS (owner report, 28 Nov 2026). No Lighthouse score is claimed.
- **Tested in CI, browser check passed once (owner report)**: the same, for offline and install claims. In real Chrome the service worker is active with 26 precached files covering every page asset (28 Nov 2026, owner report). On 30 Nov 2026 the installed PWA opened in airplane mode on Android Chrome, resumed the case, and Call 1930 opened the dialer (owner report). One phone, one run, so these rows do not say "verified".
- **Not verified**: no test or recorded run covers the row. The row says what is missing.

| Failure | User sees | System does | Covering test | Status |
| --- | --- | --- | --- | --- |
| No network during triage | Cached steps + 1930 button | Serves the offline cache | `e2e/ritual-failure.spec.ts`, `e2e/ritual.spec.ts`, `e2e/shell.spec.ts` (offline reload) | Tested in CI. Airplane-mode check passed once on Android Chrome (30 Nov 2026, owner report) |
| AI timeout | Manual fields with a calm note | Falls back; no retry storm | `e2e/ritual-failure.spec.ts` (`?drill=ai-down`, `?drill=slow`), `apps/web/src/ai/pipeline-port.test.ts` | Verified (CI) |
| AI returns invalid JSON | Same as timeout | Discards output; logs the code only | `apps/web/src/ai/validate-answer.test.ts`, `apps/web/src/ai/schema.test.ts` | Verified (CI) |
| Too many AI calls (E-RATE-LIMIT) | "Please wait a moment, or continue manually." | The code reaches the manual path unchanged. No test covers a back-off delay | `apps/web/src/ai/pipeline-port.test.ts` | Verified (CI) for the manual path; back-off Not verified |
| Prompt injection in pasted SMS | Normal extraction, no instructions obeyed | Text treated as data; schema-only output; every value has to quote the input | `apps/web/src/ai/evals/evals.test.ts`, `apps/web/src/ai/cite.prop.test.ts` | Verified (CI) |
| Slow 3G, weak phone | Goal: the hero flow still completes. Not tested under throttling | Lightweight shell; lazy screens and lazy AI code | `lighthouserc.json` and `budgets.json` budgets, `apps/web/src/lazy-screens.test.tsx`. No throttled hero e2e exists | Not verified (budgets only) |
| Page refresh / back button | Same step, data intact | Autosave and restore; the Resume choice | `e2e/no-dead-ends.spec.ts`, `apps/web/src/hero-app.resume.test.tsx` | Verified (CI) |
| Storage full / private mode | "Saving is limited here" notice | Keeps the case in memory | `apps/web/src/ritual/case-store.prop.test.ts`, `apps/web/src/ritual/browser-storage.test.ts` | Verified (CI) |
| Wrong device clock | Correct deadlines | Core receives `now`; dates come from user input | `packages/core/src/compute-deadline.prop.test.ts` | Verified (CI) |
| Edited sealed case | "The seal does not match" on verify | Hash mismatch | `packages/core/src/verify-chain.prop.test.ts`, `apps/web/src/case/seal-view.prop.test.ts`, `apps/web/src/case/tamper-copy.prop.test.ts` | Verified (CI) |
| Identifier in a share message | A message with the helpline and portal name only | The family message is built from fixed text; no digit run and no canary | `apps/web/src/help/family-message.prop.test.ts` | Verified (CI) |
| AI quota reached, or the AI call is refused (no server holds an AI key) | A calm note and the manual path | The kill switch (Remote Config `ai_kill_switch`) or a refusal gives E-KILL-SWITCH and the manual path | `apps/web/src/ai/firebase-runtime-start.test.ts`, `apps/web/src/ai/pipeline-port.test.ts` | Verified (CI) |
| Site down during judging | Uptime alert to the owner | Rollback per `RUNBOOK.md` | Uptime monitor on the home page, every 5 minutes, email alert (4 Dec 2026, owner report). Rollback drill run on 4 Dec 2026 ([record](evidence/2026-12-03-owner-checks.md)) | Monitor set up; no alert received yet |
| Script tags or fake links in a paste | Plain text, links inert | Pasted text is never rendered as HTML | `apps/web/src/ritual/screens-hygiene.test.ts` | Verified (CI) |
| Canary strings in demo data | Never shown in outputs | Error and view objects carry codes, not values | `apps/web/src/case/seal-view.prop.test.ts`, `apps/web/src/case/copy-port.test.ts`, `apps/web/src/judge/tamper-sample.test.ts` | Verified (CI) |
| Trusted Types policy setup fails (E-TRUSTED-TYPES) | App and 1930 helpline still render | `safeInstall` catches, logs the code only, continues without a policy | `apps/web/src/main.test.ts` | Verified (CI). Separate live check: the CSP with Trusted Types blocked an injected Netlify script in real Chrome (28 Nov 2026, owner report) |
| Service worker registration fails (E-SW-REGISTER) | App works online; offline cache may be missing | The result is reported as a code; the app keeps running | No unit test for the failure path of `apps/web/src/register-worker.ts`. The offline e2e specs cover a successful registration | Not verified (failure path) |
| On-device model missing, unsupported or still downloading, no cloud consent (E-AI-NO-DEVICE) | At once: "The helper on this device is not ready", then a panel with the exact masked text and two choices (cloud help for this message, or fill it myself); 1930 bar stays | No model call; the download starts once after a tap; cloud only after the person taps "Use cloud help for this message" | `apps/web/src/ai/firebase-port-gate.test.ts`, `apps/web/src/ritual/details-body.consent.test.tsx` | Verified (CI) for the logic. Live checks by the owner (owner reports): cloud answer in 3.1 s on 26 Nov 2026; on-device AI fill in 17.1 s and the kill switch seen on 28 Nov 2026 |
| Helper setup hangs or fails: runtime chunk, Remote Config, App Check (E-KILL-SWITCH) | "The helper is not available now", never "slow" | Each setup step is bounded (3.5 s), Remote Config falls back to defaults after 3 s, App Check gives one token before any cloud call | `apps/web/src/ai/firebase-runtime-start.test.ts`, `apps/web/src/ai/firebase-runtime.test.ts` | Verified (CI) for the logic. Live checks by the owner (owner reports): cloud answer in 3.1 s on 26 Nov 2026; on-device AI fill in 17.1 s and the kill switch seen on 28 Nov 2026 |
| Judge Board sample case cannot be read (E-VALIDATION) | The Seal section says the sample could not be read, shows the code and says to reload or go back; other sections work | `runSampleTamperOf` returns "invalid" with no input text; the board shows the code only | `apps/web/src/judge/tamper-sample.test.ts` | Verified (CI) |
| Browser has no Web Audio (E-AUDIO-UNAVAILABLE) | The "Wax-crack sound" toggle is hidden; the crack line, the BROKEN stamp and the announcement still show | `canPlay` is false, so no context is created; `playWaxCrack` returns the code and logs nothing else | `apps/web/src/case/wax-crack.test.ts`, `apps/web/src/case/wax-crack.prop.test.ts`, `apps/web/src/case/seal-mark.test.tsx` | Implemented, awaiting owner check |
| Web Audio throws while playing the wax-crack sound (E-AUDIO-FAILED) | Nothing extra; the crack line, the BROKEN stamp and the announcement stay | The port catches, returns the code only, never throws out; no raw error text is kept | `apps/web/src/case/wax-crack.test.ts`, `apps/web/src/case/wax-crack.prop.test.ts`, `apps/web/src/case/seal-screen.sound.test.tsx` | Implemented, awaiting owner check |
| Case removal throws on Start a new case (E-STORAGE) | "Saving is limited here. Please keep this page open." | Resets the in-memory case anyway and shows the notice | `apps/web/src/ritual/case-store.prop.test.ts`, `apps/web/src/hero-app.reset.test.tsx` | Verified (CI) |
| On-device warm-up cannot run or fails while the evidence step is open (E-AI-NO-DEVICE when the model is missing or not ready, E-AI-INVALID for any other error) | Nothing. The warm-up is silent; the first tap works as before | `createDeviceWarmer` returns the code, never throws, creates no session unless the model is "available", and destroys its session when the person leaves; it uses no network, Remote Config or App Check | `apps/web/src/ai/warm.test.ts`, `apps/web/src/ai/warm.prop.test.ts`, `apps/web/src/ritual/details-warm.test.tsx` | Implemented, awaiting owner check |

## Core error codes

Core returns these codes as `Result` errors and never throws for them. A code carries no payload value and no user text. The message keys `errors.<code>` hold the English and Telugu messages. Status is **Verified (CI)** when the named test file exists and runs in the CI gate.

| Code | When | Covering test (file: title) | Status |
| --- | --- | --- | --- |
| E-EVENT-INVALID | Draft has an unknown type, an unknown payload key or a bad value; a non-JSON value is canonicalised; a bad `now` | `packages/core/src/append-event.prop.test.ts`, `canonical-json.prop.test.ts`, `apply-action.prop.test.ts` | Verified (CI) |
| E-EVENT-CONFLICT | An `id` is reused with a different type or payload | `packages/core/src/append-event.prop.test.ts`, `apply-action.order.test.ts` | Verified (CI) |
| E-CHAIN-BROKEN | A log was edited, reordered, truncated in the middle or imported with a bad hash | `packages/core/src/verify-chain.prop.test.ts`, `parse-log.prop.test.ts`, `reduce-case.prop.test.ts` | Verified (CI) |
| E-TRANSITION-DENIED | An action is illegal in the phase, a step is not ready, a deadline moves back, or the case is closed | `packages/core/src/apply-action.prop.test.ts`, `case-machine.prop.test.ts`, `reduce-case.prop.test.ts` | Verified (CI) |
| E-CONFIG-INVALID | A machine config breaks a rule (duplicate ids, missing prerequisite, cycle, no critical step, bad helpline) | `packages/core/src/machine-config.prop.test.ts` | Verified (CI) |
| E-CONFIG-INVALID (deadline input) | A deadline rule, offset, holiday date or anchor time is invalid; an unknown anchor is not an error and returns "unknown" | `packages/core/src/compute-deadline.prop.test.ts`, `deadline-rule.prop.test.ts` | Verified (CI) |
| GATE-PACK (developer only) | A pack file breaks a validation rule; the issue holds a rule id and a path, never a pack value | `packages/packs/src/validate-pack.prop.test.ts`, `validate-source.prop.test.ts`, `validate-meta.prop.test.ts`, `validate-steps.prop.test.ts`, `validate-messages.prop.test.ts` | Verified (CI) |
| E-SPEECH-UNSUPPORTED (UI state, no log line) | The browser has no `speechSynthesis` | `apps/web/src/read-aloud/speech-controller.test.ts`, `packages/ui-kit/src/read-aloud-button.test.tsx` | Verified (CI) |
| E-SPEECH-NO-VOICE (UI state, no log line) | No local voice for the current language | `apps/web/src/read-aloud/pick-voice.prop.test.ts`, `speech-controller.test.ts` | Verified (CI) |
| E-SHARE-FAILED (UI state, no log line) | Share sheet and copy both fail; the message stays on screen as text | `apps/web/src/help/share-adapter.test.ts` | Verified (CI) |
| E-COPY-FAILED (UI state, no log line) | The clipboard is missing or refuses the write; the value stays on screen as text | `apps/web/src/case/copy-port.test.ts`, `copy-port.prop.test.ts`, `packet-screen.test.tsx` | Verified (CI) |

## Service level objectives

These are design targets for a static site with no backend of our own. There is no uptime dashboard (full SLO dashboards are on the roadmap, `docs/ROADMAP.md`). No live measurement backs the targets. Each one is backed by a test or a budget file that runs in the Check or in CI. Pass or fail of that file is the only evidence this page claims.

| Objective | Target | Backed by (file exists) | Status |
| --- | --- | --- | --- |
| The 1930 helpline stays reachable with no network, no AI and no server | Always | `e2e/shell.spec.ts` (offline reload), `e2e/ritual-failure.spec.ts` | Tested in CI. Airplane-mode check passed once on Android Chrome (30 Nov 2026, owner report) |
| An AI failure never blocks the flow | The manual path opens on timeout, invalid output, rate limit or kill switch | `apps/web/src/ai/pipeline-port.test.ts`, `apps/web/src/ai/firebase-runtime-start.test.ts` | Verified (CI) |
| The case is never lost | Autosave after each step; restore on reload | `apps/web/src/ritual/case-store.prop.test.ts`, `apps/web/src/hero-app.resume.test.tsx` | Verified (CI) |
| Deadlines and seals are deterministic | Same log gives the same state; an edit breaks the seal | `packages/core/src/compute-deadline.prop.test.ts`, `packages/core/src/verify-chain.prop.test.ts`, `packages/core/src/case-machine.prop.test.ts` | Verified (CI) |
| Initial JavaScript size | Under 200 KB gzipped (D88) | `.size-limit.mjs`, `scripts/initial-js.test.ts`, `scripts/budgets-parity.test.ts` | Budget enforced by script; real-browser load time Not verified |
| First screen on slow 3G | Within 5 seconds (D88) | `lighthouserc.json`, `budgets.json` | Not verified (budgets only, no throttled hero e2e) |
| Screens meet WCAG 2.2 AA in axe | No violation on the hero path | `e2e/hero-path.spec.ts`, `e2e/inclusive.spec.ts` (shared check in `e2e/fixtures.ts`) | Verified (CI) |
| Site availability during judging | Owner alert, rollback per `RUNBOOK.md` | Uptime monitor, every 5 minutes (4 Dec 2026, owner report) | Monitored; no live SLO measured |

## Test pyramid

Many fast tests at the bottom, few slow ones at the top. Counts are not stated here, so they cannot go stale. The Owner runs the Check and CI runs the full gate.

| Layer | What it covers | Example files (each exists) | Runs in |
| --- | --- | --- | --- |
| Property tests (widest) | Rules in `packages/core` and `packages/packs`: chain, deadlines, state machine, pack validation | `packages/core/src/verify-chain.prop.test.ts`, `packages/core/src/case-machine.prop.test.ts`, `packages/packs/src/validate-pack.prop.test.ts`, `apps/web/src/ai/cite.prop.test.ts` | `npm.cmd run check` and CI |
| Unit and component tests | Screens, ports, adapters, hygiene guards | `apps/web/src/ai/pipeline-port.test.ts`, `apps/web/src/hero-app.resume.test.tsx`, `apps/web/src/ritual/screens-hygiene.test.ts`, `apps/web/security-headers.test.ts`, `scripts/hygiene.test.ts` | `npm.cmd run check` and CI |
| AI eval suite | Recorded AI calls replayed offline against the schema and the cite check | `apps/web/src/ai/evals/evals.test.ts`, `apps/web/src/ai/ai-hygiene.test.ts` | `npm.cmd run check` and CI |
| End-to-end and accessibility (narrowest) | Real browser, 360 px wide: hero path, offline, failure drills, axe | `e2e/hero-path.spec.ts`, `e2e/ritual-failure.spec.ts`, `e2e/no-dead-ends.spec.ts`, `e2e/judge.spec.ts` | CI (`npm run check:ci`) |

Gaps, stated plainly: there is no throttled slow-3G hero test, no recorded back-off test, and no manual site-down drill. The airplane-mode run on the deployed site was done once on 30 Nov 2026 (owner report). A first TalkBack pass was done the same day; a full screen-reader audit has not been done. On 4 Dec 2026 a rollback drill was run and an uptime monitor was set up on the home page ([record](evidence/2026-12-03-owner-checks.md)); there is no `/api/health` endpoint.
