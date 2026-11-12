# Runbook (judging period: submission to 29 Jan 2027)

Short, do-this-now steps for the owner. Keep it current; test each drill once before submission.

## Site down or broken deploy
1. Check the uptime monitor and `/api/health`.
2. Netlify → Deploys → pick the last good deploy → **Publish deploy** (one-click rollback).
3. Open an issue with what happened; fix on a branch; merge only with CI green.

## AI key leaked or failing
1. Revoke the key at the provider; create a new key.
2. Netlify → Site configuration → Environment variables → replace the key; redeploy.
3. Until fixed, the kill switch keeps the app in demo/manual mode (E-KILL-SWITCH).

## Spend cap reached
1. The kill switch moves the app to demo/manual mode automatically.
2. Decide: raise the cap slightly, or stay in demo mode until the next billing day.

## Supabase paused or unreachable
1. Local-first mode keeps working; only opt-in sync is affected.
2. Resume the project in the Supabase dashboard; confirm the keep-alive job runs.

## Before submission (drills)
- [ ] Rollback drill done once
- [ ] Kill-switch drill done once (remove the key in a preview deploy)
- [ ] Uptime monitor alert received once
