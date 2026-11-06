---
inclusion: always
---

# Tech

- TypeScript strict everywhere. Node 24, npm 11 (developer machine, Nov 2026).
- Monorepo layout in structure.md. `packages/core` is pure: no network, no database, no AI, no clock
  (time is injected).
- UI: React + Vite PWA. Backend: Netlify Functions. Optional sync: Supabase with row-level security.
- Tests: Vitest, fast-check (property tests), Playwright, axe-core. Pin dependency versions; keep dependencies minimal.
- AI calls only in `netlify/functions`, strict JSON schema in and out, 8 s timeout, rate limited,
  input passed through `maskSensitive` first.
- Check command (to be defined in the first spec as `npm run check`): typecheck, lint, unit and property
  tests, pack validator, locale parity, copy lint, secret scan.
- Licence MIT. No third-party scripts in the browser. Strict CSP.
