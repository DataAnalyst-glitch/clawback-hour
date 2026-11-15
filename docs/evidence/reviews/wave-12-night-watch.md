# night-watch report: foundation wave 12 (task 8.3, independent review)

Date: 2026-11-15. Branch: kiro/foundation (not verified from `.git`; nobody here may run git). Reviewer: night-watch, run twice in a fresh context each time, relayed by the orchestrator (as in wave 11). The orchestrator wrote this file; the reviewer wrote none. Read-only. Nothing was run. `.env` was never opened. The reviewer cannot see its model name, so the model difference for `packages/core` is not confirmed.

## How this report was built (honest note)

- Run 1 returned a summary only (7 Minor, 6 Info claimed). No file or line numbers came back, so I asked for the full text.
- Run 2 had no memory of run 1, said so, and did not reproduce its list. Run 2 also took a different scope (it included `scripts/transcripts.mjs` because that file was open in the editor, and read `seed-demo.mjs`, `env-guard.mjs`, all hooks, the skill, `.env.example`, `.gitignore`).
- I keep both. Run 2 findings are NW12-01 to NW12-17 (full detail). Run 1 findings are NW12-S1 to NW12-S7 and NW12-SI1 to NW12-SI3, in summary form only (no lines returned). Some overlap; I did not merge them.
- Neither run gave a full review of `scripts/setup.mjs`, `scripts/check.mjs`, `scripts/check-stages.mjs`, `scripts/hygiene.mjs` (run 2 read lines 60 to 220 only) or `scripts/seed-demo.test.ts`, `scripts/setup.test.ts`. Run 1 said it read them but returned no line-level evidence. Treat those as only partly reviewed.
- Run 2 counted "Minor 9, Info 7" but listed 8 Info items (NW12-10 to NW12-17). The list is the record.

## What I read (run 2, as reported)

Full: `.kiro/hooks/h1` to `h6`, both compaction hooks; `.kiro/agents/night-watch.json`; `.kiro/settings/sandbox.json`; `scripts/transcripts.mjs` and its test; `scripts/seed-demo.mjs`; `scripts/env-guard.mjs`; `.env.example`; `.gitignore`; `.npmrc`; `package.json`; `packages/core/src/exports-covered.test.ts`; the `safety-review` skill; wave-11 night-watch report.
Partly: `scripts/hygiene.mjs` (lines 60 to 220); `demo/cases/hero-golden-hour.json` (lines 1 to 70, rest by grep); `just-opened.json` (grep only); `package-lock.json` (grep `tsx`); README, TODO, KIRO_USAGE, kiro-journal (grep).

## What I did not check

- Nothing ran: no `npm run check`, no test, no hook, no `node -e`. Hook behaviour below is inferred from reading the regex.
- Kiro's hook documentation: the stdin format, the exit-code contract and the real tool names are assumptions. Only evidence: the owner's note that H1 blocked a `.env.test` write.
- The H1 screenshot (not found, NW12-09).
- How the hook runner's shell handles the quotes and `|` in the `node -e` command.
- `packages/core`, `packages/packs`, `apps/web` source, `seed-demo.test.ts`, `env-guard.test.ts`, `ci.yml`, `docs/facts.json`, full `docs/DECISIONS.md`, `docs/evidence/permissions.yaml`, other agent files in full, any `.env*` file.
- Rules 3 to 6 of the night-watch list (pack steps, tone, graveyard imagery, bank step critical) mostly do not apply: no pack or user-facing copy changed except README L16 and demo config.
- `scripts/setup.mjs` and `scripts/check*.mjs` safety, line by line (see note above).

## H1 section: `.kiro/hooks/h1-block-env-writes.json`

