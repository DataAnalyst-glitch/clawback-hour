# Reliability: failure modes and how they are handled

Each row: what fails, what the user sees, what the system does, and the test that proves it. Status is **Planned** until the test exists and passes.

| Failure | User sees | System does | Covering test | Status |
| --- | --- | --- | --- | --- |
| No network during triage | Cached steps + 1930 button | Serves offline cache; queues sync | e2e: failure-drill offline | Planned |
| AI timeout | Manual fields with a calm note | Falls back; no retry storm | e2e: failure-drill ai-down | Planned |
| AI returns invalid JSON | Same as timeout | Discards output; logs code only | unit: ai-contract schema | Planned |
| Prompt injection in pasted SMS | Normal extraction, no instructions obeyed | Text treated as data; schema-only output | eval suite: injection fixtures | Planned |
| Slow 3G, weak phone | Hero flow still completes | Lightweight shell; deferred assets | e2e: hero under throttling | Planned |
| Page refresh / back button | Same step, data intact | Autosave + restore | e2e: refresh-offline-back | Planned |
| Storage full / private mode | Export case card prompt | Keeps case in memory | unit: storage adapter | Planned |
| Wrong device clock | Correct deadlines | Core receives `now`; dates from user input | property: deadline order | Planned |
| Edited sealed case | "Not genuine" on verify | Hash mismatch | property: seal tamper | Planned |
| Identifier in share text | Redacted preview | redactForShare | property: redaction | Planned |
| AI quota or limit reached, or the AI call is refused (no server holds an AI key, D100(b)) | Demo/manual mode banner | Kill switch flips adapters to fixtures; the limit is set in the Firebase console (T-073) | integration: kill-switch | Planned |
| Site down during judging | Uptime alert to owner | Rollback per `RUNBOOK.md` | manual drill | Planned |
| Script tags or fake links in a paste | Plain text, links inert | Escape and sanitise; never render pasted HTML | e2e: hostile-input | Planned |
| Canary account number in demo data | Never shown in outputs | Redaction on every share path and log | property: canary never leaks | Planned |
| Trusted Types policy setup fails (E-TRUSTED-TYPES) | App and 1930 helpline still render | `safeInstall` catches, logs the code only, continues without a policy | unit: apps/web/src/main.test.ts | Planned |
| Service worker registration fails (E-SW-REGISTER) | App works online; offline cache may be missing | Registration result is reported as a code; app keeps running | unit: register-worker (test not written yet, see T-070) | Planned |
| On-device model missing, unsupported or still downloading, no cloud consent (E-AI-NO-DEVICE) | At once: "The helper on this device is not ready", then a panel with the exact masked text and two choices (cloud help for this message, or fill it myself); 1930 bar stays | No model call; the download starts once after a tap; cloud only after the person taps "Use cloud help for this message" | unit tests listed for web-weaver (availability gate, consent panel), 19 Nov 2026 | Planned (written, awaiting owner run) |
| Helper setup hangs or fails: runtime chunk, Remote Config, App Check (E-KILL-SWITCH) | "The helper is not available now", never "slow" | Each setup step is bounded (3.5 s), Remote Config falls back to defaults after 3 s, App Check gives one token before any cloud call | unit tests listed for web-weaver (setup bounds, App Check), 19 Nov 2026 | Planned (written, awaiting owner run) |
| Judge Board sample case cannot be read (E-VALIDATION) | The Seal section says the sample could not be read, shows the code and says to reload or go back; other sections work | `runSampleTamperOf` returns "invalid" with no input text; the board shows the code only | unit: `apps/web/src/judge/tamper-sample.test.ts` (judge-board R3.4) | Planned (written, awaiting owner run) |
| Case removal throws on Start a new case (E-STORAGE) | "Saving is limited here. Please keep this page open." | Resets the in-memory case anyway and shows the notice | unit: the E-STORAGE examples in `apps/web/src/ritual/case-store.prop.test.ts` and `apps/web/src/hero-app.reset.test.tsx` (ui-calm-polish task 1.3), Model: Auto (sub-agent) | Planned (written, awaiting owner run) |

## Core error codes (foundation task 8.2, R14.4)

Core returns these codes as `Result` errors and never throws for them. A code carries no payload value and no user text (R14.3). The message keys `errors.<code>` are reserved for the English and Telugu messages added by the `i18n-toggle` spec. Status is **Planned** until the human reports a green run of the named test.

