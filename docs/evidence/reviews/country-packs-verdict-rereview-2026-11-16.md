# grim-judge re-review verdict: country-packs task 7.3 (T-145)

- Date: 2026-11-16
- Commit: 1741062, branch kiro/country-packs
- Judge: grim-judge. I did not write or review this change as an author. I cannot run anything.
- Command run: none. Result: none. The owner's "npm run check green, 792 tests" is an owner statement that I have not verified. CI has not run (no PR).
- Basis: the first verdict (`country-packs-verdict-2026-11-16.md`, FAIL), the three re-review reports, and my own reading of the source below.

## Reports received

| Report | File | Ends in |
| --- | --- | --- |
| night-watch (safety) | `docs/evidence/reviews/country-packs-night-watch-rereview-2026-11-16.md` | FAIL |
| count-architect (architecture) | `docs/evidence/reviews/country-packs-count-architect-rereview-2026-11-16.md` | PASS |
| safety-review skill (not one of the two keys) | `docs/evidence/reviews/country-packs-safety-review-rereview-2026-11-16.md` | PASS |

All three are relayed copies saved by the orchestrator. I treat them as written by the named reviewers and cannot confirm that independently.

Two-key rule: night-watch ends FAIL, so the rule gives no plain PASS. The agent-team rule lets me go higher only if I verify from source and `docs/DECISIONS.md` that its only reason is answered by a recorded owner decision. I did (claim 4 below).

## Files I read myself

- `packages/packs/src/format-message.ts` (all), `validate-text.ts` (about lines 111-280), `pack-view.ts` (all), `registry.ts` (grep of `status`).
- `packages/packs/test/pack-fixtures.ts` (grep), `test/fc.ts` (all, repo root).
- `packages/packs/src/validate-messages.prop.test.ts` (lines about 200-350).
- `packages/packs/src/to-machine-config.prop.test.ts` (lines 96-116).
- Greps over `packages/**/*.ts` for `numRuns`, `.skip`, `.only`, `.todo`, `.fails`, `fcConfig(` with arguments, `JSON.stringify`, `JSON.parse(JSON.stringify`.
- Greps of the test titles in `validate-source`, `validate-meta`, `validate-pack` and `validate-ref-formats` prop tests, with `requirements.md` (R1, R3, R6, R10 lines).
- `docs/DECISIONS.md` lines 384-392 (D106 and its 16 Nov amendment).
- `packages/packs/in.json`, `gb.json`, `us.json`: grep of `status`, `version`, `lastVerified`, `needs-official-url`, absolute words, and the en/te/hi `fact.*` and `deadline.*` message lines of `in.json`.

Not read by me: `design.md` and `tasks.md` bodies, core test files (`civil-date`, `validate-ref`), the contact `source.url` blocks in the packs, `validate-meta.ts`, `validate-pack.prop.test.ts` bodies, `docs/facts.json`. Where a result depends on these, it says so.

## Claims I checked

