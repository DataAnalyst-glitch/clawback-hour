// evidence-extractor R9.1 (T-074, live test finding 2): the Trusted Types default policy for reCAPTCHA, tested from
// the outside. The browser object is a small fake that behaves like the real one: after createPolicy('default'),
// defaultPolicy is set. Rejection rules come from the requirement (only two exact script prefixes, nothing else),
// not from a copy of the code. Edge values: empty, very long, unicode, __proto__, constructor.
import * as fc from 'fast-check';
import { describe, expect, test, vi } from 'vitest';
import { fcConfig } from '../../../test/fc';
import {
  DEFAULT_POLICY_NAME,
  defaultPolicyRules,
  installRecaptchaDefaultPolicy,
  isRecaptchaScriptUrl,
  RECAPTCHA_SCRIPT_PREFIXES,
} from './recaptcha-trusted-types';

const GOOGLE = 'https://www.google.com/recaptcha/';
const GSTATIC = 'https://www.gstatic.com/recaptcha/';

const ACCEPTED: readonly string[] = [
  GOOGLE,
  GSTATIC,
  `${GOOGLE}enterprise.js?render=fake-site-key`,
  `${GOOGLE}api2/anchor?ar=1&k=fake`,
  `${GSTATIC}releases/fake-version/recaptcha__en.js`,
  `${GSTATIC}enterprise/fake.js#frag`,
];

const REJECTED: readonly string[] = [
  // a host that only starts with the allowed host
  'https://www.google.com.evil.test/recaptcha/',
  'https://www.gstatic.com.evil.test/recaptcha/',
  // user-info trick: the real host is evil.test
  'https://www.google.com@evil.test/recaptcha/',
  'https://www.google.com:pass@evil.test/recaptcha/',
  // other schemes and scheme-relative
  'http://www.google.com/recaptcha/',
  'http://www.gstatic.com/recaptcha/',
  '//www.google.com/recaptcha/',
  '//www.gstatic.com/recaptcha/',
  'https:www.google.com/recaptcha/',
  'javascript:alert(1)',
  'data:text/javascript,alert(1)',
  'blob:https://www.google.com/recaptcha/x',
  // path climbing out of the prefix
  `${GOOGLE}../evil/x.js`,
  // %2e%2e is a dot segment for the URL parser, so it climbs out. ("..%2f" is one ordinary segment: it stays under
  // the prefix by the URL standard, so it is not a rejection case.)
  `${GOOGLE}%2e%2e/evil/x.js`,
  `${GOOGLE}..\\evil\\x.js`,
  `${GSTATIC}../evil/x.js`,
  // uppercase host or scheme
  'https://WWW.GOOGLE.COM/recaptcha/',
  'HTTPS://www.google.com/recaptcha/',
  'https://www.google.com/RECAPTCHA/',
  // leading or trailing space, other ports, shorter paths
  ` ${GOOGLE}`,
  '\thttps://www.google.com/recaptcha/',
  'https://www.google.com:8443/recaptcha/x.js',
  'https://www.google.com/recaptcha',
  'https://www.google.com/',
  'https://www.google.com',
  'https://www.gstatic.com/other/x.js',
  // other hosts
  'https://evil.test/recaptcha/',
  'https://recaptcha.google.com/recaptcha/',
  'https://www.google.com.evil.test/',
  // empty and junk
  '',
  ' ',
  '__proto__',
  'constructor',
  'recaptcha/',
  '/recaptcha/',
  // unicode look-alikes and full-width characters
  'https://www.gοogle.com/recaptcha/',
  'https://www.google.com／recaptcha/',
  'https://www.google.com/recaptcha\u2215x.js',
  '\u{1F600}',
  'https://www.google.com/\u{1F600}',
  // very long
  `https://evil.test/${'a'.repeat(1_000_000)}`,
  'a'.repeat(100_000),
];

