Relayed copy saved by the orchestrator, verbatim, the reviewer agent has no write tool.

# count-architect re-review: country-packs task 7.3 (re-run, T-145)

- Date: 2026-11-16
- Commit: 1741062, branch kiro/country-packs
- Reviewer: count-architect, fresh context, read-only. I did not write this change.
- The owner reports `npm run check` green with 792 tests. I repeat this as reported by the owner and have not verified it. CI has not run.
- Verdict as read, not run; a green CI run is still required.

## Scope
**Read in full or in large part:**
- `.kiro/specs/country-packs/requirements.md`.
- `.kiro/specs/country-packs/tasks.md`.
- `.kiro/specs/country-packs/design.md`, the first 30000 characters only. It was truncated at P15, so P15 onward (including P16 and P17) was not read.
- `docs/evidence/reviews/country-packs-count-architect-2026-11-16.md` (first report).
- `packages/packs/src/registry.prop.test.ts` (full).
- `packages/packs/src/validate-meta.prop.test.ts`, lines 320-400 only.
- `packages/packs/test/pack-fixtures.ts` (via grep of the clone helper).

**Grepped only, so I read matched lines and not whole files:**
- All packs `*.prop.test.ts` files: test titles, `numRuns`, skip/only/todo, JSON round trips, `structuredClone`.
- The core tests `civil-date`, `compute-deadline` and `validate-ref`: edge values and titles.
- The imports of `civil-date.ts`, `deadline-rule.ts`, `compute-deadline.ts` and `validate-ref.ts`.
- The grep of `validate-ref.ts` imports returned nothing visible, so I could not confirm its imports.

**Not read:**
- `docs/evidence/reviews/country-packs-verdict-2026-11-16.md` (first verdict).
- `docs/DECISIONS.md` (D105, D106 and its amendment, D102). I relied on the steering text injected in this session, including the factory-line gates.
- `scripts/hygiene.mjs`, `scripts/hygiene-titles.test.ts`, `registry.ts`, `docs/TRACEABILITY.md`, and the pack JSON files.

## Fixes confirmed from the first review (as read)
- **numRuns:** `grep numRuns` over all `*.ts` returns only `test/fc.ts` (the env-driven default, lines 19-20). The `numRuns: 50` overrides in `to-machine-config.prop.test.ts` are gone.
- **No skip, only, todo or fails** in any file under `packages/**/*.ts` (grepped).
- **`cloneJson`** in `packages/packs/test/pack-fixtures.ts:15` now calls `structuredClone`. Mutated fixtures built with it keep `-0`, `undefined` and `NaN`.
- **R10.3 titles** now exist, in `validate-meta.prop.test.ts:261,271,278`.
- **R10.4 titles** now exist, in `validate-meta.prop.test.ts` (the "fixed examples at 89, 90, 91 and 400 days" test and the build-mode companion).
- **The R10.4 industry-host titles** are now R10.5 (`validate-source.prop.test.ts:288`).
- **Edge-value coverage in core:**
  - `civil-date.prop.test.ts:330-340` has a fixed example list with `''`, `__proto__`, `constructor`, emoji, Arabic-Indic and full-width digits, NUL and a 10,000-character string.
  - `civil-date.prop.test.ts:374-389` covers `-0`, NaN and ±Infinity.
  - `validate-ref.prop.test.ts:288-357` covers `''`, `__proto__`, `constructor`, emoji, line separators, a 100,000-character string, NaN and ±Infinity lengths, and `-0`.
- **Edge values in packs:** `validate-text-misc.prop.test.ts:185-216` has an exact `structuredClone` helper and a pinned `[{"":-0}]` regression. `validate-pack.prop.test.ts:298,319` use `structuredClone`, and `:583-588` include NaN, Infinity and undefined.
- **Registry test (R6.2):** `registry.prop.test.ts:32-36` compares `REGISTRY_FILES` with `readdirSync` of the packs folder. It also checks that there are no duplicates and that every entry has the `xx.json` shape.
- **Core purity (as read):** `compute-deadline.ts`, `deadline-rule.ts` and `civil-date.ts` import only core siblings (`civil-date`, `core-error`, `deadline-rule`, `result`). No `apps/*`, `netlify/functions` or `packs` import was seen, and no I/O. `validate-ref.ts` imports could not be seen.

## Findings

### Major
None.

### Minor
1. **Remaining JSON round trips in test snapshots (gate 2: "use structuredClone, never a JSON round trip").**
   - `packages/packs/src/to-machine-config.prop.test.ts:102,104` (before/after mutation check for `expectMapsFaithfully`).
   - `packages/packs/src/to-machine-config.prop.test.ts:279,288` (log snapshot).
   - `packages/packs/src/pack-view.prop.test.ts:225,228` (`validPack()` mutation check).
   - `packages/packs/src/registry.prop.test.ts:48`: `JSON.parse(JSON.stringify(r.value))` is passed into `validatePack`. `JSON.stringify` gives only a string, so these snapshots compare equal even if `-0` or `undefined` changed. The registry data is plain JSON, so the risk is low, but the rule is stated without exception.
   - Uses of `JSON.stringify` only to search issue text for leaked canary values are not snapshots and are fine.
   - Fix: use `structuredClone` and `toEqual`.

