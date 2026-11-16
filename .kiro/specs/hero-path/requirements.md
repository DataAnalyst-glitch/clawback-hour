# Requirements Document: Hero Path

Status (16 Nov 2026): written for owner approval, not reviewed, nothing run. Phase A of the hero-path run only; no code exists yet.
Written by hand from D78, D115 and the existing specs. `/spec analyze_requirements` was not run.

## Introduction

D115 narrows Tier 1 to what the Kiroween video shows. The golden-hour ritual is built. Five parts of the hero path
have no spec as one flow: the Pause Gate (R1), the country picker (R2), the case card (R3), the Complaint Packet (R4)
and the Case Seal verify screen (R5). This spec says what each part does and points to the existing requirement it
refines, so nothing is specified twice. It follows the `tone`, `safety`, `legal-safety`, `i18n` and
`reliability-error-handling` steering files. Telugu text is an AI draft; native review is T-162.

Requirement IDs are `hero-path R<x.y>`. Test titles start with `hero-path R<x.y>:` (hygiene GATE-TITLE).

## Glossary

- **Gate**: the first screen, with one question and the country picker.
- **Check**: the five-tick red-flag check shown after "No".
- **Preview**: the data-only screen for a country whose pack is not `ready`.
- **Verified item**: a pack contact or deadline whose `source.url` is set and whose `source.status` is not set. A
  `secondary` (industry-body) source never makes an item verified.
- **Case card**: one screen with the next step, the dates and links to the packet and the seal.
- **Packet**: copy-ready values, one per pack `packetFields` entry.
- **Seal**: the SHA-256 head hash of the case log (core `headHash`), checked with core `verifyChain`.

## Requirements

### Requirement 1: Pause Gate (D78, D5)

**User Story:** As someone who is not sure whether I was scammed, I want one clear question first, so that I get to
the right place without reading a menu.

#### Acceptance Criteria

1. WHEN the app opens and no opened case is saved on the device THEN THE SYSTEM SHALL show the Gate as the first
   screen, with the question "Have you already sent money, an OTP or a code?" and the buttons "Yes, I have" and
   "No, not yet".
2. WHEN the person taps "Yes, I have" THEN THE SYSTEM SHALL show the existing ritual start screen
   (golden-hour-ritual R1.1), which carries the required OTP notice.
3. WHEN the person taps "No, not yet" THEN THE SYSTEM SHALL show the Check: five unticked boxes with fixed rule IDs
   in this order: PG-1 urgency or a cut-off threat, PG-2 asked to install an app or APK, PG-3 asked for a secret
   code or OTP, PG-4 unusual payment method, PG-5 unofficial link or phone number.
4. THE SYSTEM SHALL compute the Check verdict from the set of ticked rule IDs only: one or more ticks give "stop"
   with the ticked IDs in rule order; no tick gives "no-pattern". The same set always gives the same verdict, and
   adding a tick never turns "stop" into "no-pattern".
5. WHEN the verdict is "stop" THEN THE SYSTEM SHALL show "Stop. Call the official number yourself.", the call-back
   sentence and the "Back" button. WHEN the verdict is "no-pattern" THEN THE SYSTEM SHALL show "No known scam pattern
   found. That does not mean it is genuine."
6. THE SYSTEM SHALL NOT use the word "safe" in any Gate or Check text in English (safety.md rule 2), and SHALL NOT use
   AI, parse any message, make a network call or store anything on these screens.
7. WHEN a saved case that was opened exists on load THEN THE SYSTEM SHALL skip the Gate and resume the ritual
   (reliability non-negotiable 2).
8. THE SYSTEM SHALL show the one-tap helpline button on every Gate and Check screen for the selected full-flow
   country (reliability non-negotiable 1).
9. THE SYSTEM SHALL show a quiet "Back" action on the Check and keep the ticks while the person switches language.

### Requirement 2: Country picker (D9, D106, D115a)

**User Story:** As someone outside India, I want to see which countries are covered and how far, so that I know what
to trust.

#### Acceptance Criteria

1. THE SYSTEM SHALL show the picker on the Gate with three options: India, United Kingdom, United States. India is
   selected at first.
2. THE SYSTEM SHALL list a country as "full flow" only when its pack `meta.status` is `ready` and
   `toMachineConfig` accepts it (the same test as core `listCountries`). Every other country carries the label
   "Official sources, data-only preview".
