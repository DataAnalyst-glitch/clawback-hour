# Design Document

## Overview

Four small, separate changes under D144. Nothing touches `packages/core`, the 6 steps, pack data or the pack validator. Colours come only from existing tokens and classes (`notice-box`, `button button-secondary`). No new dependency.

## A. Warm-up (B, requirements R1)

### Where the code goes

Owner decision, 26 Nov 2026: the warm-up uses only the browser on-device API. It imports no Firebase code, makes no network request, and does not read Remote Config or start App Check. The kill switch and App Check stay checked at the first tap, in `firebase-port.ts`, as today.

- New `apps/web/src/ai/warm-device.ts` (inside the AI adapter folder, because it calls an on-device model; no Firebase import): `createDeviceWarmer(host = globalThis): DeviceWarmer`, with `warm(): Promise<WarmResult>` and `release(): void`. `WarmResult = { ok: true } | { ok: false, code: 'E-AI-NO-DEVICE' | 'E-AI-INVALID' }`.
  - `warm()` feature-detects `LanguageModel` on `host`, calls `availability(WARM_LANGUAGES)`, and only when the answer is `available` calls `create({ ...WARM_LANGUAGES })`. `WARM_LANGUAGES` has the same values as `DEVICE_LANGUAGES` (English in and out); a test checks they are equal, because `DEVICE_LANGUAGES` lives in the Firebase file that this module must not import.
  - Memoised: two `warm()` calls give one `create` call.
  - `release()` destroys the held session once. If `create` is still pending, a flag makes it destroy the session as soon as it resolves.
  - Any missing API, not-available answer, or thrown error resolves with a code (`E-AI-NO-DEVICE` for missing or not available, `E-AI-INVALID` for an error). `warm()` never rejects. No UI, no user text.
- `apps/web/src/ritual/ai-ports.ts`: new `warmHelper(search, load = loadWarmer): { release(): void }`. With a `?drill=` value it does nothing. Otherwise it loads `../ai/warm-device` with `import()` (a lazy chunk, so the entry chunk is unchanged) and calls `warm()`. The returned `release` marks "released" and calls the warmer's `release()`, so a late chunk load does nothing.
- `apps/web/src/ritual/details-body.tsx`: one `useEffect(() => { const w = warmHelper(search); return () => { w.release(); }; }, [])`, where `search` is `window.location.search` or `''` with no window. Nothing is awaited, nothing is rendered from it. No `pagehide` listener: the browser frees the session when the page closes, and leaving the step runs the cleanup.
- `firebase-runtime.ts`, `firebase-port.ts` and `model-port.ts` are not changed.

### Reuse and a stated limit

The Firebase SDK (`@firebase/ai` 3.1.0, `getGenerativeModel` with `onDeviceParams`) creates its own `LanguageModel` session for each request, with the system instruction and response constraint. The page cannot hand it a session. So the Warm_Session cannot be the very object used for extraction. What is reused is the loaded model: Chrome keeps it in memory while a session exists, and the measured cost of the SDK's own `create()` then drops from 12.6 s (cold) to 87 ms (warm, F-071). Task 1 first reads the SDK's adapter in `node_modules/@firebase/ai` to confirm this. If the SDK can accept a session, the work stops and the owner is asked. If it cannot, the behaviour above stays. The owner decides after one live measurement (Chrome, cold start, first tap time with and without Warm_Up). Nothing here is claimed as faster until that measurement is made.

### Risks

- With the kill switch checked only at the first tap, a device whose kill switch is on still warms its local model. This costs memory only and sends nothing. It is the owner's choice (D144 a).
- A held session uses memory. It is destroyed when the person leaves the step (R1.3).
- React StrictMode runs mount, cleanup, mount in dev: each mount makes its own `warmHelper`, so the first one is released (destroying its session, or destroying it on arrival) and the second warms again. At most one session is live at a time.
- Errors are caught only inside `warm()` and mapped to a code (no-spec-gaming rule 3). The code is logged only as a code.

### Reliability table

