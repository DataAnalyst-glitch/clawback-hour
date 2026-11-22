// evidence-extractor R9.2, D68 (T-074): mapFirebaseError turns every failure of the Firebase path into one of
// the five manual-path codes, and never throws. Tested from the outside with fixed examples, throwing getters
// and properties against a reference table written here from the documented rules (offline first, then abort,
// then HTTP status, then error code).
import * as fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { MANUAL_CODES, type ManualCode } from '../ritual/extraction-port';
import { mapFirebaseError } from './firebase-errors';

const UNAVAILABLE_CODES = [
  'api-not-enabled',
  'unsupported',
  'no-api-key',
  'no-app-id',
  'no-project-id',
  'no-model',
  'already-initialized',
  'invalid-schema',
  'session-closed',
] as const;

const INVALID_CODES = [
  'response-error',
  'parse-failed',
  'invalid-content',
  'request-error',
  'error',
] as const;

const isManual = (value: unknown): boolean => (MANUAL_CODES as readonly unknown[]).includes(value);

describe('evidence-extractor R9.2: fixed mappings', () => {
  test('evidence-extractor R9.2: offline always gives E-OFFLINE, whatever the error', () => {
    const errors: readonly unknown[] = [
      null,
      undefined,
      'x',
      42,
      new Error('fake'),
      { name: 'AbortError' },
      { code: 'api-not-enabled' },
      { code: 'appCheck/fetch-status-error' },
      { customErrorData: { status: 429 } },
      { customErrorData: { status: 403 } },
    ];
    for (const error of errors) expect(mapFirebaseError(error, false)).toBe('E-OFFLINE');
  });

  test('evidence-extractor R9.2: AbortError gives E-AI-TIMEOUT', () => {
    expect(mapFirebaseError({ name: 'AbortError' }, true)).toBe('E-AI-TIMEOUT');
    expect(mapFirebaseError(new DOMException('fake', 'AbortError'), true)).toBe('E-AI-TIMEOUT');
    expect(mapFirebaseError({ name: 'aborterror' }, true)).toBe('E-AI-INVALID');
  });

  test('evidence-extractor R9.2: HTTP 429 gives E-RATE-LIMIT; 401 and 403 give E-KILL-SWITCH', () => {
    const withStatus = (status: unknown): unknown => ({
      code: 'request-error',
      customErrorData: { status },
    });
    expect(mapFirebaseError(withStatus(429), true)).toBe('E-RATE-LIMIT');
    expect(mapFirebaseError(withStatus(401), true)).toBe('E-KILL-SWITCH');
    expect(mapFirebaseError(withStatus(403), true)).toBe('E-KILL-SWITCH');
    const others: readonly unknown[] = [500, 400, 404, 200, '429', '403', NaN, null, undefined, {}];
    for (const [i, status] of others.entries()) {
      expect(mapFirebaseError(withStatus(status), true), `status #${String(i)}`).toBe(
        'E-AI-INVALID',
      );
    }
  });

  test('evidence-extractor R9.2: a status wins over the error code', () => {
    expect(mapFirebaseError({ code: 'appCheck/x', customErrorData: { status: 429 } }, true)).toBe(
      'E-RATE-LIMIT',
    );
    expect(mapFirebaseError({ code: 'fetch-error', customErrorData: { status: 403 } }, true)).toBe(
      'E-KILL-SWITCH',
    );
  });

  test('evidence-extractor R9.2: every appCheck/ code gives E-KILL-SWITCH', () => {
    for (const code of [
      'appCheck/fetch-status-error',
      'appCheck/throttled',
      'appCheck/recaptcha-error',
      'appCheck/',
    ]) {
      expect(mapFirebaseError({ code }, true), code).toBe('E-KILL-SWITCH');
    }
    expect(mapFirebaseError({ code: 'AppCheck/throttled' }, true)).toBe('E-AI-INVALID');
    expect(mapFirebaseError({ code: 'xappCheck/throttled' }, true)).toBe('E-AI-INVALID');
  });

  test('evidence-extractor R9.2: fetch-error gives E-OFFLINE while online too', () => {
    expect(mapFirebaseError({ code: 'fetch-error' }, true)).toBe('E-OFFLINE');
    expect(mapFirebaseError({ code: 'fetch-errors' }, true)).toBe('E-AI-INVALID');
  });

  test('evidence-extractor R9.2: unavailable codes give E-KILL-SWITCH', () => {
    for (const code of UNAVAILABLE_CODES) {
      expect(mapFirebaseError({ code }, true), code).toBe('E-KILL-SWITCH');
    }
  });

  test('evidence-extractor R9.2: unusable-answer codes and unknown codes give E-AI-INVALID', () => {
    for (const code of [...INVALID_CODES, 'something-new', '', ' ', 'API-NOT-ENABLED']) {
      expect(mapFirebaseError({ code }, true), code).toBe('E-AI-INVALID');
    }
  });

  test('evidence-extractor R9.2: values without a string code give E-AI-INVALID', () => {
    const values: readonly unknown[] = [
      new Error('fake'),
      'fake',
      '',
      null,
      undefined,
      0,
      -0,
      NaN,
      Infinity,
      -Infinity,
      42,
      true,
      [],
      {},
      { code: 42 },
      { code: null },
      { code: undefined },
      { code: ['fetch-error'] },
      { code: { toString: () => 'fetch-error' } },
    ];
    for (const value of values)
      expect(mapFirebaseError(value, true), String(value)).toBe('E-AI-INVALID');
  });

  test('evidence-extractor R9.2: a thrown error object works through its own fields', () => {
    const error = Object.assign(new Error('fake'), { code: 'api-not-enabled' });
    expect(mapFirebaseError(error, true)).toBe('E-KILL-SWITCH');
    const abort = Object.assign(new Error('fake'), { name: 'AbortError' });
    expect(mapFirebaseError(abort, true)).toBe('E-AI-TIMEOUT');
  });
});

