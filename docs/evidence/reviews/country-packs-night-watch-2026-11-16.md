> Relayed copy. The night-watch agent has no write tool, so the orchestrator saved its reply verbatim on 2026-11-16 (the heading and this note are the only additions). Not edited by the orchestrator.

# night-watch review: country-packs task 7.3

- Date: 2026-11-16
- Commit: fc401b5, branch kiro/country-packs (as given, not verified by me)
- Reviewer: night-watch. I did not write this change.
- Method: read only, nothing run. Line numbers come from grep output or file views. Where I cite no line, I say so.

## Scope (files read)

- Spec: `.kiro/specs/country-packs/requirements.md` in full, `design.md` (the first ~30,000 characters, truncated before P15), `tasks.md` in full.
- Core: `packages/core/src/civil-date.ts`, `deadline-rule.ts`, `compute-deadline.ts`, `validate-ref.ts`, and the exports in `index.ts`.
- Packs source: `validate-source.ts`, `validate-meta.ts`, `validate-steps.ts`, `validate-text.ts`, `validate-pack.ts`, `to-machine-config.ts`, `format-message.ts`, `pack-view.ts`, `registry.ts`, `active-deadlines.ts`, `pack-freshness.ts`, `official-domains.ts`.
- Data: `in.json`, `gb.json`, `us.json`.
- Tests: targeted greps of the `*.prop.test.ts` files, plus `registry.prop.test.ts` read in part. I did not read the test files in full, and I did not read `test/pack-fixtures.ts`.
- Not read: the steering files beyond what was in context, and `docs/DECISIONS.md` (truncated in context). D1 to D105 were not re-checked line by line.

## Findings

### Major

**M1. In India and UK packs, steps and contacts have no official URL, yet the packs are `status: "ready"`.**
- `in.json:5-6` and `gb.json:6` have `"status": "ready"` with version `0.2.0-draft`.
- `in.json` has steps tell, evidence, confirm and save-ack, lines 20, 27, 34 and 49, with `needs-official-url` markers. All four are `critical`. The India deadline `report-1930` and every India scam script carry the same marker.
- `gb.json:36` (call-159) and `gb.json:72-75` (bank-159) have no official URL. They carry only an industry-body secondary link.
- `registry.ts:20` calls `validatePack(..., { mode: 'build' })`. `registry.ts:27` lists a country as selectable when it is `ready`.
- Build mode accepts the marker (`validate-source.ts:87-88`). Nothing at run time applies the release gate. Wiring it into `check` is still T-117.
- Result: unsourced steps and contacts reach `contactViews` and `deadlineViews` and the case state machine. This conflicts with cite-or-drop and with `pack-sources.md`.
- Fix options: mark IN and GB `draft` until sourced, or have `getPack` and `listCountries` refuse marker items in a shipping build.

**M2. R1.1 is only partly met.**
- R1.1 says to reject a pack at build time if any contact or deadline lacks a `sourceUrl`. `validate-source.ts:87-88` accepts a source with no `url` when `status` is `needs-official-url`.
- Examples that pass build mode: `in.json:120` area, deadline `report-1930`, and `gb.json` contact `bank-159`.
- `design.md` chose this deliberately, but `requirements.md` R1.1 was not amended. The spec and the code disagree.
- Either amend R1.1 with owner sign-off, or tighten the code.

**M3. The India "3 working days" deadline can be later than the bank's date.**
- `compute-deadline.ts:75` treats every Saturday and Sunday as non-working. `in.json:133` has `holidays.dates: []`.
- RBI "working day" follows the bank's own calendar. Banks are normally open on some Saturdays.
- Example: a notice on a Thursday gives Tuesday here, but Monday if the first Saturday is a working day. The shown date can be one or more days late for a rights-related deadline.
- Mitigation exists: `DeadlineView.checkWithBank` is set (`pack-view.ts`, `checkWithBank: true`). The weekend source is still undocumented (ND-7 open).
- Tests use the same Saturday and Sunday assumption in `compute-deadline.prop.test.ts` (`oracleWorkingDays`, line 83), so they cannot catch this.