| # | Claim | Result | Evidence |
| --- | --- | --- | --- |
| 1 | night-watch item 3: the validator and `formatMessage` now agree (stray `{`, `{count}` on `asap`) | **Confirmed.** The reviewer's "N1" (agreement test covers the contact role only) is also right. | `format-message.ts:6` defines `TOKEN` (`{name}` or a lone `{`). `format-message.ts:12-15` defines `hasStrayBrace` on the same `TOKEN`. `validate-text.ts:261` calls it and raises PACK-MSG-2. `validate-text.ts:136-144` adds role `deadlineAsap` with no placeholders; `validate-text.ts:167` picks it when `rule === 'asap'`; `pack-view.ts:66-67` sets `count` only when the rule is not `asap`. I traced by hand: `{`, `{}`, `{{value}`, `{a-b}`, `{é}` are rejected by both sides; a lone `}` is accepted by both (`validate-messages.prop.test.ts` lone-`}` test). Role-forbidden names are rejected by the validator (`validate-text.ts:258-260`) and would fail in the view. I found no input where they differ. The property "validation rejects exactly the contact texts that formatMessage rejects" (`validate-messages.prop.test.ts`, title with "(agreement)") builds text for `CONTACT_KEY_A` only with `{ value }`. The `count` role and the `asap` role are pinned by fixed examples, not generated. So the word "exactly" is wider than the generator. Not a defect in the code. The first-verdict "optional" part is still open: `pack-view.ts:55` and `:83` return `err(issues)` for the whole list when one item fails, so one bad message still drops the helpline view. The validator now blocks both known causes. |
| 2 | count-architect minor 1: JSON round trips remain in tests | **Confirmed, with a scope note.** | `registry.prop.test.ts:48`: `validatePack(JSON.parse(JSON.stringify(r.value)))`, a real round trip. `pack-view.prop.test.ts:225,228`, `to-machine-config.prop.test.ts:102,104` and `:279,:288`: `JSON.stringify` strings used as before/after snapshots. A string snapshot turns `-0` into `0`, `NaN` into `null` and drops `undefined`, so a mutation of those values would go unseen. Factory-line gate 2 says "use `structuredClone`, never a JSON round trip" with no exception. Risk is low: the packs are plain JSON data. It matters only because the first verdict failed the same pattern in `cloneJson`, and the fix is small (`structuredClone` plus `toStrictEqual`). The `JSON.stringify` calls that only search issue text for leaked canaries (`validate-pack.prop.test.ts:486,516`, `validate-meta.prop.test.ts:392,430` and others) are not snapshots and are fine. Round trips also exist in core tests (`canonical-json.prop.test.ts:52,251`, `reduce-case.prop.test.ts:97`, `parse-log.prop.test.ts:15`, `case-machine.model.prop.test.ts:243`, `verify-chain.dup.test.ts:60`). They belong to the foundation spec, I did not check whether this commit touched them, and some test JSON semantics on purpose. I leave them out of this verdict. |
| 3 | count-architect minor 2: wrong requirement IDs in titles | **Confirmed.** | `requirements.md` R6.3 (line 95-97) is the draft-not-selectable rule, R3.2 (line 54-56) is the unknown-mode rule, R10.1 is a source with `asOf`, R10.3 (line 137-139) is the helpline phone, R10.4 (line 139) is the 90-day rule. Titles that disagree: `validate-meta.prop.test.ts:130,150,164` ("R6.3" on META-1, META-2, META-6); `validate-ref-formats.prop.test.ts:200` ("R3.2" on PACK-REF-2 unique modes); `validate-pack.prop.test.ts:556` ("R6.3" on a test that checks the helpline rule, R10.3); `validate-pack.prop.test.ts:569` ("R10.3" on "a draft pack fails release", which is R6.3); `validate-meta.prop.test.ts:285-314` (isPackStale tests titled R10.1; the rule is R10.4). The R10.5 retitle in `validate-source.prop.test.ts:288-386` is correct. R10.3 and R10.4 now each have correctly titled tests (`validate-meta.prop.test.ts:261,271,278`; the 90-day tests around `:392`). The effect is misleading `npm run trace` coverage, not a missing test. |
| 4 | night-watch item 7 (and its only reason for FAIL): is it closed by a recorded owner decision? | **Closed.** night-watch did not read `DECISIONS.md`; the decision is there. | `docs/DECISIONS.md:385-389` is D106 as first approved (ready needs no marker on critical steps and a non-draft version) and says the data change was not applied because of the registry test (T-146). `docs/DECISIONS.md:392` is "Amended 16 Nov 2026 (owner decision, closes T-146)". "Ready" now means app-showable: (a) every claim is sourced or neutral, (b) every helpline contact has an official URL, (c) `lastVerified` within 90 days. The no-marker and non-draft-version tests move to the release gate T-147 (target 28 Nov 2026). The amendment says it replaces those two parts of D106 and that the original text is left as written. Data matches: `in.json:5-7` is `0.2.0-draft`, `ready`, `2026-11-06` (10 days old on 2026-11-16); `gb.json:5-6` is `0.2.0-draft`, `draft`; `us.json:5-6` is `0.2.0-draft`, `draft`. No `needs-official-url` marker sits in the contacts block of `in.json` (markers are at lines 19, 26, 33, 48, 130, 159, 169, 179, 189, 199, 211, which are steps, one deadline, scam scripts and the packet source). `registry.ts:27` lists only `ready` packs, so IN is selectable. Not verified by me: that each of the six India contacts has an official URL (I did not read those blocks; the safety re-review says they do, citing F1, F5, F6, F9, F11). night-watch's own closing note says a PASS would need only the owner's recorded decision. It is recorded. |
| 5 | Safety claims: unsourced absolute claims, status, te/hi vs en | **Confirmed for in.json and gb.json; us.json partly read.** | In `in.json:227-233` (en) every `fact.*` card is the neutral "These signs can point to a scam. Check with your bank or an official channel before you act." or "...investment scam. Check before you pay." te (`:249-255`) and hi (`:271-277`) say the same, sentence for sentence, and add no claim. The Telugu "not in law" sentence is gone. `deadline.bankZeroLiability` (`in.json:227`, te `:249`, hi `:271`) states the RBI scope ("third-party breach"), uses "You may want to" and ends with "Check with your bank whether it applies". `deadline.report1930` (`in.json:228`) says "Acting in the next few minutes helps most", which is the tone rule's own approved sentence, and its source is still a marker (`in.json:130`). An absolute-word grep over all three packs finds only: `us.json:136` ("Government agencies never demand payment by gift card, crypto or wire."), and red-flag keyword lists (`gb.json:143` "safe account", `in.json:194` "guaranteed returns"). No "must", no recovery promise, no "safe" used as assurance. `us.json:136` is an unqualified "never"; the safety re-review says it cites an official FTC page (F13). I did not read `us.json`'s source block for that script, so I leave it as "sourced per the safety re-review". It is a draft pack. GB and US have `locales: ["en"]` only (`gb.json:9`, `us.json:9`), so te/hi comparison applies to IN only. |
| 6 | No assertion weakened, no `numRuns` override, no skip/only | **Confirmed as read.** | A grep for `numRuns` over `packages/**/*.ts` finds no match. The only `numRuns` is the env-driven default in `test/fc.ts:21-22` (100). A grep for `fcConfig(` with any argument finds no match, so nothing overrides it. Greps for `.skip`, `.only`, `.todo`, `.skipIf` and `.fails` find no match in `packages/**`. `pack-fixtures.ts:14-15` is `return structuredClone(v);`. I compared no old test body with a new one, because I had no diff. "No assertion weakened" is therefore as far as the greps and the two test files I read go, not a diff check. The reviewers' statements agree. |
| 7 | count-architect gap: edge-value depth for `validateMessages`, `validateRefFormats`, `validatePack` | **Partly confirmed; settled below.** | A grep of `packages/packs/src/*.test.ts` for `__proto__`, `constructor`, emoji, `repeat(`, `-0`, `NaN`, `Infinity` finds: `validate-text-misc.prop.test.ts:185-215` (`structuredClone` helper and a pinned `[{"":-0}]` example for `scanForDigitRuns`); `validate-meta.prop.test.ts:172` (NaN, ±Infinity, `undefined`); `validate-steps.prop.test.ts:256-257` (`__proto__`, `constructor` keys); `validate-pack.prop.test.ts:583-588` (NaN, +Infinity, `undefined`). Nothing for `validateMessages` (`validate-messages.prop.test.ts` has brace and placeholder examples only, no `__proto__`/`constructor` catalog keys, emoji, long text or deeply nested input) and nothing for `validateRefFormats` (`validate-ref-formats.prop.test.ts`). `validatePack` has numbers and `undefined` but no prototype keys, emoji or long strings in what grep shows. Gate 2 asks for these values in every property over arbitrary data. See item 3 of "Fix before the pull request". |

