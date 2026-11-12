---
inclusion: always
---

# No spec gaming

A passing test must mean the behaviour is real.

1. Never weaken, skip, delete or rewrite a test just to make it pass. If a test looks wrong, stop and explain why.
2. Never hard-code expected outputs, special-case test inputs, or mock the unit under test.
3. No broad `try/catch` that swallows errors; every caught error maps to an error code (see reliability steering).
4. Never mark a task done or a test passing without running it and showing the output.
5. Property tests check rules from the spec (with requirement IDs), not copies of the implementation.
6. If a requirement cannot be met, say so in the task notes instead of faking it.
7. Each time Kiro tries to game a spec, log it in `docs/kiro-journal.md` under "Kiro got it wrong", with what caught it.
