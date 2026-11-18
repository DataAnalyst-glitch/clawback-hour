// evidence-extractor R9.1 (T-074, live test finding 2): the trusted-types list in the CSP names the default policy
// that src/recaptcha-trusted-types.ts creates, and stays narrow. Complements security-headers.test.ts.
import { describe, expect, test } from 'vitest';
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
    for (const name of list) expect(name, name).toMatch(/^[a-z0-9-]+$/);
    expect(list).not.toContain("'none'");
  });

  test('evidence-extractor R9.1: neither the whole policy nor the Netlify file has * or allow-duplicates', () => {
    const csp = headers['Content-Security-Policy'] ?? '';
    expect(csp).not.toContain('*');
    expect(csp).not.toContain('allow-duplicates');
    expect(toNetlifyHeaders()).not.toContain('allow-duplicates');
    expect(toNetlifyHeaders()).toContain('trusted-types clawback firebase-js-sdk-policy default');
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