3. WHEN a full-flow country is selected THEN THE SYSTEM SHALL show the Gate as in R1.
4. WHEN a preview country is selected THEN THE SYSTEM SHALL show the Preview: the label, a short explanation, and
   only Verified items (contacts and deadlines) with their source link and `asOf` date. It SHALL NOT show ritual
   steps, a progress count, the "I lost money" button or the India helpline.
5. THE SYSTEM SHALL decide what the Preview shows with one pure function `previewFacts(pack)` that returns Verified
   items only, in pack order, and never an item with a `needs-official-url` marker, a missing URL, or a `secondary`
   source. For the same pack it returns the same items.
6. IF a pack has no Verified item THEN THE SYSTEM SHALL show "No verified facts yet for this country." and the
   "Back to India" action.
7. WHEN the person switches the language at any time, or picks another country on the Gate and comes back with "Back
   to India" or by picking India, THEN THE SYSTEM SHALL keep the India session, its steps and its typed values
   unchanged (i18n.md rule 4). Country and language are separate state from the ritual. The picker is shown on the
   Gate and the Preview only, never on a ritual step screen (ux-stress: one next step per screen).
8. IF a pack cannot be loaded THEN THE SYSTEM SHALL show the E-CONFIG-INVALID message from `ritual.error.*`
   (English and Telugu) with a "Back to India" button, and SHALL NOT show a raw error.
9. THE SYSTEM SHALL show pack text for a country in the person's language when the pack has it. WHEN the language is
   Telugu and the pack text is English only, THE SYSTEM SHALL show that text with `lang="en"` and a small label
   "English only" (`preview.englishOnly`) beside it.
10. WHEN the Preview country has a verified phone helpline (`meta.helplineContact` is a Verified phone contact, as
    for the UK) THEN THE SYSTEM SHALL show it in the one-tap helpline bar. WHEN it has none (the US) THEN THE SYSTEM
    SHALL show the Verified contacts (the IC3 link) and the plain text "Call your bank on the number printed on
    your card" (`preview.bank.text`), and no helpline bar. THE SYSTEM SHALL show 1930 only for India.

### Requirement 3: Case card (D32, D6, D92, D99e)

**User Story:** As someone who has done the urgent steps, I want one card with what to do next and which dates matter,
so that I do not have to remember them.

#### Acceptance Criteria

1. WHEN the case is bound (golden-hour-ritual R6.2) THEN THE SYSTEM SHALL show a "Case card" button under the finale
   that opens the Case card; WHEN the case is not bound THEN THE SYSTEM SHALL NOT show that button.
2. THE SYSTEM SHALL show on the card the next step title from the pack, or "No more steps are needed right now." when
   none is left.
3. THE SYSTEM SHALL list every pack deadline that is active for the confirmed incident date (`activeDeadlines`).
   Each date is computed by core `computeDeadline` from the confirmed incident date, the pack `utcOffsetMinutes` and
   the pack holidays. A rule `asap` shows the pack message. A deadline whose anchor date is not confirmed shows "Not
   known yet." and never a number, a zero or today's date (D92b).
4. THE SYSTEM SHALL show "Check with your bank or the official page." beside every date, and the pack source link
   and `asOf` for every deadline.
5. THE SYSTEM SHALL NOT show a countdown, an "overdue" or "missed" state, or any sentence that says a deadline was met
   or missed (D99e, golden-hour-ritual owner decision D-1).
6. THE SYSTEM SHALL show dates with `Intl` for the selected language and the pack country (i18n.md rule 5).

### Requirement 4: Complaint Packet (D45, D35)

**User Story:** As someone filing the official complaint, I want every field ready to copy, so that I can fill the
form in minutes myself.

#### Acceptance Criteria

1. THE SYSTEM SHALL show one entry per pack `packetFields` item, in pack order, with the portal field name and the
   confirmed value from `portalValues`.
2. WHEN a field has no confirmed value THEN THE SYSTEM SHALL show "To fill" and no copy button, and SHALL NOT invent
   a value.
3. THE SYSTEM SHALL show one copy button per field that has a value. WHEN the copy fails THEN THE SYSTEM SHALL show
   "Copying did not work. Select the text and copy it yourself." with the code E-COPY-FAILED and keep the value
   visible.
