import { describe, expect, test } from 'vitest';
import { previewHeaders, securityHeaders, toNetlifyHeaders } from './security-headers.mjs';

const headers: Record<string, string> = securityHeaders;

function cspDirectives(): Map<string, string[]> {
  const csp = headers['Content-Security-Policy'] ?? '';
  const map = new Map<string, string[]>();
  for (const part of csp.split(';')) {
    const [name, ...values] = part.trim().split(/\s+/);
    if (name) map.set(name, values);
  }
  return map;
}

// T-074 (19 Nov 2026): Firebase AI Logic and reCAPTCHA Enterprise hosts, each listed exactly (see the reasons in
// security-headers.mjs). Any other host, or a change to one of these, fails the test.
const RECAPTCHA = 'https://www.google.com/recaptcha/';
const REQUIRED: Record<string, string[]> = {
  'default-src': ["'none'"],
  'script-src': ["'self'", RECAPTCHA, 'https://www.gstatic.com/recaptcha/'],
  'style-src': ["'self'"],
  'img-src': ["'self'", 'data:'],
  'font-src': ["'self'"],
  'connect-src': [
    "'self'",
    'https://firebasevertexai.googleapis.com',
    'https://content-firebaseappcheck.googleapis.com',
    'https://firebaseremoteconfig.googleapis.com',
    'https://firebaseinstallations.googleapis.com',
    RECAPTCHA,
  ],
  'frame-src': [RECAPTCHA, 'https://recaptcha.google.com/recaptcha/'],
  'manifest-src': ["'self'"],
  'worker-src': ["'self'"],
  'base-uri': ["'none'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
  'object-src': ["'none'"],
  'upgrade-insecure-requests': [],
  'require-trusted-types-for': ["'script'"],
  'trusted-types': ['clawback', 'firebase-js-sdk-policy', 'default', 'goog#html'],
};

describe('security headers', () => {
  test('foundation R12.2: CSP has every required directive with the exact sources, and no other directive', () => {
    const d = cspDirectives();
    for (const [name, values] of Object.entries(REQUIRED)) {
      expect(d.get(name), name).toEqual(values);
    }
    expect([...d.keys()].sort()).toEqual(Object.keys(REQUIRED).sort());
  });

  test('foundation R12.2: CSP has no unsafe keyword, wildcard, http: source or unlisted host', () => {
    const csp = headers['Content-Security-Policy'] ?? '';
    expect(csp).not.toContain("'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).not.toContain('*');
    expect(csp).not.toMatch(/(^|\s)http:/);
    // Every source token is a quoted keyword, the data: scheme, a listed https host or a listed policy name.
    for (const [name, values] of cspDirectives()) {
      for (const v of values) {
        const allowed =
          /^'(self|none|script)'$/.test(v) ||
          v === 'data:' ||
          (v.startsWith('https://') && (REQUIRED[name] ?? []).includes(v)) ||
          (name === 'trusted-types' && (REQUIRED[name] ?? []).includes(v));
        expect(allowed, `${name} ${v}`).toBe(true);
      }
    }
  });

  // T-074 (19 Nov 2026): plus "default", for the reCAPTCHA-only default policy. Never '*' or 'allow-duplicates'.
  test('foundation R12.3: CSP requires Trusted Types with the clawback, Firebase SDK and default policies only', () => {
    const d = cspDirectives();
    expect(d.get('require-trusted-types-for')).toEqual(["'script'"]);
    expect(d.get('trusted-types')).toEqual([
      'clawback',
      'firebase-js-sdk-policy',
      'default',
      'goog#html',
    ]);
    expect(d.get('trusted-types')).not.toContain("'allow-duplicates'");
  });

  test('foundation R12.5: Permissions-Policy disables camera, microphone and geolocation', () => {
    expect(headers['Permissions-Policy']).toBe('camera=(), microphone=(), geolocation=()');
  });

  test('foundation R12.6: the other hardening headers are present', () => {
    expect(headers['Strict-Transport-Security']).toMatch(/^max-age=\d{8,}; includeSubDomains$/);
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Referrer-Policy']).toBe('no-referrer');
    expect(headers['Cross-Origin-Opener-Policy']).toBe('same-origin');
    expect(headers['Cross-Origin-Resource-Policy']).toBe('same-origin');
  });

  test('foundation R12.6: no Access-Control-Allow-Origin header is sent', () => {
    const names = Object.keys(headers).map((n) => n.toLowerCase());
    expect(names.some((n) => n.startsWith('access-control-'))).toBe(false);
  });

  test('foundation R12.1: the Netlify _headers text carries every header for all paths', () => {
    const text = toNetlifyHeaders();
    const lines = text.split('\n');
    expect(lines[0]).toBe('/*');
    for (const [name, value] of Object.entries(headers)) {
      expect(lines).toContain(`  ${name}: ${value}`);
    }
    expect(text.toLowerCase()).not.toContain('access-control-');
  });
});

describe('preview headers (Lighthouse COOP skip)', () => {
  test('foundation R12.7: without CLAWBACK_LHCI the preview headers equal production', () => {
    expect(previewHeaders({})).toEqual(securityHeaders);
    expect(previewHeaders({ CLAWBACK_LHCI: '0' })).toEqual(securityHeaders);
    expect(previewHeaders({})['Cross-Origin-Opener-Policy']).toBe('same-origin');
  });

  test('foundation R12.7: CLAWBACK_LHCI=1 skips only Cross-Origin-Opener-Policy', () => {
    const lhci = previewHeaders({ CLAWBACK_LHCI: '1' });
    expect(lhci['Cross-Origin-Opener-Policy']).toBeUndefined();
    const { 'Cross-Origin-Opener-Policy': _coop, ...rest } = securityHeaders;
    expect(lhci).toEqual(rest);
    expect(lhci['Content-Security-Policy']).toBe(securityHeaders['Content-Security-Policy']);
  });

  test('foundation R12.1: the variable never changes the shared headers or dist/_headers text', () => {
    const before = toNetlifyHeaders();
    previewHeaders({ CLAWBACK_LHCI: '1' });
    expect(Object.isFrozen(securityHeaders)).toBe(true);
    expect(toNetlifyHeaders()).toBe(before);
    expect(before).toContain('  Cross-Origin-Opener-Policy: same-origin');
  });
});
