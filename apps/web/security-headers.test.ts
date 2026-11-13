import { describe, expect, test } from 'vitest';
import { securityHeaders, toNetlifyHeaders } from './security-headers.mjs';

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

const REQUIRED: Record<string, string[]> = {
  'default-src': ["'none'"],
  'script-src': ["'self'"],
  'style-src': ["'self'"],
  'img-src': ["'self'", 'data:'],
  'font-src': ["'self'"],
  'connect-src': ["'self'"],
  'manifest-src': ["'self'"],
  'worker-src': ["'self'"],
  'base-uri': ["'none'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'none'"],
  'object-src': ["'none'"],
  'upgrade-insecure-requests': [],
  'require-trusted-types-for': ["'script'"],
  'trusted-types': ['clawback'],
};

describe('security headers', () => {
  test('foundation R12.2: CSP has every required directive with the exact sources', () => {
    const d = cspDirectives();
    for (const [name, values] of Object.entries(REQUIRED)) {
      expect(d.get(name), name).toEqual(values);
    }
  });

  test('foundation R12.2: CSP has no unsafe keyword, wildcard, http: source or host', () => {
    const csp = headers['Content-Security-Policy'] ?? '';
    expect(csp).not.toContain("'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).not.toContain('*');
    expect(csp).not.toMatch(/(^|\s)http:/);
    // Every source token is a quoted keyword, the data: scheme or the Trusted Types policy name.
    for (const [name, values] of cspDirectives()) {
      for (const v of values) {
        const allowed =
          /^'(self|none|script)'$/.test(v) ||
          v === 'data:' ||
          (name === 'trusted-types' && v === 'clawback');
        expect(allowed, `${name} ${v}`).toBe(true);
      }
    }
  });

  test('foundation R12.3: CSP requires Trusted Types with the clawback policy only', () => {
    const d = cspDirectives();
    expect(d.get('require-trusted-types-for')).toEqual(["'script'"]);
    expect(d.get('trusted-types')).toEqual(['clawback']);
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
