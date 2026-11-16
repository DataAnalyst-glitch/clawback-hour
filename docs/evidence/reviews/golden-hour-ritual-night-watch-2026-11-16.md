Relayed copy. The reviewer agent night-watch has no write tool, so the orchestrator saved its reply word for word (FRICTION_LOG F-023). Date 2026-11-16. Command: none run. Commit: unknown. Text below is unedited.

---

night-watch review, spec golden-hour-ritual, branch kiro/ritual-spec. Everything below is "as read, not run". I did not write this change. Line numbers are approximate, taken from the file reads (I could not run a line-numbering tool).

Not built, so not reviewable: `extraction-port.ts` and `session.ts` (tasks 2.4 and 2.8 have no code), `case-store.ts`, and `apps/web/locales/*.json` (a grep for `"ritual.` found nothing). I could not check the English or Telugu catalog text, the teleprompter templates, the finale text or the copy-lint. Only the design wording was reviewed for those.

## Findings

**A. Masking (`packages/core/src/mask-sensitive.ts`)**

1. **A PIN or OTP survives in ordinary phrasing (HIGH).** M2 (~l.140-150) masks only the one word after the keyword and the filler words `is`, `:`, `=` and `-` (`skipFillers`, ~l.101-112). M3 (~l.196-200) only looks for a keyword *after* the digits. These all leak the digits:
   - "the OTP code is 481516": `code` is masked, `481516` stays.
   - "OTP was 123456", "OTP sent to me: 482913", "PIN number 4821".
   - A secret split by spaces ("OTP 12 34 56") leaks everything after the first word.
   - `mpin`, `tpin`, `otps` and `otp123456` never match, because `wordEndAt` (~l.27) requires a non-alphanumeric character on both sides. "MPIN" is very common in India.
   - "security code 123" and "verification code 123456" have no keyword at all.
   - `fixed examples` (the FIXED list in `mask-sensitive.prop.test.ts`) has none of these phrasings.
   - This breaks `safety.md` rule 1 and R2.4.
2. **A card number survives with other separators (HIGH).** M1 (`maskDigitChains`, ~l.74-98) allows only a single space or hyphen between digits (`c === 32 || c === 45`). These all stay unmasked:
   - "4111 - 1111 - 1111 - 1111" and double spaces.
   - Dots, slashes, a non-breaking space (U+00A0), a newline, or zero-width and direction marks (U+200B, U+200E).
   - A group of 4 digits is below the M3 range, so nothing else catches it.
3. **Non-ASCII digits are never masked (HIGH for the Telugu and Hindi users).** `isDigit` is ASCII only. Telugu (౦-౯), Devanagari (०-९) and fullwidth digits in a 16-digit card number pass through. The prop test pins this as wanted behaviour ("Arabic-Indic digits are not digits, so a long run of them is kept", `mask-sensitive.prop.test.ts` ~l.300 and the FIXED entry). This conflicts with `i18n.md`, where Telugu and Hindi are first-class.
4. **The test oracle repeats the same blind spots (MEDIUM).** `longestDigitChain` in `mask-sensitive.prop.test.ts` (~l.17-35) uses the same single space or hyphen rule, so P4 "no 13+ digit run survives" cannot catch findings 2 and 3. The `cleanArb` generator uses only ASCII digit runs of up to 3 digits. `no-spec-gaming` rule 5 asks for properties built from the spec, not from the code.
5. **A bare account number survives (MEDIUM).** M4 needs one of `account`, `acct`, `a/c` or `ac no` within 3 words before the number. These leak: "acc no 123456789012", "savings ac 12345678901", "transferred to 12345678901" (a common 11-digit account), and any Telugu or Hindi marker (the file says these are not added yet, T-020). This is acceptable only if the design says so. It currently claims masking of "full card or account numbers" (R2.4).
6. **A UPI reference is falsely masked (MEDIUM, wrong direction).** The spec promises a 12-digit UTR survives.
   - M1 chains digits across single spaces and hyphens. "UTR 412345678901 5000" or "412345678901 15-11-2026" becomes one 16 to 20 digit chain and the UTR is masked.
   - M4 masks a 9 to 12 digit run within 3 words after "account", for example "account debited UTR 412345678901".
   - The "UTR kept" fixed example and the 12-digit property use only isolated runs with no following digits.
   - Effect: the AI port gets text without the reference, and R3.1 extraction fails quietly.
   - M3 also masks plain amounts, for example "paid 5000 rupees, no OTP shared". Low severity.
7. **"Never throws" and "linear time" are stated as facts (LOW-MEDIUM).** The file header says both. The function allocates about 16 bytes per input character (`wordOf`, two `diff` arrays and the parts) with no length cap. A very large paste can throw a `RangeError`. The design should set an input cap before `maskSensitive`. No run supports the claim yet.
8. **Idempotence, as read.** I found no counterexample, but nothing proves it either.