**M4. Unsourced absolute claims are in shipped copy.**
- `in.json:229`, `231`, `233` and the matching te and hi lines, `251/253/255` and `273/275/277`:
  - "Real police never arrest or demand money on a video call"
  - Telugu "అనేది చట్టంలో లేదు" (it is not in law), which is a legal claim
  - "Banks never ask for your OTP or PIN, or send links to update KYC"
  - "Real jobs never ask you to pay a fee"
- `gb.json:190-192` has the same pattern: "Never pay a deposit before viewing...", "Your bank will never ask...", and "Sellers who insist on bank transfer only are a common scam sign".
- The scripts behind these cards have markers, not sources. The copy is shown as fact with no source. This fails cite-or-drop and `legal-safety.md` rule 2.
- The wording "Never pay a deposit" is also an instruction close to financial advice.
- Fix: add sources, or soften and drop the claims until sourced.

**M5. A stray `{` in a message passes the validator but breaks the views at run time.**
- Validator: `validate-text.ts:163-165` extracts placeholders with `/\{([^{}]*)\}/g`. An unclosed `{` is never seen.
- Runtime: `format-message.ts:6` rejects any lone `{`.
- `pack-view.ts:55` and `pack-view.ts:83` return an error for the whole list when one template fails. All contacts, including the helpline, are lost from the view.
- For GB and US (single locale) the cross-locale parity check cannot catch it.
- Related: `ROLE_PLACEHOLDERS.deadline = ['count']` (`validate-text.ts:137`) allows `{count}` on an `asap` deadline. `deadlineViews` supplies no `count` for `asap`, so formatting fails.
- Fix: make the validator use the same token rule as `formatMessage`. Make the views degrade per item.

### Minor

**m1. Core ignores the pattern's own length.**
- `validate-ref.ts:91-92` returns `unverified-format` when the pattern is outside the grammar. That is fail-open for a broken format.
- It uses `minLen` and `maxLen` and ignores the pattern's quantifier. Safety depends on PACK-REF-1.

**m2. Unknown mode accepts any 64-character line.**
- `validate-ref.ts:89` returns `unverified-format` for GB and US, where `refFormats` is empty.
- A pasted 16-digit card number or an OTP string is accepted as a reference. Masking is expected upstream (safety.md rule 1) and is not pinned by any test in this spec.
- Also, `validate-ref.ts:82` builds an array of the whole input before the length check. A very long input allocates a large array.

**m3. A null anchor hides an invalid rule or offset.**
- `compute-deadline.ts:39` returns `unknown` before validating the rule or context. R9.2 says an invalid rule or offset gives `E-CONFIG-INVALID`.
- The test accepts either outcome (`compute-deadline.prop.test.ts:474-481`, `if (r.ok) expect(...unknown) else expect(...E-CONFIG-INVALID)`). That is a weak assertion. It cannot fail for either behaviour.
- Decide which behaviour is intended and assert exactly that.

**m4. No upper bound on `anchorAt`.**
- `compute-deadline.ts:41-42` only requires a safe non-negative integer. A very large anchor passes the `dueAt` check (`:82`) but gives a `dueDate` with more than four year digits, which `parseIsoDate` would reject.

**m5. Daylight saving is not modelled.**
- `gb.json:10` has offset 0.
- In British Summer Time, an anchor between 23:00 and 24:00 UTC lands on the next local day. A working-day count can then be one day early.
- The design records this as a known limit. The effect is on the conservative side for GB.

**m6. A future `lastVerified` is accepted.**
- `pack-freshness.ts:13-15` computes `ageDays` with no lower bound, and PACK-META-3 only checks that the date is real. A `lastVerified` in the future is fresh.

**m7. PII and message-literal checks are ASCII only and miss object keys.**
- `validate-text.ts:264` only counts ASCII 0-9. Telugu or Devanagari digits and full-width digits bypass the 13-digit rule.
- `validate-text.ts:297` scans values only, not keys.
- When a value is flagged, the key is put into the issue `path`. If the key is a digit run, a pack value reaches the output. That conflicts with R9.3.
- `pack-view.ts` also puts the pack's message key into a path.
- `hasStandalone` (`validate-text.ts:168`) and `literalNeedles` (`:183`) use short needles such as `3`, so they can flag harmless numbers like "Step 3" in any message.