2. **Wrong requirement IDs in titles.**
   - `validate-meta.prop.test.ts:130,131,150,164`: "R6.3 META-1: country must be IN, US or GB", and the META-2 and META-6 tests, carry R6.3. In `requirements.md`, R6.3 is the draft rule. META-1 supports R6.1 (country code matches the registry) and META-2/META-6 have no matching requirement. They still have no home in R1 to R12; the closest is R1.2 or foundation R8.1. Retitle or flag as design-only rules.
   - `validate-pack.prop.test.ts:556`: "R6.3: helplineContact removed with status ready gives PACK-META-5; with status draft the pack is ok" tests R10.3, not R6.3.
   - `validate-meta.prop.test.ts:261-283`: the isPackStale tests carry R10.1, but they test the 90-day rule, which is R10.4. R10.1 is "source with asOf". I saw one at `:285` and others nearby. The META-7 and META-8 titles also carry R10.1 (`:321` onward). The R10.4 tests added are correct, so this is a labelling drift, not a gap.
   - `validate-ref-formats.prop.test.ts:200`: "R3.2: modes must be unique (PACK-REF-2)" carries R3.2. R3.2 is the unknown-mode rule. The design maps PACK-REF-2 to R3 in general; the title ID is wrong or at best loose.
   - `validate-source.prop.test.ts:1` (file header comment) lists R10.4 for PACK-SRC-1/2/4, but the tests there use R10.1, R10.2 and R10.5.
   - Not a traceability gap: R10.3 and R10.4 each have a correctly labelled test. This is an ID-accuracy issue that `npm run trace` would show as misleading coverage.

3. **tasks.md status is stale (`tasks.md`, "Build status" paragraph).**
   - It still says "7.3 (not started, separate step)" and every box is `[ ]`.
   - R7 to R12 are still marked "(proposed)" in `tasks.md` task lines, though `requirements.md` holds the approved text.
   - Task 4.1 says "R10.1 to R10.4"; `requirements.md` now has R10.1 to R10.5.
   - Task 1.2 says `workspace:*`, and the build status says it was replaced by `"@clawback/core": "0.0.0"`. The task text is out of date.
   - The "REGISTRY_FILES / PACKS" deviation is documented in the status paragraph but not in design.md's architecture block (`registry.ts` still lists `PACKS`).
   - Fix after the owner's run: update the status to "implemented, awaiting owner check" and record this review. Do not tick boxes before the owner pastes the stage lines.

4. **Registry test is partly tautological (`registry.prop.test.ts:48`).**
   - `getPack` already returns `validatePack` output, so re-validating the same value adds nothing. The `REGISTRY_FILES` vs folder check (R6.2, `:32-36`) is independent and good.
   - `codeOf` (`:27-29`) copies the `file.slice(0,2).toUpperCase()` convention from the registry.
   - No test adds a synthetic fourth pack, so "no other code change" (R6.1) is checked only by the three existing packs.
   - The fixture file `pack-fixtures.ts` was written by pumpkin-smith (tasks.md says so), while task 4.1 asks for fixtures "written independently of the validator". Many tests use independent oracles to offset this.

5. **Coverage depth I could not confirm.** The edge-value list (deep nesting, emoji, `__proto__`/`constructor` keys) is visible for `validateRef`, civil dates and `scanForDigitRuns`. I did not see it for `validateMessages`, `validateRefFormats` or `validatePack` (no `__proto__`, emoji or deep nesting in the grep of `validate-pack.prop.test.ts` apart from NaN/Infinity at `:583-588`). Earlier review finding 3 may be only partly closed for these three. I cannot call it closed without reading them.

6. **P15 to P17 and the compute-deadline fixed examples not verified.** `design.md` was truncated before P15, so I cannot check P16 and P17 against tests. For P16 the `validate-source.prop.test.ts` P16 tests exist (`:403-430`). For P17 the `active-deadlines.prop.test.ts` titles carry R11.1 and R11.2. I did not re-check the 13-months-from-30-January pinned example in `compute-deadline.prop.test.ts`.

## Counts
- **Confirmed by listing:** `packages/packs/src` has 13 `*.test.ts` files (active-deadlines, format-message, network-guard, pack-view, registry, to-machine-config, validate-messages, validate-meta, validate-pack, validate-ref-formats, validate-source, validate-steps, validate-text-misc). `packages/packs/test` has `must.ts` and `pack-fixtures.ts`, neither a test file. `packages/core/src` has `civil-date`, `compute-deadline`, `deadline-rule` and `validate-ref` prop tests. That makes 4 for this spec; the first review counted 3 and I now see a `deadline-rule.prop.test.ts`.
- **Not confirmed:** the number of test declarations per file (grep output was truncated) and the owner's 792. I will not state a total. Core test files in the directory listing also include earlier foundation tests that I did not attribute.

