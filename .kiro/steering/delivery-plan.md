---
inclusion: always
---
# Delivery plan

Public-safe planning note. It adds no feature and no scope.

## Order of work
1. T-201: data reaches the 1930 script and the Complaint Packet, with a journey e2e test.
2. Evidence extractor, task 5.3.
3. Task 5.2.
4. Task 5.4.
5. MCP tools get_official_helpline and verify_contact, and the Power (T-216, D123).

Tier 1.5 and Tier 2 start only if credits remain after the 24 Nov Go/No-Go.
The cut order stays as in the planning list, section "Master cut order".

## Gates per change
- Spec first.
- Tests are written before code, by a different agent from the one that writes the code.
- The owner runs the targeted tests and the full check in a normal terminal.
- CI runs on the pull request.
- Anything a user sees gets a live check on the dev deploy.
- Production merges happen only on 24 and 29 Nov, with the owner's yes.

## Requirements
- At most 6 criteria per requirement.
- Do not restate steering in a requirement. Link to the steering file instead.

## Engineering lessons
- Repo-wide guard tests run in every targeted run that touches screens, locales or app.css.
- Measure before switching a model (live test, D127).
- After a deploy, check that the new service worker is active.
- Configured is not executed, and executed is not verified.

## Kiro features in every task
Each task note in tasks.md names the features it used: spec task with requirement IDs; steering files that apply; hooks for checks and records that repeat; one fast-check property per correctness property, requirement ID in the test name; the custom agent from agent-team.md that fits; MCP clawback-pack-validator for pack data and copy checks.
