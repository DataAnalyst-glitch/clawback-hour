// evidence-extractor R9.1 (T-074, live test finding 2): the trusted-types list in the CSP names the default policy
// that src/recaptcha-trusted-types.ts creates, and stays narrow. Complements security-headers.test.ts.
import * as fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../test/fc';
import { securityHeaders, toNetlifyHeaders } from './security-headers.mjs';
import { DEFAULT_POLICY_NAME, RECAPTCHA_SCRIPT_PREFIXES } from './src/recaptcha-trusted-types';

const headers: Record<string, string> = securityHeaders;

function directive(name: string): string[] {
  const csp = headers['Content-Security-Policy'] ?? '';
  for (const part of csp.split(';')) {
    const [directiveName, ...values] = part.trim().split(/\s+/);
    if (directiveName === name) return values;
  }
  return [];
}

describe('evidence-extractor R9.1: trusted-types in the CSP', () => {
  test('evidence-extractor R9.1: the list has the default policy, the app policy and the Firebase one', () => {
    const list = directive('trusted-types');
    expect(list).toContain(DEFAULT_POLICY_NAME);
    expect(list).toContain('default');
    expect(list).toContain('clawback');
    expect(list).toContain('firebase-js-sdk-policy');
  });

  test('evidence-extractor R9.1: the list has no wildcard, no allow-duplicates and no repeated name', () => {
    const list = directive('trusted-types');
    expect(list.length).toBeGreaterThan(0);
    expect(list).not.toContain('*');
    expect(list).not.toContain("'allow-duplicates'");
    expect(list).not.toContain('allow-duplicates');
    expect(new Set(list).size).toBe(list.length);
    for (const name of list) expect(name, name).toMatch(/^[a-z0-9#-]+$/);
    expect(list).not.toContain("'none'");
  });

  test('evidence-extractor R9.1: neither the whole policy nor the Netlify file has * or allow-duplicates', () => {
    const csp = headers['Content-Security-Policy'] ?? '';
    expect(csp).not.toContain('*');
    expect(csp).not.toContain('allow-duplicates');
    expect(toNetlifyHeaders()).not.toContain('allow-duplicates');
    expect(toNetlifyHeaders()).toContain(
      'trusted-types clawback firebase-js-sdk-policy default goog#html',
    );
  });

  test('evidence-extractor R9.1: require-trusted-types-for script is still on', () => {
    expect(directive('require-trusted-types-for')).toEqual(["'script'"]);
  });

  test('evidence-extractor R9.1: the two script prefixes in the policy are the two reCAPTCHA hosts in script-src', () => {
    const scriptSrc = directive('script-src');
    for (const prefix of RECAPTCHA_SCRIPT_PREFIXES) expect(scriptSrc).toContain(prefix);
    expect(scriptSrc).toEqual(["'self'", ...RECAPTCHA_SCRIPT_PREFIXES]);
  });
});

// ---- task 5.2 (P18, R20.4): the list is exactly four names (option B, owner's yes 19 Nov 2026) -------------------
const OLD_THREE = ['clawback', 'firebase-js-sdk-policy', 'default'];
const EXPECTED_TRUSTED_TYPES = [...OLD_THREE, 'goog#html'];
const EDGE_NAMES = [
  '',
  '*',
  "'allow-duplicates'",
  'allow-duplicates',
  '__proto__',
  'constructor',
  '-0',
  'NaN',
  'Infinity',
  '\u{1F383}',
  'x'.repeat(100_000),
];

describe('evidence-extractor R20.4: trusted-types list is exactly the four names (P18)', () => {
  test('evidence-extractor R20.4: the list equals clawback, firebase-js-sdk-policy, default, goog#html', () => {
    expect([...directive('trusted-types')].sort()).toEqual([...EXPECTED_TRUSTED_TYPES].sort());
  });

  // Fixed example (R16.1, R20.4, owner's written pick E1, 21 Nov 2026): exact order, one goog#html, four names.
  test('evidence-extractor R16.1: the list is exactly clawback, firebase-js-sdk-policy, default, goog#html in that order', () => {
    expect(directive('trusted-types')).toEqual([
      'clawback',
      'firebase-js-sdk-policy',
      'default',
      'goog#html',
    ]);
    expect(toNetlifyHeaders()).toContain(
      'trusted-types clawback firebase-js-sdk-policy default goog#html',
    );
  });

  test('evidence-extractor R20.4: goog#html appears exactly once and the list has exactly four names', () => {
    const list = directive('trusted-types');
    expect(list.filter((name) => name === 'goog#html')).toHaveLength(1);
    expect(list).toHaveLength(4);
    const csp = headers['Content-Security-Policy'] ?? '';
    expect(csp.split('goog#html')).toHaveLength(2);
  });

  test('evidence-extractor R20.4: goog#html is the only name beyond the old three', () => {
    const extra = directive('trusted-types').filter((name) => !OLD_THREE.includes(name));
    expect(extra).toEqual(['goog#html']);
  });

  test('evidence-extractor R20.4: no star and no allow-duplicates anywhere in the CSP or the Netlify file', () => {
    const csp = headers['Content-Security-Policy'] ?? '';
    for (const text of [csp, toNetlifyHeaders()]) {
      expect(text).not.toContain('allow-duplicates');
    }
    expect(directive('trusted-types')).not.toContain('*');
    expect(csp).not.toContain('*');
  });

  test("evidence-extractor R20.4: require-trusted-types-for 'script' stays", () => {
    expect(directive('require-trusted-types-for')).toEqual(["'script'"]);
    expect(headers['Content-Security-Policy'] ?? '').toContain(
      "require-trusted-types-for 'script'",
    );
  });

  test('evidence-extractor R20.4: property: no name outside the four is in the list (edge values included)', () => {
    const list = directive('trusted-types');
    const names = fc.oneof(
      fc.string(),
      fc.string({ unit: 'binary' }),
      fc.constantFrom(...EDGE_NAMES),
      fc.array(fc.string(), { maxLength: 3 }).map((parts) => parts.join(' ')),
    );
    fc.assert(
      fc.property(
        names.filter((name) => !EXPECTED_TRUSTED_TYPES.includes(name)),
        (name) => {
          expect(list.includes(name)).toBe(false);
        },
      ),
      fcConfig(),
    );
  }, 60_000);
});