## Verdict

**PASS WITH CONDITIONS**

- Blockers and majors from the first verdict are closed as read: items 1, 2, 3 (validator side), 4, 6 and 7(a). Item 5 is partly closed. Item 7(b) is an owner-written wording note and does not block.
- night-watch's only reason for FAIL (item 7) is answered by `docs/DECISIONS.md:392`. I say so plainly: that is the sole ground on which I go above its FAIL. I did not set aside any other night-watch finding. Its minors N1 to N6 are accepted as minors and sit under "Can wait".
- I found no new blocker or major in the code. The conditions below are small test-only edits that the owner's own gate 2 and the first verdict already require. They are conditions, not a re-open of the review. Meeting them needs the owner's `npm run check` and a look at the changed lines only; a full third review is not needed.
- The verdict stays "as read". CI has not run. I did not run or diff anything.

## The 7 items of the first verdict

| # | Item | State | File and line |
| --- | --- | --- | --- |
| 1 | Remove the `numRuns: 50` override | **Closed** | No `numRuns` in `packages/**/*.ts`; default only at `test/fc.ts:21-22`; no `fcConfig(` with an argument. |
| 2 | `cloneJson` uses `structuredClone` | **Closed** (other round trips remain, see fix 2) | `packages/packs/test/pack-fixtures.ts:14-15`. |
| 3 | Validator and `formatMessage` agree | **Closed for the validator.** Per-item view skipping is optional and open (owner design call). | `format-message.ts:6,12-15`; `validate-text.ts:136-144,167,258-261`; `pack-view.ts:55,66-67,83`. |
| 4 | Remove or soften unsourced absolute claims | **Closed** for IN and GB; US `fact.govImpersonation` kept as a sourced absolute (not fully verified by me) | `in.json:227-233,249-255,271-277`; `gb.json:189-193`; `us.json:135-138`. |
| 5 | Titles match `requirements.md` | **Partly closed.** R10.5, R10.3 and R10.4 are fixed. Mislabels remain. | `validate-meta.prop.test.ts:130,150,164,285-314`; `validate-pack.prop.test.ts:556,569`; `validate-ref-formats.prop.test.ts:200`. |
| 6 | Edge values and fixed examples in the core tests | **Closed as relayed by both reviewers; not read by me.** Packs-side depth is a separate gap (fix 3). | `civil-date.prop.test.ts:330-395`, `validate-ref.prop.test.ts:288-357` (reviewers' lines). |
| 7 | Owner decisions: (a) meaning of draft/ready, (b) R1.1 note | **(a) Closed. (b) Open, wording only.** | (a) `docs/DECISIONS.md:392`; `gb.json:6`; `in.json:6`; `registry.ts:27`. (b) `requirements.md:27-28` and P1 at `:166` still say every contact and deadline has a `sourceUrl`, with no note on the build-mode marker. |

## Fix before the pull request

1. **Minor. Retitle the mislabeled tests; do not touch assertions.** Files and lines: `validate-meta.prop.test.ts:130,150,164` (META-1, META-2, META-6: not R6.3), `:285-314` (the 90-day tests: R10.4, not R10.1); `validate-pack.prop.test.ts:556` (R10.3, not R6.3) and `:569` (R6.3, not R10.3); `validate-ref-formats.prop.test.ts:200` (PACK-REF-2 is not R3.2; use the design-only rule id or the closest requirement and say so). Maps to count-architect minor 2 and first-verdict item 5. Check the requirement text in `requirements.md` before choosing each ID. If a rule has no requirement, name the rule id and no R-number rather than a wrong one.
2. **Minor. Replace the remaining JSON round trips in packs tests with `structuredClone`.** `registry.prop.test.ts:48`; `pack-view.prop.test.ts:225,228`; `to-machine-config.prop.test.ts:102,104,279,288`. Take the "before" copy with `structuredClone(x)` and compare with `toStrictEqual`. Maps to count-architect minor 1 and factory-line gate 2. Do not change what each test asserts.
3. **Minor (test-only). Add edge-value fixed examples for `validateMessages`, `validateRefFormats` and `validatePack`.** Files: `validate-messages.prop.test.ts` (after the `STRAY_BRACE_EXAMPLES` block), `validate-ref-formats.prop.test.ts`, `validate-pack.prop.test.ts` (near `:583-588`). Include `__proto__` and `constructor` and empty-string catalog keys, an emoji and a very long message, and a deeply nested array. Expect a calm issue list and no throw, not a particular rule where the spec says none. Maps to count-architect "coverage depth I could not confirm" and gate 2. I settle it here as fix-before-PR because it is cheap, test-only, and the owner's gate is explicit; it is not a defect in the validators, as far as I read (`own()` and `isRecord()` are used throughout `validate-text.ts`). If a new example fails, find the cause on the test side or the source side with evidence before changing anything.

Owner commands after these edits (agents cannot run them): `npm run check` (paste the output), then a quick look by night-watch and count-architect on the changed lines only, then a green CI run on the branch.

## Can wait

| Item | Maps to | Where it goes |
| --- | --- | --- |
| Note under R1.1 and P1 that markers are allowed in build mode; written by the owner | first-verdict 7(b) | T-147 (owner note, before the release gate) |
| Release gate: no marker anywhere, non-draft `meta.version`, release-mode validator in `npm run check`. No shipping build may list countries before it exists. | night-watch N6, safety minors 1 and 7 | T-147 (existing, target 28 Nov 2026) |
| Source the golden-hour claim in `deadline.report1930` and the US `fact.grandparent` script; consider naming the FTC beside `us.json:136` | safety minors 1 to 3 | T-147 |
| Industry-body source policy and GB 159, 101 and 7726 sources | safety F-04, F-07 | T-125 / T-147 (existing) |
| Brand and agency names as red-flag keywords; native te/hi review | safety minors 5 and 6 | T-125, T-020, T-143 (existing) |
| Per-item skipping in `contactViews` and `deadlineViews` so one bad message cannot drop the helpline view (a design change, owner decision) | night-watch N5; first-verdict item 3 optional part | Proposed new T-ID "views: keep good items on a bad message" |
| Generate the `count` and `asap` roles in the agreement property, and reword the title ("contact texts", not "exactly") | night-watch N1 | Proposed new T-ID "validator-hardening tests" |
| R10.3 tests overlap the META-5 tests; no test for a `phone` helpline whose value has no digits | night-watch N2, first-verdict m11 | Same proposed T-ID |
| Double PACK-MSG-2 issue for one text (`validate-text.ts:258-261`) | night-watch N4 | Same proposed T-ID |
| Registry test partly re-validates the same value; no synthetic fourth pack; `codeOf` copies the registry convention | count-architect minor 4 | Same proposed T-ID |
| JSON round trips in core tests (`canonical-json`, `reduce-case`, `parse-log`, `case-machine.model`, `verify-chain.dup`) | extension of count-architect minor 1 | Proposed new T-ID "core tests: structuredClone audit" (foundation spec, not this one) |
| `tasks.md` still says "7.3 not started", "(proposed)" for R7 to R12, `workspace:*`; the 792 test count is not attributable | count-architect minor 3 | Post-flight records (factory-line step 6), after the owner's run. I did not read `tasks.md`. |
| `DECISIONS.md:388-389` (original D106 rule) and `:392` (amendment) both stay in the file; a reader must know the amendment wins | my reading | Owner may add a one-line pointer; no code change |
| GB and US have no Telugu block | safety F-14 | Accepted: data-only packs (design decision 2) |

## Reviewer claims scored

- night-watch item 3 closed on the validator side: **confirmed** (claim 1).
- night-watch item 7 still open: **wrong as a ground for FAIL**; the decision exists at `docs/DECISIONS.md:392`. Right that no note under R1.1 exists (`requirements.md:27-28`).
- night-watch N5 (one bad message drops all contact views): **confirmed** (`pack-view.ts:55,83`), now unreachable through validated packs.
- count-architect minor 1: **confirmed**; slightly stronger than "low risk" on the gate wording, weaker on real effect.
- count-architect minor 2: **confirmed**, and I found two more mislabels it did not list (`validate-pack.prop.test.ts:569`, `validate-meta.prop.test.ts:285-314`).
- count-architect "no numRuns, no skip/only": **confirmed**, but its cite of `test/fc.ts` under `packages/packs` is wrong; the file is `test/fc.ts` at the repo root.
- safety re-review PASS: **confirmed** for `in.json` and `gb.json`; `us.json` not fully re-read by me.

Verdict as read, not run; a green CI run is still required.

PASS WITH CONDITIONS

Reasons:
- night-watch ended FAIL only because item 7 looked open. `docs/DECISIONS.md:392` records the owner decision (closes T-146), and `in.json:6` ready, `gb.json:6` draft and `us.json:6` draft match it. I rely on that record, not on the reviewer's reading.
- count-architect ended PASS; the safety re-review ended PASS.
- First-verdict items 1, 2, 3 (validator side), 4, 6 and 7(a) are closed as read. Item 5 is partly closed. Item 7(b) is an owner wording note.
- Three test-only edits remain before the pull request: retitle mislabeled tests, replace the remaining JSON round trips, add edge-value examples for three validators. None changes an assertion.
- Nothing in this verdict is a run result. The owner's `npm run check` and a green CI run are still required.
