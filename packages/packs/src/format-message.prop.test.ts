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
import { formatMessage } from './format-message';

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
