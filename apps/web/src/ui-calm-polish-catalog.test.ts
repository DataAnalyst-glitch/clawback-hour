// ui-calm-polish task 1.6 (R2.2, R3.x, R5.3, R6.2, R6.5): catalog checks for the keys this spec adds or removes.
// Expected RED until task 3.x: the reference and newCase keys are not added yet and the helpline key still exists.
import { expect, test } from 'vitest';
import { CATALOGS } from './i18n/catalogs';

const LOCALES = ['en', 'te'] as const;
const NEW_CASE_KEYS = [
  'ritual.newCase.cta',
  'ritual.newCase.title',
  'ritual.newCase.body',
  'ritual.newCase.confirm',
  'ritual.newCase.cancel',
] as const;

function has(locale: (typeof LOCALES)[number], key: string): boolean {
  return Object.prototype.hasOwnProperty.call(CATALOGS[locale], key);
}

function text(locale: (typeof LOCALES)[number], key: string): string {
  const value = CATALOGS[locale][key];
  if (typeof value !== 'string') throw new Error(`missing catalog key ${key} in ${locale}`);
  return value;
}

test('ui-calm-polish R5.3: ritual.teleprompter.helpline is absent in en and te', () => {
  for (const locale of LOCALES) expect(has(locale, 'ritual.teleprompter.helpline')).toBe(false);
});

test('ui-calm-polish R6.2 R6.5: ritual.reference.format and .check exist in en and te with one {digits} each', () => {
  for (const locale of LOCALES) {
    for (const key of ['ritual.reference.format', 'ritual.reference.check']) {
      const value = text(locale, key);
      expect(value.trim().length, `${locale} ${key}`).toBeGreaterThan(0);
      expect(value.split('{digits}').length - 1, `${locale} ${key}`).toBe(1);
      expect(
        value.replaceAll('{digits}', '').match(/\{[^}]*\}/g) ?? [],
        `${locale} ${key}`,
      ).toEqual([]);
    }
  }
});

test('ui-calm-polish R3.x: the five ritual.newCase keys exist in en and te, not empty', () => {
  for (const key of NEW_CASE_KEYS) {
    for (const locale of LOCALES) {
      expect(has(locale, key), `${locale} ${key}`).toBe(true);
      expect(text(locale, key).trim().length, `${locale} ${key}`).toBeGreaterThan(0);
    }
  }
});

test('ui-calm-polish R3.x: no other ritual.newCase key exists in one locale only', () => {
  const keys = (locale: (typeof LOCALES)[number]): string[] =>
    Object.keys(CATALOGS[locale])
      .filter((k) => k.startsWith('ritual.newCase.'))
      .sort();
  expect(keys('te')).toEqual(keys('en'));
  expect(keys('en')).toEqual([...NEW_CASE_KEYS].sort());
});

test('ui-calm-polish R2.2: ritual.step.evidence.why is under 40 words in en', () => {
  const words = text('en', 'ritual.step.evidence.why').trim().split(/\s+/).filter(Boolean);
  expect(words.length).toBeGreaterThan(0);
  expect(words.length).toBeLessThan(40);
});
