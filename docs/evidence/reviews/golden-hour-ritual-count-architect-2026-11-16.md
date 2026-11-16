Relayed copy. The reviewer agent count-architect has no write tool, so the orchestrator saved its reply word for word (FRICTION_LOG F-023). Date 2026-11-16. Command: none run. Commit: unknown. Text below is unedited.

---

count-architect review, golden-hour-ritual, branch kiro/ritual-spec. As read, not run. I read the three spec files, the five core sources and their prop tests, the seven app files, `no-submit.test.ts`, `index.ts` in core and packs, `vitest.config.ts`, `test/fc.ts`, and `case-event.ts`/`validate-draft.ts` by grep. I read only the head of the amount-range, fact-drafts, teleprompter and contact-action tests. I did not open `confirm-field.test.ts`, `details.test.ts`, `foundation/design.md`, `country-packs/design.md`, `docs/DECISIONS.md` (D48, D68, D89, D100 to D111) or `docs/TODO.md`. The Gate check below says so.

**Passes (as read)**
1. Purity. `mask-sensitive.ts`, `next-step.ts`, `is-bound.ts`, `ritual-progress.ts` and `ritual-timer.ts` import only `./` files (`./machine-config`, `./core-error`, `./result`). They use no `node:` import, `Date`, `Math.random` or regex-heavy code, and `now` is an argument. `core-purity.test.ts` scans every non-test file in the directory, so it covers these. Core does not import `apps/*` or `netlify/functions`.
2. AI boundary. Nothing in the reviewed files calls an AI service. The port, the fake and `runExtraction` (task 2.4) are not built, so `apps/web/src/ai/` is not touched.
3. Files and names. Files are kebab-case with one concept each. Tests sit beside the source, and core prop tests use `*.prop.test.ts` (structure.md, D57). `index.ts` re-exports `MASK_TOKEN`, `maskSensitive`, `nextStep`, `isBound`, `ritualProgress`, `RITUAL_DURATION_MS` and `ritualTimer`. Each name appears in a prop test with a `golden-hour-ritual R<x.y>:` title, so `exports-covered.test.ts` should hold.
4. D105 in the core tests.
   - Edge values are present: `-0` for the timer, NaN, ±Infinity, `2**53`, `MAX+1`, the empty string, `__proto__`/`constructor`/`toString` as step ids and as text, emoji, Telugu, Hindi, Arabic-Indic digits, control and bidi characters, and 100,000-character inputs.
   - Each file has a fixed examples list.
   - Reference models are written in the tests.
   - `structuredClone` snapshots and deep-frozen inputs are used.
   - Nothing searches generated text for a substring.
   - A grep of the ritual files and the five core files found no `as any`, `@ts-ignore`, `@ts-expect-error` or `.skip`.
   - `numRuns` comes from `fcConfig()` (default 100, `FC_NUM_RUNS` override). No test hard-codes a lower number or a seed.
5. Foundation fit.
   - Event ids `fact-<key>-<8 hex>` and `ack-<8 hex>` match the `validateDraft` rule `^[A-Za-z0-9_-]{1,64}$`.
   - Payload keys come from `FACT_KEYS`. Values are single-line, 1 to 64 characters.
   - Same value gives the same id, which `appendEvent` treats as idempotent. An edited value gets a new id, so there is no `E-EVENT-CONFLICT`.
   - The 8-hex id has a collision risk. It would surface as `E-EVENT-CONFLICT` and is tiny. Note it in the design.
6. Dependencies. No new dependency was added. `apps/web/package.json` is unchanged and does not list `@clawback/core` or `@clawback/packs`. Resolution works through the root workspace links in `node_modules/@clawback`. This is recorded as O-9 in design.md. `fast-check` is imported by the web tests but is not in the web `package.json`. It resolves from the root, so mention it under O-9.
7. Web Vitest project. The `web` project includes `src/**/*.test.ts(x)` with root `./apps/web`, so `src/ritual/*.test.ts` run. No DOM is needed. Core exports resolve through `exports: ./src/index.ts`. The network guard is not applied to `web`. That is fine here, but the spec never says so.
8. Open items. R5 OPEN (C6, O-1, tasks 5.1/5.2 unbuilt), voice deferred (C3, task 6.2), and O-1 to O-9 are recorded. No OPEN requirement was built. I did not open `docs/AFTER_HACKATHON.md` to confirm the voice entry exists.
9. Reconcile table. It is mostly honest and states the real conflicts (C2 fact keys, C3 microphone, C5 spooky finale, C6 server vs fragment, C9 naming). It does not hide a conflict.

**Problems (numbered; file and rule broken)**
1. `apps/web/tsconfig.json` sets `"types": ["vite/client"]`, with no Node types. `apps/web/src/ritual/no-submit.test.ts` imports `node:fs`, `node:path` and `node:url`. All web ritual tests import `test/fc.ts`, which uses `process.env`. The web program includes `src`, so `npm run typecheck` will probably fail with unresolved `node:*` modules and `process`. Existing web tests with `node:` imports live outside `src` (`apps/web/*.test.ts`), so they are not a precedent. This needs a fix (add Node types to the web tsconfig or move the scan test), and it is a `package.json` or tsconfig change that needs an owner decision. It breaks the "never add silently" and `npm run check` gate. I did not verify this by running it.
2. Safety gap in `fact-drafts.ts` (safety.md rule 1, design O-2/P12, C10).
   - The Luhn card check runs only on `ackRef`. A confirmed `reference` is stored as `utr` with no card check.
   - A confirmed `incidentTime` is stored as `incident_date` as any single line, with no date or mask check.
   - `confirm-field.ts` also runs no card check for `reference`.
   - The design says a Luhn-valid 13 to 19 digit run in the reference field is refused, and safety.md says to store only reference numbers and dates. A card number or a secret can reach the hash-chained log, which is append-only and cannot be erased.
   - Add a failing test and a fix, or record it as an open question.
