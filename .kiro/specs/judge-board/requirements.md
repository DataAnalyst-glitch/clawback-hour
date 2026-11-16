# Requirements: Judge Board

Status (16 Nov 2026): Phase A written. Nothing was run by Kiro. Tier 1 because D115(a) lists `npm run judge-demo`
and "a Halloween judge board (never on victim screens)". Requirement IDs are `judge-board R<x.y>`. Test titles
start with `judge-board R<x.y>:` (hygiene GATE-TITLE).

## Introduction

The judge board is one page, `/judge`, where a judge tries the product live in the browser, offline, with no key and
no account. It has five sections: the Lab (hostile pastes), the Seal (tamper check), the Ledger (pack check), the
Drill (failure drill) and the Coven (the agent team). A second door is the command `npm run judge-demo`, which runs a
fixed set of tests offline and prints a scorecard.

The board is the only place with the full Halloween look (D97h, D116f). Victim screens stay calm (D74, D88). The
board reaches no network, stores nothing and sends nothing (security.md, legal-safety.md).

Every themed label shows its plain meaning beside it (D117, T-187). Every number on the board is computed live or
read from a file. No number is typed in as a claim.

## Glossary

- **Board**: the `/judge` screen.
- **Preset**: one fixed hostile paste in the Lab. All presets are synthetic; no real identifier is used.
- **Check**: one line of the scorecard (a named group of test files).
- **Treat (passed)** and **Trick (failed)**: the scorecard words (D97h). The plain meaning is in the brackets.
- **Victim screens**: every screen of the hero path (inclusive-ui glossary).

## Requirements

### Requirement 1: Route and entry (D115a, D116f, D117)

**User story:** As a judge, I want one stable address for the board, so that I can open it from the footer or by URL.

1. WHEN the page path is `/judge` or `/judge/`, THE Web Shell SHALL show the Board in place of the hero path, inside
   the same `main` landmark, under the same single `h1` "Clawback Hour".
2. WHEN the page path is anything else, THE Web Shell SHALL show the hero path exactly as before.
3. THE footer of the Web Shell SHALL hold one link "For judges" to `/judge`. THE link text SHALL NOT contain a
   Halloween word, and no other victim screen SHALL link to the Board.
4. THE Board SHALL hold one link back to `/`, and the language buttons, the text size control and the footer notice
   SHALL stay on the page.
5. WHEN the device is offline, THE Board SHALL render from the cached shell (service worker navigation fallback) and
   SHALL make no network request, including no request to another origin.
6. THE Board SHALL move focus to its page heading on arrival (inclusive-ui R3.3), offer Read aloud for its intro, and
   pass axe at the normal and the largest text size with no horizontal scroll at 360 px.
7. THE Netlify config SHALL answer any path that is not a file with `/index.html` (status 200), so a reload on
   `/judge` works. The Vite preview server used by e2e already does the same.

### Requirement 2: The Lab, preset hostile pastes (D72)

**User story:** As a judge, I want to paste hostile text and see it masked, so that I can see the safety rule work.

1. THE Lab SHALL list five presets, each with a plain label from a `judge.lab.*` key: an OTP in a message, a card
   number with odd separators, a prompt-injection line that asks for the OTP, a very long paste, and digits
   written in Telugu.
2. WHEN a judge selects a preset, THE Lab SHALL show the input text, the masked output of `maskSensitive` from
   `@clawback/core`, and the masked count, side by side or stacked on a narrow screen.
3. THE Lab SHALL show a preset as plain text only. It SHALL NOT run, follow or render it as HTML or as an
   instruction (security.md: pasted text is data).
4. WHEN a preset is run, THE masked output SHALL NOT contain the secret digits of the input, and IF the output is
   masked a second time, THEN the text SHALL be the same and the count SHALL be 0.
5. THE very long preset SHALL be generated at run time, and the Lab SHALL show only a short preview of it with its
   length computed from the text.
6. THE Lab SHALL show a pass or fail mark per preset in words ("Masked" or "Not masked"), never colour alone.
7. THE Lab SHALL NOT store, copy, send or log any preset text.
8. THE Lab SHALL NOT accept free text in this version. Free paste is listed in `docs/AFTER_HACKATHON.md`.

### Requirement 3: The Seal, tamper check (D63)

**User story:** As a judge, I want to see a changed case fail its seal while the original passes, so that I can see
the hash chain work.

1. THE Seal section SHALL use the sample case `demo/cases/hero-golden-hour.json` (fictional, synthetic) and the
   existing `runTamperDemo` from `apps/web/src/case/tamper-copy.ts`.
2. WHEN the judge presses "Try to change the case", THE Seal section SHALL show that the changed copy fails the
   check and the original still passes, each in words.
3. THE demo SHALL work on a copy in memory. It SHALL NOT change the sample, the device case, or any storage.
4. IF the sample cannot be read as a valid log, THEN THE Seal section SHALL show the code E-VALIDATION and one
   next action in text, and the other four sections SHALL still render.
5. THE Seal section SHALL show the number of events in the sample, counted from the log.

### Requirement 4: The Ledger, pack check

**User story:** As a judge, I want to run the pack validator on the three bundled packs, so that I can see the
rules that guard every helpline and deadline.

