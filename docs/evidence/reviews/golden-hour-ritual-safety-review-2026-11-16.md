Relayed copy. The reviewer agent safety-reviewer (safety-review skill) has no write tool, so the orchestrator saved its reply word for word (FRICTION_LOG F-023). Date 2026-11-16. Command: none run. Commit: unknown. Text below is unedited.

---

Safety review (skill::safety-review), spec golden-hour-ritual, branch kiro/ritual-spec. All statements are "as read, not run". I did not write this change.

Line numbers: the read tool gave me none. Anchors below are file plus section or identifier.

Files read in full: requirements.md, design.md, tasks.md, packages/core/src/mask-sensitive.ts, apps/web/src/ritual/{teleprompter.ts, teleprompter.test.ts, fact-drafts.ts, contact-action.ts, confirm-field.ts}.

FAIL apps/web/src/ritual/fact-drafts.ts, `reference` and `incident_date` blocks of factDrafts | item 7 | Both values go into the case log after only `isSingleLine` (1 to 64 chars, no line break). Neither passes `maskSensitive` or the card-number check. `looksLikeCardNumber` is applied to `ackRef` only. design.md (maskSensitive rules, last bullet; reconcile C10/O-2) says a Luhn-valid 13 to 19 digit run in the reference field is refused. In confirm-field.ts a card number typed with an unknown payment mode gives `unverified-format`, which can still be confirmed. A user can also type "OTP 123456" or a card number into `incidentTime`, and it is stored as `incident_date`. -> Run the same card-number refusal on `reference`. Run `maskSensitive` on `incidentTime`, and refuse the value if `maskedCount > 0`. Add a test for each.

FAIL packages/core/src/mask-sensitive.ts, SECRET_WORDS and `isDigit` | item 7 | Keywords are English only, and digits are ASCII only. A Telugu or Hindi word for password, or a value in Telugu or Devanagari numerals, is not masked. The file comment and design Risks record the gap (T-020), but the Tier 1 languages are English and Telugu and no fallback is stated. -> Add the Telugu keywords and numeral handling after native review. Until then, state in design that free text in Telugu has no keyword masking, so the reference and date fields must be validated, not masked.

FAIL design.md, "Screens, text and accessibility" (Timer bullet, "ritual-candle-lit") against safety.md rule 3 | item 10 | The design says the spooky theme never appears on these screens. It also puts a burning candle countdown and "lit candle" progress on the golden-hour screens. tone.md names "ritual, wards, candle" as the Halloween metaphor. design-system.md maps countdown to candle or diya. safety.md wins, and the design does not say which reading applies. A burning countdown on a panic screen may also read as pressure. -> The owner decides. Either state that the candle or diya is a plain progress indicator allowed here (and strip the name "Ritual" from titles), or make progress a plain "<done> of <total>" on golden-hour screens.

FAIL design.md, "Screens, text and accessibility" and requirements.md | item 15 | The golden-hour start notice is placed (Data flow step 1, `ritual.notice.*`). The footer or about line "Clawback Hour is not a law firm or a bank. This is not legal advice." is only named as a key. No screen or footer places it, and no requirement or task checks it. -> Name the footer placement in design and add a test that both notice keys exist in en and te.

FAIL design.md, AI port and `parseProposal` (R2.1, R3.1) | item 4 | Proposed values need only be strings of 1 to 64 characters. Nothing requires a value to quote text present in the input (cite-or-drop, D48). The change defers the grounding check to the evidence-extractor spec (C12). Values do stay Proposed until the user confirms. I could not confirm cite-or-drop from this change. -> Add a requirement or task note that `runExtraction` drops any proposed value not found in the masked input, or record the deferral as an explicit open item with its task ID.

FAIL apps/web/src/ritual/contact-action.ts, PHONE_VALUE and `contactAction` | item 12 | A phone value with a space, hyphen or bracket (for example "+91 1930", or a formatted US or UK number) becomes plain text, not a dial link. The one-tap helpline then degrades silently. I did not read in.json, so I cannot confirm that the India value is "1930". -> Normalise the `tel:` href by stripping spaces, hyphens and brackets, while showing the original text. Always show the number as text next to the button.