describe('evidence-extractor R9.2: hostile error objects never throw', () => {
  test('evidence-extractor R9.2: a throwing code getter gives E-AI-INVALID', () => {
    const error = {
      get code(): string {
        throw new Error('fake getter failure');
      },
    };
    expect(mapFirebaseError(error, true)).toBe('E-AI-INVALID');
  });

  test('evidence-extractor R9.2: a throwing customErrorData getter gives E-AI-INVALID', () => {
    const error = {
      get customErrorData(): unknown {
        throw new Error('fake getter failure');
      },
    };
    expect(mapFirebaseError(error, true)).toBe('E-AI-INVALID');
  });

  test('evidence-extractor R9.2: both getters throwing, and a throwing status getter, give E-AI-INVALID', () => {
    const both = {
      get code(): string {
        throw new Error('fake');
      },
      get customErrorData(): unknown {
        throw new Error('fake');
      },
    };
    expect(mapFirebaseError(both, true)).toBe('E-AI-INVALID');
    const nested = {
      code: 'request-error',
      customErrorData: {
        get status(): number {
          throw new Error('fake');
        },
      },
    };
    expect(mapFirebaseError(nested, true)).toBe('E-AI-INVALID');
  });

  test('evidence-extractor R9.2: a throwing name getter does not hide a usable code', () => {
    const error = {
      get name(): string {
        throw new Error('fake');
      },
      code: 'api-not-enabled',
    };
    expect(mapFirebaseError(error, true)).toBe('E-KILL-SWITCH');
  });

  test('evidence-extractor R9.2: a proxy that throws on every read gives E-AI-INVALID online, E-OFFLINE offline', () => {
    const proxy = new Proxy(
      {},
      {
        get(): never {
          throw new Error('fake proxy failure');
        },
        has(): never {
          throw new Error('fake proxy failure');
        },
      },
    );
    expect(mapFirebaseError(proxy, true)).toBe('E-AI-INVALID');
    expect(mapFirebaseError(proxy, false)).toBe('E-OFFLINE');
  });
});

// ---- properties ----------------------------------------------------------------------------------------------

/** Edge values from the compliance gate (factory-line, test rules). */
const EDGE_VALUES: readonly unknown[] = [
  -0,
  0,
  NaN,
  Infinity,
  -Infinity,
  '',
  ' ',
  '😀',
  'ఈ తెలుగు',
  'x'.repeat(100_000),
  'appCheck/' + 'y'.repeat(100_000),
  { '': 1 },
  { '': { code: 'fetch-error' } },
  JSON.parse('{"__proto__": {"code": "fetch-error"}}') as unknown,
  JSON.parse('{"__proto__": {"name": "AbortError"}}') as unknown,
  { constructor: { name: 'AbortError' } },
  { code: { constructor: 'x' } },
  Object.create(null) as unknown,
  [],
  [[]],
  [[[[[[[[[[]]]]]]]]]],
  [{ code: 'fetch-error' }],
  { code: 'fetch-error', '': 1, __proto__x: 2 },
];

