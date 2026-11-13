# Kiro friction log

Genuine entries only. See `.kiro/steering/friction-log.md` for the protocol.

| ID | Date | Surface + version | Tried | Expected | Actual | Impact | Workaround | Suggested fix | Evidence | Category | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-001 | 2026-11-07 | Kiro Web / IDE 1.4.121 | Sign in to IDE with GitHub | Same credits as Google sign-in | GitHub sign-in is a separate identity: 0/50 credits, no kiroween bonus | ~5 min | Signed out; signed in with Google (bonus 4,000 visible) | Warn on sign-in that credits belong to the account used at redemption | Screenshots, 7 Nov 2026 | A | Worked around |
| F-002 | 2026-11-13 | Kiro IDE (Windows) | Ask the agent to log credits per task in the journal | Agent can read the Est. Credits Used figure for its own task | Agent cannot see the credit counter; it leaves a placeholder, the figure appears only in the UI after the reply | ~2 min per task, journal gaps | Human reads the account panel once a day and logs a running total; per-reply figures copied when visible | Expose Est. Credits Used to the agent or to hooks (for example an Agent Stop hook payload field) | kiro-journal 13 Nov; permissions session | A | Worked around; rule added to credits-budget.md (human logs credits) |
| F-003 | 2026-11-13 | Kiro IDE permissions | Keep permission deny rules in the repo so the team shares them | A workspace file such as `.kiro/settings/permissions.yaml`, versioned in git | Workspace scope lives in `~/.kiro/workspace-roots/<hash>/`; agents cannot write `~/.kiro/settings` (correct by design), so rules cannot be versioned or reviewed in a PR | ~10 min; manual install per machine | Record copy in `docs/evidence/permissions.yaml`; human installs the global file with one PowerShell command; live test 4/4 | Support an in-repo, agent-read-only permissions file that the IDE loads after a one-time human trust prompt | docs/evidence/permissions*.md | A | Worked around |
| F-004 | 2026-11-13 | Kiro IDE status bar | Check credits while working | Status bar shows bonus credits in use | Status bar shows "Kiro Free 0/50" while the kiroween bonus is being spent; bonus usage is visible only after clicking | Confusing; looked like no credits were used | Click the status bar entry once a day | Show the active credit source and its usage in the status bar | Screenshots 13 Nov | A | Worked around |
| F-005 | 2026-11-13 | Git on Windows + Kiro edits | Commit Kiro's steering edits | Clean commit | "LF will be replaced by CRLF" warning on every edited file; risk of whole-file diffs | Noise in every commit | Added `.gitattributes` with `* text=auto eol=lf` | (ours) set line endings on day one | PR #17 | B | Fixed (rule: .gitattributes) |
| F-006 | 2026-11-13 | Kiro IDE chat vs terminal | Run git commands | Commands run in the terminal at no cost | Commands pasted into Kiro chat were picked up by the agent (asking approval, costing credits); a Kiro prompt pasted into PowerShell produced parser errors | ~5 min, small credit cost | Cancelled; every instruction block is now labelled "Kiro chat" or "Terminal" | (ours) label every block; (Kiro) optional "this looks like shell; run in terminal?" hint | Screenshots 13 Nov | B | Fixed (rule: labelled blocks) |

## Steering conflicts and duplicates (review of 2026-11-13)

Category B (our harness). IDs use the S- prefix to keep them apart from Kiro friction (F-). Date for all rows: 2026-11-13.

