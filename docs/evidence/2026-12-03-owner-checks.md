# Owner checks, 3 Dec 2026

Record of owner reports. Kiro did not run or see these checks.

| Check | What the owner saw | Result |
| --- | --- | --- |
| Telugu walk of the case screens | The case screens read correctly in Telugu (owner is a native speaker) | Passed once |
| `npm run judge-demo` on `main` (0625040), 4 Dec 2026 | Masking 35 tests, Seal and chain 41, Pack validation 42, Judge Lab presets 18, Tamper demo 28: "5 of 5 checks passed." | Passed |
| Rollback drill on Netlify, 4 Dec 2026 (about 00:12 to 00:15 IST) | Published the older production deploy `main@ae45a3d`; Netlify showed it as Published and the live site answered 200. Then published `main@0625040` again; Netlify showed it as Published and the site answered 200. Both deploys serve the same app bundle (`index-D-HlKZD2.js`), because the commits between them changed docs only. Auto publishing stayed on. Run in the owner's Netlify account, during the owner's session, at the owner's request | Passed |
| Uptime monitor, 4 Dec 2026 (about 00:25 IST) | UptimeRobot monitor `clawback-hour.netlify.app`, HTTP, every 5 minutes, alerts to the owner's email. The dashboard showed the monitor created (status Preparing, first check pending) | Set up |

## What this closes

- The final `npm run judge-demo` run.
- The rollback drill record.
- The uptime monitor (a monitor on the home page; there is no `/api/health` endpoint).
- "Telugu walk of the case screens" from [2026-11-30-owner-checks.md](2026-11-30-owner-checks.md).

## What stays open

- An uptime alert received once.
- Full screen-reader audit (full TalkBack walk, NVDA).
