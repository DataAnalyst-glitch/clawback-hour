# Requirements Document

## Introduction

Smoke fixes is a small scope-lock exception recorded in D144 (owner decision, 26 Nov 2026, under D102 and D140). A smoke walk on 26 Nov 2026 (deploy-preview-65 and live) found three code issues and one documentation gap:

- B: the first on-device extraction on a cold model took over 20 s once ("The helper is slow"). A second try took 14.7 s, live 17.7 s. Measured: `LanguageModel.create()` took 87 ms warm and 12.6 s cold (F-071).
- C: the 1930 call script says "I sent 25000" and "I paid through Test Bank" (no rupee sign, and no UPI even when "How you paid" is UPI). The complaint packet shows "Incident description: To fill".
- D: a returning visitor keeps the old version until all tabs close, because the new service worker stays "waiting". The owner chose an update banner, not an automatic reload.
- E: a case saved by an older version shows "We could not open your saved case". This needs one line in the README (no code).

It adds no fact, no pack data, no new dependency and no change to the 6 ritual steps. Requirement IDs are written `smoke-fixes R<x.y>`. Tone, victim-safety, i18n, design, AI-boundary and testing rules are in `.kiro/steering/` and are not repeated here.

Files in scope (read before editing): `apps/web/src/ritual/details-body.tsx`, `ritual/extraction-port.ts`, `ritual/ai-ports.ts`, `ritual/teleprompter.ts`, `ritual/teleprompter-body.tsx`, `case/packet-rows.ts`, `after-gate-screens.tsx`, `ai/firebase-port.ts`, `ai/firebase-runtime.ts`, `ai/model-port.ts`, `register-worker.ts`, `main.tsx`, `app.tsx`, `apps/web/locales/en.json` and `te.json`, `README.md`.

## Glossary

- **Evidence_Step**: the ritual step whose screen is `DetailsBody` (the free-text box and the seven fields). It is step content, so the 6 steps do not change.
- **Warm_Session**: one on-device `LanguageModel` session created in the background with the same languages the helper uses (`DEVICE_LANGUAGES`). It keeps the model loaded in the browser.
- **Warm_Up**: creating the Warm_Session when the Evidence_Step opens.
- **Kill_Switch**: the Remote Config flag read by `rt.settings()` in `firebase-port.ts`.
- **Call_Script**: the lines built by `buildTeleprompter` and shown by `TeleprompterBody`.
- **Packet**: the complaint packet built by `packetRows` and shown by `PacketScreen`.
- **Confirmed_Field**: a detail whose status is `confirmed` (`confirmedValue`).
- **Update_Banner**: a small notice that a new app version is waiting, with a "Reload" button.
- **Waiting_Worker**: a new service worker that is installed and waiting to take control.
- **App**: the Clawback Hour web app in `apps/web`.

## Requirements

### Requirement 1: Warm the on-device model in the background (B)

**User Story:** As a person pasting a message, I want the on-device helper to be ready when I tap, so that it answers in seconds and not after a long wait.

#### Acceptance Criteria

1. WHEN the Evidence_Step opens and the browser reports the on-device model as `available` (`LanguageModel.availability()`), THE App SHALL start Warm_Up in the background and SHALL create one Warm_Session with `LanguageModel.create()`. The Kill_Switch and App Check are not read at this point; they stay checked at the first tap, as today (D144, owner decision 26 Nov 2026).
2. WHILE Warm_Up is still pending, THE Evidence_Step SHALL render all seven fields and the text box, SHALL accept typing, and SHALL enable the helper button as soon as the text box is not empty, with no change in any of these compared with Warm_Up not running.
3. THE App SHALL create at most one Warm_Session per visit to the Evidence_Step (two starts give one create call), and SHALL destroy it exactly once when the person leaves the Evidence_Step, including when the create call finishes after the person has left.
4. WHEN the person taps the helper button, THE extraction SHALL run through the existing port with the existing limits (`ON_DEVICE_EXTRACTION_TIMEOUT_MS` before consent, `EXTRACTION_TIMEOUT_MS` after), and the request and outcome SHALL be identical whether or not a Warm_Session is held.
5. IF Warm_Up fails or is refused (model not `available`, API missing, `?drill=` active, or any error), THEN THE App SHALL fall back silently with an existing `E-` code (`E-AI-NO-DEVICE` when the model is not ready or the API is missing, `E-AI-INVALID` for any other error), show nothing on screen, log only the code, and leave the extraction path unchanged.
6. THE Warm_Up SHALL make no third-party or AI network request before the first tap on the helper button. A same-origin app chunk (the warm-up module, precached by the service worker) MAY load before that tap. THE Warm_Up SHALL use only the browser on-device API: no Remote Config read, no App Check start, no Firebase import, no user text, no model download. It SHALL add no code to the entry chunk (the AI code stays behind `import()`, `tech.md`). (Owner ruling (a), 26 Nov 2026.)