## R1 to R12 coverage (as read, from titles seen; "grep" means titles seen only in a truncated output)
| Req | Test seen | Evidence |
| --- | --- | --- |
| R1.1 | Yes | P1 in `validate-source.prop.test.ts` header; PACK-SRC-1 tests (grep) |
| R1.2 | Yes | `validate-meta.prop.test.ts:71-112` |
| R1.3 | Yes | `pack-view.prop.test.ts:83,133,160` |
| R2.1 to R2.3 | Yes | `to-machine-config.prop.test.ts` (first review; titles not re-read) |
| R3.1, R3.2 | Yes | `validate-ref.prop.test.ts`, `validate-ref-formats.prop.test.ts:200` (ID loose, see Minor 2) |
| R4.1, R4.2 | Yes | `civil-date.prop.test.ts:374`, `compute-deadline.prop.test.ts` |
| R4.3 | Yes | `compute-deadline.prop.test.ts:437`, `pack-view.prop.test.ts:193` |
| R4.4 | Yes | `compute-deadline.prop.test.ts:526` section (title in header; per-test ID not seen) |
| R5.1 | Yes | `validate-meta.prop.test.ts:184-210` |
| R5.2 | Yes | `format-message.prop.test.ts`, `pack-view.prop.test.ts:87,93,172` |
| R6.1 | Yes | `registry.prop.test.ts:42` |
| R6.2 | Yes | `registry.prop.test.ts:32,38` |
| R6.3 | Yes, but misapplied | `registry.prop.test.ts:55,69` are correct; META-1/2/6 titles are wrong (Minor 2) |
| R7.1, R7.2 | Yes | `validate-text-misc.prop.test.ts:206` (R7.1); R7.2 not re-confirmed |
| R8.1 | Yes | `validate-ref.prop.test.ts:253,273` |
| R9.1 | Yes | `compute-deadline.prop.test.ts` (header) |
| R9.2 | Yes | `compute-deadline.prop.test.ts:538-617` |
| R9.3 | Yes | `validate-source.prop.test.ts:1` (header); not re-read |
| R10.1 | Yes | `validate-source.prop.test.ts:163-205`, `validate-pack.prop.test.ts:157` |
| R10.2 | Yes | `validate-source.prop.test.ts:221-263` |
| R10.3 | Yes (new) | `validate-meta.prop.test.ts:261,271,278` |
| R10.4 | Yes (new) | `validate-meta.prop.test.ts` (89/90/91/400 days) |
| R10.5 | Yes | `validate-source.prop.test.ts:288-386` |
| R11.1, R11.2 | Yes | `active-deadlines.prop.test.ts:50-107` |
| R11.3 | Yes | `pack-view.prop.test.ts:153` |
| R12.1 | Yes | `format-message.prop.test.ts:91`, `pack-view.prop.test.ts:117,205,213,223` |
| R12.2 | Likely | `validate-messages.prop.test.ts:339` area (PACK-MSG-4); title not seen |

## Not checked
- The data in the pack JSON files against the tests.
- `scripts/hygiene.mjs` title pattern.
- `docs/RELIABILITY.md` and `docs/ARCHITECTURE.md` edits (task 7.2).
- The first verdict file.
- The packs-to-core import direction (not opened `to-machine-config.ts` and friends; only core files were grepped).

Verdict as read, not run; a green CI run is still required.

PASS

Reasons:
1. Every blocker and major from the first review is closed as read: no `numRuns` override, `cloneJson` uses `structuredClone`, R10.3 and R10.4 now have correctly titled tests, edge-value fixed lists exist in the core tests, and the R6.2 registry test compares `REGISTRY_FILES` with the folder.
2. No `.skip`, `.only`, `.todo` or `fails` was found in `packages/**`.
3. The core files I could read import only core siblings, so purity and import direction hold as read. `validate-ref.ts` imports and the packs-side imports were not seen.
4. Open minors, none blocking: JSON round trips in `to-machine-config`, `pack-view` and `registry` tests; R6.3 and R10.1 title drift in `validate-meta.prop.test.ts:130-164,284+`, `validate-pack.prop.test.ts:556` and `validate-ref-formats.prop.test.ts:200`; stale `tasks.md` status; an unconfirmed edge-value depth for `validatePack`, `validateMessages` and `validateRefFormats`.
5. Counts: I confirmed 13 packs test files and 4 core test files for this spec. I could not confirm per-file declarations or the reported 792 total.
6. This PASS is a reading pass only, and the review was limited by the truncated design.md and the unopened DECISIONS.md.