1. WHEN the judge presses "Check the packs", THE Ledger SHALL run `getPack` (which runs `validatePack`) for IN, GB
   and US and show one row per country.
2. EACH row SHALL show the country name, the pack status read from `meta.status`, and "Valid" or the issue rule
   codes (for example `PACK-SRC-1`), listed once each.
3. THE Ledger SHALL show a country as valid only when the validator returned ok. It SHALL NOT say "safe".
4. THE Ledger SHALL show UK and US as "official sources, data-only preview" as the picker does (D115a).
5. THE Ledger SHALL NOT show pack text, phone numbers or other contact details; it shows codes and counts only.

### Requirement 5: The Drill and the Coven (D71, D97h, D117)

**User story:** As a judge, I want to test failure modes and see who built the product, so that I can judge
reliability and the use of Kiro.

1. THE Drill section SHALL hold two links, `/?drill=ai-down` and `/?drill=slow`, each with a plain meaning ("The
   AI helper is down", "The AI helper is slow"), and a note on testing offline in the browser tools (switch the
   network to offline, then reload; the helpline stays available).
2. THE Coven section SHALL list the eight custom agents of `docs/COVEN.md`, each with its picture, its themed name
   and its plain role in brackets, for example "Pumpkin-smith (writes code)".
3. THE pictures SHALL be the original drawings in `docs/brand/coven/*.svg`, shown as decorative images (empty
   alt text) because the name and role sit beside them. No third-party character or logo SHALL be used.
4. THE Coven section SHALL also hold a short "How Kiro built this" list with repo paths only: specs
   (`.kiro/specs/`), steering (`.kiro/steering/`), hooks (`.kiro/hooks/`), agents (`.kiro/agents/`), the MCP
   server (`mcp/pack-validator`, configured in `.kiro/settings/mcp.json`) and the workflow
   (`.kiro/workflows/clawback-feature-pipeline.md`).
5. EVERY number the Board shows (events in the sample, text length, masked count, number of agents, number of
   packs checked) SHALL come from `.length`, a count or a file read at run time. THE Board SHALL NOT show a count
   of tests, credits, hours or lines. A hygiene test scans the `judge` sources for numeric literals in JSX text.
6. THE Board SHALL show the Halloween look (night sky, moon, the Coven). Every CSS animation of the Board SHALL sit
   inside `@media (prefers-reduced-motion: no-preference)`, so nothing moves when the preference is set. Text and
   controls SHALL keep contrast of 4.5:1 or more (axe).

### Requirement 6: `npm run judge-demo` (D71)

**User story:** As a judge, I want one command that proves the rules offline, so that I do not have to trust a claim.

1. WHEN a judge runs `npm run judge-demo`, THE script SHALL run a fixed set of test files with Vitest, offline and
   with no key, and no new dependency.
2. THE set SHALL have these checks: masking (`packages/core`), seal and hash chain (`packages/core`), pack
   validation (`packages/packs`), the Judge Lab presets and the tamper demo (`apps/web/src/judge`,
   `apps/web/src/case`).
3. THE script SHALL print one line per check, "Treat (passed)" or "Trick (failed)", with the check name and the
   number of tests run, then one summary line with counts computed from the results.
4. THE exit code SHALL be 0 only when every check passed and every check ran at least one test. A missing test
   file, a crash or an unreadable report SHALL be a "Trick (failed)" line, never a skipped line.
5. THE scorecard text SHALL come from one pure function, `formatScorecard`, so that it can be tested.
6. THE script SHALL print no pasted text, identifier or secret.

## Reconcile table

| Source | What it says | How this spec fits |
| --- | --- | --- |
| hero-path (`.kiro/specs/hero-path`) | R5.3, R5.4 define the tamper demo on the device case | R3 reuses `runTamperDemo` on a sample; hero-path text unchanged |
| hero-path R1.7, `app-screen.ts` | `chooseScreen` picks the victim screen | The Board is chosen before `HeroApp`, by path; `chooseScreen` is untouched |
| inclusive-ui R1, R3.3, R4 | text size, focus on heading, read aloud, axe | R1.6 reuses them; D116f says the full Halloween look lives only here |
| foundation R13.1 | one `main`, one `h1` | R1.1 keeps both |
| foundation R12 | strict CSP, Trusted Types, no inline code | R5.3 and design use `img-src 'self' data:` assets only; no inline style |
| golden-hour-ritual R2.3 | `?drill=ai-down`, `?drill=slow` | R5.1 only links to them |
| D71, D72, D63 | judge-demo, Judge Lab, tamper demo | R6, R2, R3. D72 free paste and the canary property stay as decided |
| D97h, D117 | theme, plain meaning beside themed labels | R2.6, R5.2, R6.3 |
| i18n.md | every key in `en` and `te` | Design: keys `judge.*` in both catalogs |

## Open questions for the owner (defaults are used)

1. Telugu text for the board is an AI draft (T-020). Default: the board's themed names stay in English inside
   Telugu sentences, with `lang="en"`.
2. The Coven pictures are inlined by the build (small SVG files, `data:` URLs). Default: yes; this works offline.
