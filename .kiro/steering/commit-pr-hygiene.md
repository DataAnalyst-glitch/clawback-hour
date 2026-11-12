---
inclusion: always
---

# Commit and PR hygiene (D66)

Judges read commit history as evidence that the work happened during the submission period.

- Commit small and often: at least one meaningful commit on every working day.
- One task from `tasks.md` = one branch = one pull request. Never push straight to `main`.
- Conventional messages: `feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`; mention the spec and task id, e.g. `feat(triage): 3-tap panic triage (spec triage, task 2.1)`.
- Files drafted outside Kiro say so in the commit message and in `docs/kiro-journal.md`.
- No end-of-project mega commit. No force-push on shared branches.
- Before merging: CI green, safety-reviewer PASS for anything touching packs, redaction or AI output.