| ID | Files | What conflicted or duplicated | Resolution | Decided by | Status |
| --- | --- | --- | --- | --- | --- |
| S-001 | safety #1, legal-safety #6, security bullet 5 | Secrets rule (ask, mask, store) written three times | Merged into safety.md rule 1 | Ownership choice (safety.md cites D3, D35, D78) | Resolved |
| S-002 | safety #4, legal-safety #1, #2 | No auto-submission and no scraping duplicated; only safety named unofficial APIs | Merged into legal-safety rule 1 | D35 | Resolved |
| S-003 | safety #2, legal-safety #3 | No legal advice duplicated with different helpline detail | Merged into legal-safety rule 2 | D35 | Resolved |
| S-004 | safety #6, legal-safety Data | Fictional data duplicated; only safety named brand names | Merged into legal-safety Data | Ownership choice | Resolved |
| S-005 | safety.md, legal-safety.md | Both claimed top precedence | safety.md wins; line added to legal-safety.md | Owner approval (Q5) | Resolved |
| S-006 | tech.md, security.md vs D81c, D82b, D15, D70 | tech.md listed Supabase sync; later decisions keep nothing on a server; security.md guardian-link bullet assumed server writes | Supabase dropped from tech.md. Family mode carries a redacted, encrypted snapshot in the URL fragment (security.md). D70 keep-alive and D15 Supabase wording remain in DECISIONS.md, which is not edited; they are superseded in practice | D81c, D82b; owner approval (Q2) | Resolved |
| S-007 | legal-safety #1 vs D84 | Pack Watcher reads official pages; rule banned scraping government portals | "No scraping" scoped to the app; Pack Watcher limits written into rule 1 | D84, D35; owner approval (Q3) | Resolved |
| S-008 | structure.md vs D86c | "AI or speech services" on the server; D86c uses on-device speech | Changed to AI only | D86c | Resolved |
| S-009 | structure.md vs D59, D84 | D59 path `crew/pack-watcher/`; D84 makes it a separate repo | structure.md says separate repo | D84 | Resolved |
| S-010 | structure.md (FR-n), testing.md (M1.4), D90b | Three requirement-ID styles | One format `<spec-slug> R<x.y>`; FR-n kept as alias table only. structure.md and testing.md updated | D90b; owner approval | Resolved |
| S-011 | ai-boundaries.md vs structure.md | Glob and text used `functions/`; code lives in `netlify/functions` | Glob and text changed to `netlify/functions` | AGENTS.md rule 3; owner approval (Q4) | Resolved |
| S-012 | testing.md vs D56, D90a | Copy routed to a `legal-reviewer` agent that does not exist | Changed to `safety-reviewer` | D56, D90a; owner approval | Resolved |
| S-013 | product.md vs D87 | Tier 3 still listed Pass the Flame level 3 | Removed from Tier 3 | D87 | Resolved |
| S-014 | tech.md, design-system.md vs D88 | Budgets stated in both | Kept only in tech.md; design-system.md points to it | D88; owner approval | Resolved |
| S-015 | i18n.md vs D8 | i18n.md required `hi` parity; D8 puts Hindi later | `en` and `te` parity now; `hi` optional until Tier 2. tone.md said "all three languages"; changed to English and Telugu now, Hindi Tier 2 | D8 | Resolved |
| S-016 | DAY_ONE_RULES.md | Cited D9 for the language rule; language is D8 | Changed to D8 | D8 | Resolved |
| S-017 | AGENTS.md vs safety.md, legal-safety.md | Five hard rules repeat steering rules | Left as is; AGENTS.md is a summary and is not edited | Owner instruction | Accepted |
| S-018 | ENGINEERING_COVERAGE.md row 13 vs tech.md | Cited tech.md for HTTPS and no open CORS, which tech.md lacked | Added to tech.md | ENGINEERING_COVERAGE row 13 | Resolved |
| S-019 | design-system.md | Colour token named "Safe" vs the never-say-"safe" rule | Renamed to "Calm" (same hex) | D78; owner approval | Resolved |
| S-020 | product.md vs D84 | Tier 3 line still lists Pack Watcher and the tooling bullet says Crew Pack Watcher is Tier 3; D84 moved it to Tier 2 | Tier 3 now "none"; Crew Pack Watcher is Tier 2 in a separate repo; tooling bullet fixed | D84 | Resolved |
| F-001 | Kiro sandbox (Windows), foundation wave 3 | Node child processes with piped stdio hang (Vitest `forks` pool, `spawnSync` with pipes); `stdio: 'inherit'` works | Vitest `pool: 'threads'`; git output read via a temp file descriptor (`scripts/git-output.mjs`) | Observed 13 Nov 2026 | Worked around |
| F-002 | Kiro sandbox (Windows), foundation task 7.2 | `import('rollup')` (native addon) never returns, so `workbox-build` cannot write `sw.js`; Vite (rolldown) itself builds | Build must be verified outside the sandbox; task 7.2 left open | Observed 13 Nov 2026 | Open |
| F-003 | Kiro sandbox, foundation task 2.1 | `prettier --check .` fails with EPERM scanning `.kiro/settings` | Format scripts list source folders explicitly (`.kiro/` is in `.prettierignore` anyway) | Observed 13 Nov 2026 | Worked around |
