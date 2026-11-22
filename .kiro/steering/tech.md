---
inclusion: always
---

# Tech

## Stack
- TypeScript strict everywhere. Node 24, npm 11 (developer machine, Nov 2026).
- npm workspaces monorepo; layout in structure.md. Workspace globs are fixed in the foundation spec.
- UI: React + Vite installable PWA (D88). Backend: none in this build (no Netlify functions); static site on Netlify.
- No database and no server-side case storage (D81c, D82b). The case lives on the device. Family mode (Tier 1.5, not built, D115) is
  described in security.md.
- Tests: Vitest, fast-check (property tests), Playwright, axe-core. Pin dependency versions; keep dependencies minimal.
- Licence MIT. No third-party scripts in the browser.

## Core is pure (`packages/core`)
- No network, database, AI, clock, randomness or other I/O. `now`, ids and randomness are passed in as arguments (D68).
- The case is an append-only log of typed events. Each event carries the SHA-256 of the previous event
  (hash chain). Current state is a pure reducer over the log. The Case Seal covers the whole history (D89a).
- Golden-hour and Case Board transitions are an explicit finite state machine. fast-check model-based tests check:
  the helpline is always reachable; no step is done before its prerequisite; deadlines never move backwards;
  replaying the log gives the same state (D89b).
- The SHA-256 implementation that keeps core I/O-free is chosen in the foundation spec.

## AI boundary
- AI calls only inside the single client adapter `apps/web/src/ai/` (Firebase AI Logic, D100b), never in
  `packages/core`; no AI API key sits on any server. Strict JSON schema in and out, 8 s timeout, rate limited,
  input passed through `maskSensitive` first. Detailed rules: ai-boundaries.md.

- Firebase SDK (dated note, 19 Nov 2026, D124 e, D120): `firebase` 13.4.0 (exact pin, `apps/web/package.json`) is
  imported only by `apps/web/src/ai/firebase-runtime.ts`, which is reached only through `import()` on the first AI
  request. It is lazy-loaded and never in the entry chunk. Tests: `apps/web/src/ai/ai-hygiene.test.ts`,
  `apps/web/src/ritual/ai-ports-lazy.test.ts`. The entry-chunk size in a real build is a browser and build check
  that is not yet verified (T-240).

## Browser hardening (D89e)
- Strict Content-Security-Policy with no inline scripts; Trusted Types for DOM writes.
- `Permissions-Policy` disables camera, microphone and geolocation (the app needs none).
- Delivered as response headers; the config file is chosen in the foundation spec.

## Mobile budgets (D88)
These budgets live only here. UX rules are in design-system.md.
- Works offline after first visit; show an update prompt, never a silent reload.
- 360 px wide layout. Initial JS under 200 KB gzipped. First screen usable on slow 3G within 5 seconds.
- Budgets are enforced by a script; the mechanism is chosen in the foundation spec.

## Gates
- `npm run check` is the fast gate for pre-commit. Run it before every commit (AGENTS.md). Hooks only call
  scripts in `scripts/hooks` (D62).
  Contents: typecheck, lint, unit and property tests (incl. model-based), pack validator, locale parity
  (en and te required; see i18n.md), copy lint, secret scan, dependency audit, AI eval suite replayed
  from recorded calls (offline), traceability (`npm run trace`; fails if a Tier 1 requirement has no test, D90b).
  **Planned, not yet in `npm run check` (15 Nov 2026, T-117):** pack validator, locale parity, copy lint,
  secret scan, dependency audit, AI eval suite and traceability. Today `check` runs format, lint, typecheck,
  hygiene (which includes the env guard) and unit tests (`scripts/check-stages.mjs`). Later specs add the rest.
- `npm run check:ci` is what CI runs. It calls `check` first, then e2e, axe and, at Tier 1.5, Lighthouse CI
  budgets (D69, D70).
- Tier 1.5: Ed25519-signed packs verified before use, with the bundled last-good pack as fallback (D89c);
  SBOM and build provenance per release (D89d).