**B. Persisted facts and the acknowledgement-number path (`apps/web/src/ritual/fact-drafts.ts`)**

9. **`utr`, `incident_date` and `ack_ref` are not masked or shape-checked (HIGH).** `isSingleLine` (~l.13-15) checks only 1 to 64 characters and no line break. `maskSensitive` is not called anywhere on these values. `confirmField` (`confirm-field.ts` ~l.30-40) accepts any `unverified-format` reference. So any of these can become a persisted `FACT_CONFIRMED` event, which goes into the hash chain, the export and the seal:
   - "OTP is 123456" or "password hunter2" as an `incidentTime` or an `ackRef`.
   - A 16-digit card number as a `utr`, because `looksLikeCardNumber` is applied to `ackRef` only (~l.55-58 versus ~l.62-68).
   - This breaks `safety.md` rule 1: store only reference numbers, dates and amount ranges.
   - Fix idea: run `maskSensitive` on every value to be stored and refuse it with E-VALIDATION if `maskedCount > 0`. Add a shape check for dates and references.
10. **The card check on `ack_ref` is weak (MEDIUM).**
    - It refuses only a Luhn-valid run of 13 to 19 digits in a strict `^[0-9]([ -]?[0-9])*$` shape.
    - A typo'd card, any Indian account number (usually not Luhn) and a card with double spaces or dots are stored.
    - The design (design.md "maskSensitive rules" and P12) treats the refusal as decided, while requirements.md lists it as open (O-2). R6.4 says "exactly as entered". Reconcile this wording.
11. **The fact-id scheme (`fact-<key>-<8 hex of sha256(value)>`, ~l.45-47 and ~l.64) is a weak design.**
    - It does not leak more than the payload next to it. But the id is an unsalted 32-bit hash of the value. Any surface that shows event ids without payloads (an E-EVENT-CONFLICT log line, a Spirit Page or share card, the MCP JSON) exposes a brute-forceable fingerprint of a UTR or acknowledgement number.
    - Two different values can collide at 32 bits and the second would be silently treated as a duplicate.
    - `tech.md` and D68 say ids are passed in as arguments. Prefer a counter or caller-supplied id.
    - `reliability` rule 6 and D72 canary: add a test that no event id contains hash material from a canary value in any output path.
12. **`ValidationError` (`ritual-error.ts`) holds the field name only, never the value.** Good.

**C. Teleprompter and contact actions**

13. **Teleprompter (`teleprompter.ts`).**
    - `formatMessage` scans the template once, so braces and `$&` in a value are not expanded again. Values are inserted unchanged (P5, R4.2). Good.
    - The helpline number comes from the `Helpline` argument. Good.
    - Nothing in the code says "safe". I could not check the catalog texts (not built).
    - `bank` and `beneficiary` may be a UPI ID or a name. They are shown on screen only, which is fine. Keep them out of logs and snapshots (add a test).
14. **Contact actions (`contact-action.ts` ~l.14-22).**
    - `tel:` is made only for `^\+?[0-9]+$`. `https://` only with no whitespace. Everything else is text. There is no `javascript:` path. No submit. Good.
    - The `https://` check does not check the host against `OFFICIAL_DOMAINS` (LOW). Pack data is trusted today, but a pack error would produce a link to any host. A control character in the URL is not excluded beyond `\s`.
    - A formatted phone value ("1800 123 456", "1800-...") becomes text, not a dial link. The IN pack has 1930 and 14416 only, so there is no impact today, but add a warning for a future pack.
15. **R7.1 / P6 scan (`no-submit.test.ts`).**
    - It flags a send only when the same file also names a host. A POST built from a pack URL (no host in the file) passes.
    - It scans `apps/web/src` only, while design P6 names `netlify/functions` too.
    - It reads the file text with regexes, so a `fetch` wrapper or a `method` variable passes.
    - It is "skipped" by self-exclusion only. It is OK as a first guard, but the spec should not call it proof of R7.1.

**D. AI port design (design.md "AI port"; code not built)**

16. **Cite-or-drop is missing (MEDIUM).** `parseProposal` checks schema only (known keys, strings of 1 to 64 characters). Nothing requires each proposed value to quote text present in the (masked) input (`product.md` D48, `ai-boundaries.md`). Proposed values are shown as unconfirmed, which keeps "AI proposes, the person decides". Add the check in this spec, or write that it is the adapter's job.
17. **The port design is otherwise sound.** The 8 s timeout, fallback to manual entry, an answer that arrives late is dropped, text masked before the port, and the helpline independent of the call all match the rules. The masking promise ("the text sent holds nothing M1-M4 would mask") is only as strong as findings 1 to 6.

**E. Tone, theme, promises**