No new `E-` code. Warm failures use `E-AI-NO-DEVICE` and `E-AI-INVALID` from `docs/RELIABILITY.md`. Task 5 adds one row for "warm-up failed, silent" pointing to the covering test.

## B. Call script (C, requirements R2)

- New `apps/web/src/ritual/format-amount.ts` exports `formatRupees(value, locale): string | null` (the body of `inRupees` in `details-body.tsx`, moved without change in behaviour). `details-body.tsx` imports it, so the hint and the script cannot differ.
- `teleprompter.ts`:
  - `buildTeleprompter` input gains an optional `locale?: string`. When it is given, the amount line gets `formatRupees(amount, locale) ?? amount`; when it is not, the amount is said as entered. `TeleprompterBody` passes the screen's locale. `hero-app.tsx` takes `locale` as a prop and passes it to `RitualApp` and to the screens it renders. (Link from `RitualApp` to the step screens was not re-read in round 2.)
  - The `bank` line becomes a payment line. Source kind `payment` reads `paymentMode` and `bankOrApp` through `confirmedValue`. Both: template `ritual.teleprompter.methodBank`. Method only: `ritual.teleprompter.method`. Bank only: the existing `ritual.teleprompter.bank`, unchanged. Neither: no line. The line id stays `bank`, so ids and order do not change.
  - Method text: trimmed value, and `upi` in any case becomes `UPI`. Nothing else is rewritten.
  - `plainTeleprompterLines` is unchanged (raw confirmed values, same ids).
- `teleprompter-body.tsx` passes `locale`.
- New keys (en, te): `ritual.teleprompter.method` "I paid by {method}.", `ritual.teleprompter.methodBank` "I paid by {method} from {bank}.". Telugu is an AI draft for the owner to review.

## C. Packet description (C, requirements R3)

- New `apps/web/src/case/incident-description.ts`: `incidentDescription({ catalog, locale, details }): string | null`.
  1. Drop every confirmed value that `isSensitiveValue` flags (a copy of `details`, never mutated).
  2. Call `buildTeleprompter` on that copy with no `ackRef`. Take the lines except ids `intro` and `ack`.
  3. If none remain, return `null`. Otherwise return `packet.description.intro` ("I was targeted by an online scam.") followed by the lines, joined by one space.
  4. On `E-CONFIG-INVALID`, return `null` (the entry stays "To fill"; the person can still type it).
- `packet-rows.ts`: `packetRows(pack, details, ackRef, options?: { description?: string | null })`. When a pack field has `caseField === 'description'` and `options.description` is a non-empty string, that is the value. The sensitive check still runs on the final value. With three arguments the result is as today.
- `after-gate-screens.tsx` calls `incidentDescription` and passes it.
- New key: `packet.description.intro` (en, te).
- The raw pasted text is never an input: `Details` holds only confirmed field values, and the pasted text is cleared in `DetailsBody` after reading (safety rule 1).

## D. Update banner (D, requirements R4)

- `vite.config.ts` already has `registerType: 'prompt'`, `skipWaiting: false`, `clientsClaim: false`. Task 4 adds a test that reads these three values, so they cannot drift.
- `register-worker.ts`: `registerWorker(container, policy, onUpdate?)`. After `register` resolves with a registration-like object, call the new `watchForUpdate`. The existing return codes and tests are unchanged.
- New `apps/web/src/update-ready.ts`:
  - `watchForUpdate(registration, container, notify)`: if `registration.waiting` and `container.controller` are set, call `notify(waiting)` once; on `updatefound`, when the installing worker reaches `installed` and `container.controller` is set, call `notify(registration.waiting)`.
  - `createUpdateStore()` returns the store for `useSyncExternalStore`: `subscribe`, `getSnapshot`, `markReady(waiting)` (remembers the worker and tells the banner) and `apply(host, reload)`. `updateStore` is the one instance the app uses.
  - `apply(host, reload)`: the first call posts `{ type: 'SKIP_WAITING' }` to the waiting worker and registers one `controllerchange` listener on `host` that calls `reload()` once. Later calls do nothing and return false.
  - Reload path (owner ruling (b), 26 Nov 2026). `vite.config.ts` keeps `skipWaiting: false` and `clientsClaim: false`. These are build options: they stop the worker from skipping waiting by itself. The Reload tap posts `SKIP_WAITING`, and the worker then calls `skipWaiting()`, which makes the new worker control the open pages and fires `controllerchange`. The reload runs on that event. `clientsClaim` only matters for pages that have no controller yet, and the banner never shows for those (R4.4). This path is built as described here. The owner confirms it live on a deploy preview. Status: live reload check pending.
