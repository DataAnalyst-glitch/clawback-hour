> Relayed copy. The count-architect agent has no write tool, so the orchestrator saved its reply verbatim on 2026-11-16 (the heading and this note are the only additions). Not edited by the orchestrator.

# count-architect review: country-packs task 7.3

- Date: 2026-11-16
- Commit: fc401b5, branch kiro/country-packs
- Reviewer: count-architect, fresh context, read-only. I did not write this change.
- Verdict as read, not run; a green CI run is still required.

## Scope (files read)
- Spec: `.kiro/specs/country-packs/requirements.md` and `tasks.md`. I did not open `design.md`.
- Source and tests I opened:
  - `packages/packs/src/registry.ts` and `registry.prop.test.ts`
  - `packages/packs/src/to-machine-config.prop.test.ts`, from line 236
  - `test/fc.ts`
- Source and tests I only grepped, so I read matched lines and not whole files:
  - the `*.prop.test.ts` files in `packages/packs/src`
  - the core tests `civil-date.prop.test.ts`, `compute-deadline.prop.test.ts` and `validate-ref.prop.test.ts`
  - `scripts/hygiene-titles.test.ts`
  - `packages/packs/test/pack-fixtures.ts`
- Not read, so I did not review the steering rules, D1-D105 or the scope lock D102 in full. I relied on the steering text injected in this session.
- I did not open `docs/DECISIONS.md` (truncated in context), `design.md`, or `scripts/hygiene.mjs`.
- I did not compare the pack JSON against the tests.
- The core imports/purity of `packages/packs` and the new core files (`packages/core/src/civil-date.ts`, `deadline-rule.ts`, `compute-deadline.ts`, `validate-ref.ts`) were not read. A purity or import-direction PASS cannot be given from this review.

## Count check

**Confirmed by listing:**
- `packages/packs/src` holds 13 test files: active-deadlines, format-message, network-guard, pack-view, registry, to-machine-config, validate-messages, validate-meta, validate-pack, validate-ref-formats, validate-source, validate-steps and validate-text-misc.
- `packages/core/src` holds 3 test files for this spec: civil-date, compute-deadline and validate-ref.
- `scripts/hygiene-titles.test.ts` is the 17th test file for this spec.
- `packages/packs/test` holds only `must.ts` and `pack-fixtures.ts`. Neither is a test file.
- The tasks.md file names match the repo for the core and packs files, with two exceptions. `pack-fixtures.ts` is not a `*.prop.test.ts` file. The packs tests sit in `src/`, not `test/`.

**Visible test declarations (grep output was cut off for the other files):**
- `hygiene-titles.test.ts`: 15
- `civil-date.prop.test.ts`: at least 19
- `validate-ref.prop.test.ts`: at least 13

**Not confirmed:**
- Per-file counts for the 13 packs files and `compute-deadline`.
- The owner's reported total of 771 tests in 59 files. I can only attribute about 17 of the 59 files to this spec.
- No file under `docs/` or `.kiro/specs/country-packs/` contains "771" or "59 files", so I could not compare any documented count.

## Findings

### Major

1. **numRuns lowered** (`packages/packs/src/to-machine-config.prop.test.ts:262` and `:271`).
   - Both properties use `fcConfig({ numRuns: 50 })`.
   - The shared default in `test/fc.ts:6-8` is 100.
   - This breaks factory-line gate 2 ("never lower numRuns") and no-spec-gaming rule 1.
   - Fix: remove the override, or state the reason in a flagged requirement note for the owner.

2. **JSON round trip used for before/after snapshots.** This breaks gate 2 ("use structuredClone, never a JSON round trip").
   - Root helper: `packages/packs/test/pack-fixtures.ts:11`, `JSON.parse(JSON.stringify(v))`.
   - Used as the "before" snapshot at `validate-steps.prop.test.ts:85` and `:281`, `validate-ref-formats.prop.test.ts:223-224`, `active-deadlines.prop.test.ts:84`.
   - Also: `registry.prop.test.ts:48`.
   - Also used to build mutated fixture packs (`validate-source.prop.test.ts:100,124,413,430`, `validate-meta.prop.test.ts:61,222`), so those packs silently drop `-0`, `undefined` and `NaN`.
   - By contrast, `validate-text-misc.prop.test.ts:189` and `validate-pack.prop.test.ts:298,319` use `structuredClone` correctly.
   - Fix: make `cloneJson` call `structuredClone`.

3. **Edge-value rule not met for the core tests.** Gate 2 requires -0, NaN, ±Infinity, empty string, empty-key objects, `__proto__`/`constructor` keys, long strings, unicode/emoji, and empty and deep arrays.
   - I grepped `civil-date.prop.test.ts` and `validate-ref.prop.test.ts`. I found no NaN, Infinity, -0, `__proto__` or `constructor`, and no emoji in either file.
   - `civil-date.prop.test.ts:208` uses `fc.string({ maxLength: 20 })`. That is short and, by fast-check default, ASCII.
   - `validate-ref.prop.test.ts` uses `fc.string` and `fc.anything()` at line 236 area, with only a few fixed long strings (`'1'.repeat(65)` at `:155`, `'Qx9'.repeat(30)` at `:267`) and line-break characters at `:8`.
   - There is no fixed "edge-value examples" list in either file.
   - Edge values that are covered:
     - `compute-deadline.prop.test.ts:473-566`: NaN, ±Infinity, 2**60.
     - `validate-meta.prop.test.ts:172`: NaN, ±Infinity.
     - `validate-text-misc.prop.test.ts:206-213`: `-0` and an empty key.
     - `validate-steps.prop.test.ts:256-257`: `__proto__` and `constructor` as step keys.
   - Not found in any packs or core file: an emoji or astral-plane example, and a deep-nesting example. `fc.jsonValue({ maxDepth: 5 })` (`validate-pack.prop.test.ts:434`) is the only depth coverage I saw.
   - I also did not see `__proto__` or `constructor` in the `validatePack` property at `validate-pack.prop.test.ts:296-325`.
   - These gaps apply to `validateRef`, `validatePack`, `scanForDigitRuns`, `validateMessages` and `validateRefFormats`.

