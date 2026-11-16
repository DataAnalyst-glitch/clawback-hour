# Design Document: Hero Path

Status (16 Nov 2026): written for owner approval, not reviewed, nothing run. Read with `requirements.md`.

## Overview

Five parts on one first screen and one case card. Pure rules live in plain TypeScript files with tests. React files are
thin. Nothing here calls the network or AI. The ritual session (`apps/web/src/ritual/session.ts`) is not changed.

```
App (app.tsx)
 ├─ language state (existing)            ┐ separate state: switching one
 ├─ country state  (new, default IN)     ┘ never resets the ritual session
 └─ route state    (new): gate | check | packet | seal
      view.opened (restored session) always wins: the ritual shows, the Gate does not.
```

Screen choice (pure function `chooseScreen`, tested):

| Inputs | Screen |
| --- | --- |
| country is a preview country | Preview |
| session opened and not bound | Ritual (existing `RitualApp`) |
| session opened and bound, route = ritual | Ritual finale, then a "Case card" button |
| route = card / packet / seal | that screen (only when bound) |
| not opened, route = gate | Gate (question and picker) |
| not opened, route = check | Check |
| not opened, route = ritual-start | existing `StartScreen` |

`RitualApp` today owns `useSession`. The app needs the session `view` to choose a screen, so task 4.1 lifts the
`useSession` call into a small `HeroApp` wrapper and passes `view`, `send` and `session` down. `RitualApp` keeps its
markup. This is a move of one call, with no behaviour change; the existing ritual tests stay as they are.

## Files

Pure modules (no React, no I/O, tested beside the source). New folders under `apps/web/src/`:

| File | Purpose | Requirement |
| --- | --- | --- |
| `gate/pause-check.ts` | `PAUSE_RULES` (PG-1 to PG-5), `pauseVerdict(ticked)` | R1.3, R1.4 |
| `country/country-list.ts` | `countryOptions()` from `getPack` and `listCountries`: code, `full` flag | R2.1, R2.2 |
| `country/preview-facts.ts` | `previewFacts(pack)`: verified contacts and deadlines only | R2.4 to R2.6 |
| `app-screen.ts` | `chooseScreen(input)` table above | R1.7, R2.3, R2.4 |
| `case/case-card.ts` | `cardView(pack, session view, locale)`: next step, deadline rows | R3.2 to R3.6 |
| `case/deadline-rows.ts` | `deadlineRows(pack, incidentDate, locale)` using `activeDeadlines` and `computeDeadline` | R3.3 |
| `case/packet-rows.ts` | `packetRows(pack, details, ackRef)`: value or `null` ("to fill") | R4.1, R4.2, R4.4 |
| `case/copy-port.ts` | `copyText(text, clipboard)` returning ok or `E-COPY-FAILED` | R4.3 |
| `case/seal-view.ts` | `sealView(log)`: head, count, `verifyChain` result code | R5.1, R5.2 |
| `case/tamper-copy.ts` | `tamperCopy(log)`: disposable copy that fails `verifyChain` | R5.3 |

React files (thin; strings only through `t()`):

| File | Purpose |
| --- | --- |
| `gate/pause-gate.tsx`, `gate/pause-check-screen.tsx` | Gate question, Check ticks and result (the screen file has `-screen` in its name because `pause-check.ts` and `pause-check.tsx` would resolve to the same import) |
| `country/preview-text.ts`, `app-screen.ts` | `previewText` (pack text with the English fallback and the "English only" flag), `chooseScreen` |
| `country/country-picker.tsx`, `country/country-preview.tsx` | Picker and Preview |
| `case/case-card.tsx`, `case/packet-screen.tsx`, `case/seal-screen.tsx` | Card, packet, seal |
| `hero-app.tsx` | State, `chooseScreen`, calls `useSession` once |

Shared components in `packages/ui-kit/src/` (T-167), named exports only, no default exports:
`button.tsx` (variants `primary`, `secondary`), `card.tsx`, `notice.tsx` (role `status`), `field.tsx` (label, hint,
error text wired with `aria-describedby`). They emit the class names the app already uses (`button button-primary`,
`notice-box`), so swapping a screen is mechanical. `packages/ui-kit/src/index.ts` exports them. Tests use
`renderToStaticMarkup` from `react-dom/server`, so no new test dependency (owner question O-7 of the ritual spec is
not needed). `react` is a pinned `peerDependency` (open question 3).

Mechanical swaps in this run, and only these: the three notice boxes in `ritual-app.tsx` and the button in
`start-screen.tsx`. Other ritual screens are left alone and listed in TODO.

## Data flow

1. Gate reads `countryOptions()` once. Choosing a country sets country state.
2. Yes sets route `ritual-start`. The existing `StartScreen` sends `open` to the session, as today.
3. No sets route `check`. Ticks are React state only. `pauseVerdict(ticked)` decides the result. Nothing is stored.
4. Preview calls `previewFacts(pack)` for the chosen pack and renders the result. The pack is loaded with `getPack`.
5. Case card reads the bound session view. The incident date is the confirmed fact `incident_date` (or `details`
   value when confirmed). If it is missing, every date row is "Not known yet."