### Requirement 2: Call script uses the rupee amount and the payment method (C, script)

**User Story:** As a person reading the script to the helpline, I want the amount and how I paid said clearly, so that I can read it aloud without fixing it.

#### Acceptance Criteria

1. WHEN the confirmed amount is a plain number, THE Call_Script SHALL show it with the rupee sign and Indian grouping (for example "I sent ₹25,000."), using the same formatting as the amount hint on the Evidence_Step.
2. IF the confirmed amount is not a plain number, THEN THE Call_Script SHALL show it exactly as entered.
3. WHEN both "How you paid" and "Bank or app" are confirmed, THE Call_Script SHALL show one line "I paid by UPI from <bank>." with the method as entered (the text "upi" in any case is shown as "UPI").
4. WHEN only one of the two is confirmed, THE Call_Script SHALL show a line with just that value, and WHEN neither is, THE Call_Script SHALL show no payment line.
5. THE Call_Script SHALL use only Confirmed_Fields, SHALL keep the line ids and order, and the plain fallback lines (`plainTeleprompterLines`) SHALL return the same lines as before this change.
6. THE new strings SHALL exist in `en` and `te`, with the method and bank passed as placeholders and never translated.

### Requirement 3: Packet "Incident description" from confirmed fields (C, packet)

**User Story:** As a person filling the official form, I want a ready description from my confirmed facts, so that I only copy it.

#### Acceptance Criteria

1. WHEN at least one Confirmed_Field that feeds the script exists, THE Packet SHALL show a non-empty "Incident description" value built from the same sentences as the Call_Script, without the greeting and without the acknowledgement line, after the opening sentence of the key `packet.description.intro`.
2. THE description SHALL be built from Confirmed_Fields only, and SHALL never contain pasted text, a proposed value, an edited-but-unconfirmed value, or a sensitive value (card-like or masked).
3. IF no Confirmed_Field feeds the description, THEN THE Packet SHALL keep "To fill" for that entry.
4. THE description SHALL contain only numbers, dates and names from Confirmed_Fields (`product.md` AI rule), and SHALL be copyable like every other Packet entry.
5. THE `packetRows` call with three arguments SHALL keep its current behaviour.

### Requirement 4: Update banner, never an automatic reload (D)

**User Story:** As a returning visitor, I want to know a new version is ready and choose when to reload, so that nothing changes under me.

#### Acceptance Criteria

1. THE PWA registration SHALL stay `registerType: 'prompt'` with `skipWaiting: false` and `clientsClaim: false`.
2. WHEN a Waiting_Worker exists and the page is already controlled by an older worker, THE App SHALL show the Update_Banner with "A new version is ready" and a "Reload" button, once per waiting worker.
3. WHEN the person taps "Reload", THE App SHALL send `SKIP_WAITING` to the Waiting_Worker and reload the page once the new worker takes control, and a second tap SHALL do nothing more.
4. THE App SHALL never reload on its own, and SHALL not show the Update_Banner on the very first visit (no older worker).
5. THE Update_Banner SHALL use existing classes and token colours only, SHALL not cover the helpline, SHALL show no countdown, SHALL pass the `lint_copy` check, and SHALL pass axe-core.
6. THE strings SHALL exist in `en` and `te`. The Telugu is an AI draft that the owner reviews.

### Requirement 5: README known limit (E, no code)

**User Story:** As a reader of the README, I want to know why an old saved case may not open, so that the message is not a surprise.

#### Acceptance Criteria

1. THE README "Scope (renamed from Known limits on 28 Nov 2026)" section SHALL say, in one line, that a case saved by an older app version is not migrated and that the app then shows "We could not open your saved case".
2. THE change SHALL add exactly one line to the "Known limits" section, and that line SHALL NOT state that an older saved case is migrated, repaired or fixed.

### Requirement 6: Tests

**User Story:** As the owner, I want tests that prove each change, so that the claims in this spec are checked.

#### Acceptance Criteria

1. EACH of Requirements 1 to 4 SHALL have unit tests whose titles start with `smoke-fixes R<x.y>:`.
2. THE test suite SHALL include one Playwright test for Requirement 2 and 3 that types the values, then asserts the script lines and the packet "Incident description".
3. THE tests SHALL use fictional data and no real bank name (`legal-safety.md`), and SHALL weaken or delete no existing test.
4. THE new strings SHALL pass the existing locale parity and copy tests.