- `main.tsx` passes `markReady` to `registerWorker`.
- `apps/web/src/update-banner.tsx`: reads the store; renders nothing when no update is waiting. Otherwise a `section.notice-box` with `role="status"`, the text and a `button button-secondary` "Reload". It is rendered in `app.tsx` just above the footer, so the helpline bar is untouched.
- New keys: `app.update.message` "A new version is ready", `app.update.reload` "Reload", plus Telugu drafts.
- The case autosaves after every step, so a reload loses nothing. The banner is calm text, no countdown, no all-caps.
- Check at task time: `dist/sw.js` must contain a `message` handler for `SKIP_WAITING` (the plugin adds it for `prompt`). If it does not, the owner's build check fails the task and the design is revisited.

## E. README (requirements R5)

One line edited in "Known limits": the existing "Case data saved by an older app version is not migrated." gains " The app then shows "We could not open your saved case"." The exact message text is checked against `en.json` in task 6.

## Correctness properties

1. `smoke-fixes R1.3`: any sequence of `warm` and `release` calls gives at most one create call and one destroy per create call, and never a live session after the last release.
2. `smoke-fixes R1.5`: any failure in any warm step resolves with an existing code and never rejects.
3. `smoke-fixes R2.2`: for any confirmed amount string, the amount line equals the formatted rupee text for plain numbers and the unchanged string otherwise (edge values: empty string, `__proto__`, unicode, very long strings, NaN-like text).
4. `smoke-fixes R3.2`: for any details object, every value in the description is a confirmed, non-sensitive value (compared with a reference built from the input, not by searching for short strings); proposed and edited values never appear.
5. `smoke-fixes R4.3`: any number of `store.apply` calls gives one `SKIP_WAITING` message and at most one reload.

## Tests (names start with `smoke-fixes R<x.y>:`)

| File | Covers |
| --- | --- |
| `apps/web/src/ai/warm.test.ts` (new) | R1.1, R1.3, R1.5, R1.6 with a fake `LanguageModel` host; no real browser API |
| `apps/web/src/ai/warm.prop.test.ts` (new) | properties 1 and 2 |
| `apps/web/src/ritual/details-warm.test.tsx` (new) | R1.2, R1.4: mount starts warm, unmount releases, pending warm leaves the screen and the button as they are |
| `apps/web/src/ritual/format-amount.test.ts` (new) | R2.1, R2.2 |
| `apps/web/src/ritual/teleprompter.test.ts` (extend) | R2.1 to R2.6 |
| `apps/web/src/ritual/teleprompter.prop.test.ts` (new) | property 3 |
| `apps/web/src/case/incident-description.test.ts` (new) | R3.1 to R3.4 |
| `apps/web/src/case/incident-description.prop.test.ts` (new) | property 4 |
| `apps/web/src/case/packet-rows.test.ts` (extend) | R3.5 |
| `apps/web/src/update-ready.test.ts` and `update-ready.prop.test.ts` (new) | R4.2 to R4.4, property 5 |
| `apps/web/src/update-banner.test.tsx` (new) | R4.2, R4.5, R4.6 |
| `apps/web/src/pwa-config.test.ts` (new) | R4.1: reads `vite.config.ts` text |
| `apps/web/src/readme-known-limits.test.ts` (new) | R5.1, R5.2 |
| `e2e/smoke-fixes.spec.ts` (new) | R6.2: type values, assert script lines and the packet description, axe |

Existing locale parity and catalog tests cover the new keys. Fixtures use "Test Bank", never a real bank name.
