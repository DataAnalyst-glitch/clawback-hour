# grim-judge verdict: country-packs task 7.3

- Date: 2026-11-16
- Commit: fc401b5, branch kiro/country-packs
- Judge: grim-judge. I did not write or review this change as an author. I cannot run anything.
- Command run: none. Result: none. This is a reading verdict.

## Reports received

| Report | File | Ends in |
| --- | --- | --- |
| night-watch (safety) | `docs/evidence/reviews/country-packs-night-watch-2026-11-16.md` | FAIL |
| count-architect (architecture) | `docs/evidence/reviews/country-packs-count-architect-2026-11-16.md` | FAIL |
| safety-review skill | `docs/evidence/reviews/country-packs-safety-review-2026-11-16.md` | FAIL |

All three are relayed copies saved by the orchestrator. Each says it is a verbatim relay of the reviewer's reply. I treat them as written by the named reviewers, as the orchestrator states. I could not check that independently.

## Files I read myself

- Core: `packages/core/src/compute-deadline.ts` (lines 30-90), `packages/core/src/validate-ref.ts` (lines 70-105; grep for the rest).
- Packs source: `validate-source.ts` (lines 60-120), `validate-text.ts` (lines 120-180, 215-260), `format-message.ts` (all), `pack-view.ts` (all), `registry.ts` (all), `to-machine-config.prop.test.ts` (lines 240-280).
- Test helpers: `packages/packs/test/pack-fixtures.ts` (lines 1-30), `test/fc.ts` (all).
- Data: `packages/packs/in.json`, `gb.json`, `us.json`, by grep (status, version, source markers, message lines). I did not read them top to bottom.
- Spec: `.kiro/specs/country-packs/requirements.md` (R1.1, R10, reconcile notes, owner decisions), `design.md` (lines 111-112 and the owner-decision table at about lines 370-393), `tasks.md` (grep for markers, 6.1 to 6.4, ND ids).
- Records: `docs/TODO.md` T-125 (line 241), T-117, T-065, T-020.
- Greps across `packages/packs/**` for `numRuns`, `cloneJson` and `JSON.stringify`, and for test titles `country-packs R10.3:` and `R10.4:`.

Not read by me: `validate-meta.ts`, `validate-steps.ts`, `validate-pack.ts`, `civil-date.ts`, `deadline-rule.ts`, `to-machine-config.ts`, most test bodies, `docs/DECISIONS.md` (truncated in context), `docs/facts.json` content. Findings that depend on those are marked "not verified by me".

## Claims I checked