6. Packet reads `portalValues(details, ackRef)` through `packetRows`. Copy buttons call `copyText` with
   `navigator.clipboard` passed in.
7. Seal reads `session.log`. "Check the seal" calls `verifyChain(log)`. The demo calls `tamperCopy(log)` and
   `verifyChain(copy)`; the original log is never passed to anything that can change it.

## Pure rules

**Pause check.** `PAUSE_RULES = ['PG-1','PG-2','PG-3','PG-4','PG-5']`, each with a message key
`gate.rule.PG-n`. `pauseVerdict(ticked: readonly string[])` returns `{ kind: 'stop', ids }` or `{ kind: 'no-pattern' }`.
IDs not in `PAUSE_RULES` (including `__proto__`) are ignored. `ids` follows rule order, without repeats.

**Preview facts.** An item is verified when `source.url` is a non-empty string and `source.status === undefined`.
`previewFacts(pack)` returns `{ contacts, deadlines }`, each item with `id`, name or message key, `sourceUrl`,
`asOf` and (deadlines) `effectiveFrom`. It reads `pack.contacts` and `pack.deadlines` only. It reads no `secondary`.
With the bundled packs the result is: GB contacts `report-fraud` and `report-fraud-phone`, GB deadline
`app-reimbursement-claim` (fact F15, "payments on or after 7 Oct 2024"); US contact `ic3`, no deadline. The text of
each item comes from the pack `messages` (neutral wording under D106). Locale falls back to `en`.

**Deadline rows.** `activeDeadlines(pack, incidentDate)` selects the rows. For each: anchor `incident` and a confirmed
incident date give `computeDeadline(rule, anchorAt, { utcOffsetMinutes, holidays })` where `anchorAt` is local
midnight of the incident date written as epoch milliseconds, built from `parseIsoDate` and `dayNumber`. Anchors
`bank-notice` and `claim` have no confirmed date, so the row is `unknown`. The outcome `asap` shows the pack message,
`due` shows the date formatted with `Intl.DateTimeFormat(locale-region, { timeZone: 'UTC' })` over the `dueDate`, and
`unknown` shows "Not known yet." A core error shows the E-CONFIG-INVALID message. The card never reads a clock.

**Tamper copy.** `tamperCopy(log)` returns `structuredClone(log)` with the first event's `at` field increased by 1
(shape stays valid, the hash no longer matches, so `verifyChain` returns E-CHAIN-BROKEN at index 0). An empty log is
returned as an equal clone and the demo button is off.

## Error codes

| Code | When | User sees | System does |
| --- | --- | --- | --- |
| E-CONFIG-INVALID (existing) | Pack cannot be loaded or a deadline rule is invalid | "Something went wrong with this country's data. Go back and pick India, or call 1930." | Show the Gate for India; log code only |
| E-COPY-FAILED (new) | Clipboard write rejected or missing | "Copying did not work. Select the text and copy it yourself." | Keep value visible; no retry loop |
| E-CHAIN-BROKEN, E-EVENT-INVALID (core) | `verifyChain` fails on the real log | "The seal does not match. Keep what you have and start a new case if needed." | Keep the saved case; show the code |
| E-STORAGE (existing) | Storage full | existing notice | existing behaviour |

E-COPY-FAILED gets a row in `docs/RELIABILITY.md` and a test in the same task that adds it (reliability rule).

## Packs and facts shown

India (`ready`): the full flow as today. Deadlines on the card come from `in.json`: `bank-zero-liability` (RBI,
fact F5, source verified) and `report-1930` (`asap`, source marker `needs-official-url`; the card shows the pack's
neutral message and no source link for it, and says nothing more). Contacts on the card come from
`in.json` contacts with official URLs.

UK and US (`draft`): Preview only, Verified items only, as listed above. Facts used: F15 (GB deadline). The US has no
verified deadline. `docs/facts.json` statuses were read: F15 and F16 are `verified-official`; F16 is not shown
because the US pack carries no sourced item for it. No item with a `needs-official-url` marker is shown anywhere in
the Preview.

## English copy (drafts, checked with `lint_copy`)

Keys use the pattern `<screen>.<element>.<purpose>` and are added to `en.json` and `te.json` together. Telugu is an AI
draft (T-162).

