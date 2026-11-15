Relayed copy saved by the orchestrator, verbatim, the reviewer agent has no write tool.

# night-watch re-review: country-packs task 7.3 (T-145)

- Date: 2026-11-16
- Commit: 1741062, branch kiro/country-packs. The commit is as given and I did not check it.
- Reviewer: night-watch. I did not write this change.
- Method: read only, nothing run. The owner's "792 tests green" is not verified by me.
- Line numbers come from grep output. Where a file view showed no line numbers, I cite a function name or a test title instead.

## Scope (files read)

- Prior reports: `docs/evidence/reviews/country-packs-verdict-2026-11-16.md` and `country-packs-night-watch-2026-11-16.md`.
- Source:
  - `packages/packs/src/format-message.ts` and `validate-text.ts` (both in full)
  - `pack-view.ts` (in full)
  - `validate-meta.ts` (grep of the PACK-META-5, -7 and -8 lines only)
- Tests:
  - `validate-messages.prop.test.ts` (lines ~205-295)
  - `validate-meta.prop.test.ts` (lines ~225-405)
  - `pack-view.prop.test.ts`, `validate-source.prop.test.ts` and `format-message.prop.test.ts` (grep only)
  - `test/pack-fixtures.ts` (lines 1-40)
- Core tests: `packages/core/src/civil-date.prop.test.ts` and `validate-ref.prop.test.ts` (grep of edge values only).
- Spec: `requirements.md` (R10 at lines 128-141, reconcile notes at 174-194). I did not read `design.md`, `tasks.md` or `docs/DECISIONS.md` in this pass.
- Data: `in.json`, `gb.json` and `us.json`, by grep only.
- I did not read `to-machine-config.prop.test.ts` in full. A grep for `numRuns` across `packages/**/*.ts` returns no matches.

## The 7 fix items from the first verdict

| # | Item | State | Evidence |
| --- | --- | --- | --- |
| 1 | Remove the `numRuns: 50` override in `to-machine-config.prop.test.ts` | Closed | A grep for `numRuns` finds nothing in `packages/**/*.ts`. The override is gone. `fcConfig()` can no longer be overridden there. |
| 2 | `cloneJson` must use `structuredClone` | Closed | `test/pack-fixtures.ts:14-15`: `return structuredClone(v);`. The comment at 12-13 gives the reason. |
| 3 | Validator and `formatMessage` must agree (stray `{`, `{count}` on `asap`) | Closed for the validator. The view part is optional and still open. | `format-message.ts:6` defines `TOKEN`. `format-message.ts:12-15` defines `hasStrayBrace`, which uses the same `TOKEN`. `validate-text.ts:261` calls it. `validate-text.ts:136-143` adds the `deadlineAsap` role with no placeholders. `validate-text.ts:167` assigns the role from `rule === 'asap'`. The views still return an error for the whole list when one item fails (`pack-view.ts:55` and `:83`). The first verdict marked per-item skipping as optional and owner-gated. |
| 4 | Remove or source the absolute claims in shipped copy | Closed for IN and GB. One US line is sourced. | A case-insensitive grep of `in.json` and `gb.json` for "never", "must", "safe" and "guarantee" finds no absolute claim in the en, te or hi message text. The only hits are red-flag keywords: `in.json:194`, `gb.json:143`. It also finds the Hindi "any time" in `in.json:270`, which is harmless. The Telugu phrase "అనేది చట్టంలో లేదు" is no longer present. `us.json:136` still says "Government agencies never demand payment by gift card, crypto or wire." Its script has an FTC source at `us.json:105`, so this is cited. |
| 5 | Retitle tests so IDs match `requirements.md` | Closed | `validate-source.prop.test.ts:287-386`: industry-body tests are now titled R10.5. This matches `requirements.md:140-141`. R10.3 tests are at `validate-meta.prop.test.ts:260-281`. R10.4 tests are at `:376` and `:385`. |
| 6 | Edge-value and fixed-example coverage in the core tests | Closed | `validate-ref.prop.test.ts:292-296` has `EDGE_INPUTS` (empty, `__proto__`, `constructor`, emoji). `:324-327` covers prototype names. `:333-356` covers NaN, ±Infinity and -0. `civil-date.prop.test.ts:330-340` has `EDGE_DATE_STRINGS` (`__proto__`, emoji, Arabic-Indic and full-width digits, NUL, 10,000 characters). `:373-395` covers -0, NaN and ±Infinity. Deep arrays and empty keys do not apply to these string and number functions. |
| 7 | Written owner decisions: (a) the `draft`/`ready` meaning, (b) a note under R1.1 | Partly closed | `gb.json:6` is now `"status": "draft"`, which resolves the GB half. `in.json:6` is still `"ready"` while its critical steps carry `needs-official-url` (`in.json:19,26,33,48`). `requirements.md:189-194` records owner decisions 3, 4, 6 and 7 but still lists the `draft` marker as "Needs owner decision" (about line 192). I found no written R1.1 note about markers. I did not read `design.md` in this pass, so a decision may be recorded there. I did not find it. |

## New findings

### Blocker

None found.

### Major

None found.

### Minor