**m8. Mutation and shared references.**
- `validate-pack.ts:100` returns the caller's own object cast as `Pack`. `registry.ts:20` therefore returns the shared bundled JSON object on every call.
- `pack-view.ts:51` and `:76` return the pack's own `secondary` array, `source` and `rule`.
- A caller that edits a view can change the pack. The validators themselves do not mutate their input, and tests check this.

**m9. Wrong error rule for a draft pack.**
- `to-machine-config.ts:8` returns `PACK-META-5` when the pack is `draft`. The rule id does not match the real cause.

**m10. Duplicate issues for scam-script sources.**
- `validate-pack.ts:40` (`scamScriptSourceIssues`) and `validate-text.ts` (`sourceShapeIssues`) both report the same defect as PACK-SCAM-1 and PACK-SRC-1. This uses up the 200-issue cap. It is cosmetic.

**m11. The helpline check is shallow.**
- `validate-meta.ts:41-49` only checks that the helpline contact is of type `phone` and has a source record. It does not check that the value looks like a phone number.
- Nothing stops a url-style source from being a marker in build mode.

**m12. The registry test compares two lists.**
- `registry.prop.test.ts:29-32` compares `REGISTRY_FILES` with the folder. `registry.ts` keeps a second list, `BUNDLED`, with the real imports.
- A country in `BUNDLED` but not in `REGISTRY_FILES` is not caught. The test mirrors the code more than it proves R6.2.

**m13. No test pins that the India bank step stays critical.**
- `in.json:51-53` has `bank-block` with `critical: true`. grep found no test in `packages/packs` that reads `in.json` and asserts this. The night-watch rule "bank step stays critical" is not enforced by a test.
- No test pins that the three bundled packs fail release mode, which task 6.1 said to show once.

**m14. Copy notes.**
- `gb.json:190` uses the word "safe" inside a quoted scam phrase. This is acceptable, but note it.
- `in.json:228` ("You may want to...") and the "Acting in the next few minutes helps most" lines match tone.md.
- No graveyard imagery found. No identifiers in the data. The longest digit run is 11 digits (`0300 123 2040`, `gb.json`).

### Blocker

None found.

## Requirement coverage (as read)

