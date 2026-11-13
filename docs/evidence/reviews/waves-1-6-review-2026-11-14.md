# Waves 1-6 final verdict (grim-judge)

Date: 2026-11-14
Scope: foundation spec waves 1 to 6 (tasks 1.1 to 7.6 as mapped below), plus out-of-wave items.

## Method and limits

I read the night-watch (safety) report and the count-architect (architecture) report as given. I did not re-review the code. I did not run tests or git. The lead agent verified one extra fact: `git ls-files .lighthouseci` lists 7 tracked files from commit 7f41650 while `.gitignore` lines 26-27 ignore `.lighthouseci/`.

Both reports end FAIL. By the two-key rule the overall verdict cannot be PASS. Per-wave verdicts say what must be fixed first.

Wave map: 1 = task 1.1. 2 = 1.2 and 9.2 (d553e88). 3 = 2.1, 2.2 (bb69ce6). 4 = 3.1, 3.2, 4.1, 4.2, 7.1, 9.3 (bb69ce6). 5 = 4.3, 4.4, 5.1, 7.2 (bb69ce6). 6 = 4.5, 5.2, 5.4, 6.1, 7.3, 7.4, 7.6 (1f2b60b, ae06665, eaef9f0, 7f41650, 9638910).

## Verdict table

| Wave | Verdict |
| --- | --- |
| 1 | PASS |
| 2 | PASS |
| 3 | PASS |
| 4 | PASS |
| 5 | PASS (fix F6 soon) |
| 6 | FIX FIRST |
| Overall | FAIL (both reports FAIL; two-key rule) |

## Findings

No HIGH findings. Line numbers are as the reports gave them; "approx" means the report said they may be off.