describe('evidence-extractor R9.1: the two allowed prefixes', () => {
  test('evidence-extractor R9.1: the prefixes are exactly the two reCAPTCHA script locations', () => {
    expect([...RECAPTCHA_SCRIPT_PREFIXES]).toEqual([GOOGLE, GSTATIC]);
    expect(DEFAULT_POLICY_NAME).toBe('default');
  });

  test.each(ACCEPTED)('evidence-extractor R9.1: accepts %s', (url) => {
    expect(isRecaptchaScriptUrl(url)).toBe(true);
    expect(defaultPolicyRules().createScriptURL(url)).toBe(url);
  });

  test('evidence-extractor R9.1: rejects every look-alike, scheme, path and host trick', () => {
    for (const url of REJECTED) {
      const label = JSON.stringify(url.slice(0, 60));
      expect(isRecaptchaScriptUrl(url), label).toBe(false);
      expect(() => defaultPolicyRules().createScriptURL(url), label).toThrow(TypeError);
    }
  });

  test('evidence-extractor R9.1: a very long path under an allowed prefix is accepted without throwing', () => {
    const long = `${GOOGLE}${'a'.repeat(100_000)}`;
    expect(isRecaptchaScriptUrl(long)).toBe(true);
  });

  test('evidence-extractor R9.1: a rejected value is never returned or changed by createScriptURL', () => {
    const rules = defaultPolicyRules();
    for (const url of REJECTED) {
      let result: unknown;
      try {
        result = rules.createScriptURL(url);
      } catch {
        result = 'threw';
      }
      expect(result).toBe('threw');
    }
  });

  test('evidence-extractor R9.1: property: any string that does not start with a prefix is rejected', () => {
    const arbitrary = fc.oneof(
      fc.string(),
      fc.string({ unit: 'binary' }),
      fc.webUrl(),
      fc.constantFrom('', '__proto__', 'constructor', '\u0000', '\u{1F600}'),
    );
    fc.assert(
      fc.property(
        arbitrary.filter((s) => !s.startsWith(GOOGLE) && !s.startsWith(GSTATIC)),
        (s) => {
          expect(isRecaptchaScriptUrl(s)).toBe(false);
        },
      ),
      fcConfig(),
    );
  });

  test('evidence-extractor R9.1: property: anything accepted really points at an allowed origin and path', () => {
    const suffix = fc.oneof(
      fc.string(),
      fc.string({ unit: 'binary' }),
      fc.constantFrom('../x', '..%2fx', '%2e%2e/x', '..\\x', '@evil.test/', '/../..'),
    );
    fc.assert(
      fc.property(fc.constantFrom(GOOGLE, GSTATIC), suffix, (prefix, tail) => {
        const input = `${prefix}${tail}`;
        if (!isRecaptchaScriptUrl(input)) return;
        const parsed = new URL(input);
        expect(['https://www.google.com', 'https://www.gstatic.com']).toContain(parsed.origin);
        expect(parsed.pathname.startsWith('/recaptcha/')).toBe(true);
        expect(parsed.username).toBe('');
        expect(parsed.password).toBe('');
      }),
      fcConfig(),
    );
  });

  test('evidence-extractor R9.1: property: a plain path under an allowed prefix is accepted', () => {
    const plain = fc.stringMatching(/^[a-zA-Z0-9_.?=&/-]*$/).filter((s) => !s.includes('..'));
    fc.assert(
      fc.property(fc.constantFrom(GOOGLE, GSTATIC), plain, (prefix, tail) => {
        expect(isRecaptchaScriptUrl(`${prefix}${tail}`)).toBe(true);
      }),
      fcConfig(),
    );
  });
});

describe('evidence-extractor R9.1: HTML and script from strings are never allowed', () => {
  const inputs: readonly string[] = [
    '',
    '<img src=x onerror=alert(1)>',
    '<script>alert(1)</script>',
    'alert(1)',
    GOOGLE,
    `${GOOGLE}enterprise.js`,
    '__proto__',
    'constructor',
    '\u{1F600}',
    'x'.repeat(100_000),
  ];

  test('evidence-extractor R9.1: createHTML and createScript throw for every fixed example', () => {
    const rules = defaultPolicyRules();
    for (const input of inputs) {
      expect(() => rules.createHTML(input)).toThrow(TypeError);
      expect(() => rules.createScript(input)).toThrow(TypeError);
    }
  });

  test('evidence-extractor R9.1: property: createHTML and createScript throw for any string', () => {
    const rules = defaultPolicyRules();
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.string({ unit: 'binary' })), (input) => {
        expect(() => rules.createHTML(input)).toThrow();
        expect(() => rules.createScript(input)).toThrow();
      }),
      fcConfig(),
    );
  });
});