**N1. The agreement test claims "exactly" but covers only the contact role.**
- `validate-messages.prop.test.ts:246-249`: the generator builds text for `CONTACT_KEY_A` only, with params `{ value }`.
- The deadline role (`{count}`) and the `asap` role are covered only by fixed examples.
- I traced the logic by hand and found no case where validation and `formatMessage` disagree:
  - Stray `{`, `{}`, `{{` and `{a-b}` are rejected by both.
  - A lone `}` is accepted by both.
  - A role-forbidden name is rejected by both, because the views only supply `value` for contacts and `count` for non-asap deadlines.
- Fix: also generate the `count` role and the `asap` role in a property. The title should say "contact texts", not "exactly".

**N2. The new R10.3 tests duplicate the older META-5 tests.**
- `validate-meta.prop.test.ts:260-281` repeats the checks at `:225-247`. The third R10.3 test (`:278-281`) is identical to the third META-5 test.
- It is not a tautology and it can fail, because `has(build(...), 'PACK-META-5')` calls the real validator. It adds little over the existing tests.
- R10.3 says the helpline must be "a phone number with a source". `validate-meta.ts:40-42` only checks the contact type and the source record, not that the value looks like a number. No test covers a `phone` contact whose value has no digits. This was m11 in the first review and is still open.

**N3. Both R10.4 tests can fail but partly overlap the META-8 property.**
- `validate-meta.prop.test.ts:376-384` has fixed examples at 89, 90, 91 and 400 days. This matches `requirements.md:139` ("older than 90 days") and has a real boundary.
- `:385-396` generates 91 to 800 days. It checks that the issue has the right shape, that the date string does not appear in the issues, and that build mode passes. This partly duplicates `:344-355` (META-8, 0 to 400 days). The extra shape and no-value check is useful.
- Both use `dayOffset` (a fixture helper) and `releaseReadyPack()`. I did not read `dayOffset`. The oracle is the number 90, so the tests are not copies of the code.

**N4. `hasStrayBrace` can add a second PACK-MSG-2 issue for the same text.**
- `validate-text.ts:259-261`: a role mismatch and a stray brace both push PACK-MSG-2 with the same path. Example: `{{count}` in a contact text.
- This is cosmetic and uses up the 200-issue cap faster. The first review (m10) flagged the same pattern for scam-script sources.

**N5. One bad message still drops every contact view.**
- `pack-view.ts:55` and `:83` return `err(issues)` when any item fails. The helpline view is lost with it.
- The validator now blocks the two known causes, so this only fires for a pack that skipped validation or lacks a locale table.
- It stays a reliability risk (non-negotiable 1). I recommend the owner decide, and I do not treat it as a defect of this change.

**N6. IN is `ready` with unsourced critical steps and a `-draft` version.**
- `in.json:5-6` and the markers at `in.json:19,26,33,48,130,159,169,179,189,199`.
- Item 7 is still partly open. No UI calls `listCountries` yet, and the release gate is T-117.

### Checks against R5.2, R12.1 and R4.3

- **Does validation reject what `formatMessage` rejects?**
  - Yes, as read. Both use the same `TOKEN`: `format-message.ts:6` for the formatter, and `:12-15` for `hasStrayBrace`, which `validate-text.ts:261` calls.
  - `placeholdersOf` (`validate-text.ts`, regex `\{([^{}]*)\}`) plus the role table covers the "unknown name" case. The role lists match what `pack-view.ts` passes in. Contacts get `value` and non-asap deadlines get `count`.
- **The reverse: can a message fail validation but format fine?** Yes, by design, in one direction. A message with `{value}` on a title or fact key is rejected by the validator, but no view formats those keys. This is stricter and safe.
- **R4.3:** the `asap` rule gets no `count` in `pack-view.ts`, and the validator now rejects `{count}` on that role. The tests at `validate-messages.prop.test.ts` (R4.3 pair, after `:259`) and `pack-view.prop.test.ts` (`R12.1` asap test) pin this. The second R4.3 test also changes the rule and checks the allowance follows it, so it is not a mirror of the key.
- **Fixed examples:** `STRAY_BRACE_EXAMPLES` (`validate-messages.prop.test.ts:227-228`) gives pinned regressions. The lone `}` test confirms the validator does not over-reject.
- **Mirror and tautology check:** I found none in the new tests. The oracle in the agreement test is the real `formatMessage` result, which is the other side of the requirement. This is a valid comparison, not a copy of the validator.

## Records the owner must still provide

- The item 7 note (the `draft`/`ready` meaning and the R1.1 wording), written by the owner and not by an agent.
- The exact commands are `npm run check` (paste the output) and a green CI run.

Verdict as read, not run; a green CI run is still required.

FAIL

Reasons:
- Items 1, 2, 3 (validator side), 4, 5 and 6 are closed as read. I found no Blocker or Major defect in the changed code.
- Item 7 is only partly closed. `in.json:6` is still `"ready"` with unsourced critical steps, and I found no written owner decision. This is an owner step, not a code fault.
- Per my rule "if unsure, FAIL", I cannot give PASS until the owner records that decision. I did not read `design.md` in this pass, so it may already exist there.
- After the owner records it, a PASS would only need a quick re-check of that note. N1 to N5 are optional and do not block.