| ID | Sev | Wave | File:line | Evidence | Raised by | Action needed before merge |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | MED | 6 | packages/core/src/canonical-json.ts approx 54-60 | Recursive `write()`. Only NotJson becomes a Result. RangeError on deeply nested input is rethrown. Breaks R14.1. canonicalJson backs parseLog/appendEvent on untrusted imports (R8.10). No depth test. | count-architect | Add a depth cap returning E-EVENT-INVALID, plus a property test. Required for wave 6. |
| F2 | MED | 6 | .lighthouseci/* (7 files, commit 7f41650); .gitignore 26-27 | Tracked but ignored. About 25,000 lines of raw Lighthouse output committed. The .gitignore comment says raw reports stay local. No personal paths or emails found. | night-watch #11, confirmed by lead | `git rm --cached` the files and keep a summary in docs/evidence. Required for wave 6. The human does the git step. |
| F3 | MED | 2 (task 9.2/10.x area, unverified) / out of wave | scripts/transcripts.mjs RULES approx 14-34; .gitignore transcripts block | Redaction misses phone numbers, UPI IDs, account/card/UTR digit runs and names. docs/evidence/transcripts/ is not ignored; only raw/ is. Conflicts with safety.md rule 1. | night-watch #2 | Add patterns and tests, or add a human check before commit. See Out of wave scope. |
| F4 | INFO | 1-6 | package.json scripts `check:ci`; scripts/check-stages.mjs after STAGES | `check:ci` is a stub that exits 0. Only codeql.yml exists. Secret scan, dependency audit, e2e, lhci and budgets are not in `npm run check`. | night-watch #1 | None for waves 1-6 (task 3.3 is wave 8). "CI green" proves nothing yet. |
| F5 | LOW | 1-2 | .npmrc; scripts/hygiene.mjs approx 13-27 | No `ignore-scripts=true`. checkPins checks direct exact versions only and lets `file:`/`workspace:` through. | night-watch #7 | Optional hardening. |
| F6 | LOW | 5 | apps/web/src/main.tsx 8; apps/web/security-headers.mjs approx 19 | `installTrustedTypes(window)` is unguarded. If createPolicy throws, the app renders nothing and the 1930 button never appears (reliability non-negotiable 1). | night-watch #5 | Guard the call, with fallback and error code. Recommended before the web shell is built on. |
| F7 | LOW | 3 | eslint.config.mjs approx 54-82 | Web ban matches property names only. Bypasses: `el['innerHTML']`, setAttribute('srcdoc'), createContextualFragment, DOMParser, script.src. CORE_IMPORTS misses dynamic import(). CORE_BANNED_GLOBALS omits navigator, location, EventSource, BroadcastChannel, Worker, Intl, structuredClone. Trusted Types is the backstop. | night-watch #6 | Optional hardening. |
| F8 | LOW | 4 | scripts/env-guard.mjs approx 21 | Does not flag *.pem, *.key, credentials.json. KEY_PREFIX and BASE64_RUN checks are effectively dead code. Values never printed. | night-watch #8 | Optional. |
| F9 | LOW | 4 | apps/web/security-headers.mjs (CSP/headers) | `style-src 'self'` blocks inline style attributes (future components). No X-Frame-Options (frame-ancestors covers it). | night-watch #4 | Note for UI work. |
| F10 | LOW | 6 | packages/core/src/canonical-json.ts 'number' case; canonical-json.prop.test.ts approx 81 | -0 is normalised to 0. Harmless for validated payloads. Getters run during serialisation and Array subclasses are accepted; both untested. | count-architect | Document as intended. |
| F11 | LOW | 5 | packages/core/src/validate-draft.ts approx 34 | singleLine counts UTF-16 code units; R9.3 says characters. Core does not stop a 16-digit number being confirmed as bank_ref or utr. Depends on caller masking first. | count-architect | Raise for the maskSensitive spec. |
| F12 | LOW | 6 | packages/core/src/machine-config.ts validDate; case-transitions.ts | Day up to 31 for any month (2026-02-31 passes). CASE_TRANSITIONS and LIVE are readonly in type only, not frozen at runtime. selectHelpline returns config by reference. | count-architect | Optional tightening. |
| F13 | LOW | 6 | packages/core/src/apply-action.ts line 1; decide.ts | Stub header says "Implemented in task 5.5" (apply-action) vs tasks.md. decide.ts header is correct. | count-architect | Fix the comment wording. |
| F14 | LOW | 6 | packages/core/src/reduce-case.prop.test.ts | The double-tap test uses only CASE_CLOSED, so R9.6/D79 is not exercised for STEP_COMPLETED, FACT_CONFIRMED or DEADLINE_SET. P25 `prefix.forEach` compares a slice to itself (tautological; the main assertion is independent). | count-architect | Widen in 5.5/6.2. |
| F15 | LOW | 4 | scripts/check-stages.mjs | Registry shape {id, run, group} differs from design {id, command, args, group}. | count-architect | Align design or code. |
| F16 | LOW | 6 | packages/core canonical-json.prop.test.ts approx 59-68 | Flat key-order test builds its expectation the same way as the code. Two example tests (approx 70-76) are independent. | count-architect | Acceptable. |
| F17 | INFO | 6 | scripts/bundle-scan.mjs listJs approx 38 | Scans .js only, skips .html .css .map .webmanifest. Matches env variable names only. | night-watch #9 | None. |
| F18 | INFO | 6 | apps/web/security-headers.mjs previewHeaders approx 43-47; toNetlifyHeaders approx 53-57; vite.config.ts approx 15-24; scripts/lhci.mjs approx 22 | COOP drop (7f41650) is gated by CLAWBACK_LHCI=1, applies only to the preview server and cannot reach production headers. | night-watch #10 | Confirm security-headers.test.ts asserts COOP in `_headers` (unverified). |
| F19 | INFO | 1-6 | packages/packs/*.json; packages/packs/src/index.ts | Packs lack source.asOf on contacts/deadlines and use non-official domains (in.json, gb.json, us.json). meta.note says DRAFT. No schema or validator yet. | count-architect | None here; packs spec. |

## No problems found

- CSP and headers: default-src 'none', script-src 'self', no unsafe-inline/eval/wildcard, frame-ancestors 'none', require-trusted-types-for 'script', no CORS headers. index.html has no inline script or style.
- Trusted Types policy and service worker registration: createHTML/createScript throw; createScriptURL is same-origin only; the fallback and E-SW-REGISTER mapping are correct. Workbox registration uses a prompt, with no silent reload.
- Secrets: .env.example holds only empty or placeholder values; .gitignore covers .env; regex scan found no keys or private keys.
- AI boundary: netlify/functions/src/index.ts is `export {};`. No AI SDK or network calls in packages/** or apps/web/src/** other than the two network-guard tests.
- Process spawning: arg arrays, no shell, static registry.
- Core purity: only @noble/hashes imported; no Date, Math.random, fetch, process, crypto or console in non-test core; single exact dependency; no imports from apps or netlify.
- Event log types and validateDraft: GENESIS_HASH, closed key sets, id/slug rules, line terminators, own `__proto__` rejected, fresh copy returned. CoreError carries only code, index and path.
- Machine: transitions match R10.1; phaseRank matches R10.10; selectHelpline always returns the helpline; validateMachineConfig checks are complete; decide is an expected stub; the model step encodes the deadline rule independently. Signatures match design.
- Test quality: requirement IDs in titles, no .skip/.only/.todo/test.fails, no weakening seen, the reference model does not call the code under test.
- D92: no money or date computation in core or packs. No auto-submission code. Logs carry names, paths and codes only.
- Agents (night-watch, pumpkin-smith, web-weaver): deny blocks are correct.

## Not defects (scheduled later)

- F4: task 3.3 check:ci wiring is wave 8; missing tech.md gates (pack validator, locale parity, copy lint, secret scan, audit, AI eval replay, trace) belong to later specs.
- hash-event.ts is missing: task 5.3.
- apply-action and decide stubs: tasks 5.5 and 6.3.
- R15.2 title check: task 9.5.
- Pack sources, asOf and the validator: packs spec (F19).
- maskSensitive: later spec (F11).

## Out of wave scope

- scripts/transcripts.mjs (b4e2836, 2e41f8b): F3 (redaction gaps, MED). Also LOW: main() catch approx 238-241 prints `e.message.split(':')[0]`, and JSON.parse messages may include content. inflateRawSync has no output cap (local input, low risk). readZip is safe against zip-slip. scripts/transcripts.test.ts titles use `D93b:` instead of `foundation R<x.y>:` (LOW/INFO).
- .kiro/agents (22841b5): safety-reviewer.json (legacy) has no permissions block and no .env deny (LOW; delete or add deny). pumpkin-smith can write scripts/check*, hook scripts and hygiene.mjs, so it can weaken a gate without touching tests (LOW; consider deny rules). Its shell allow patterns ending in `*` may allow chained commands (untested). The other agent files were not read.

## Unverified

- Wave map and commit contents (night-watch had no shell).
- Whether the lockfile is committed and used.
- Whether security-headers.test.ts asserts COOP in `_headers`.
- Wave-6 diff of canonical-json.prop.test.ts.
- Requirements beyond R11; lint config and hygiene.mjs were not opened by count-architect.
- docs/evidence/foundation-checks-2026-11-14.md: the e2e 7/7 and Lighthouse claims. Tasks 7.3 and 7.6 are ticked on a human evidence file.
- Unopened files: security-headers.test.ts, packages/core and packages/packs package.json, scripts/size.mjs, vitest config, package-lock.json, specs, several agent files.
- No tests, lint or git were run by any reviewer or by me.

## Deny-rule events

- night-watch: none reported.
- count-architect: none reported.
- grim-judge: none at the time of writing (this file's write was the only action).

## Reasoning per wave

Wave 1 (root files): only F5 (LOW, .npmrc and pin check), and no defects. PASS.

Wave 2 (packages, SECURITY.md, CODEOWNERS): no wave-specific defects. Core purity and its single exact dependency were confirmed. PASS.

Wave 3 (ESLint, Prettier, Vitest, fast-check): only LOW lint-bypass gaps (F7). Trusted Types and the CSP are the backstop. PASS.

Wave 4 (gate runner, env guard, Result/CoreError, sha256 tests, headers, commit check): only LOW items (F8, F9, F15). F4 is a known gap scheduled for wave 8. PASS.

Wave 5 (sha256, canonicalJson tests, event types, web shell): the event types and validation are sound. F6 is LOW, but an unguarded Trusted Types install can hide the 1930 button, so fix it soon. F11 is for the masking spec. PASS, with F6 recommended.

Wave 6 (canonicalJson, chain and reducer tests, machine config, e2e, size gate, Lighthouse): two MED findings. F1: deeply nested input throws instead of returning a Result, which breaks R14.1 on untrusted imports. F2: about 25,000 lines of raw Lighthouse output are tracked against .gitignore. FIX FIRST.

## Overall

FAIL. Both reports end FAIL. Fix F1 and F2 first, and decide F3 for the transcripts work. Then re-run the two reviewers.