| # | Claim | Result | Evidence |
| --- | --- | --- | --- |
| 1 | night-watch M5: a stray `{` passes the validator but breaks `formatMessage` | **Confirmed** | `validate-text.ts:165` extracts placeholders with `/\{([^{}]*)\}/g`, so an unclosed `{` is never seen (function at `:163`). `format-message.ts:6` has `TOKEN = /\{([A-Za-z0-9_]+)\}\|\{/g`. The second branch matches a lone `{`, `name` is then `undefined`, and the function returns `bad()` (PACK-MSG-2). `pack-view.ts` returns `err(issues)` for the whole list when any one item fails (the last statement of `contactViews` and of `deadlineViews`), so one bad message drops every contact view, including the helpline. Second part also confirmed: `validate-text.ts:138` lets a `deadline` message use `{count}`, but `pack-view.ts:66-68` sets `count` only when the rule is not `asap`, so `{count}` on an `asap` deadline fails at run time. night-watch cites `pack-view.ts:83` for the return. That line is the closing brace of the loop in the file I read, so the line is off by about one. |
| 2a | count-architect 1: `numRuns` lowered to 50 | **Confirmed** | `to-machine-config.prop.test.ts:262` and `:271` both pass `fcConfig({ numRuns: 50 })`. `test/fc.ts:7` defaults to 100, and `fcConfig` applies `...extra` last (`test/fc.ts:23-24`), so the 50 also overrides the `FC_NUM_RUNS` env value. These are the only two `numRuns` hits in `packages/packs`. Factory-line gate 2 says "Never lower `numRuns`". I found no recorded owner exception in the spec files I searched. |
| 2b | count-architect 2: `cloneJson` is a JSON round trip | **Confirmed, with a scope note** | `pack-fixtures.ts:10-12` is `JSON.parse(JSON.stringify(v))`. It is used for "before" snapshots (`validate-steps.prop.test.ts:85`, `:281`; `validate-ref-formats.prop.test.ts:223-224`) and to build mutated packs. The snapshots start from `validPack()`, which is plain JSON data, so little is lost there. The real loss is in `validate-pack.prop.test.ts:100`, `:105-106`, `:117-118`, where generated replacement values (`m.repl`) are cloned: `NaN`, `-0` and `undefined` become `null`, `0` or are dropped before they reach the validator. The factory-line rule is explicit ("use `structuredClone`, never a JSON round trip"), so the finding stands. |
| 3 | night-watch M1 and safety F-06: status `ready` while critical steps carry `needs-official-url` | **Partly right** | Facts confirmed: `in.json:5-6` and `gb.json:5-6` are `"version": "0.2.0-draft"` and `"status": "ready"`; `in.json:19,26,33,48` and `gb.json:19,26,33,51` are critical steps with the marker; `registry.ts:20` validates in build mode and `registry.ts:27` lists a country when it is `ready`. What the reviewers missed: the owner already decided this. `design.md` decision 3 keeps unsourced items as `needs-official-url`; `design.md:112` says build mode allows the marker and release mode rejects it; `tasks.md` 6.1 says "Release mode still fails on the markers, by design"; `pack-sources.md` says draft sources must be replaced "before release"; the release gate in `npm run check` is T-117. `ready` in the design means "has a sourced helpline" (`design.md` "Draft marker"), and IN (`helpline-1930`) and GB (`report-fraud-phone`) have one. The owner-decision list in `design.md` ("Needs owner decision: (a) the draft marker") is still open. No UI consumes `listCountries` yet. So this is not a defect in the code as built. It is an open owner decision with a real exposure once the app wires the registry. |
| 4 | night-watch M2: R1.1 text vs the marker allowance | **Partly right** | `requirements.md:26-27` still says reject at build time "IF any contact or deadline lacks a `sourceUrl`". `validate-source.ts` accepts a source with no `url` when `status` is `needs-official-url` (the `urlRaw === undefined` branch, in build mode). Owner decisions 3 and 4 and R10.1/R10.2 (`requirements.md:135-137`) carry the marker rule, and `requirements.md:187-194` records that wording was moved. R1.1 itself was not annotated. The spec contradicts itself on its face. The code follows the later, owner-approved decision. Fix is a one-line note in `requirements.md`, which needs owner approval. |
| 5 | night-watch M3: India working-day count may be later than the bank's date | **Partly wrong** | The rule is as described: `compute-deadline.ts:75` counts a day when `w !== 0 && w !== 6` and it is not in `holidays`, and `in.json` `holidays.dates` is empty (`in.json:133`). But night-watch says "ND-7 open". It is not open. Owner decision 7 in `design.md` approves "Saturday and Sunday are weekends; holidays are empty" and `checkWithBank: true` for every due outcome. `pack-view.ts:80` sets `checkWithBank: true`, and `in.json:228` ends with "Check with your bank." The residual risk (a bank that works some Saturdays) is real, but it was accepted and is mitigated in text. Not a fix-before-PR item. |
| 6 | night-watch M4 and safety F-01 to F-05: unsourced absolute claims | **Confirmed** | `in.json:229` ("Real police never arrest or demand money on a video call"), `:231` ("Banks never ask for your OTP or PIN, or send links to update KYC"), `:234` ("Real jobs never ask you to pay a fee"); Telugu `in.json:251` says "అనేది చట్టంలో లేదు" (it is not in law), `:253`, `:254`; `gb.json:190` ("Your bank will never ask you to move money…"), `:191` ("Never pay a deposit before viewing…"), `:193`. The scam scripts behind these cards carry `needs-official-url` (`in.json:159,169,179,189,199`; `gb.json:139,145,154,160`). `design.md` owner decision 10 says "No unsourced or legal-sounding claims". `legal-safety.md` rule 2 and cite-or-drop apply. I did not read the `us.json` message lines, so F-05 is not verified by me. |
| 7 | count-architect 4: no correctly titled test for R10.3 and R10.4 | **Confirmed for R10.4, partly for R10.3** | `requirements.md:139` defines R10.4 as the 90-day release rule, and R10.5 (line 141) as the industry-body rule. Tests titled `R10.4` are `validate-source.prop.test.ts:288` and `:305`, about industry hosts (R10.5 content). A grep for `country-packs R10.4:` finds nothing else. R10.3 is the helpline-is-a-sourced-phone rule; the only test titled R10.3 is `validate-pack.prop.test.ts:569` (draft fails release), which covers the "unless draft" half. Whether another test covers the 90-day rule under a different ID is the reviewer's claim (R10.1 titles at `validate-meta.prop.test.ts:261-290`), not verified by me. |
| 8 | night-watch m1, m2: `validateRef` fails open on an unparsable pattern, accepts any text in unknown mode | **Confirmed as behaviour, accepted by design** | `validate-ref.ts:89` and `:92` return `unverified-format`. R3.2 asks for this status. Safety rests on `PACK-REF-1/3` and on masking upstream (`safety.md` rule 1). Not a defect in this task. |

