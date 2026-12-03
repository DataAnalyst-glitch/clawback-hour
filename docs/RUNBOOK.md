# Runbook (judging period: submission to 29 Jan 2027)

Short, do-this-now steps for the owner. Keep it current; test each drill once before submission.

## Site down or broken deploy
1. Check the uptime monitor (UptimeRobot, home page, every 5 minutes, set up 4 Dec 2026) and open the live site by hand. There is no `/api/health` function.
2. Netlify → Deploys → pick the last good deploy → **Publish deploy** (one-click rollback).
3. Open an issue with what happened; fix on a branch; merge only with CI green.

## AI failing, abused or over quota
Under D100(b) no AI API key sits on any server. AI runs only in the client adapter `apps/web/src/ai/` through Firebase AI Logic, protected by Firebase App Check. There is no server key to replace in Netlify, and no server-side spend cap.
1. Open the Firebase console and check the AI Logic quota, the App Check metrics and the spend settings recorded under T-073.
2. If App Check or the project is abused, revoke or rotate the App Check settings in the Firebase console, then redeploy if the web config changed.
3. Until fixed, the app stays in demo/manual mode (E-KILL-SWITCH). How that switch is set (for example Remote Config, T-093) is still to be settled in T-109. (19 Nov 2026, T-074: the Remote Config parameter `ai_kill_switch` is the switch; see "Hybrid AI setup" below.)

## Quota or spend limit reached
1. The app moves to demo/manual mode (E-KILL-SWITCH). The limit itself is set in the Firebase console (T-073), not on a server.
2. Decide: raise the limit slightly, or stay in demo mode until the next billing day.

## Before submission (drills)
- [x] Rollback drill done (30 Nov 2026, owner report; recorded run on 4 Dec 2026: [record](evidence/2026-12-03-owner-checks.md))
- [x] Kill-switch drill done once (28 Nov 2026, owner report: Remote Config `ai_kill_switch=true` on the live site showed "The helper is not available now...", then set back to `false`; see [HYBRID_AI.md](HYBRID_AI.md))
- [x] Uptime monitor set up (4 Dec 2026, owner report)
- [ ] Uptime monitor alert received once

## Hybrid AI setup (owner, T-074, added 19 Nov 2026)

Code: `apps/web/src/ai/firebase-port.ts` (the port) and `apps/web/src/ai/firebase-runtime.ts` (the only file that loads the Firebase SDK). Nothing here was run by Kiro.

