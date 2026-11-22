---
inclusion: always
---

# Reliability and error handling (D68, D69, D70)

A scam victim in panic must never be stopped by a failure. When in doubt, degrade gracefully and keep the helpline in reach.

## Non-negotiables
1. **Offline-safe helpline:** the 1930 call button and the first golden-hour steps render from the offline cache with no network, AI or server.
2. **Never lose the case:** autosave the case to device storage after every step; restore on reload.
3. **No raw errors on screen:** every failure maps to an error code and a calm message in English and Telugu that says what to do next.
4. **AI is optional:** if the AI call fails, times out or returns invalid JSON, show the manual entry path; never block the flow on AI.
5. **Core takes time as input:** core functions receive `now`; they never read the device clock.
6. **Logs are privacy-safe:** log error codes, versions and timings only. Never log pasted text, phone, account, UPI or card identifiers.

## Error codes
| Code | When | User sees (gist) | System does |
| --- | --- | --- | --- |
| E-OFFLINE | No network | "You're offline. Your steps are saved. Call 1930 now." | Serve cached steps; queue sync |
| E-AI-TIMEOUT | AI call over time limit | "The helper is slow. Fill these fields yourself." | Manual form; no retry storm |
| E-AI-INVALID | AI output fails schema | Same as timeout | Discard output; log code only |
| E-VALIDATION | A field fails a validator | Inline hint next to the field | Keep user input; no reset |
| E-STORAGE | Storage full or private mode | "Saving is limited here. Download your case card." | Offer export; keep in memory |
| E-RATE-LIMIT | Too many AI calls | "Please wait a moment, or continue manually." | Back off; manual path |
| E-KILL-SWITCH | AI quota or limit reached, or the AI call is refused (no AI key on any server, D100(b)) | Demo/manual mode banner | Switch adapters to fixtures |
| E-AI-NO-DEVICE | (19 Nov 2026, D124) The on-device helper is not ready (model missing, downloading or unavailable) and the person has not agreed to cloud help | "The helper on this device is not ready. Please fill these fields yourself." and the consent panel that offers cloud help on the masked text | Reject before any model call; open the consent panel; never call the cloud without the person's tap |

## Patterns
- React error boundary per screen with a "Continue safely" button that returns to the last saved step.
- Network calls: timeout, at most 2 retries with exponential backoff and jitter, then fall back.
- Judge mode includes a **Failure Drill** switch (AI down / offline / slow network); each mode has an e2e test.
- Every new failure path gets a row in `docs/RELIABILITY.md` and a covering test.
- Pasted text is always rendered as plain text; never inject pasted HTML. A synthetic canary account number lives in demo data and must never appear in any output, share path or log (D72).
- **Idempotency (D79):** the same action tapped twice never creates a duplicate case, report or seal; covered by a property test.