| Code | When | Covering test (file: title) | Status |
| --- | --- | --- | --- |
| E-EVENT-INVALID | Draft has an unknown type, an unknown payload key or a bad value; a non-JSON value is canonicalised; a bad `now` | `append-event.prop.test.ts`: "foundation R8.7: %s is E-EVENT-INVALID"; `canonical-json.prop.test.ts`: "foundation R7.5: any value containing a non-JSON part is E-EVENT-INVALID"; `apply-action.prop.test.ts`: "foundation R10.9: an unknown type or an extra payload key is E-EVENT-INVALID and the log is unchanged" | Planned |
| E-EVENT-CONFLICT | An `id` is reused with a different type or payload | `append-event.prop.test.ts`: "foundation R8.6: an existing id with different content is E-EVENT-CONFLICT"; `apply-action.order.test.ts`: "foundation R10.2: a valid log and a draft with the same id but other content gives E-EVENT-CONFLICT" | Planned |
| E-CHAIN-BROKEN | A log was edited, reordered, truncated in the middle or imported with a bad hash | `verify-chain.prop.test.ts`: "foundation R8.8: a re-hashed edit still breaks the link to the next event"; `parse-log.prop.test.ts`: "foundation R8.10: a tampered import is E-CHAIN-BROKEN; a malformed one is E-EVENT-INVALID"; `reduce-case.prop.test.ts`: "foundation R9.4: a tampered log is E-CHAIN-BROKEN, checked before the order is" | Planned |
| E-TRANSITION-DENIED | An action is illegal in the phase, a step is not ready, a deadline moves back, or the case is closed | `apply-action.prop.test.ts`: "foundation R10.9: an illegal draft is E-TRANSITION-DENIED and the log is unchanged"; `case-machine.prop.test.ts`: "foundation R10.7: CLOSED denies every action and leaves the log unchanged"; `reduce-case.prop.test.ts`: "foundation R9.4: a valid chain with an illegal order is E-TRANSITION-DENIED" | Planned |
| E-CONFIG-INVALID | A machine config breaks a rule (duplicate ids, missing prerequisite, cycle, no critical step, bad helpline) | `machine-config.prop.test.ts`: "foundation R10.11: a prerequisite cycle is refused" and the other R10.11 tests in that file | Planned |
| E-CONFIG-INVALID (deadline input) | A deadline rule, offset, holiday date or anchor time is invalid (country-packs R9.2); an unknown anchor is NOT an error and returns "unknown" (R9.1) | `compute-deadline.prop.test.ts`, `deadline-rule.prop.test.ts`: titles `country-packs R9.1`, `R9.2` | Planned (written, awaiting owner run) |
| GATE-PACK (developer only) | A pack file breaks a validation rule (country-packs R1 to R12); the issue holds a rule id and a path, never a pack value (R9.3) | `validate-pack.prop.test.ts`, `validate-source.prop.test.ts`, `validate-meta.prop.test.ts`, `validate-steps.prop.test.ts`, `validate-messages.prop.test.ts`: titles `country-packs R1.1`, `R5.1`, `R9.3`, `R10.x` | Planned (written, awaiting owner run) |
| E-SPEECH-UNSUPPORTED (UI state, no log line) | The browser has no `speechSynthesis` | `speech-controller.test.ts`, `read-aloud-button.test.tsx`: titles `inclusive-ui R2.7` | Planned (written, awaiting owner run) |
| E-SPEECH-NO-VOICE (UI state, no log line) | No local voice for the current language | `pick-voice.prop.test.ts`, `speech-controller.test.ts`: titles `inclusive-ui R2.5`, `R2.6` | Planned (written, awaiting owner run) |
| E-SHARE-FAILED (UI state, no log line) | Share sheet and copy both fail; the message stays on screen as text | `share-adapter.test.ts`: titles `inclusive-ui R4.5` | Planned (written, awaiting owner run) |
| E-COPY-FAILED (UI state, no log line) | The clipboard is missing or refuses the write; the value stays on screen as text | `copy-port.test.ts`, `copy-port.prop.test.ts`, `packet-screen.test.tsx`: titles `hero-path R4.3`; e2e `hero-path.spec.ts`: "hero-path R4.3: when copying fails ..." | Planned (written, awaiting owner run) |
