# Owner checks, 30 Nov 2026

Record of owner reports. Kiro did not run or see any of these checks. Device: Android phone, Chrome. Commit hash: not recorded (docs only, nothing was run by Kiro). Command: none; these are hand checks on the live site.

| Check | What the owner saw | Result |
| --- | --- | --- |
| Airplane mode | The installed PWA opened, the case resumed, and Call 1930 opened the dialer | Passed once |
| On-device model | None on this phone, so the consent panel showed. After the tap, the cloud fill took 3.1 s | Passed once |
| Amount across restart | A confirmed amount survived an app restart and reached the call script | Passed once |
| TalkBack | Headings and every button were read by name | First manual pass, not a full audit |
| User task | One friend was given only the live link and the task "show how you would report a money scam". They completed all 6 steps alone | One person, made-up scenario, not a victim |

## What this closes

- The airplane-mode check (README, HYBRID_AI, RELIABILITY).
- The "no manual screen-reader pass" line, replaced by "first TalkBack pass done" (ACCESSIBILITY, README).
- The "first user drill" item, replaced by "one friend finished the task" (README). More drills stay open.
- The kill-switch drill in the RUNBOOK, ticked on the 28 Nov 2026 evidence in HYBRID_AI.

## What stays open

- Rollback drill.
- Final `npm run judge-demo` run.
- Health check and uptime alert.
- Full screen-reader audit (full TalkBack walk, NVDA).
- Telugu walk of the case screens.

## Limits

One phone, one run each. The user task had one participant who was not a victim and used a made-up scenario. It does not show how a person in distress would manage.