describe('evidence-extractor R9.2: properties', () => {
  test('evidence-extractor R9.2: fixed examples: edge values give a manual code and never throw', () => {
    for (const value of EDGE_VALUES) {
      for (const online of [true, false]) {
        const result = mapFirebaseError(value, online);
        expect(isManual(result)).toBe(true);
        if (!online) expect(result).toBe('E-OFFLINE');
      }
    }
  });

  test('evidence-extractor R9.2: fixed examples: an own __proto__ key or inherited fields never count as a code', () => {
    // JSON.parse makes "__proto__" an own data key, so the object itself has no code or name.
    const own = JSON.parse('{"__proto__": {"code": "api-not-enabled"}}') as unknown;
    expect(mapFirebaseError(own, true)).toBe('E-AI-INVALID');
    expect(mapFirebaseError(Object.create(null), true)).toBe('E-AI-INVALID');
  });

  test('evidence-extractor R9.2: property: any value gives one of the five manual codes, offline gives E-OFFLINE', () => {
    const anyValue = fc.oneof(fc.anything(), fc.constantFrom(...EDGE_VALUES));
    fc.assert(
      fc.property(anyValue, fc.boolean(), (value, online) => {
        const result = mapFirebaseError(value, online);
        expect(isManual(result)).toBe(true);
        if (!online) expect(result).toBe('E-OFFLINE');
      }),
      fcConfig(),
    );
  });

  test('evidence-extractor R9.2: property: a value that is not an object gives E-AI-INVALID online', () => {
    const primitive = fc.oneof(
      fc.string(),
      fc.double(),
      fc.integer(),
      fc.boolean(),
      fc.constant(null),
      fc.constant(undefined),
      fc.bigInt(),
      fc.constantFrom(-0, NaN, Infinity, -Infinity, '', '😀', 'x'.repeat(10_000)),
    );
    fc.assert(
      fc.property(primitive, (value) => {
        expect(mapFirebaseError(value, true)).toBe('E-AI-INVALID');
      }),
      fcConfig(),
    );
  });

  const KNOWN_CODES: readonly unknown[] = [
    ...UNAVAILABLE_CODES,
    ...INVALID_CODES,
    'fetch-error',
    'appCheck/',
    'appCheck/throttled',
    'AppCheck/x',
    'fetch-errors',
    '',
    'something-new',
    '__proto__',
    42,
    NaN,
    null,
    undefined,
    ['fetch-error'],
  ];
  const STATUSES: readonly unknown[] = [
    429,
    401,
    403,
    500,
    200,
    '429',
    '403',
    NaN,
    -0,
    null,
    undefined,
  ];
  const NAMES: readonly unknown[] = ['AbortError', 'Error', 'TypeError', '', 'abort', 7, undefined];

  function reference(name: unknown, status: unknown, code: unknown, online: boolean): ManualCode {
    if (!online) return 'E-OFFLINE';
    if (name === 'AbortError') return 'E-AI-TIMEOUT';
    if (status === 429) return 'E-RATE-LIMIT';
    if (status === 401 || status === 403) return 'E-KILL-SWITCH';
    if (typeof code !== 'string') return 'E-AI-INVALID';
    if (code.startsWith('appCheck/')) return 'E-KILL-SWITCH';
    if (code === 'fetch-error') return 'E-OFFLINE';
    if ((UNAVAILABLE_CODES as readonly string[]).includes(code)) return 'E-KILL-SWITCH';
    return 'E-AI-INVALID';
  }

  test('evidence-extractor R9.2: property: structured errors match the documented rule table', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...NAMES),
        fc.constantFrom(...STATUSES),
        fc.constantFrom(...KNOWN_CODES),
        fc.boolean(),
        (name, status, code, online) => {
          const error: Record<string, unknown> = {};
          if (name !== undefined) error['name'] = name;
          if (code !== undefined) error['code'] = code;
          if (status !== undefined) error['customErrorData'] = { status };
          expect(mapFirebaseError(error, online)).toBe(reference(name, status, code, online));
        },
      ),
      fcConfig(),
    );
  });

  test('evidence-extractor R9.2: property: random string codes outside the known lists give E-AI-INVALID', () => {
    const known = new Set<string>([...UNAVAILABLE_CODES, ...INVALID_CODES, 'fetch-error']);
    fc.assert(
      fc.property(
        fc.string().filter((code) => !known.has(code) && !code.startsWith('appCheck/')),
        (code) => {
          expect(mapFirebaseError({ code }, true)).toBe('E-AI-INVALID');
        },
      ),
      fcConfig(),
    );
  });
});