| Req | Code | Test | Status |
| --- | --- | --- | --- |
| R1.1 | `validate-source.ts` (PACK-SRC-1) | `validate-source.prop.test.ts` (P1) | Partly. The marker allowance contradicts the requirement text (M2). Runtime has no release gate (M1). |
| R1.2 | `validate-meta.ts` (PACK-META-3) | `validate-meta.prop.test.ts` | Covered. A future date is not rejected (m6). |
| R1.3 | `pack-view.ts` (`source` on each view) | `pack-view.prop.test.ts` | Partly. The view carries `source`, but the source can have no url. UI wiring is out of scope. |
| R2.1 | `to-machine-config.ts`, `registry.ts` | `to-machine-config.prop.test.ts`, `registry.prop.test.ts` | Covered for mapping. "No code change" is tested only through two parallel lists (m12). |
| R2.2 | `validate-steps.ts` (`requires` forward-only) | `validate-steps.prop.test.ts`, mapper test | Covered. |
| R2.3 | `validate-steps.ts` (at least one critical), mapper | mapper and P6 tests | Covered. Bank step criticality is not pinned by a test (m13). |
| R3.1 | `validate-ref.ts` | `validate-ref.prop.test.ts` | Covered. A broken pattern fails open (m1). |
| R3.2 | `validate-ref.ts:89` | same | Covered. Accepts card-like input by design (m2). |
| R4.1 | `compute-deadline.ts`, `civil-date.ts` | `compute-deadline.prop.test.ts`, `civil-date.prop.test.ts` | Covered for the algorithm. Weekend and holiday data is a risk (M3). No test wires pack holidays into `computeDeadline`. |
| R4.2 | `civil-date.ts` `addMonths` | same | Covered. Tests use an independent oracle. |
| R4.3 | `compute-deadline.ts` | same | Covered. |
| R4.4 | `compute-deadline.ts:81` | same | Covered. Very large anchors untested (m4). |
| R5.1 | `validate-text.ts`, `validate-meta.ts` | `validate-messages.prop.test.ts` | Covered. I checked en, te and hi keys by eye in `in.json`: 20 keys in each locale. |
| R5.2 | `validate-text.ts` (PACK-MSG-2), `format-message.ts` | message and format tests | Partly. Stray `{` and `asap` with `{count}` get through (M5). |
| R6.1 | `registry.ts` | `registry.prop.test.ts` | Partly (m12). |
| R6.2 | `registry.ts` | `registry.prop.test.ts:29-32` | Partly (m12). |
| R6.3 | `validate-meta.ts:105-108`, `registry.ts:27` | registry and meta tests | Covered for the US pack. IN and GB are `ready` while still draft in content (M1). |
| R7.1 | `validate-text.ts:264` | `validate-text-misc.prop.test.ts` | Partly (m7). |
| R7.2 | `validate-text.ts` (PACK-REF-3) | `validate-ref-formats.prop.test.ts` | Covered. |
| R8.1 | `validate-ref.ts:18` | same | Covered, with a code-point count (m2). |
| R9.1 | `compute-deadline.ts:39` | same | Covered. |
| R9.2 | `compute-deadline.ts`, `deadline-rule.ts` | same | Partly (m3). |
| R9.3 | `issue()` paths | issue-shape tests | Partly. A key can reach a path (m7). |
| R10.1 | `validate-source.ts` | source tests | Covered. |
| R10.2 | `validate-source.ts:96-99`, `official-domains.ts` | source tests | Covered. Subdomains are allowed. |
| R10.3 | `validate-meta.ts:41-49` | meta tests | Partly (m11). |
| R10.4 | `pack-freshness.ts`, `validate-meta.ts` | meta tests (90 and 91 days) | Covered. |
| R10.5 | `validate-source.ts` (PACK-SRC-4) | source tests | Covered. |
| R11.1 | `active-deadlines.ts` | `active-deadlines.prop.test.ts` | Covered for the function. `deadlineViews` does not call it. |
| R11.2 | `anchor` in the schema | active-deadlines and view tests | Covered. |
| R11.3 | `checkWithBank: true` in `pack-view.ts` | view tests | Partly. A flag only. The message text belongs to the UI. |
| R12.1 | `validate-text.ts` (PACK-MSG-1) | `validate-messages.prop.test.ts` | Covered. |
| R12.2 | `validate-text.ts:168`, `:183` | same | Partly (m7). |

### Where tests mirror the code

- `registry.prop.test.ts:29-32` compares one list with the folder, and the code keeps a second list.
- The deadline tests share the Saturday and Sunday assumption with the code (M3).
- `compute-deadline.prop.test.ts:474-481` accepts two outcomes (m3).
- Positive points: the date, month-end and weekday tests use separate oracles written in the test file. The validator tests build their own fixtures. I found no hard-coded outputs for test inputs.

### Edge cases checked, no defect found

- `dayNumber` and `fromDayNumber` are the standard days-from-civil algorithm and handle negative numbers.
- Month-end clamping and a 29 February start are correct.
- A holiday on the anchor day does not count, which is correct.
- `__proto__` and `constructor` keys: `own()` and `Object.keys` are used, so they are not read through the prototype.

## Verdict

Verdict as read, not run; a green CI run is still required.

FAIL

Reasons:
- M1: India and GB packs are `ready` with unsourced critical steps and contacts, and the run-time path has no release gate. This breaks cite-or-drop.
- M2: R1.1 text and code disagree, and no owner amendment is recorded.
- M3: The India working-day count can show a later date than the bank's own calendar.
- M4: Unsourced absolute and legal-style claims are in shipped en, te and hi copy.
- M5: A validator gap can remove the helpline contact from the view.
- No Blocker found. The core date arithmetic, `validateRef` grammar and validator error shapes look correct as read.
- A re-review needs M1 to M5 fixed or explicitly accepted by the owner.
