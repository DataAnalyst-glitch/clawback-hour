// golden-hour-ritual task 3.1 (R1.4, R6.2): the translator.
// API followed: createTranslator(catalogs, locale) returns t(key, params?); isAppLocale(value).
// Assumptions (design is silent), reported to the owner:
//  - a key missing in Telugu falls back to the English text; a key missing in both returns the key itself;
//  - a template that cannot be filled (a missing param or a stray brace) falls back the same way, and never throws;
//  - values are inserted exactly as given (no trimming, no translation, no expansion of braces or `$&`).
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { createTranslator, isAppLocale, type Catalogs } from './translate';

const CATALOGS: Catalogs = {
  en: {
    hello: 'Hello {name}.',
    only_en: 'English only',
    stray: 'Bad { brace',
    pair: '{a} and {b}',
  },
  te: { hello: 'Telugu {name}.', stray: 'Telugu { brace', pair: '{a}' },
};

const EDGE_VALUES: readonly string[] = [
  '',
  ' ',
  '{name}',
  '{',
  '}',
  '$&',
  "$'",
  '$1',
  '__proto__',
  'constructor',
  '\ud83d\ude00',
  '\u0c30\u0c35\u0c3f',
  '123456789012',
  'x'.repeat(10_000),
  'a\nb',
];

test('golden-hour-ritual R1.4: the chosen language is used, with the value put in unchanged', () => {
  expect(createTranslator(CATALOGS, 'en')('hello', { name: 'Ravi' })).toBe('Hello Ravi.');
  expect(createTranslator(CATALOGS, 'te')('hello', { name: 'Ravi' })).toBe('Telugu Ravi.');
});

test('golden-hour-ritual R1.4: a key missing in Telugu falls back to English, then to the key', () => {
  const te = createTranslator(CATALOGS, 'te');
  expect(te('only_en')).toBe('English only');
  expect(te('nowhere')).toBe('nowhere');
  expect(createTranslator(CATALOGS, 'en')('nowhere')).toBe('nowhere');
});

test('golden-hour-ritual R1.4: a template that cannot be filled falls back and never throws', () => {
  const te = createTranslator(CATALOGS, 'te');
  expect(te('pair', { a: '1' })).toBe('1');
  expect(te('pair', { a: '1', b: '2' })).toBe('1');
  expect(createTranslator(CATALOGS, 'en')('pair', { a: '1' })).toBe('pair');
  expect(te('stray')).toBe('stray');
  expect(createTranslator(CATALOGS, 'en')('hello')).toBe('hello');
});

test('golden-hour-ritual R1.4: inherited names are not keys', () => {
  for (const locale of ['en', 'te'] as const) {
    const t = createTranslator(CATALOGS, locale);
    for (const key of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', '']) {
      expect(t(key)).toBe(key);
    }
  }
});

test('golden-hour-ritual R1.4: numbers are put in as text, including -0', () => {
  const t = createTranslator({ en: { n: 'n={v}' }, te: {} }, 'te');
  expect(t('n', { v: 5 })).toBe('n=5');
  expect(t('n', { v: -0 })).toBe('n=0');
  expect(t('n', { v: 1e21 })).toBe('n=1e+21');
});

test('golden-hour-ritual R1.4: isAppLocale accepts en and te only', () => {
  expect(isAppLocale('en')).toBe(true);
  expect(isAppLocale('te')).toBe(true);
  for (const value of ['hi', 'EN', '', '__proto__', null, undefined, 0, NaN, {}, []]) {
    expect(isAppLocale(value)).toBe(false);
  }
});

test('golden-hour-ritual R4.2: any value is inserted exactly as given, in both languages', () => {
  const values = fc.oneof(
    fc.constantFrom(...EDGE_VALUES),
    fc.string({ unit: 'binary', maxLength: 200 }),
  );
  fc.assert(
    fc.property(values, fc.constantFrom('en', 'te'), (value, locale) => {
      const t = createTranslator(CATALOGS, locale);
      const expected = locale === 'en' ? `Hello ${value}.` : `Telugu ${value}.`;
      expect(t('hello', { name: value })).toBe(expected);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R1.4: any key and any params never throw', () => {
  fc.assert(
    fc.property(
      fc.string({ unit: 'binary', maxLength: 60 }),
      fc.dictionary(fc.string({ maxLength: 8 }), fc.string({ maxLength: 20 })),
      fc.constantFrom('en', 'te'),
      (key, params, locale) => {
        const text = createTranslator(CATALOGS, locale)(key, params);
        expect(typeof text).toBe('string');
      },
    ),
    fcConfig(),
  );
});