FAIL design.md, "Offline and failure behaviour" (table) and teleprompter.ts | item 12 and reliability rule 3 | `buildTeleprompter` returns E-CONFIG-INVALID if any needed catalog key is missing or malformed, and the table has no user message or fallback for that code on the teleprompter. The helpline button is unaffected, but the call script can vanish with no calm next step. -> Add a row: on E-CONFIG-INVALID show only the intro, helpline and confirmed values as plain lines, or a fixed message with the helpline.

FAIL apps/web/src/ritual/teleprompter.test.ts, header and `TE` catalog | i18n rule 8 | The Telugu strings are not marked as an AI draft needing native review. design.md and tasks 3.1 do say so (T-020). This is a fixture, not shipped copy. -> Add one comment line "AI draft, native review pending (T-020)".

PASS 1. The only "safe" wording is "Continue safely" (a button) and "safe default" (a steering quote). Neither is a check result.
PASS 2. P6 scans for POSTs to OFFICIAL_DOMAINS. `contactAction` makes only `tel:` and `https://` links, and `portalFields` is copy-ready only. requirements R7.1 and R7.2 are met in the design.
PASS 3. No recovery promise, no "must" and no legal advice in the spec text. The R1.4 expired-message check lists urgent, hurry, "too late", "last chance" and "running out". Teleprompter wording is neutral. The actual `ritual.timer.expired` and finale copy is not written yet, so it is unreviewed.
PASS 5. `ritualTimer` and `toAmountRange` are pure and give E-CONFIG-INVALID or E-VALIDATION on bad input. `openedAt === null` gives zero elapsed, which is "case not opened", not a defaulted unknown.
PASS 6. The family link payload holds only `amount_range` and `incident_date`. Stored facts are only `utr`, `ack_ref`, `incident_date`, `amount_range` and `bank_ref`. Beneficiary, bank and payment mode stay in memory. The teleprompter shows the beneficiary on the device only, so it must never feed a share artifact (add that line to design).
PASS 8. `isBound` and `nextStep` are single core functions.
PASS 11. The fixtures use Example Bank, someone@example, example.org and fake numbers. No real brands appear.
PASS 13. The spooky and death words appear only as lint lists.
PASS (extra checks). The AI-draft Telugu note is in design (Screens, Risks) and tasks 3.1. The required start notice is placed. The Telugu text in the test catalog contains no fear wording. Official-channel wording: contacts come from the pack, and the app only dials or opens them.

N/A 9. There is no free-text AI output here, only schema-checked field proposals. The output guard (D95) applies when narrative AI text is added.
N/A 14. No pack or config is touched. C1 says all six India steps including `bank-block` are critical, but I did not verify `in.json`.

Not read: packages/packs/in.json, docs/TODO.md, docs/DECISIONS.md, any locale catalogs, details.ts, amount-range.ts, ritual-error.ts, no-submit.test.ts, and the other `*.test.ts` files.

FAIL
Reasons:
- Two values reach the case log unmasked and unchecked (`reference` and `incident_date`), which breaks safety rule 1 and design R2.4/C10.
- Masking has no Telugu or Hindi keywords or numerals, so Telugu free text is not covered.
- The design contradicts safety.md rule 3 on candle and ritual imagery for golden-hour screens. The owner must decide.
- The footer notice "not a law firm or a bank" has no placement or test.
- Cite-or-drop for proposed AI values is not specified in this change.
- Formatted helpline numbers lose the one-tap dial link, and a bad teleprompter catalog has no calm fallback.
- The Telugu test catalog lacks the AI-draft marker (minor).

Gate check
- Calendar day and master-plan step: 16 Nov 2026 per the spec header; master-plan step unknown (docs/TODO.md not read)
- T-IDs: T-020, T-102 (cited in the spec); others unknown
- Decisions checked (D1-D109 and scope lock D102): not fully checked. Only the D numbers quoted in the steering and specs were used (D48, D78, D93, D95, D105)
- Kiroween requirement and criterion helped: unknown (review step; checks victim safety against the "no harm" and Design criteria as read)
- Hybrid AI track link: none (the AI port is a fake; no AI call in this change)
- Master cut order: unknown
- Files touched: none (read-only)
- Sources read this session: .kiro/skills/safety-review (skill), .kiro/specs/golden-hour-ritual/{requirements,design,tasks}.md, the steering files supplied in context; docs/TODO.md and docs/DECISIONS.md were not read

STOP: owner runs npm run check
