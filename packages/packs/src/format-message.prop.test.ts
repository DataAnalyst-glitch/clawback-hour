// country-packs formatMessage (task 5.1), written before the code. NOT RUN when written: expected RED.
// Signature followed: formatMessage(template, params): Result<string, PackIssue>.
// Oracles are written here (split/join concatenation); they do not call formatMessage.
// Assumptions:
//  - A placeholder is `{name}` with name made of letters, digits and underscore.
//  - "Malformed brace pair that looks like a placeholder" is tested as `{name` with no closing brace.
//  - Only `rule` and `code` of the error are asserted; `path` is not specified by the design.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { formatMessage, hasStrayBrace } from './format-message';

const NAMES = ['value', 'count', 'a', 'name', 'x1'] as const;
const noBraces = fc.string({ maxLength: 12 }).filter((s) => !s.includes('{') && !s.includes('}'));
const PLACEHOLDER = /\{[A-Za-z0-9_]+\}/;

function errRule(r: ReturnType<typeof formatMessage>): string {
  if (r.ok) throw new Error('expected an error');
  expect(r.error.code).toBe('GATE-PACK');
  return r.error.rule;
}
function okText(r: ReturnType<typeof formatMessage>): string {
  if (!r.ok) throw new Error(`expected ok, got ${r.error.rule}`);
  return r.value;
}

test('country-packs R5.2: formatMessage replaces a placeholder with the string of its param', () => {
  expect(okText(formatMessage('You can call {value} now.', { value: '1930' }))).toBe(
    'You can call 1930 now.',
  );
  expect(okText(formatMessage('Limit of {count} days.', { count: 3 }))).toBe('Limit of 3 days.');
  expect(okText(formatMessage('{a}{a}', { a: 'z' }))).toBe('zz');
  expect(okText(formatMessage('No placeholders here.', {}))).toBe('No placeholders here.');
});

test('country-packs R5.2: a placeholder with no param returns PACK-MSG-2 and never the text undefined', () => {
  const r = formatMessage('Call {value} or {count}.', { value: '1930' });
  expect(errRule(r)).toBe('PACK-MSG-2');
  expect(JSON.stringify(r)).not.toContain('undefined');
});

test('country-packs R5.2: a malformed unmatched brace that looks like a placeholder returns PACK-MSG-2', () => {
  expect(errRule(formatMessage('Call {value now.', { value: '1930' }))).toBe('PACK-MSG-2');
  expect(errRule(formatMessage('Open {name', { name: 'x' }))).toBe('PACK-MSG-2');
});

test('country-packs R5.2: extra params are ignored', () => {
  const base = okText(formatMessage('Call {value}.', { value: '1930' }));
  const more = okText(formatMessage('Call {value}.', { value: '1930', count: 7, other: 'zz' }));
  expect(more).toBe(base);
});

test('country-packs R5.2: a param that contains {x} is not expanded again', () => {
  expect(okText(formatMessage('Say {a}.', { a: '{x}', x: 'LEAK' }))).toBe('Say {x}.');
  expect(okText(formatMessage('{a} {b}', { a: '{b}', b: 'two' }))).toBe('{b} two');
});

test('country-packs R5.2: special replacement characters in a param are kept literally', () => {
  expect(okText(formatMessage('X{a}Y', { a: "$& $1 $$ $` $'" }))).toBe("X$& $1 $$ $` $'Y");
});

test('country-packs R5.2: literal text plus placeholders equals the oracle concatenation', () => {
  const segment = fc.oneof(
    noBraces.map((text) => ({ kind: 'lit' as const, text })),
    fc.constantFrom(...NAMES).map((name) => ({ kind: 'ph' as const, name })),
  );
  fc.assert(
    fc.property(
      fc.array(segment, { maxLength: 8 }),
      fc.record({
        value: noBraces,
        count: noBraces,
        a: noBraces,
        name: noBraces,
        x1: fc.oneof(noBraces, fc.integer({ min: 0, max: 99999 })),
      }),
      fc.dictionary(fc.constantFrom('extra', 'other', 'zz'), noBraces),
      (segments, params, extra) => {
        const all: Record<string, string | number> = { ...extra, ...params };
        const template = segments.map((s) => (s.kind === 'lit' ? s.text : `{${s.name}}`)).join('');
        const expected = segments
          .map((s) => (s.kind === 'lit' ? s.text : String(all[s.name])))
          .join('');
        expect(okText(formatMessage(template, all))).toBe(expected);
      },
    ),
    fcConfig(),
  );
});

test('country-packs R12.1: the result never has an unreplaced placeholder and never says undefined', () => {
  // Alphabet cannot spell the word "undefined". Params cover a and b only; x is a placeholder with no param.
  // No stray braces in the alphabet, so a successful result has no braces at all.
  const ch = fc.constantFrom('a', 'b', 'x', ' ', '{a}', '{b}', '{x}');
  fc.assert(
    fc.property(
      fc.array(ch, { maxLength: 12 }).map((p) => p.join('')),
      (template) => {
        const r = formatMessage(template, { a: '1', b: '2' });
        if (r.ok) {
          expect(r.value).not.toContain('undefined');
          expect(PLACEHOLDER.test(r.value)).toBe(false);
          expect(r.value).not.toContain('{');
        } else {
          expect(r.error.rule).toBe('PACK-MSG-2');
          expect(r.error.code).toBe('GATE-PACK');
        }
        // A template that uses {x} with no param can never succeed.
        if (template.includes('{x}')) expect(r.ok).toBe(false);
      },
    ),
    fcConfig(),
  );
});

