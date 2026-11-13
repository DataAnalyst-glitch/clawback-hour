import { describe, expect, test } from 'vitest';
import { POLICY_NAME, installTrustedTypes, policyRules } from './trusted-types';

const ORIGIN = 'https://app.example.org';

describe('clawback Trusted Types policy', () => {
  test('foundation R12.4: the policy is named clawback (matches the CSP)', () => {
    expect(POLICY_NAME).toBe('clawback');
  });

  test('foundation R12.4: createHTML always refuses', () => {
    const rules = policyRules(ORIGIN);
    for (const input of ['', 'x', '<b>hi</b>', '<img src=x onerror=alert(1)>']) {
      expect(() => rules.createHTML(input)).toThrow(TypeError);
    }
  });

  test('foundation R12.4: createScript always refuses', () => {
    const rules = policyRules(ORIGIN);
    for (const input of ['', '1', 'alert(1)']) {
      expect(() => rules.createScript(input)).toThrow(TypeError);
    }
  });

  test('foundation R12.4: createScriptURL allows same-origin URLs only', () => {
    const rules = policyRules(ORIGIN);
    expect(rules.createScriptURL('/sw.js')).toBe(`${ORIGIN}/sw.js`);
    expect(rules.createScriptURL(`${ORIGIN}/assets/a.js`)).toBe(`${ORIGIN}/assets/a.js`);
    for (const bad of [
      'https://evil.example.com/sw.js',
      '//evil.example.com/sw.js',
      'http://app.example.org/sw.js',
      'https://app.example.org:8443/sw.js',
      'javascript:alert(1)',
      'data:text/javascript,alert(1)',
      'blob:https://app.example.org/1234',
    ]) {
      expect(() => rules.createScriptURL(bad), bad).toThrow(TypeError);
    }
  });

  test('foundation R12.4: install creates the policy through the browser factory', () => {
    const calls: string[] = [];
    const fakeWindow = {
      location: { origin: ORIGIN },
      trustedTypes: {
        createPolicy: (name: string, rules: ReturnType<typeof policyRules>) => {
          calls.push(name);
          return { createScriptURL: (s: string) => rules.createScriptURL(s) };
        },
      },
    };
    const policy = installTrustedTypes(fakeWindow);
    expect(calls).toEqual(['clawback']);
    expect(policy?.createScriptURL('/sw.js')).toBe(`${ORIGIN}/sw.js`);
  });

  test('foundation R12.4: without Trusted Types support, install returns null', () => {
    expect(installTrustedTypes({ location: { origin: ORIGIN } })).toBeNull();
  });
});
