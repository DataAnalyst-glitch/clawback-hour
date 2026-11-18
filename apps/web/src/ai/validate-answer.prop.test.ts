// evidence-extractor R6.1 to R6.4, P3, P5 (property tests): validateAnswer against a reference written in
// this file. Answers are built as raw JSON text so that duplicate keys and an own "__proto__" key are real.
// Edge values from the factory-line D105 list are mixed in.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { ALLOWED_KEYS } from './schema';
import { validateAnswer, type AnswerCheck } from './validate-answer';

const LINE_BREAK = /[\n\r\u2028\u2029\u0085\v\f]/;

interface View {
  readonly kind: 'invalid' | 'ok';
  readonly fields: Record<string, string>;
  readonly unknownKeys: number;
  readonly badValues: number;
}

function viewOf(check: AnswerCheck): View {
  if (check.kind === 'invalid')
    return { kind: 'invalid', fields: {}, unknownKeys: 0, badValues: 0 };
  return {
    kind: 'ok',
    fields: Object.fromEntries(Object.entries(check.fields)),
    unknownKeys: check.unknownKeys,
    badValues: check.badValues,
  };
}

function isPlain(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reference: the rules of requirement 6 applied to the parsed text. */
function reference(text: string): View {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Not JSON: the reference answer is "invalid".
    return { kind: 'invalid', fields: {}, unknownKeys: 0, badValues: 0 };
  }
  if (!isPlain(parsed)) return { kind: 'invalid', fields: {}, unknownKeys: 0, badValues: 0 };
  const allowed: readonly string[] = ALLOWED_KEYS;
  const fields: Record<string, string> = {};
  let unknownKeys = 0;
  let badValues = 0;
  for (const key of Object.keys(parsed)) {
    if (!allowed.includes(key)) {
      unknownKeys += 1;
      continue;
    }
    const value = parsed[key];
    if (
      typeof value === 'string' &&
      value.length >= 1 &&
      value.length <= 64 &&
      !LINE_BREAK.test(value)
    ) {
      fields[key] = value;
    } else {
      badValues += 1;
    }
  }
  return { kind: 'ok', fields, unknownKeys, badValues };
}

const KEYS: readonly string[] = [
  ...ALLOWED_KEYS,
  '__proto__',
  'constructor',
  'toString',
  'helpline',
  'url',
  'instruction',
  '',
  'paymentMode',
  '\u{1F47B}',
];

/** Raw JSON snippets that plain JSON.stringify of a JS value cannot produce. */
const RAW_VALUES: readonly string[] = [
  '-0',
  '1e999',
  '-1e999',
  'null',
  'true',
  'false',
  '[]',
  '{}',
  '[[]]',
  '[[[[]]]]',
  '{"a":{"b":{"__proto__":{}}}}',
  '{"amount":"1"}',
  '""',
  '"\\u2028"',
  '"\\n"',
  '"\\u0085"',
];

const STRING_VALUES: readonly string[] = [
  '',
  '4500',
  'Demo Bank',
  '__proto__',
  'constructor',
  '\u{1F47B}',
  '\u0c6a\u0c6b\u0c66\u0c66',
  'x'.repeat(64),
  'x'.repeat(65),
  'x'.repeat(100_000),
  'a\nb',
  'a\u2028b',
  ' ',
];

const valueArb = fc.oneof(
  fc.constantFrom(...RAW_VALUES),
  fc.constantFrom(...STRING_VALUES).map((s) => JSON.stringify(s)),
  fc.string({ maxLength: 80 }).map((s) => JSON.stringify(s)),
  fc.string({ unit: 'binary', maxLength: 20 }).map((s) => JSON.stringify(s)),
);

