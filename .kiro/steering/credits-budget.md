---
inclusion: always
---

# Credits budget

Budget: a one-time Kiroween bonus of 4,000 credits (expires in about 7 weeks) plus 50 per month on the free
plan, for a ~3-week build. Spend credits where they add quality; save them everywhere else.
The agent cannot see the credit counter or switch models. The human does both.

## Rules for the agent (every session)
1. Read only the files the task names, plus steering. Never scan the whole repo unless asked.
   Prefer search over opening many files.
2. Do not re-read a file you already read in this session unless it changed.
3. Make the smallest change that meets the requirement. Batch related edits into one pass. No rewrites for style.
4. Get it right the first time: state your plan in a few bullets before large edits. Ask one clear question
   instead of guessing and redoing.
5. Before any expensive action (running all tasks of a spec, large refactors, multi-model reviews, long test
   loops), say it will be expensive and wait for a yes.
6. Run tasks in waves (the task dependency graph), not all at once. Stop and report after each wave.
7. When a check fails, read the error and fix the cause. Never retry the same failing command blindly more than twice.
8. Keep replies short: a summary, the diff, and next steps. No long restatements of the task.
9. Never use or suggest a 6x model for routine work. Suggest a cheaper model when a task is routine
   (docs, journal lines, boilerplate, renames).
10. At the end of every task, print one line for the journal:
    `Credits: <fill from the Est. Credits Used line> | Task: <spec-slug and task id> | Model: <name>`

## Rules for the human
- Model: Auto by default. A cheaper model for routine work after one quality check. A 6x model only once,
  for the final safety review of `packages/core` and the AI boundary.
- Start a new session for each task, so old history does not make every message expensive.
- Copy the Est. Credits Used number into `docs/kiro-journal.md` after every task.
- Weekly check: credits used vs plan. If over, cut by the cut order in `docs/DECISIONS.md`, never by skipping tests.

## Planned budget (a guide, not a hard limit)
| Period | Up to |
| --- | --- |
| Week 1 | 600 |
| Week 2 | 1,400 |
| Week 3 | 1,200 |
| Week 4 | 400 |
| Reserve | 400 |

## From 19 Nov 2026
- About 850 credits are left for this project.
- Use Haiku for records, journal and steering. Use Auto for code and tests.
- The owner runs the tests.
- Use one task per session.
- Record each task's credits in `docs/kiro-journal.md`.