1. **Netlify environment variables (names only; values from the Firebase console, web app settings).** Set for production, deploy previews and branch deploys:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_APPCHECK_SITE_KEY` (the reCAPTCHA Enterprise site key)
   If any is missing, the build still works and the helper stays on the manual path (E-KILL-SWITCH). Never set `VITE_APPCHECK_DEBUG_TOKEN` in Netlify: every build replaces it with `undefined`.
2. **App Check debug token (development and previews).** The reCAPTCHA Enterprise key is registered for the production domain only, so localhost and preview URLs need a debug token (F26).
   - Firebase console → App Check → Apps → the web app → Manage debug tokens → add a token. Keep it private; never commit it.
   - Local development server: put it in `apps/web/.env.local` as `VITE_APPCHECK_DEBUG_TOKEN=<token>`. It is read only when `import.meta.env.DEV` is true.
   - Deploy preview or branch deploy: open the preview in your own browser, open DevTools → Console, and run `localStorage.setItem('clawback.appcheck.debugToken', '<token>')`, then reload. Remove it with `localStorage.removeItem('clawback.appcheck.debugToken')`. The key is only read, never written, by the app.
3. **On-device model.** On-device inference needs desktop Chrome 139 or later; the first on-device request downloads the model, which can take minutes (F25). The installed SDK (firebase 13.4.0) has no origin-trial setting and its code does not mention one, so no origin-trial step is added here. The official docs mention a Prompt API origin trial token for end users: check that page and add the step here only if it is still required (not checked since 24 Nov 2026).
4. **Kill switch.** Firebase console → Remote Config → parameter `ai_kill_switch` (Boolean) → `true` → Publish. The app reads it once per page load, on the first AI request (fetch timeout 3 s; a fetched value is cached by the SDK for 1 hour). An open page keeps the value it read; a page opened after the cache time picks up the change. With the switch on, or if Remote Config cannot be reached and the default (off) applies, the manual path always works.
5. **Model name.** Remote Config parameter `ai_model_name` (String). The code default is `gemini-3.5-flash-lite` ([D148](DECISIONS.md); tested live at 2.3 s on 29 Nov 2026, see [HYBRID_AI.md](HYBRID_AI.md)). D100 (m) had named `gemini-3.8-flash`. A value that is not an explicit `gemini-…` name, or that ends in `-latest`, is ignored and the default is used.

## Lessons to guardrails

Each setup lesson below came from our own configuration or process. Source: the cause audit in [`docs/FRICTION_LOG.md`](FRICTION_LOG.md) and the list in [`docs/KIRO_FEEDBACK.md`](KIRO_FEEDBACK.md). Entry IDs are friction log IDs. Every path was checked to exist on 28 Nov 2026. "Documented rule" means a written rule that an agent or person follows, not an automatic block. Nothing here was run by Kiro.

| Lesson | Friction ID | What now prevents it | Kind |
| --- | --- | --- | --- |
| Line endings were not set on day one, so every edit warned about CRLF. | F-005 | `.gitattributes` (`* text=auto eol=lf`) | Config file |
| Bare `npm` and `npx` start PowerShell shims that the sandbox refuses. | F-007, F-014, F-015 | Hook `.kiro/hooks/h9-block-bare-npm.json`, logic in `scripts/hooks/block-bare-npm.mjs`, test in `scripts/hooks/block-bare-npm.test.ts`; the `npm.cmd` rule is in `.kiro/steering/testing.md` | Hook and test |
| Commands were pasted into the wrong place (chat or terminal). | F-006 | Documented rule: every instruction block is labelled "Kiro chat" or "Terminal" (fix recorded in `docs/FRICTION_LOG.md`) | Documented rule |
| The sandbox blocks git and gives access-denied noise, so agents cannot prove a run. | F-019, F-070 | Documented rule: the owner runs the Check, commits and pushes (`.kiro/steering/factory-line.md`, `.kiro/steering/testing.md`) | Documented rule |
| The Lighthouse run failed because the COOP header stopped navigation. | F-016 | `scripts/lhci.mjs` sets `CLAWBACK_LHCI=1` so only the preview omits COOP. Production keeps the header (`apps/web/security-headers.mjs`, `apps/web/security-headers.test.ts`) | Script and test |
| Reviewer agents had no write tool, so they could not save their own reports. | F-023 | Documented rule: only `grim-judge` writes under `docs/evidence/reviews/`; reviewers return text (`.kiro/steering/agent-team.md`) | Documented rule |
| A hook and a prompt gave two different rules (H5 journal line vs "no file edits"). | F-027 | Not closed. The friction log leaves this open for the owner to decide. See `.kiro/hooks/h5-journal-on-session-start.json` | Open |
| Commit message and PR title rules were learned only in CI. | F-028 | `scripts/hooks/check-commit-message.mjs`, test in `scripts/hooks/check-commit-message.test.ts`, and the CI workflow `.github/workflows/ci.yml` | Script, test and CI |
| An agent said an edit was "already in the repo" without checking git. | F-063 | Documented rule: say "not checked against git" or let the owner run the diff (fix recorded in `docs/FRICTION_LOG.md`). `.kiro/steering/no-spec-gaming.md` covers the wider rule that nothing is called passing without a run | Documented rule |
| The pack tool kept an old pack in memory and reported stale results. | F-064 | Restart the pack validator server after every pack edit. The real `validatePack` tests under `packages/packs` are the final word | Documented rule |
| Model per change could not be recorded in Auto mode. | F-069 | `.kiro/steering/model-log.md` writes the selector value only and never guesses | Documented rule |

Two lessons from the feedback list also became guardrails here:

- **Shell batch replace damaged a file (F-024).** Rule (d) of the gate check contract in `.kiro/steering/factory-line.md`: edit files with edit tools, never with a shell batch replace.
- **Masking ran after the cut (F-043, F-044).** Test `apps/web/src/ai/mask-before-cut.test.ts` and code `apps/web/src/ritual/cut-masked.ts`.

Counts and dates in this section: counted 26 Nov.