4. THE SYSTEM SHALL use only confirmed values. A value that `isSensitiveValue` flags is never shown or copied.
5. THE SYSTEM SHALL show the pack's official portal link as a plain link the person opens, and SHALL NOT submit,
   post, log in or call any official system (legal-safety rule 1, golden-hour-ritual R7.1).
6. THE SYSTEM SHALL keep the packet on the device. It has no share button in this spec.

### Requirement 5: Case Seal verify (D25, D63, foundation R8)

**User Story:** As someone who may need to show my case later, I want to see that it has not been changed, so that I
can trust it.

#### Acceptance Criteria

1. THE SYSTEM SHALL show the seal code (`headHash(log)`, 64 hex characters, or the genesis value for an empty log)
   and the number of events.
2. WHEN the person taps "Check the seal" THEN THE SYSTEM SHALL run core `verifyChain` on the case log. On success it
   shows "The seal matches. The case has not been changed." On failure it shows `seal.check.fail` ("Keep what you
   have and start a new case if needed.") with the code E-CHAIN-BROKEN or E-EVENT-INVALID, and never the event
   contents.
3. WHEN the person taps "Try to change the case (demo)" THEN THE SYSTEM SHALL build a disposable copy with the pure
   function `tamperCopy(log)`, run `verifyChain` on the copy, and show that the check fails. The original log, its
   seal code and the saved case SHALL be unchanged afterwards. For a log with at least one event the copy always
   fails `verifyChain`. For an empty log the demo button is off.
4. WHEN the demo is tapped twice THEN THE SYSTEM SHALL give the same result and create no second copy in storage
   (idempotency, D79c). The demo writes nothing to storage.
5. THE SYSTEM SHALL NOT use the word "safe" and SHALL NOT use any word of the spooky list in golden-hour-ritual R6.2
   (demon, ghost, spirit, seance, haunted, curse, witch, grave, tomb, dead, death) on the seal screens.

### Requirement 6: Shared rules for all five parts

1. THE SYSTEM SHALL make no network call from these screens and SHALL NOT use AI here.
2. THE SYSTEM SHALL have every new string in `apps/web/locales/en.json` and `te.json` in the same change, with the
   key pattern `<screen>.<element>.<purpose>` (i18n.md rules 1 and 2).
3. THE SYSTEM SHALL pass `lint_copy` (MCP `clawback-pack-validator`) for every new English string.
4. THE SYSTEM SHALL show no horizontal scroll at 360 px width, tap targets of at least 48 px, at most one
   `button-primary` per screen, and no axe-core violation on the Gate, Check, Preview, card, packet and seal screens.
5. THE SYSTEM SHALL keep exactly one `main` and one `h1` with the text "Clawback Hour" (foundation R13.1).
6. THE SYSTEM SHALL use no inline style, no `dangerouslySetInnerHTML`, no `<form>`, no console output and no timer for
   the person on these screens (screens-hygiene rules).

## Correctness properties (for property-based tests)

- P1 (hero-path R1.4): for any subset of the five rule IDs, the verdict is "stop" iff the subset is not empty; the
  returned IDs are the subset in rule order; the result does not depend on the order or repeats of the input.
- P2 (hero-path R2.5): for any pack object (valid, or with markers, missing URLs, secondary sources, `__proto__` and
  `constructor` keys), `previewFacts` returns only items whose source has a non-empty `url`, no `status`, and which
  exist in the pack; the output order follows the pack order.
- P3 (hero-path R3.3): for any incident date and any active deadline, the shown date equals an independent
  day-count oracle written in the test; a missing incident date never gives a date.
- P4 (hero-path R4.1, R4.2): the packet has exactly `packetFields.length` entries; an entry shows a value iff
  `portalValues` has one; no entry value contains text that is not a confirmed value.
- P5 (hero-path R5.3): for any non-empty valid log, `verifyChain(tamperCopy(log))` fails and the original log is
  deep-equal to a clone taken before; for the empty log, `tamperCopy` returns an equal log.

## Reconcile table (nothing is specified twice)

| Part | Refines | What stays in the other spec | Note |
| --- | --- | --- | --- |
| R1 Pause Gate | D78, D5; golden-hour-ritual R1.1 and owner question O-6 | The ritual start screen, OTP notice and helpline bar stay in golden-hour-ritual | D115(a) answers O-6: the Gate is the first screen. The family safe-word card of D78 is not built (D115b). The 3-tap triage of `ux-stress.md` is not in the D115 hero list and is not built here. |
| R2 Country picker | D9, D106 and its 16 Nov amendment; country-packs R1.1, R10; golden-hour-ritual design C11 (first ready country) | Pack validation and `listCountries` stay in country-packs | C11 ("active country is the first ready one") is replaced by the picker; IN is still the default. |
| R3 Case card | golden-hour-ritual R6.2; aftercare R2.1; country-packs R4, R11 (R11.3 "check with your bank"); D6, D92, D99e | Reminders, .ics and the follow-up lane stay in aftercare and D99 (Tier 1.5, D115b) | Only the timeline of dates is built here. |
| R4 Complaint Packet | aftercare R1 (M6.1); golden-hour-ritual R7.2; D45 | The portal step in the ritual keeps its read-only list | Owner brief covers the field-by-field part. The 1930 call script exists as the teleprompter (golden-hour-ritual R4). The bank block request draft of D45 is not in this brief (open question 7). |
| R5 Case Seal verify | foundation R8 (hash chain, `verifyChain`, `headHash`); D25; D63 | The log itself stays in foundation | D63 lists the tamper demo as Tier 1.5 and `product.md` agrees; the owner brief pulls it into this run (open question 4). The sigil drawing is not built. |

## Open questions as asked on 16 Nov 2026 (all answered; the answers are in "Owner decisions" below)

1. Yes path: this spec shows the ritual start screen after "Yes, I have" (one more tap), because that screen carries
   the required OTP notice (legal-safety). D78 says "straight into the flow". Say if you want the notice moved to the
   Gate and step 1 shown at once.
2. Preview helpline: GB has a verified phone contact (Report Fraud, with an official URL). US has none. The Preview
   shows verified contacts only and no 1930 bar. Confirm that this meets "helpline always visible" for a preview.
3. `packages/ui-kit` needs `react`. The plan declares it as a `peerDependency` pinned to the exact version in
   `apps/web/package.json`. That is a package.json change in a workspace, not a new package. Confirm.
4. D63 tamper demo is Tier 1.5. It is in scope here only because your brief asked for it. Confirm.
5. The first screen changes, so `start()` in `e2e/ritual.spec.ts` and `e2e/ritual-failure.spec.ts` must tap "Yes, I
   have" first. That is a navigation change, no assertion is weakened. Confirm.
6. GB and US packs have English text only. The Preview shows it in English inside a Telugu page (R2.9).
7. D45 also lists a bank block request draft. It is not in your five parts. Say if it is needed for the video.
8. Industry-body (secondary) sources are never shown in the Preview, because the owner decision on F3 is open.

## Owner decisions (approved 16 Nov 2026, recorded from the owner's chat message; not seen by Kiro as a file)

The spec above matches these answers. Where a criterion changed, the number is given.

1. "Yes, I have" leads to the existing ritual start screen with the OTP notice (R1.2 as written).
2. Preview helpline (R2.10): the UK shows the verified Report Fraud phone in the helpline bar. The US shows the verified
   IC3 link as a contact plus the plain text "Call your bank on the number printed on your card". 1930 is shown only
   for India.
3. `packages/ui-kit` declares `react` as a `peerDependency`, pinned to the exact version in `apps/web`
   (19.3.1 at the time of writing). Tasks 4.1.
4. The tamper demo (task 8.2, R5.3) belongs to this spec and is promoted to Tier 1 for the video. The promotion is
   recorded as a dated owner note under D115 in `docs/DECISIONS.md` (D115 text is not edited). `product.md` and D63 still
   say Tier 1.5; the owner note wins for this spec.
5. `start()` in `e2e/ritual.spec.ts` and `e2e/ritual-failure.spec.ts` taps "Yes, I have" first. No assertion is
   weakened. The unit test `apps/web/src/app.test.ts` has one expectation that names the ritual start button on the
   first screen (`ritual.start.cta`); it is changed to the Gate's button (`gate.answer.yes`), and its OTP and footer
   expectations stay. This is a flagged change, not a weakening, because the first screen is now the Gate.
6. A small "English only" label is shown on GB and US Preview text when the language is Telugu (R2.9).
7. No bank block draft now; it is Tier 1.5 (D45 part).
8. Industry-body (secondary) sources are never shown in the Preview (R2.5).
