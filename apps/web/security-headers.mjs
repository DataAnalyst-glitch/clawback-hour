// Single source of the Web Shell security headers (foundation R12.1 to R12.7).
// Feeds Netlify (dist/_headers), `vite preview` and the tests, so they cannot drift.

// T-074 (19 Nov 2026): the exact hosts the Firebase AI Logic path needs. Each is a fixed https origin or path, no
// wildcard. They are used only after the person taps the helper button (the SDK is a lazy chunk).
/** reCAPTCHA Enterprise, the App Check provider. Values from the reCAPTCHA FAQ "CSP" answer (docs.cloud.google.com/recaptcha/docs/faq, read 19 Nov 2026). */
const RECAPTCHA_SCRIPT = [
  'https://www.google.com/recaptcha/',
  'https://www.gstatic.com/recaptcha/',
];
const RECAPTCHA_FRAME = [
  'https://www.google.com/recaptcha/',
  'https://recaptcha.google.com/recaptcha/',
];
const RECAPTCHA_CONNECT = ['https://www.google.com/recaptcha/'];
/**
 * Firebase services called by the SDK (hosts read from firebase 13.4.0 sources): the AI Logic API
 * (@firebase/ai DEFAULT_DOMAIN), the App Check token exchange (@firebase/app-check), Remote Config fetch
 * (@firebase/remote-config) and the Installations service Remote Config needs (@firebase/installations).
 */
const FIREBASE_CONNECT = [
  'https://firebasevertexai.googleapis.com',
  'https://content-firebaseappcheck.googleapis.com',
  'https://firebaseremoteconfig.googleapis.com',
  'https://firebaseinstallations.googleapis.com',
];
/**
 * Trusted Types: @firebase/app sets the reCAPTCHA script src through its own policy, 'firebase-js-sdk-policy',
 * which accepts only the two reCAPTCHA script URLs (ALLOWED_SCRIPT_URLS in @firebase/app 0.16.7). Without the
 * name the SDK cannot load reCAPTCHA under require-trusted-types-for 'script'.
 */
const FIREBASE_TT_POLICY = 'firebase-js-sdk-policy';
/**
 * T-074 (19 Nov 2026 live test): enterprise.js itself assigns a plain string to a script src, which only a policy
 * named "default" can accept. Our default policy (src/recaptcha-trusted-types.ts) accepts only the two
 * reCAPTCHA script prefixes and refuses HTML and script from strings.
 */
const DEFAULT_TT_POLICY = 'default';
/**
 * T-240 (21 Nov 2026, owner's written yes, R20.4 option E1): reCAPTCHA creates a policy named
 * 'goog#html'. Without the name the browser blocks that policy. It adds no `*` and no `allow-duplicates`.
 */
const GOOG_HTML_TT_POLICY = 'goog#html';

const CSP = [
  "default-src 'none'",
  ["script-src 'self'", ...RECAPTCHA_SCRIPT].join(' '),
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  ["connect-src 'self'", ...FIREBASE_CONNECT, ...RECAPTCHA_CONNECT].join(' '),
  ['frame-src', ...RECAPTCHA_FRAME].join(' '),
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  'upgrade-insecure-requests',
  "require-trusted-types-for 'script'",
  `trusted-types clawback ${FIREBASE_TT_POLICY} ${DEFAULT_TT_POLICY} ${GOOG_HTML_TT_POLICY}`,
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