## Which findings the owner has already accepted or scheduled

- Marker allowed in build mode, release gate later: `design.md` decision 3 and line 112, `tasks.md` 6.1, T-117.
- Weekends, empty holidays, `checkWithBank`: `design.md` decision 7.
- Industry-body links only as labelled secondary sources: `design.md` decision 4. This answers safety F-04 and F-07 in part (the primary source is still a marker). It does not answer the lack of any official source for GB 101 and 7726.
- Brand-name keywords, English-only contact names, native te/hi review, `spam-7726` type, `asOf` meaning, `bank-block` critical: T-125 and T-020.
- US pack is `draft`, no US phone helpline: decision 3 and T-065.
- Not covered by any record I found: the absolute "never" copy (claim 6), the `numRuns` override, the JSON round trip, the validator/runtime brace mismatch, the R10.4 titles.

## Verdict

**FAIL**

Two-key rule: night-watch and count-architect both end in FAIL, so `agent-team.md` allows no PASS. I also tried to find grounds for PASS WITH CONDITIONS. I do not have them: claims 2a, 2b, 6 and 1 are confirmed in source, and each breaks a written rule (factory-line gate 2, no-spec-gaming, legal-safety rule 2 with design decision 10, reliability rule 1 for the helpline path). None of them was accepted by the owner in a record I could find. The core arithmetic and `validateRef` grammar look correct as read, and several reviewer findings (M1, M2, M3) turn out to be known and owner-approved, which narrows the fix list. The fix list below is short and mostly one-line edits.

## Fix before the pull request

1. **Major. Remove the `numRuns` override.** `packages/packs/src/to-machine-config.prop.test.ts:262` and `:271`. Maps to count-architect 1. Use `fcConfig()` with no override. If the two properties are too slow at 100, record that for the owner and ask; do not lower the number.
2. **Major. Make `cloneJson` use `structuredClone`.** `packages/packs/test/pack-fixtures.ts:10-12`. Maps to count-architect 2. Check the callers at `validate-pack.prop.test.ts:100,105-106,117-118`, which now receive `NaN`, `-0` and `undefined` intact, and confirm the tests still pass. If one fails, find the cause before editing any assertion.
3. **Major. Make the validator and `formatMessage` agree.** `validate-text.ts:134-139` (role table, `deadline: ['count']`) and `:163-165` (`placeholdersOf`); `format-message.ts:6`; `pack-view.ts:66-68` and the final return of `contactViews`/`deadlineViews`. Maps to night-watch M5. Reject a lone `{` or `}` in the validator with the same grammar as `TOKEN`; reject `{count}` on an `asap` deadline; add a pinned regression example for each. Optional and cheaper: let the views skip a failed item and keep the rest, so the helpline contact survives. That optional part is a design change, so ask the owner first.
4. **Major. Remove or soften the unsourced absolute claims, or add an official source.** `in.json:229,231,234` (en), `:251,253,254` (te), plus the matching hi lines; `gb.json:190,191,193`; `us.json` message lines for `fact.techSupport` and `fact.taskJob` (not verified by me). Maps to night-watch M4 and safety F-01 to F-05. Drop "no such thing as" and "not in law" from the Telugu line. Replace "Never pay a deposit" with an unsourced-safe form ("You may want to check the landlord first") or leave the card out until a source exists. Then run the `safety-review` skill again on the changed lines.
5. **Minor. Fix test titles so each requirement ID matches `requirements.md`.** `validate-source.prop.test.ts:287,288,305` carry R10.4 but test R10.5 (industry bodies). Add or retitle a 90-day release test as R10.4 (`requirements.md:139`) and a helpline-phone-with-source test as R10.3 (`requirements.md:137`). Maps to count-architect 4 and 5. Changing a title is not weakening a test; keep the assertions as they are.
6. **Major (conditional). Add edge-value and fixed-example coverage to the core tests.** `packages/core/src/civil-date.prop.test.ts:208` and `validate-ref.prop.test.ts:155,267` per count-architect 3. Not verified by me. Factory-line gate 2 requires `-0`, `NaN`, `±Infinity`, empty string, `__proto__`/`constructor` keys, long strings, emoji and deep arrays in properties over arbitrary data. web-weaver confirms by grep first. If the gap is real, add the values and a fixed examples list; do not lower `numRuns`.
7. **Owner decision, recorded in writing before the PR.** (a) The `draft`/`ready` meaning and whether IN and GB may be `ready` while their critical steps carry markers (`in.json:5-6`, `gb.json:5-6`, `registry.ts:20,27`; `design.md` "Needs owner decision (a)"). Maps to night-watch M1 and safety F-06, F-07. (b) A note under R1.1 that markers are allowed in build mode (`requirements.md:26-27`). Maps to night-watch M2. The owner writes both; neither is changed by an agent.