- Trigger L6 `PreToolUse`. Matcher L8 `fs_write|str_replace|fs_append`. Nothing else matches (no shell tool, no delete).
- No `JSON.parse`. L11 collects stdin into a string and runs one regex over raw text. Field names it reads: `path|file|filePath|file_path|targetFile|filename`. It does not read `tool_name`, `tool_input` or nesting. Value must be, after an optional directory prefix ending in `/` or `\`, exactly `.env` or `.env.<chars>`. It blocks the first capture that is not exactly `.env.example`. No `i` flag.
- Orchestrator cross-check: I read the file myself and the regex and the matcher match this description.

| Situation | Exit | Output |
| --- | --- | --- |
| Blocked: listed key holds `.env` or `.env.<x>` other than `.env.example` | 2 | stderr "H1: writes to .env files are blocked..." |
| No match, or only `.env.example` | 0 | none |
| Unparseable, empty, or valid JSON without the six keys | 0 | none (fails open) |
| stdin never closes | the 10 s timeout ends it | Kiro handling unverified |
| `node` missing or shell mangles quoting | non-zero, probably not 2 | Kiro handling unverified |

| Target (by reading) | Blocked? |
| --- | --- |
| `.env`, `.env.local`, `.env.test`, `sub\.env`, `sub/.env`, `./.env`, `C:\proj\.env`, `.env.example.bak` | Yes |
| `.env.example`, `sub/.env.example` | No (intended) |
| `.ENV` | No (no `i` flag; same file as `.env` on Windows) |
| `.env.` (trailing dot), `.env ` (trailing space), `.env::$DATA` | No (Windows normalises these to `.env`) |
| JSON escape such as `\u002eenv` | No |
| Keys not in the list (`uri`, `target`, `destination`, `paths: [".env"]`) | No |
| Double-encoded `"tool_input":"{\"path\":\".env\"}"` | No |
| Shell command writing `.env` (`echo X > .env`, `Set-Content .env`) | No (shell tool not in matcher; `command` not in field list) |
| `prod.env`, `.envrc` | No (arguably correct) |

If Kiro changes the payload format: renamed or moved key, path inside an array, double encoding, payload moved to argv or environment: exit 0, the write goes through, no log line. A tool rename (for example `fsWrite`): the hook is never invoked, silently. If exit 2 stops blocking, the hook only prints. No test feeds the hook a sample payload.

## Findings: run 2 (full detail)

### Minor

**NW12-01** | Minor | `.kiro/hooks/h1-block-env-writes.json:8` and `:11`
Evidence: `"matcher": "fs_write|str_replace|fs_append"`; `command` is not in the field list. The shell tool is not matched.
Gap: `echo SECRET=x > .env` or `Set-Content .env` is not blocked by H1. Other layers exist (agent permission denies in `night-watch.json`, `.gitignore`, env guard on tracked files, sandbox), but the default chat agent has no shell deny in what was read. `docs/TODO.md` T-107 plans "Approve for me" only after H1 is proven and calls H1 the safeguard. Becomes Major if T-107 is switched on while the shell route stays open.
Fix (not applied): add a second PreToolUse hook for the shell tool checking the command text for `.env` outside `.env.example`, or do not rely on H1 for T-107 and say so there.

**NW12-02** | Minor | `.kiro/hooks/h1-block-env-writes.json:11`
Evidence: no `i` flag; `.ENV`, `.env.`, `.env ` and `.env::$DATA` pass. On Windows these reach the real `.env`.
Fix: lowercase the value, strip trailing dots and spaces, drop any `:` stream suffix, then compare.

**NW12-03** | Minor | `.kiro/hooks/h1-block-env-writes.json:11`
Evidence: `process.stdin.on('data',c=>d+=c).on('end',...)`, no `JSON.parse`, default `process.exit(0)`. Unparseable, empty, double-encoded or renamed-key payloads all exit 0. The hook cannot tell "no .env path" from "could not read the payload".
Fix: parse the JSON, walk every string value; when the tool matched but no path-like string was found, exit 2 with a calm message. Log a code only, never the path.

**NW12-04** | Minor | `.kiro/hooks/h1-block-env-writes.json:11`, `scripts/hooks/`
Evidence: a 700-character inline `node -e`. `scripts/hooks/` holds only `check-commit-message.mjs` and its test. No test for H1 found.
Impact: D62 says hook logic lives in tested scripts. None of the behaviours above is tested. (The journal already records this as a deviation.)
Fix: move to `scripts/hooks/block-env-writes.mjs` with a `*.test.ts` using sample payloads; the hook only calls the script.

**NW12-05** | Minor | `scripts/transcripts.mjs:44-58`, `scripts/transcripts.test.ts:117-172`
Evidence: `\d` without the `u` flag matches ASCII digits only. Telugu (౦-౯), Devanagari (०-९) and full-width digits are never redacted; tests use ASCII only.
Impact: transcripts are committed to `docs/evidence/transcripts/`; safety.md rule 1 and D93b want identifiers gone.
Fix: normalise digits to ASCII in a matching copy, redact on original positions, add a Telugu-digit test.

**NW12-06** | Minor | `scripts/transcripts.mjs:44-51`
Evidence: Indian phone rule `(?:\+91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}`. `98 7654 3210` or `9000-012-345` match no phone rule; the 9-plus-digit rule needs consecutive digits.
Fix: allow single separators between digit groups, or count digits after stripping separators; add tests.

**NW12-07** | Minor | `scripts/transcripts.mjs:149`
Evidence: `return JSON.stringify(v);` in `toText` for object blocks without `text` or `content`. An image block would be dumped as raw JSON with base64; no redaction rule matches base64.
Fix: replace unknown blocks with a placeholder such as `[non-text block: <type>]`.

**NW12-08** | Minor | `scripts/seed-demo.mjs:160`, foundation `requirements.md` R19.4 (L313)
Evidence: the generator writes `fictional: true`. D93(a) says demo data files carry `"synthetic": true` plus a visible "SYNTHETIC DEMO" mark. `seed-demo.test.ts` L80 pins the exact key set. No demo screen exists yet.
Fix: add `synthetic: true` beside `fictional: true` (update the test), or record in `docs/FRICTION_LOG.md` that foundation chose `fictional`.

**NW12-09** | Minor | `docs/KIRO_USAGE.md` row 9, `docs/TODO.md:12` (T-004)
Evidence: both cite `docs/evidence/kiro-usage/h1-h5-h4-fired-15nov.png`. `file_search` found no file of that name (it may be git-ignored or outside the search).
Impact: the proof table says H1 and H5 fired, with a screenshot the reviewer cannot find. The journal says the owner observed it.
Fix: commit the screenshot, or change the row to "observed by owner, screenshot pending".

### Info

**NW12-10** | Info | `.kiro/hooks/h1-block-env-writes.json:8`. Only one listed tool name is proven (the owner's `.env.test` block). `str_replace` and `fs_append` are untested. Fix: trigger each once against `.env.test` and note the result.

**NW12-11** | Info | `.kiro/hooks/h3-core-tests-on-save.json:4`, `h4-check-on-stop.json:4`. `"enabled": false` in both (journal: vitest failed to load in the IDE hook environment). Not a defect. Steering wording about hooks re-running property tests on save is not true while H3 is off.

**NW12-12** | Info | `.kiro/hooks/h2-pack-review-on-save.json:7`. H2 is a read-only agent review, not a gate. It must not be quoted as the pack validator.

**NW12-13** | Info | `scripts/seed-demo.mjs:27`. Comment says the helpline "has no official source", but config has `sourceUrl: 'https://example.org/demo'` and `asOf`. Wording only. Fix: say the URL is a placeholder.

**NW12-14** | Info | `scripts/env-guard.mjs:21`, `:77`. `KEY_PREFIX = /sk-|AKIA|ghp_/` has no word boundary (`<risk-level>` is rejected; known, fixed on the test side only). `checkTrackedFiles` compares `.env` names case-sensitively, so a tracked `.ENV` is not reported. Fix if wanted: leading-character check and lowercase basename.

**NW12-15** | Info | `scripts/transcripts.mjs:120`. `inflateRawSync(data)` has no output limit. Low risk (owner's own git-ignored exports). Fix: `maxOutputLength`.

**NW12-16** | Info | `scripts/transcripts.mjs:67`, `:310`. `errorCode` always returns `E-TRANSCRIPT-PARSE` and the CLI gives no next step. Follows the privacy rule; developer tool. Fix: map the three internal zip prefixes to fixed codes and print one fixed hint.

**NW12-17** | Info | `.env.example` (AI block, line 6). `AI_PROVIDER_API_KEY=` and `AI_DAILY_SPEND_CAP_USD=<number>` remain, with a comment that no AI key sits on any server (D100b). Tracked as T-109.

## Findings: run 1 (summary only, no line numbers returned)

| Id | Severity | File | Finding |
| --- | --- | --- | --- |
| NW12-S1 | Minor | `.kiro/hooks/h1-block-env-writes.json` L11 | Case-sensitive compare, so `.ENV` and `.Env.local` pass on Windows (overlaps NW12-02). |
| NW12-S2 | Minor | `.kiro/hooks/h1-block-env-writes.json` | Matches only three tool names and a fixed key list; format change or other tool exits 0 (fails open); inline and untested, breaks D62 (overlaps NW12-01, 03, 04). |
| NW12-S3 | Minor | H5 and the pre-compaction hook | They append conversation text to the committed journal with no rule against identifiers or pasted text. Run 2 did not raise this. |
| NW12-S4 | Minor | demo JSON | `fictional: true` but no `synthetic: true` (overlaps NW12-08). |
| NW12-S5 | Minor | `docs/evidence/permissions-test-2026-11-13.md` L3 | Holds `C:\Users\ADMIN\...`, an absolute user path in a committed file. Run 2 did not raise this. |
| NW12-S6 | Minor | `.kiro/skills/safety-review/SKILL.md` | Ends in PASS or FIX where night-watch requires PASS or FAIL; says "stop" for self-authored changes where night-watch says FAIL; omits graveyard-imagery and bank-step-critical checks; the D100(k) citation could not be confirmed. Run 2 read the skill but returned no finding. |
| NW12-S7 | Minor | `scripts/env-guard.mjs` `checkTrackedFiles` | Case-sensitive; ignores `.envrc` and `*.env` names (overlaps NW12-14). |
| NW12-SI1 | Info | `scripts/check-stages.mjs` | No secret-scan or audit stage exists yet. Orchestrator cross-check: the `check` group is format, lint, typecheck, hygiene, unit only (L13 to L17). `tech.md` Gates lists secret scan, dependency audit, locale parity, copy lint and traceability inside `npm run check`. See the count-architect report and verdict. |
| NW12-SI2 | Info | H2 and H6 prompts | Not marked as treating file text as data. |
| NW12-SI3 | Info | hook `enabled` key | Shape is consistent across hook files but was not checked against Kiro's schema (the journal already says the owner must check the Agent Hooks panel). |

Run 1 also reported as clean: tsx pin exact (4.23.15, matches lockfile), `.kiro/` hygiene, `.env.example`, seed and setup scripts, demo data (`DEMO-` values only, no identifier shapes, no brands).

## Checked and found clean (run 2)

- Seed data: deterministic (fixed ids, times, `BASE`); every fact value starts with `DEMO-`; helpline `0000` on `example.org`; `tell-bank` is `critical: true`.
- `.env.example`: names only; values empty or `<placeholder>`. `env-guard.mjs` never opens other `.env` files.
- `.gitignore`: ignores `.env` and `.env.*`, un-ignores `.env.example`, ignores raw transcript exports and Lighthouse output, does not ignore `.kiro/`.
- tsx pin: `"tsx": "4.23.15"` exact, `.npmrc` `save-exact=true`, lockfile `4.23.15`; used only via `node --import tsx` in `seed:demo`.
- `.kiro` hooks: valid JSON, `version: v1`; H2, H5, H6 and compaction hooks say read-only or append-only. `night-watch.json` read-only with `.env`, `.kiro/**`, `.git` denies. `sandbox.json` on.
- Wave-11 follow-ups by reading: README L16 now "you may want to tell the bank" citing F5; `exports-covered.test.ts` strips comments, imports and re-exports; `hygiene.mjs` L81 tightened; `TITLE_EXEMPT` has one entry (owner decision still open).
- Transcript tool: redaction runs before truncation; fixed error code; zip entry names used as keys, not write paths (no zip-slip); raw folder git-ignored.

## Counts

| Blocker | Major | Minor | Info |
| --- | --- | --- | --- |
| 0 | 0 | 16 (9 run 2 + 7 run 1, 5 overlap in topic) | 11 (8 run 2 + 3 run 1) |

## Conditions

- The owner decides whether NW12-01 to NW12-04 are fixed or tracked before T-107 is switched on.
- The owner decides NW12-08 (`synthetic`) and NW12-09 (screenshot).
- `TITLE_EXEMPT` is still an open owner decision from wave 11.
- The reviewer model difference for `packages/core` is unconfirmed.
- This PASS rests on reading only, and the scripts `setup.mjs`, `check.mjs`, `check-stages.mjs`, `hygiene.mjs` were not reviewed line by line.

PASS