| Key | English |
| --- | --- |
| `gate.question.title` | Have you already sent money, an OTP or a code? |
| `gate.answer.yes` | Yes, I have |
| `gate.answer.no` | No, not yet |
| `gate.check.title` | Check before you pay. |
| `gate.check.intro` | Tick anything that is true. Nothing is saved. |
| `gate.rule.PG-1` | You are being rushed, or told something will be cut off. |
| `gate.rule.PG-2` | You were asked to install an app or an APK file (an app sent to you directly). |
| `gate.rule.PG-3` | You were asked to share a secret code or OTP. |
| `gate.rule.PG-4` | You were asked to pay in an unusual way. |
| `gate.rule.PG-5` | The link or phone number is not an official one. |
| `gate.check.cta` | Check |
| `gate.check.back` | Back |
| `gate.stop.title` | Stop. Call the official number yourself. |
| `gate.stop.body` | Do not pay, share a code or install anything. Look up the official number yourself. Do not use the one you were given. |
| `gate.stop.callback` | Did someone you know ask for money from a new number? Hang up and call them on the number you already have. (The word "urgent" was removed on 16 Nov 2026: `hero-hygiene.test.ts` bans pressure words in `gate.*`.) |
| `gate.none.title` | No known scam pattern found. |
| `gate.none.body` | That does not mean it is genuine. If something still feels wrong, check with your bank or an official source. |
| `picker.label` | Country |
| `picker.country.IN` / `GB` / `US` | India / United Kingdom / United States |
| `picker.full.label` | Full guidance |
| `picker.preview.label` | Official sources, data-only preview |
| `preview.body` | This preview shows facts that have an official source. It does not guide you step by step. |
| `preview.contacts.title` | Official contacts |
| `preview.deadlines.title` | Time limits |
| `preview.source.link` | Source |
| `preview.asOf` | Checked {date} |
| `preview.effective` | Applies to payments on or after {date}. |
| `preview.empty` | No verified facts yet for this country. |
| `preview.back` | Back to India |
| `card.title` | Your case card |
| `card.next.title` | Your next step |
| `card.next.none` | No more steps are needed right now. |
| `card.dates.title` | Dates to know |
| `card.date.unknown` | Not known yet. |
| `card.date.due` | Around {date} |
| `card.date.check` | Check with your bank or the official page. |
| `card.open.cta` | Case card |
| `packet.title` | Complaint packet |
| `packet.hint` | Copy each value into the official form yourself. We never send anything for you. |
| `packet.toFill` | To fill |
| `packet.copy` | Copy {field} |
| `packet.copied` | Copied |
| `packet.error.E-COPY-FAILED` | Copying did not work. Select the text and copy it yourself. |
| `seal.title` | Case seal |
| `seal.body` | This code changes if anyone edits the case. |
| `seal.head.label` | Seal code |
| `seal.check.cta` | Check the seal |
| `seal.check.ok` | The seal matches. The case has not been changed. |
| `seal.check.fail` | The seal does not match. Keep what you have and start a new case if needed. |
| `seal.tamper.cta` | Try to change the case (demo) |
| `seal.tamper.result` | We changed a copy. The seal check on the copy fails, as it should. Your real case is untouched. |
| `seal.tamper.empty` | There is nothing to change yet. |

The required notices stay where they are: "We never ask for your OTP, PIN or password." (ritual start and, through
`ritual.notice.otp`, the Gate) and the footer notice in `app.tsx`.

## Testing plan

- Unit and property tests beside each pure file; titles start `hero-path R<x.y>:`. Property tests include the D105
  edge values (negative zero, NaN, infinities, empty string, `__proto__` and `constructor` keys, very long strings,
  emoji, deep arrays) and a fixed examples list; no `numRuns` change. Any 100,000+ character test gets 60_000.
- Comparison and clone helpers use `structuredClone`, never a JSON round trip.
- A new `apps/web/src/hero-hygiene.test.ts` runs the same static scan as `screens-hygiene.test.ts` over the new
  folders (no inline style, no `<form>`, no `fetch`, no console, no timer, no countdown or candle) and a scan that
  no English gate or seal string contains the word "safe" or a spooky word. The existing scan is not edited.
- Catalog parity: every new key exists in `en.json` and `te.json`.
- `e2e/hero-path.spec.ts` at 360 px with axe: first screen shows the Gate and picker; Yes leads to the ritual start;
  No and one tick shows "Stop."; No and no tick shows the "does not mean it is genuine" text; UK shows the label, a
  Report Fraud link and no "Call 1930" and no "I lost money"; US shows only the IC3 link; back to India keeps the
  session; reload with an opened case skips the Gate. Later: card, packet copy and seal check (tasks 6 to 8).
- Failure Drill: offline load shows the Gate and the helpline (reliability 1).
- The model-based ritual tests are not touched.

## Hygiene and safety checks done by reading

- Core purity: no change to `packages/core`. All new logic is in `apps/web`.
- GATE-NAME kebab-case files; GATE-TITLE titles start `hero-path R<x.y>:`.
- Victim screens: no countdown, no candle, no spooky words; UK and US never show an unverified fact.
- legal-safety: no submit, no official branding, no recovery promise; "We never call you or ask for money" stays on
  the existing recovery-shield text (not in this spec).