## Can wait

| Item | Maps to | Where it goes |
| --- | --- | --- |
| Wire the release-mode check into `npm run check` and into any build that lists countries | night-watch M1 | T-117 (existing). Add a note: no UI may call `listCountries` for a shipping build before this exists. |
| India working-day source, Saturday handling, holiday data | night-watch M3 | Proposed new T-ID "verify RBI working-day wording and holiday source in docs/facts.json". Owner decision 7 stays in force until then. |
| Brand names as keywords, English-only contact names, native te/hi review, `spam-7726` type, `asOf` meaning, `bank-block` critical | safety F-11, F-12, F-15; night-watch m14 | T-125, T-020 (existing) |
| GB 101 and 7726 lack any official source; owner call on industry-body pages (F14) | safety F-04, F-07 | T-125; proposed new T-ID "GB contact sources" |
| `fact.wireRecall` and US contact sources (F30, F31, F42) | safety F-10 | T-065 (existing) |
| RBI 3-day window scope (F5: third-party breach) | safety F-08 | Proposed new T-ID "state the F5 scope in `deadline.bankZeroLiability`" |
| Validator hardening: future `lastVerified`, ASCII-only digit scan, key leaking into issue path, unbounded `anchorAt`, array copy in `validateRef`, DST for GB | night-watch m3, m4, m5, m6, m7 | Proposed new T-ID "country-packs validator hardening" |
| Weak assertion at `compute-deadline.prop.test.ts:474-481` (accepts two outcomes) | night-watch m3 | Same proposed T-ID. Decide the intended behaviour first, then assert it exactly. |
| Mutation of shared pack objects, wrong rule id `PACK-META-5` for a draft in `to-machine-config.ts:8`, duplicate issues | night-watch m8, m9, m10 | Same proposed T-ID |
| Registry test compares two lists, fixtures written by the same author as the code, no synthetic fourth pack | night-watch m12; count-architect 7, 8, 9, 10 | Proposed new T-ID "registry test independence" |
| No test pins `bank-block`/`call-159`/`call-bank` as critical, and none shows the three bundled packs fail release | night-watch m13 | T-125 (`bank-block` critical decision) |
| `tasks.md` still says "(proposed)" for R7 to R12 and "7.3 not started"; counts 771 / 59 files not attributable | count-architect 6 | Post-flight records step (factory-line step 6). The owner confirms the counts from `npm run check`. |
| GB and US have no Telugu block | safety F-14 | Accepted: data-only packs, `design.md` decision 2 |

## Next commands for the owner (agents cannot run them)

1. After fixes 1 to 6: `npm run check`. Paste the full output.
2. `npm run trace` if it exists on this branch, to confirm R10.3 and R10.4 now have titled tests.
3. A second pass by night-watch and count-architect in fresh contexts on the changed lines only, then grim-judge again.
4. A green GitHub CI run on the branch.

Verdict as read, not run; a green CI run is still required.

FAIL

Reasons:
- Two-key rule: night-watch and count-architect both end in FAIL.
- Confirmed in source: `numRuns` lowered to 50 (`to-machine-config.prop.test.ts:262,271`).
- Confirmed in source: JSON round trip in the shared fixture (`pack-fixtures.ts:10-12`), which drops `NaN`, `-0` and `undefined` from generated mutations.
- Confirmed in source: unsourced absolute and legal-style copy in shipped en, te and hi text (`in.json:229,231,234,251`; `gb.json:190,191`), against design decision 10 and `legal-safety.md` rule 2.
- Confirmed in source: the validator accepts a stray `{` and `{count}` on an `asap` deadline, and the views then fail the whole contact list (`validate-text.ts:138,165`; `format-message.ts:6`; `pack-view.ts:66-68`).
- Narrowed: night-watch M1, M2 and M3 are owner-approved or scheduled (`design.md` decisions 3, 4, 7; T-117); they need a written owner note, not a code change.
