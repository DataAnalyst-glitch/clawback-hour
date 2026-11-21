// ui-final-polish task 1.1 (R1.6, R6.2, R8.3; tone.md, i18n.md): the new catalog keys, en and te only.
// Expected RED until tasks 3.1, 3.8 and 3.9 add the keys. The Telugu strings are an AI draft that the owner reviews;
// this test checks only that they exist, carry the same placeholders and hold no forbidden English promise word.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { CATALOGS } from './i18n/catalogs';

const NAV_KEYS = [
  'nav.bar.region',
  'nav.bar.home',
  'nav.bar.start',
  'nav.bar.resume',
  'nav.bar.step',
  'nav.bar.finale',
  'nav.bar.card',
  'nav.bar.packet',
  'nav.bar.seal',
  'nav.bar.check',
  'nav.bar.preview',
] as const;
const INSTALL_KEYS = ['install.cta', 'install.hint'] as const;
const STAMP_KEYS = ['seal.stamp.label', 'seal.stamp.note'] as const;
const KEYS = [...NAV_KEYS, ...INSTALL_KEYS, ...STAMP_KEYS] as const;
const PREFIXES = ['nav.bar.', 'install.', 'seal.stamp.'] as const;

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
}

function keysWithPrefix(locale: 'en' | 'te'): string[] {
  return Object.keys(CATALOGS[locale]).filter((key) => PREFIXES.some((p) => key.startsWith(p)));
}

for (const locale of ['en', 'te'] as const) {
  test(`ui-final-polish R1.6: every nav.bar.*, install.* and seal.stamp.* key exists in ${locale} and is not empty`, () => {
    for (const key of KEYS) {
      const value = CATALOGS[locale][key];
      expect(value, `${locale} ${key}`).toBeDefined();
      expect((value ?? '').trim(), `${locale} ${key}`).not.toBe('');
    }
  });
}

test('ui-final-polish R1.6: nav.bar.check and nav.bar.preview exist for the Check screen and country previews', () => {
  for (const locale of ['en', 'te'] as const) {
    expect(CATALOGS[locale]['nav.bar.check'], locale).toBeDefined();
    expect(CATALOGS[locale]['nav.bar.preview'], locale).toBeDefined();
  }
});

test('ui-final-polish R1.6: en and te carry the same placeholders for every new key', () => {
  for (const key of KEYS) {
    expect(placeholders(CATALOGS.te[key] ?? ''), key).toEqual(placeholders(CATALOGS.en[key] ?? ''));
  }
});

test('ui-final-polish R1.6: en nav.bar.step has {current} and {total} and nothing else', () => {
  expect(placeholders(CATALOGS.en['nav.bar.step'] ?? '')).toEqual(['current', 'total']);
});

test('ui-final-polish R1.6: en and te hold the same set of keys under the new prefixes', () => {
  expect(keysWithPrefix('te').sort()).toEqual(keysWithPrefix('en').sort());
  expect(keysWithPrefix('en').length).toBeGreaterThanOrEqual(KEYS.length);
});

test('ui-final-polish R1.6: no hi.json is required or created by this spec', () => {
  const dir = join(__dirname, '..', 'locales');
  expect(existsSync(join(dir, 'hi.json'))).toBe(false);
  expect(
    readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .sort(),
  ).toEqual(['en.json', 'te.json']);
});

test('ui-final-polish R6.2: the stamp label is exactly "Sealed", in normal case', () => {
  expect(CATALOGS.en['seal.stamp.label']).toBe('Sealed');
});

test('ui-final-polish R8.3: the install button label is "Install app"', () => {
  expect(CATALOGS.en['install.cta']).toBe('Install app');
});

test('ui-final-polish R1.6: no new key promises safety or uses pressure words (tone.md, safety.md)', () => {
  const banned = /\b(safe|must|urgent|guarantee[ds]?)\b/i;
  for (const locale of ['en', 'te'] as const) {
    for (const key of keysWithPrefix(locale)) {
      const value = CATALOGS[locale][key] ?? '';
      expect(banned.test(value), `${locale} ${key}: ${value}`).toBe(false);
    }
  }
});

test('ui-final-polish R6.2: no new en key is in capitals or ends with an exclamation mark (tone.md)', () => {
  for (const key of keysWithPrefix('en')) {
    const value = CATALOGS.en[key] ?? '';
    expect(value.endsWith('!'), key).toBe(false);
    expect(value === value.toUpperCase() && /[A-Z]/.test(value), key).toBe(false);
  }
});
