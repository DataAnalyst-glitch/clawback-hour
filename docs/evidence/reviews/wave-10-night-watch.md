# Wave 10 night-watch report, 2026-11-14

Saved by grim-judge as relayed by the lead; reviewer had no shell and returned it inline.

## Report (verbatim as relayed)

Verdict line: FAIL

Findings: Blocker 0. Major 1: scripts/hygiene-titles.test.ts test 'foundation R15.2: the exempt path passes without a title and the list gives a reason' asserts JSON.stringify(TITLE_EXEMPT).length > exempt.length + 20; TITLE_EXEMPT in scripts/hygiene.mjs (~L66) was the plain array ['scripts/transcripts.test.ts'] (31 chars vs needed 47), so by static reading the assertion fails; fix the code not the test.

Minor 5:
1. hygiene.mjs ~L60-67 TITLE_EXEMPT is a gate exemption chosen outside the spec, documented, tracked T-070(4)/T-072, not owner confirmed.
2. exports-covered.test.ts L9-11, L22-25 whole-word mention check can be satisfied by a comment or import, weaker than R11.4 implies.
3. exports-gap.prop.test.ts ~L74-86 R10.1 property has no assertion in the legal-phase branch (vacuous half).
4. case-machine.prop.test.ts ~L157 line looks over Prettier width (unverified).
5. README.md L15 "the bank must be told within 3 working days" vs legal-safety rule 2 (already T-072(5)).

Info 5: no identifiers, canary or real brands in reviewed test files (fixtures DEMO-*, 0000, example.org); no AI output in reviewed files and Flow B text matches rules; tone neutral and blame-free, no auto-submission wording; status honesty good (Planned, NOT run, 9.4 SKIPPED, nothing ticked); no network, no .env, no secrets.

Not verified: all runtime results; Mermaid rendering; the 3-line type fix near apply-action.prop.test.ts L93 (only L70-110 read); bank-step-critical rule in the model test (configArb not read); full bodies of case-machine.prop.test.ts, case-machine.model.prop.test.ts, test/log-fixtures.ts, test/fc.ts; TODO T-072a text (truncated).

Counts: blocker 0, major 1, minor 5, info 5.

FAIL

Reasons: failing test by static reading; unverified bodies; would expect PASS once the exempt-list test is fixed in code and owner confirms the exemption, with a re-review including the unread test bodies. No deny-rule block.
