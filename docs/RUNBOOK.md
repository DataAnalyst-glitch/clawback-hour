# Runbook (judging period: submission to 29 Jan 2027)

Short, do-this-now steps for the owner. Keep it current; test each drill once before submission.

## Site down or broken deploy
1. Check the uptime monitor and `/api/health`. (Planned, not built as of 16 Nov 2026: no `/api/health` function and no uptime monitor exist yet. Until they do, open the live site by hand.)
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
- [ ] Rollback drill done once
- [ ] Kill-switch drill done once (switch AI off in a preview deploy and check the demo/manual mode banner; method per T-109)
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
3. **On-device model.** On-device inference needs desktop Chrome 139 or later; the first on-device request downloads the model, which can take minutes (F25). The installed SDK (firebase 13.4.0) has no origin-trial setting and its code does not mention one, so no origin-trial step is added here. The official docs mention a Prompt API origin trial token for end users: check that page before the 24 Nov merge and add the step here only if it is still required.
4. **Kill switch.** Firebase console → Remote Config → parameter `ai_kill_switch` (Boolean) → `true` → Publish. The app reads it once per page load, on the first AI request (fetch timeout 3 s; a fetched value is cached by the SDK for 1 hour). An open page keeps the value it read; a page opened after the cache time picks up the change. With the switch on, or if Remote Config cannot be reached and the default (off) applies, the manual path always works.
5. **Model name.** Remote Config parameter `ai_model_name` (String). The code default is `gemini-3.8-flash` (stable on the Gemini Developer API, models page read 19 Nov 2026). A value that is not an explicit `gemini-…` name, or that ends in `-latest`, is ignored and the default is used.
