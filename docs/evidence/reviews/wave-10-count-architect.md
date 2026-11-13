# Wave 10 count-architect report, 2026-11-14

Saved by grim-judge as relayed by the lead; reviewer had no shell and returned it inline.

## Report (verbatim as relayed)

Verdict line: FAIL

BLOCKER 1: scripts/hygiene-titles.test.ts test "foundation R15.2: the exempt path passes without a title and the list gives a reason" (~L63-69) will fail: asserts JSON.stringify(TITLE_EXEMPT).length > exempt.length + 20 while TITLE_EXEMPT in hygiene.mjs (~L71) is a plain array (31 chars vs 47); change TITLE_EXEMPT to entries with a reason field, or give transcripts.test.ts an ID title.

MAJOR 2:
(2) docs/ARCHITECTURE.md breaks R16.5/R16.7: container diagram Rel(web, core, "Calls"), flow A UI --> Act and Red --> UI, and the README container diagram and flow A repeat them; no @clawback/core or packages/core reference under apps/web, so the web shell does not call core today and the edges are not marked planned.
(3) ARCHITECTURE.md Rel(core, packs, "Reads a machine config from"): packages/packs holds only JSON, src/index.ts and a network-guard test, nothing reads packs, and direction reads against core purity; README Architecture L104-105 says packs have "an official source for every value" while steering pack-sources says starter packs are drafts (R16.7).

MINOR 5:
(4) exports-covered check is a whole-word mention (comments/imports count; ok/err/decide match trivially), satisfies letter of R11.4 not "exercised"; gap file is real.
(5) checkDiagrams README check only counts >=3 mermaid blocks and the link substring, not that they are context, container and case flow; TITLE_ID matches an ID in any quoted string.
(6) TITLE_EXEMPT is a hard-coded path in a gate with no decision record; T-072 asks owner.
(7) ARCHITECTURE.md component diagram omits event-hash.ts and read-event.ts.
(8) 6.4 note says no shrunk failure in friction log/journal: reviewer did not open those files (unverified; the lead's test author reported it grepped them).

INFO 3:
(9) model test meets R11.1 and R11.2 (all commands, fc.commands + fc.modelRun, six invariants after every command, independent model in test/log-fixtures.ts), all title IDs exist, all 11 test titles named in RELIABILITY.md exist (R14.4 met).
(10) file-name gate and vitest include patterns match all new tests; ESLint overrides for node: in core tests unverified.
(11) task 9.4 skip reason is true (core package.json has only a typecheck script; no tsx/vite-node/jiti/ts-node; core uses extensionless relative imports; root setup/dev/preview/seed:demo are echo stubs); R19 unmet, unticked. tasks.md notes honest.

Counts: blocker 1, major 2, minor 5, info 3.

FAIL

No deny-rule block.
