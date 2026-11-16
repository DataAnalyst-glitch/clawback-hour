# Engineering coverage (25 dimensions)

How Clawback Hour covers a full production engineering checklist. Status is honest: **Planned** until a test,
file or PR proves it. "N/A by design" means the dimension does not apply because of a deliberate decision.

Project type: AI application + offline-first mobile PWA + high-risk domain (money and victim safety).

| # | Dimension | How we cover it | Where | Status |
| --- | --- | --- | --- | --- |
| 1 | Problem definition | Golden hour after a scam; official data | PRD doc, `docs/facts.json` | Planned |
| 2 | Requirements | EARS requirements with IDs, Kiro specs | `.kiro/specs/` | Planned |
| 3 | Scope management | Tiers, cut order, scope freeze | `docs/DECISIONS.md` (D75) | Done |
| 4 | UX | Calm panic screens, 3-minute time-to-ready, five-person drill | D20, D73, `ux-stress.md` | Planned |
| 5 | UI / design system | Design tokens, Spirit Pages limits | `design-system.md`, D76 | Planned |
| 6 | Architecture | Modular monorepo: pure core, PWA, AI only in the client adapter `apps/web/src/ai/` (D100b) | `structure.md`, `tech.md` | Planned |
| 7 | Code quality | TypeScript strict, lint, small modules, reviews | `npm run check` | Planned |
| 8 | Database | No server database by design; case lives on the device; family mode link carries a redacted, encrypted snapshot in the URL fragment | `tech.md` | N/A by design |
| 9 | API | Netlify Functions (no AI calls, D100(b)); strict JSON schema in and out for the client AI adapter `apps/web/src/ai/`; MCP server tools | D54, `tech.md` | Planned |
| 10 | Integrations | Official links only; no auto-submission, no scraping, no unofficial APIs | AGENTS.md rule 1 | Planned |
| 11 | Security | No accounts (nothing to steal); secrets only in Netlify; prompt-injection defence; rate limits; strict CSP; secret scan | `security.md`, `docs/SECURITY.md` | Planned |
| 12 | Error handling | Error codes with calm messages; AI optional | `reliability-error-handling.md` | Planned |
| 13 | Networking | HTTPS only, strict CSP, same-origin functions (no open CORS), 8 s AI timeout, offline cache | `tech.md` | Planned |
| 14 | Reliability | Offline-safe 1930, autosave, kill switch to manual mode, idempotency | D68-D70, D79 | Planned |
| 15 | Data protection | OTP/PIN never stored, masking, device-only case, redacted share cards, delete-my-case and retention (D82) | `security.md`, D82 | Planned |
| 16 | Testing | Unit, property (fast-check), e2e (Playwright), a11y (axe), AI eval suite | `testing.md` | Planned |
| 17 | Edge cases | Judge Lab hostile inputs, canary, duplicate taps, offline, AI down | D72, D79 | Planned |
| 18 | Performance | Slow 3G + CPU throttle e2e, Lighthouse budgets | D69 | Planned |
| 19 | CI/CD | PR-only flow, CI gates on every PR | D70 | Planned |
| 20 | Infrastructure | Static PWA on CDN + serverless functions; load balancing handled by the host | D70 | N/A by design (beyond host) |
| 21 | Monitoring | `/api/health`, uptime monitor, privacy-safe logs | D70 | Planned |
| 22 | Configuration | Local / PR preview / production; env vars; kill switch acts as a feature flag | D70 | Planned |
| 23 | Backup and recovery | Device autosave + export/import of the sealed case file; stateless server; RPO and RTO stated (D82) | D82, `docs/RUNBOOK.md` | Planned |
| 24 | Documentation | README, KIRO_USAGE, RELIABILITY, RUNBOOK, SECURITY, known limitations | `docs/` | Planned |
| 25 | Release and maintenance | Release tags, CHANGELOG, Dependabot, CodeQL, rollback until judging ends | D70, D83, `.github/` | Planned |
| + | Team process | PR template with Definition of Done, issue templates, CONTRIBUTING, Code of Conduct, branch protection on main | D83, `.github/` | Planned |

Build depth (D89): event-sourced, hash-chained case log; state machine with model-based property tests; signed packs (Ed25519); SBOM + build provenance; strict CSP + Trusted Types.

Project-specific extras: AI hallucination and injection (cite-or-drop D48, eval suite), agentic tool
permissions (sandbox, permissions.yaml, read-only reviewer agents), mobile offline support (PWA cache).

Quality proofs (D91): C4 + data-flow diagrams, bundle-size gate, SECURITY.md, CODEOWNERS, Conventional Commits, one-command setup and demo seed (foundation); mutation testing on core, gitleaks + licence check + npm audit + OpenSSF Scorecard, AI eval report, game-day drill (Week 3). Status: Planned.
