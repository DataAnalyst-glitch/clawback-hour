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
3. Until fixed, the app stays in demo/manual mode (E-KILL-SWITCH). How that switch is set (for example Remote Config, T-093) is still to be settled in T-109.

## Quota or spend limit reached
1. The app moves to demo/manual mode (E-KILL-SWITCH). The limit itself is set in the Firebase console (T-073), not on a server.
2. Decide: raise the limit slightly, or stay in demo mode until the next billing day.

## Before submission (drills)
- [ ] Rollback drill done once
- [ ] Kill-switch drill done once (switch AI off in a preview deploy and check the demo/manual mode banner; method per T-109)
- [ ] Uptime monitor alert received once