3. Design and code signatures differ, and the design is not updated.
   - `design.md` has `buildTeleprompter({ translate, helpline, details, ackRef })`. The code takes `catalog`, and the return type is a Result.
   - `design.md` has `portalFields(pack, values)`. The code takes `packetFields`.
   - `factDrafts` returns a `Result` in the code. The design does not say so.
   - `ritual-error.ts` (a local `ValidationError`, not a `CoreError`) is in no design module table or task.
   - Update the design, or align the code (design.md, tasks 2.5, 2.6, 2.3).
4. `tasks.md` ends with "see the section below" under "Build status (16 Nov 2026)", but there is no section. Nothing is ticked, so the record of which tasks were built is missing (factory-line step 6, D105 gate 4).
5. Requirement traceability.
   - Built and tested:
     - R1.2 (`nextStep`) and R1.4 (timer arithmetic only)
     - R2.4 (`maskSensitive`)
     - R3.2, R3.3, R3.4 (`confirmField`, `factDrafts`, `toAmountRange`)
     - R4.1, R4.2, R4.3 (teleprompter, `contactAction`)
     - R6.1 (progress counter only; the "light one ward" event append is unbuilt)
     - R6.2, R6.3 (`isBound`)
     - R6.4 (`factDrafts`)
     - R7.1 (no-submit scan) and R7.2 (`portalFields`)
   - Gaps with no code or test yet:
     - R1.1 (case open and start, task 2.8)
     - R1.3 (sticky helpline, tasks 2.8, 3.2, 4.2)
     - R1.4 wording check (P16, task 3.1)
     - R2.1 to R2.3 (task 2.4)
     - R3.1 (task 2.4)
     - R6.1/R6.2 finale (tasks 3.2, 4.2)
     - R5.x (OPEN)
   - The gaps are planned in the tasks and not claimed done. The traceability step (D90b) will flag R2.1 to R2.3 and R3.1 until task 2.4 lands.
   - Task 2.1 maps `toAmountRange` to R3.4, while the design table says R2.2 and R3.4. Align them.
6. `no-submit.test.ts` scans only `apps/web/src`, but design P6 and the original R7.1 name `netlify/functions` too. The file header admits this, but design.md was not amended. The host list is also unchecked against the real `OFFICIAL_DOMAINS` shape (`.host`, and `rbi.org.in` being present). I only read the test side. It also has a stale header ("NOT RUN when written", "skipped").
7. Stale headers. Each core prop test says "Written first: ./x does not exist yet". The code now exists, so the comments mislead. `is-bound.prop.test.ts` has a test titled "(see the report)" that points to no report. Remove or fix.
8. `is-bound.ts` returns true for a pack with no critical step (the test pins this). It is safe only because the pack validator requires a critical step in paid cases. Say so in the design, or ask whether `isBound` should return false when the config is empty.
9. `ritual-progress.ts` counts per config step. The design says "distinct ids of completed that exist". They differ only if a config repeats a step id. `validateMachineConfig` should block that, but no test links the two.
10. Not checked this session:
    - whether `core-error.ts` defines `E-VALIDATION`, since the web layer made its own error type;
    - `.kiro/specs/foundation` and `country-packs` text;
    - `D110` and `D111`;
    - the `docs/TODO.md` pre-flight (calendar day, master-plan step, cut order, Hybrid AI link).
    These are unverified. Under the "if unsure, FAIL" rule they count against the verdict.

FAIL

Reasons:
- Problem 1 will probably break `npm run typecheck` for `apps/web` (Node types are missing in the web tsconfig). Fixing it may touch tsconfig or `package.json`, which needs an owner decision.
- Problem 2 lets a card-like `reference` and an unvalidated `incidentTime` reach the permanent hash-chained log, which conflicts with safety rule 1 and the design's O-2.
- Problem 3 leaves the design and the code out of step (`catalog` vs `translate`, `packetFields` vs `pack`, `ritual-error.ts`).
- Problem 4: the build-status section of `tasks.md` is missing.
- Problem 10: I did not read the foundation and country-packs designs, DECISIONS.md D100 to D111, or `docs/TODO.md`, so some checks are unverified.
- Core purity, the AI boundary, file layout, D105 edge-value rules, event-id fit with the foundation log, and the handling of open items otherwise look sound as read. Nothing was run.

Gate check
- Calendar day and master-plan step: unknown (docs/TODO.md not read this session); the spec dates are 16 Nov 2026, golden-hour-ritual spec step
- T-IDs: T-102 (reconcile, from the requirements file), T-020 (Telugu review, referenced); others unknown
- Decisions checked (D1-D109 and scope lock D102): partly. Checked through the steering text and the D-references in the spec files. DECISIONS.md D100 to D111 was not read, so unverified
- Kiroween requirement and criterion helped: unknown; the spec is the hero flow (D75), Tier 1
- Hybrid AI track link: none (this spec calls no AI)
- Master cut order: unknown (not read); no lower-priority item appears to be started first
- Files touched: none (read-only review)
- Sources read this session: .kiro/specs/golden-hour-ritual/{requirements,design,tasks}.md; packages/core/src/{mask-sensitive,next-step,is-bound,ritual-progress,ritual-timer,index,exports-covered.test,core-purity.test}.ts and their prop tests; packages/packs/src/index.ts; apps/web/src/ritual/*.ts, no-submit.test.ts and the heads of four other ritual tests; vitest.config.ts; test/fc.ts; apps/web/{package.json,tsconfig.json}; tsconfig.base.json; packages/core/package.json. No docs/ files were read.

STOP: owner runs npm run check
