// Runs Lighthouse CI with CLAWBACK_LHCI=1 (works on Windows, no `VAR=1 cmd` syntax).
//
// Why: `vite preview` sends Cross-Origin-Opener-Policy: same-origin. COOP can swap the browsing
// context on the first navigation, so Lighthouse fails with NO_NAVSTART. With CLAWBACK_LHCI=1 the
// preview server leaves out that ONE header (apps/web/security-headers.mjs, previewHeaders).
// Every other header, including CSP and Trusted Types, is still sent. Production dist/_headers is
// unchanged and still carries COOP. The real header is verified by e2e R12.7 (and the unit tests
// in apps/web/security-headers.test.ts). See docs/FRICTION_LOG.md F-016.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// Resolve the lhci entry point so no shell or .cmd shim is needed.
const lhciBin = require.resolve('@lhci/cli/src/cli.js');

const result = spawnSync(
  process.execPath,
  [lhciBin, 'autorun', '--config=lighthouserc.json', ...process.argv.slice(2)],
  { stdio: 'inherit', env: { ...process.env, CLAWBACK_LHCI: '1' } },
);

if (result.error) {
  const code = /** @type {NodeJS.ErrnoException} */ (result.error).code ?? 'unknown';
  console.error(`lhci could not start (${code}).`);
  process.exit(1);
}
process.exit(result.status ?? 1);