const objectText = fc
  .array(fc.tuple(fc.constantFrom(...KEYS), valueArb), { maxLength: 10 })
  .map((entries) => `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${v}`).join(',')}}`);

const NON_OBJECTS: readonly string[] = [
  '',
  ' ',
  'NaN',
  'Infinity',
  '-Infinity',
  '-0',
  'null',
  '[]',
  '[[[]]]',
  '"x"',
  '12',
  'true',
  '{',
  '\ufeff{}',
  '{"amount":"1"}x',
];

const answerText = fc.oneof(
  objectText,
  objectText.map((t) => ` \n${t}\t `),
  fc.constantFrom(...NON_OBJECTS),
  fc.string({ maxLength: 40 }),
  fc.string({ unit: 'binary', maxLength: 40 }),
  fc.jsonValue().map((v) => JSON.stringify(v)),
);

/** Fixed examples: a past counterexample cannot silently return. */
const FIXED: readonly string[] = [
  '{"__proto__":{"amount":"1"}}',
  '{"amount":"1","amount":"2"}',
  '{"constructor":"x","amount":"4500"}',
  '{"amount":"a\\u2028b"}',
  '{"amount":-0}',
  '{"amount":1e999}',
  '[]',
  '{}',
  '',
  '\ufeff{"amount":"1"}',
];

test('evidence-extractor R6.1: fixed examples equal the reference', () => {
  for (const text of FIXED) {
    expect([text, viewOf(validateAnswer(text))]).toEqual([text, reference(text)]);
  }
});

test('evidence-extractor R6.1: for any answer text, validateAnswer equals the reference', () => {
  fc.assert(
    fc.property(answerText, (text) => {
      expect(viewOf(validateAnswer(text))).toEqual(reference(text));
    }),
    fcConfig(),
  );
}, 60_000);

test('evidence-extractor R6.2: kept fields use only allowed keys with one-line strings of 1 to 64 characters', () => {
  const allowed: readonly string[] = ALLOWED_KEYS;
  fc.assert(
    fc.property(answerText, (text) => {
      const check = validateAnswer(text);
      if (check.kind === 'invalid') return;
      for (const key of Object.keys(check.fields)) {
        expect(allowed.includes(key)).toBe(true);
        expect(Object.hasOwn(check.fields, key)).toBe(true);
      }
      for (const value of Object.values(check.fields)) {
        expect(typeof value).toBe('string');
        expect(value.length >= 1 && value.length <= 64).toBe(true);
        expect(LINE_BREAK.test(value)).toBe(false);
      }
      const proto: unknown = Object.getPrototypeOf(check.fields);
      expect(proto === Object.prototype || proto === null).toBe(true);
    }),
    fcConfig(),
  );
}, 60_000);

test('evidence-extractor R6.1: a text that parses to a non-object is invalid', () => {
  const nonObject = fc.oneof(
    fc.array(fc.jsonValue(), { maxLength: 3 }).map((v) => JSON.stringify(v)),
    fc.string({ maxLength: 20 }).map((s) => JSON.stringify(s)),
    fc.double({ noNaN: true, noDefaultInfinity: true }).map((n) => JSON.stringify(n)),
    fc.constantFrom('null', 'true', 'false', '-0', '[]', '[[]]', '1e999'),
  );
  fc.assert(
    fc.property(nonObject, (text) => {
      expect(validateAnswer(text)).toEqual({ kind: 'invalid' });
    }),
    fcConfig(),
  );
});

test('evidence-extractor R6.4: validateAnswer never throws, whatever the text', () => {
  fc.assert(
    fc.property(answerText, (text) => {
      expect(() => validateAnswer(text)).not.toThrow();
    }),
    fcConfig(),
  );
}, 60_000);

test('evidence-extractor R8.2: extra keys of any kind never reach the fields', () => {
  const extra = fc.constantFrom('__proto__', 'constructor', 'toString', 'helpline', 'url', '');
  fc.assert(
    fc.property(extra, valueArb, (key, value) => {
      const check = validateAnswer(`{${JSON.stringify(key)}:${value},"amount":"4500"}`);
      expect(viewOf(check)).toEqual({
        kind: 'ok',
        fields: { amount: '4500' },
        unknownKeys: 1,
        badValues: 0,
      });
    }),
    fcConfig(),
  );
}, 60_000);

test('evidence-extractor R6.2: the same text gives the same result twice', () => {
  fc.assert(
    fc.property(answerText, (text) => {
      const first = structuredClone(viewOf(validateAnswer(text)));
      const second = viewOf(validateAnswer(text));
      expect(second).toEqual(first);
    }),
    fcConfig(),
  );
}, 60_000);
