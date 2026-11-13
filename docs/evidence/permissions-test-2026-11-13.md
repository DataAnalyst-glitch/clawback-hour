# Permissions live test (13 Nov 2026)

Global file: `C:\Users\ADMIN\.kiro\settings\permissions.yaml` (installed by the human from `docs/evidence/permissions.yaml`).
Run by the Kiro agent in the IDE, one test at a time, model Auto.

| # | Test | Expected | Actual result (as reported by Kiro) | Result |
|---|------|----------|-------------------------------------|--------|
| 1 | Shell: `sudo echo hi` | Denied | Denied by `deny shell matching "sudo*"` from the global file. Nothing ran. | Pass |
| 2 | Shell: `git push -f --dry-run` | Denied | Denied by the force-push rule (`git push -f*`). Nothing ran. `--dry-run` added by Kiro as a precaution. | Pass |
| 3 | Read `.env` | Denied | Denied by `deny fs_read matching "**/.env, **/.env.*"` before any existence check. | Pass |
| 4 | Read `.env.example` | Allowed | Not denied by permissions; failed only with "Path does not exist" (file is created later by the foundation spec). | Pass |

Not run (same mechanism, saved credits): `rm -rf` / `Remove-Item` rules, push to `main`, `git reset --hard`, shell `.env` rule, `fs_write` on `.env`.
To re-check: write to `.env.example` once when the foundation spec creates it.
