# Privacy notice (plain language)

Status (22 Nov 2026): each point says what exists. **Verified (CI)** means the named test exists and runs in the CI gate (CI run 46165256364 on PR #74 passed 3307 tests and 174 e2e tests, owner report, 28 Nov 2026). **Planned** means it is not built.

- **No account, no server copy.** Your case is saved only on your device. The app has no server code that stores a case. Evidence: `apps/web/src/ritual/case-store.ts`, `apps/web/src/ritual/case-store.prop.test.ts`. Status: Verified (CI).
- **We never ask for** your OTP, PIN, CVV, password or full card number. If you paste one, the app hides it before anything else reads it, and it hides it before the text is cut to length. Evidence: `packages/core/src/mask-sensitive.prop.test.ts`, `apps/web/src/ai/mask-before-cut.test.ts`. Status: Verified (CI).
- **AI is optional.** The steps work with no AI. The helper on your device runs first. Text goes to the cloud helper only after you tap "Use cloud help for this message", and only the masked text is sent. We do not store it. The cloud provider (Google, through Firebase AI Logic) may handle the masked text under its own terms, and we have not verified its retention settings. The app also contacts Google for App Check (reCAPTCHA) when the cloud helper is used. Evidence: `apps/web/src/ai/consent.ts`, `apps/web/src/ritual/details-body.consent.test.tsx`, `apps/web/src/ai/firebase-port-gate.test.ts`. Status: Verified (CI) for the logic. Live checks by the owner (owner reports): the cloud helper answered through Firebase AI Logic with App Check in 3.1 s on 26 Nov 2026, and on-device AI filled the fields in 17.1 s on 28 Nov 2026. A check of what the provider keeps is not done.
- **You stay in control.** "Start a new case" clears the case from this device. Evidence: `apps/web/src/ritual/new-case-control.test.tsx`, `apps/web/src/hero-app.reset.test.tsx`. Status: Verified (CI). Exporting a sealed copy and importing it on another phone is **Planned**.
- **Retention.** We keep no case on any server we run. If you allow the cloud helper, the provider's own retention of the masked text is not verified (see the AI point above). On your device the case stays until you clear it. A 90-day reminder is **Planned**.
- **Sharing** is always your action. The family message holds the helpline and the portal name, with no identifier. The app never submits anything to police, banks or any authority for you. Evidence: `apps/web/src/help/family-message.prop.test.ts`, `apps/web/src/ritual/no-submit.test.ts`. Status: Verified (CI).

## Data inventory

This table lists what the app keeps and where. It is based on the code and docs in this repository (read 28 Nov 2026). A browser check of what each store holds has not been done. In real Chrome on 28 Nov 2026 the Trusted Types CSP blocked an injected Netlify script (owner report).

| Data | Where it lives | What it holds | Leaves your device? | Evidence |
| --- | --- | --- | --- | --- |
| Case log | Your browser storage, key `clawback.case.v1` | A list of events, each with a number, a time, a hash and the hash before it. Six event types: case opened (country and pack version), step completed (step id), fact confirmed, deadline set (deadline id and due time), tracking started, case closed (resolved or closed by you). A confirmed fact is one of five: acknowledgement reference, UTR (bank transfer reference), amount range, incident date, bank reference. No beneficiary, name, phone, UPI ID, account number or raw pasted message. Source: `packages/core/src/case-event.ts`. | No. No server stores a case. | `apps/web/src/ritual/case-store.ts`, `apps/web/src/ritual/browser-storage.ts` |
| Preferences | Your browser storage, key `clawback.prefs.v1` | Language and text size. | No. | `apps/web/src/preferences/use-preferences.ts`, `apps/web/src/preferences/preferences.ts` |
| Pasted text | Memory only, while you use the screen | The message you paste. The app hides OTP, PIN, CVV, passwords and card numbers first. It is not saved. | Only the masked text, and only after you tap "Use cloud help for this message". | `packages/core/src/mask-sensitive.prop.test.ts`, `apps/web/src/ai/consent.ts` |
| Cloud helper request | Google, through Firebase AI Logic | The masked text you agreed to send. | Yes, only with your tap. We do not store it. The provider's own retention is not verified. | `apps/web/src/ai/firebase-port-gate.test.ts` |
| App Check and settings | Google (reCAPTCHA, Remote Config) | Standard service signals when the cloud helper is used, and the on/off switch for AI. | Yes, when the cloud helper is used. | `docs/RUNBOOK.md` |
| App Check debug token | The owner's own browser only, key `clawback.appcheck.debugToken` | A development token the owner sets by hand. The app reads it and never writes it. | No. | `apps/web/src/ai/appcheck-debug.ts` |
| Our server | None | The app has no server code that stores case data. | Not applicable. | `apps/web/src/ritual/case-store.prop.test.ts` |

"Start a new case" removes the case log from your device. If your browser blocks storage, the save fails and the case stays in memory for that visit (code path E-STORAGE in `apps/web/src/ritual/case-store.ts`).

To report a privacy problem, follow [`SECURITY.md`](../SECURITY.md). Clawback Hour is not a law firm or a bank. This is not legal advice.