4. **Traceability gap for R10.3 and R10.4.** The two requirements have no correctly titled test. `docs/TRACEABILITY.md` and `npm run trace` would show either a gap or false coverage.
   - `requirements.md` defines R10.3 as "helpline must be a phone with a source unless draft".
   - It defines R10.4 as "release rejects `lastVerified` older than 90 days".
   - The 90-day tests carry R10.1: `validate-meta.prop.test.ts:261,272,281,290,353`.
   - The helpline tests carry R5.1 (`validate-meta.prop.test.ts:221`) and R2.1 (`to-machine-config.prop.test.ts:147,153,159`).
   - Tests titled R10.4 are about industry hosts (`validate-source.prop.test.ts:288,305`), which is R10.2/R10.5.
   - Fix: retitle so each ID matches `requirements.md`.

### Minor

5. **Wrong requirement IDs in titles (wording drift).**
   - `validate-meta.prop.test.ts:131` carries R6.3 for "country must be IN, US or GB". R6.3 is the draft rule.
   - The R10.4 titles at `validate-source.prop.test.ts:288,305` are described in finding 4.

6. **Spec text still marks approved requirements as "proposed".** `tasks.md:64,95,105,115,123,131,139,165,170,175,180,191,212` say "(proposed)" for R7 to R12. `requirements.md` (owner decisions of 15 Nov) already holds the approved text.
   - `tasks.md:115` says "R10.1 to R10.4". `requirements.md` now has R10.1 to R10.5.
   - `tasks.md:18-20`: Build status says 7.3 is "not started". All boxes are still `[ ]`. That is consistent with "owner has not run it", but the line needs updating after this review.

7. **Possible tautology in the registry test** (`registry.prop.test.ts:48`).
   - `getPack` (`registry.ts:20-23`) already returns the output of `validatePack(..., { mode: 'build' })`.
   - The test revalidates that same value, so it proves nothing new.
   - It also uses the JSON round trip (finding 2).
   - What the file does check independently is good: `REGISTRY_FILES` against `readdirSync` of the packs folder (`:32-35`, R6.2) and `listCountries` against the draft/ready status (`:62-71`, R6.3).
   - Weakness: the file code in `codeOf` (`:27-29`) copies the `registry.ts` convention (`file.slice(0,2).toUpperCase()`).

8. **One more mirror risk.**
   - The shared fixtures (`packages/packs/test/pack-fixtures.ts`) were written by pumpkin-smith, the same author as the code under test (`tasks.md:20` says so).
   - `tasks.md:114` requires them to be "written independently of the validator".
   - Partial mitigation: many tests use independent oracles (`validate-source.prop.test.ts:263`, `validate-text-misc.prop.test.ts:64`, `format-message.prop.test.ts:62`, `civil-date.prop.test.ts:109` Zeller).

9. **No test exercises `REGISTRY_FILES` against the `BUNDLED` list in `registry.ts:7-13`** directly. `getPack` returns `PACK-SHAPE-1` for a missing entry, so the R6.1 test would fail. The test does cover it, but only indirectly.

10. **R6.1 "no other code change" is only tested through the existing three packs.** No test adds a synthetic fourth pack.

### Confirmed good (as read)
- No `.skip`, `.only`, `.todo`, `xit` or `xtest` in the files I grepped. The only `numRuns` override is the one in finding 1.
- All test titles in the grepped files begin `country-packs R<x.y>:`, except `network-guard.test.ts:4`, which is a foundation test (`foundation R2.3:`) and is acceptable.
- Pinned regression examples exist: `validate-text-misc.prop.test.ts:206` (`[{"":-0}]`), `validate-steps.prop.test.ts:138-147`, `validate-meta.prop.test.ts:78`, `civil-date.prop.test.ts:258,281,294`, `compute-deadline.prop.test.ts` (per tasks.md). I did not see the 13-month-from-30-January example in the output I read beyond `civil-date.prop.test.ts:281`.
- Requirement IDs I confirmed have tests: R1.1, R1.2, R1.3, R2.1, R2.2, R2.3, R3.1, R3.2, R4.1, R4.2, R4.4, R5.1, R5.2, R6.2, R6.3, R7.1, R7.2, R8.1, R9.1, R9.3, R10.1, R10.2, R10.5, R11.1, R11.2, R11.3, R12.1, R12.2.
- Requirement IDs I could not confirm: R4.3 and R9.2 (not in the visible, truncated grep output; `compute-deadline.prop.test.ts:541-566` has invalid-input tests but I did not see their titles), R10.3 and R10.4 (see finding 4), P13-style "reaches BOUND" for registered packs (found at `to-machine-config.prop.test.ts:304`, titled R2.1).

## Verdict
Verdict as read, not run; a green CI run is still required.

FAIL

Reasons:
1. `numRuns` lowered from 100 to 50 at `to-machine-config.prop.test.ts:262,271`.
2. JSON round-trip snapshots in `pack-fixtures.ts:11` and its callers (gate 2).
3. Edge-value coverage missing for the core and packs properties (no emoji, no deep arrays, no `__proto__` in the generic properties; finding 3).
4. R10.3 and R10.4 have no correctly titled test (finding 4).
5. Test counts could not be checked against the owner's 771 / 59 figures.
