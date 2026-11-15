// Single source of the Web Shell security headers (foundation R12.1 to R12.7).
// Feeds Netlify (dist/_headers), `vite preview` and the tests, so they cannot drift.

const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  'upgrade-insecure-requests',
  "require-trusted-types-for 'script'",
  'trusted-types clawback',
].join('; ');

/** @type {Readonly<Record<string, string>>} */
export const securityHeaders = Object.freeze({
  'Content-Security-Policy': CSP,
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
});

/**
 * Headers for `vite preview`. Identical to `securityHeaders`, except that when
 * CLAWBACK_LHCI=1 (set only by scripts/lhci.mjs) Cross-Origin-Opener-Policy is left out,
 * because COOP swaps the browsing context and breaks Lighthouse tracing (NO_NAVSTART).
 * Nothing else is skipped. dist/_headers always uses `securityHeaders` (see toNetlifyHeaders).
 * The real COOP header is verified by e2e R12.7.
 * @param {Readonly<Record<string, string | undefined>>} [env]
 * @returns {Record<string, string>}
 */
export function previewHeaders(env = {}) {
  const headers = { ...securityHeaders };
  if (env['CLAWBACK_LHCI'] === '1') delete headers['Cross-Origin-Opener-Policy'];
  return headers;
}

/**
 * Netlify `_headers` file text: every header applies to every path.
 * @returns {string}
 */
export function toNetlifyHeaders() {
  const lines = Object.entries(securityHeaders).map(([name, value]) => `  ${name}: ${value}`);
  return ['/*', ...lines, ''].join('\n');
}
