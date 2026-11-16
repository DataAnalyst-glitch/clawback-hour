# Week 1 Kiro prompts (copy-paste, in order)

Drafted outside Kiro as a checklist. Everything these prompts produce is made by Kiro, in Kiro.
After each step: commit through a PR (never to main) and add one line to `docs/kiro-journal.md`
(date, Kiro feature, what happened, credits used, anything Kiro got wrong).

Model: keep **Auto** unless a step says otherwise. Never use a 6x model for routine work.

---

## 0. Start
Read `docs/DAY_ONE_RULES.md` once; those rules apply from this first session.
Open the repo folder in Kiro IDE, then in the terminal: `git pull`.
Check that the Kiro panel lists the specs and steering files.

## 1. Steering review (Vibe chat)
> Read every file in `.kiro/steering/` and `docs/DECISIONS.md` (D1-D81). Refine `tech.md` and `structure.md`
> so they match the decisions (monorepo layout, `packages/core` pure, AI only in the client adapter `apps/web/src/ai/` (D100b; this prompt said `netlify/functions` before 15 Nov 2026),
> `npm run check`). Find overlaps or conflicts between `safety.md`, `legal-safety.md` and `security.md`;
> merge duplicates without losing any rule, and log each conflict in `docs/FRICTION_LOG.md`. Show me the diff
> before saving.

## 2. Permissions (Vibe chat)
> Create `~/.kiro/settings/permissions.yaml` with deny rules for: `rm -rf`, `sudo`, `git push --force`,
> any push to `main`, and any read or write of `.env` files. Explain each rule in one line.

## 3. Foundation spec (Spec mode, Requirements -> Design -> Tasks)
> Create a spec named `foundation`: npm workspaces monorepo per `structure.md`; TypeScript strict;
> Vitest + fast-check; Playwright + axe-core; ESLint; `npm run check` (typecheck, lint, unit and property
> tests, pack validator, locale parity, copy lint, secret scan); GitHub Actions CI running `npm run check`
> on every PR; `.env.example` with placeholders only. Per D89: the case in `packages/core` is an append-only,
> SHA-256 hash-chained event log with a pure reducer; case transitions are an explicit state machine tested with
> fast-check model-based (command) tests; the web app ships a strict CSP with Trusted Types and a
> Permissions-Policy that disables camera, microphone and geolocation. In design.md include an **Error Handling** table and
> **Correctness Properties**, each marked "Validates: Requirements x.y".

Before running the tasks: click **Make task required** on every property-test task for `packages/core`.
Then **Run all tasks**. When Kiro asks whether to run the optional tests, say yes.

## 4. Hooks (Hooks panel; spread over trigger types)
> Create these agent hooks:
> - H1 Pre Tool Use (tool name pattern for file writes): block any write to `.env*` and explain why.
> - H2 File Saved on `packages/packs/*.json`: run the pack validator and report problems.
> - H3 File Saved on `packages/core/**/*.ts`: run the related unit and property tests.
> - H4 Agent Stop: run `npm run check` and summarise failures.
> - H5 Session Start: append a dated line to `docs/kiro-journal.md` with the active spec and task.
> - H6 File Saved on `.kiro/specs/**/requirements.md`: check every requirement has a testable acceptance
>   criterion and an ID.

## 5. Self-review agent (not built; grim-judge covers this)
> Create a read-only self-review agent: no write tools. It scores the repo on the five official
> Kiroween criteria (Potential Impact, Technological Implementation, Design, Innovation, Presentation),
> each 0-10, with evidence links to files, tests or PRs, and lists the top three weaknesses with the fix
> that would raise the score most. It never edits files.

## 6. Turn the imported requirements into full specs (Spec mode, one spec at a time)
Order: `golden-hour-ritual` -> `evidence-extractor` -> `country-packs` -> `recovery-shield` ->
`safe-word` -> `aftercare` -> `i18n-toggle`.
> Open spec `<name>`. Review requirements.md against `docs/DECISIONS.md` (D78 Pause Gate and D79 rules
> included), refine it in EARS format with requirement IDs, then generate design.md (with an Error Handling
> table and Correctness Properties marked "Validates: Requirements x.y") and tasks.md.

Do not run these tasks yet; foundation must pass first.

## 6b. Threat model (Vibe chat)
> Read `.kiro/steering/security.md`, `safety.md` and `docs/DECISIONS.md`. Add a one-page STRIDE threat model
> table to `docs/SECURITY.md` (threat, example, control, test that proves it). Mark controls Planned until tested.

## 7. Checks before calling Week 1 done
- `npm run check` passes locally and in CI on a PR.
- Hooks fire once each (screenshot for KIRO_USAGE.md).
- The self-review agent (not built; grim-judge covers this) has run once; its scores are pasted into the journal.
- Facts with status `needs-official-url` in `docs/facts.json` are either verified or not quoted anywhere.