18. **Wording in the spec is calm and blame-free.** It uses the "worthwhile" message, "You're offline. Your steps are saved. Call 1930 now.", and no all-caps. I found no graveyard word. "Demon bound" appears only inside the reconcile note, and the finale is reworded to calm text (C5).
19. **The copy-lint lists are incomplete (MEDIUM).** The R1.4 and R6.2 lists cover pressure and spooky words. They do not forbid "safe", "secured", "protected", "recovered", "guarantee" or "get your money back". "Bound" and "ward" can be read as "your money is protected". Add those words to the lint and a rule that the finale contains no promise.
20. **Candle on a golden-hour screen (LOW, ask the owner).** The timer is a candle and the progress is lit candles (design.md, R6.1). `design-system.md` maps these. `safety.md` rule 3 says the spooky theme never appears on golden-hour screens. Confirm that a calm amber candle counts as function and not theme, and keep it out of warning text.
21. **Bank step.** `bank-block` is `critical: true` in `in.json` (lines ~52-58). Good, the change does not touch it. Question: `bank-block` requires `save-ack`, which requires `call-1930`. A victim who gets no acknowledgement number may see the bank step as locked. Check that the pack allows skipping the number. Not caused by this change.
22. **Cite-or-drop for pack steps (existing content).** `tell`, `evidence`, `confirm` and `save-ack` carry `"status": "needs-official-url"` and no URL (`in.json` ~l.16-49). That fails `pack-sources` for release. Not part of this diff, so record it.
23. **Core functions.**
    - `isBound` is vacuously true for a config with no critical step (`is-bound.ts`). The pack validator should forbid that for paid cases.
    - `nextStep` returns null when no step is eligible while `isBound` is false. The ritual then has no next step. The helpline must stay shown.
    - `ritualTimer` and `ritualProgress` look correct as read.

**F. Claims of "ran" or "passed"**

24. Spec headers say "written, not reviewed. Nothing here was run", and `tasks.md` has no ticked box. That is honest. Two items to fix:
    - `tasks.md` ends "Build status ... see the section below", and no section follows.
    - `mask-sensitive.prop.test.ts` still says "./mask-sensitive does not exist yet, so this file fails until the code is added". The file now exists, so the comment is stale.
    - `mask-sensitive.ts` says "never throws, linear time" with no run behind it (finding 7). Words such as "Idempotent" and "UTR kept" are claims as read only.
    - I found no statement that a test passed.

FAIL

Reasons:
- Secrets can survive `maskSensitive` (findings 1, 2, 3, 5): natural OTP and PIN phrasing, `mpin`, a card number with a double separator or non-ASCII digits. This breaks `safety.md` rule 1 and R2.4.
- A secret or card number can be persisted as `utr`, `incident_date` or `ack_ref`, because `fact-drafts.ts` neither masks nor shape-checks those values (findings 9, 10).
- The test oracle copies the code's separator and digit rules (finding 4), so P4 cannot find these gaps.
- The AI port design lacks cite-or-drop (finding 16).
- The copy-lint does not block recovery or "safe" wording (finding 19).
- Open items I could not verify: the Telugu and English catalogs, `extraction-port.ts`, `session.ts` and `case-store.ts` are not built.
- Lower items to fix with the above: fact-id hash design (11), host allow-list (14), scan scope (15), stale comments and the missing "build status" section (24).

Gate check
- Calendar day and master-plan step: unknown. I did not read `docs/TODO.md`. The spec status says 16 Nov 2026.
- T-IDs: unknown (the spec cites T-020, T-102 and T-073 to T-076).
- Decisions checked (D1-D109 and scope lock D102): partly. Only the decisions quoted in the steering I was given; I did not read `docs/DECISIONS.md` D100-D109 myself. No conflict found.
- Kiroween requirement and criterion helped: none claimed. This is a read-only safety review (Technical Execution).
- Hybrid AI track link: none (the port is fake only, task 2.4 not built).
- Master cut order: unknown, not checked.
- Files touched: none (read only).
- Sources read this session: `mask-sensitive.ts`, `mask-sensitive.prop.test.ts`, `next-step.ts`, `is-bound.ts`, `ritual-progress.ts`, `ritual-timer.ts`, `index.ts` (grep only), `fact-drafts.ts`, `contact-action.ts`, `teleprompter.ts`, `confirm-field.ts`, `details.ts`, `ritual-error.ts`, `amount-range.ts`, `no-submit.test.ts`, `format-message.ts`, `in.json` (grep), `requirements.md`, `design.md`, `tasks.md`, `docs/AFTER_HACKATHON.md` (grep only). Steering files were read from the injected context only. Not read: the `*.prop.test.ts` files other than mask, `next-step`, `is-bound`, `ritual-progress`, `ritual-timer`, the other `*.test.ts`, `docs/TODO.md`, `docs/DECISIONS.md`.

STOP: owner runs npm run check