// ---------- Edge values (D105, factory-line gate 2) ----------
// Expected results are read from format-message.ts: a placeholder needs an OWN param, a numeric param
// is printed with String(), and a `{` that does not start `{name}` is PACK-MSG-2.
const EDGE_LONG = 'Lng\u{1F383}'.repeat(25_000);
const EDGE_EMOJI = '\u{1F383}\u{1F987}';
const BAD_RESULT = {
  ok: false,
  error: { code: 'GATE-PACK', rule: 'PACK-MSG-2', path: '' },
} as const;
const PROTOTYPE_NAMES = [
  '__proto__',
  'constructor',
  'toString',
  'valueOf',
  'hasOwnProperty',
  'isPrototypeOf',
] as const;

function edgeSetOwn(o: object, k: string, v: unknown): void {
  Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true });
}

/** The contract: no throw, params unchanged, same result twice, and an error has the exact shape. */
function expectFormatContract(
  template: string,
  params: Readonly<Record<string, string | number>>,
): ReturnType<typeof formatMessage> {
  const paramsCopy = structuredClone(params);
  const a = formatMessage(template, params);
  const b = formatMessage(template, params);
  expect(params).toEqual(paramsCopy);
  expect(a).toEqual(b);
  if (!a.ok) expect(a).toEqual(BAD_RESULT);
  return a;
}

test('country-packs R5.2: {__proto__}, {constructor} and other Object.prototype names are unknown placeholders unless the params own them', () => {
  for (const name of PROTOTYPE_NAMES) {
    const inherited = Object.create({ inheritedOnly: 'x' }) as Record<string, string>;
    for (const params of [{}, { other: 'x' }, inherited]) {
      const r = expectFormatContract(`Say {${name}} now.`, params);
      expect(r.ok, name).toBe(false);
    }
  }
  // A value that only the prototype chain holds is not a param.
  const withInheritedCount = Object.create({ count: 5 }) as Record<string, number>;
  expect(expectFormatContract('Limit {count}.', withInheritedCount).ok).toBe(false);
});

test('country-packs R5.2: a param that the object owns is used, even when its name is __proto__ or constructor', () => {
  for (const name of ['__proto__', 'constructor', 'toString']) {
    const params: Record<string, string> = {};
    edgeSetOwn(params, name, 'safe');
    expect(okText(expectFormatContract(`Say {${name}}.`, params)), name).toBe('Say safe.');
  }
});

test('country-packs R5.2: a numeric param is printed as String(param), including -0, NaN and the infinities', () => {
  const cases: readonly (readonly [number, string])[] = [
    [-0, '0'],
    [0, '0'],
    [Number.NaN, 'NaN'],
    [Number.POSITIVE_INFINITY, 'Infinity'],
    [Number.NEGATIVE_INFINITY, '-Infinity'],
  ];
  for (const [n, text] of cases) {
    expect(okText(expectFormatContract('Limit of {count} days.', { count: n })), text).toBe(
      `Limit of ${text} days.`,
    );
  }
});

test('country-packs R5.2: for any double, including -0, NaN and the infinities, {count} becomes String(count)', () => {
  fc.assert(
    fc.property(fc.double(), (n) => {
      expect(okText(expectFormatContract('Limit of {count} days.', { count: n }))).toBe(
        `Limit of ${String(n)} days.`,
      );
    }),
    fcConfig(),
  );
});

test('country-packs R5.2: empty, emoji and very long templates and params keep their text exactly', () => {
  expect(okText(expectFormatContract('', {}))).toBe('');
  expect(okText(expectFormatContract('{a}', { a: '' }))).toBe('');
  expect(okText(expectFormatContract('{a}', { a: EDGE_EMOJI }))).toBe(EDGE_EMOJI);
  expect(okText(expectFormatContract(EDGE_LONG, {}))).toBe(EDGE_LONG);
  expect(okText(expectFormatContract('[{a}]', { a: EDGE_LONG }))).toBe(`[${EDGE_LONG}]`);
  expect(okText(expectFormatContract('{a}'.repeat(10_000), { a: '\u{1F383}' }))).toBe(
    '\u{1F383}'.repeat(10_000),
  );
  expect(okText(expectFormatContract('}'.repeat(100_000), {}))).toBe('}'.repeat(100_000));
});

test('country-packs R5.2: a brace that does not start {name} is PACK-MSG-2, for empty, emoji, unicode and very long names', () => {
  const templates = [
    '{}',
    '{ }',
    '{\u00E9}',
    `{${EDGE_EMOJI}}`,
    '{a-b}',
    `{${'a'.repeat(100_000)}`,
    '{'.repeat(100_000),
    `${EDGE_LONG}{`,
  ];
  for (const t of templates) {
    expect(expectFormatContract(t, { a: 'x' }).ok, t.slice(0, 12)).toBe(false);
  }
  // A long, complete placeholder name that has no param is an unknown placeholder, not a throw.
  expect(expectFormatContract(`{${'a'.repeat(100_000)}}`, { a: 'x' }).ok).toBe(false);
});

test('country-packs R5.2: hasStrayBrace agrees with the formatter on edge templates', () => {
  expect(hasStrayBrace('')).toBe(false);
  expect(hasStrayBrace('{__proto__}')).toBe(false);
  expect(hasStrayBrace('{constructor}')).toBe(false);
  expect(hasStrayBrace(EDGE_LONG)).toBe(false);
  expect(hasStrayBrace(EDGE_EMOJI)).toBe(false);
  expect(hasStrayBrace('}'.repeat(1000))).toBe(false);
  expect(hasStrayBrace('{}')).toBe(true);
  expect(hasStrayBrace('{constructor')).toBe(true);
  expect(hasStrayBrace('{'.repeat(1000))).toBe(true);
  expect(hasStrayBrace(`${EDGE_LONG}{`)).toBe(true);
});