// ---- install -------------------------------------------------------------------------------------------------

interface FakeFactory {
  defaultPolicy: unknown;
  createPolicy: ReturnType<typeof vi.fn>;
}

/** Behaves like window.trustedTypes: creating the policy named "default" sets defaultPolicy. */
function browserWithTrustedTypes(initialDefault: unknown = null): { trustedTypes: FakeFactory } {
  const factory: FakeFactory = {
    defaultPolicy: initialDefault,
    createPolicy: vi.fn((name: string, rules: unknown) => {
      if (name === 'default') factory.defaultPolicy = rules;
      return rules;
    }),
  };
  return { trustedTypes: factory };
}

describe('evidence-extractor R9.1: installRecaptchaDefaultPolicy', () => {
  test('evidence-extractor R9.1: creates the policy "default" once and says so', () => {
    const host = browserWithTrustedTypes();
    expect(installRecaptchaDefaultPolicy(host)).toBe(true);
    expect(host.trustedTypes.createPolicy).toHaveBeenCalledTimes(1);
    const [name, rules] = host.trustedTypes.createPolicy.mock.calls[0] as [
      string,
      ReturnType<typeof defaultPolicyRules>,
    ];
    expect(name).toBe('default');
    expect(typeof rules.createHTML).toBe('function');
    expect(typeof rules.createScript).toBe('function');
    expect(rules.createScriptURL(`${GOOGLE}enterprise.js`)).toBe(`${GOOGLE}enterprise.js`);
    expect(() => rules.createScriptURL('https://evil.test/x.js')).toThrow(TypeError);
    expect(() => rules.createHTML('<b>x</b>')).toThrow(TypeError);
    expect(() => rules.createScript('alert(1)')).toThrow(TypeError);
  });

  test('evidence-extractor R9.1: a second and third call create nothing and return false', () => {
    const host = browserWithTrustedTypes();
    expect(installRecaptchaDefaultPolicy(host)).toBe(true);
    expect(installRecaptchaDefaultPolicy(host)).toBe(false);
    expect(installRecaptchaDefaultPolicy(host)).toBe(false);
    expect(host.trustedTypes.createPolicy).toHaveBeenCalledTimes(1);
  });

  test('evidence-extractor R9.1: an existing default policy is left alone', () => {
    const existing = { name: 'someone-elses' };
    const host = browserWithTrustedTypes(existing);
    expect(installRecaptchaDefaultPolicy(host)).toBe(false);
    expect(host.trustedTypes.createPolicy).not.toHaveBeenCalled();
    expect(host.trustedTypes.defaultPolicy).toBe(existing);
  });

  test('evidence-extractor R9.1: undefined defaultPolicy (older browsers) counts as no policy', () => {
    const host = browserWithTrustedTypes(undefined);
    expect(installRecaptchaDefaultPolicy(host)).toBe(true);
    expect(host.trustedTypes.createPolicy).toHaveBeenCalledTimes(1);
  });

  test('evidence-extractor R9.1: no trustedTypes object (or an unusable one) does nothing and does not throw', () => {
    const unusable: readonly object[] = [
      {},
      { trustedTypes: undefined },
      { trustedTypes: null },
      { trustedTypes: 'yes' },
      { trustedTypes: 1 },
      { trustedTypes: {} },
      { trustedTypes: { createPolicy: 'not a function' } },
      Object.create(null) as object,
      { __proto__: null, constructor: 1 },
    ];
    for (const host of unusable) {
      expect(installRecaptchaDefaultPolicy(host)).toBe(false);
    }
  });

  test('evidence-extractor R9.1: the Node global object has no trustedTypes, so nothing is installed', () => {
    expect(Reflect.get(globalThis, 'trustedTypes')).toBeUndefined();
    expect(installRecaptchaDefaultPolicy(globalThis)).toBe(false);
    expect(Reflect.get(globalThis, 'trustedTypes')).toBeUndefined();
  });
});
