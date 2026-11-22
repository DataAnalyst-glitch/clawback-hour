// evidence-extractor R9.1, R9.2 (T-074, T-218, T-220; D124): the new helper error labels and strings. E-AI-NO-DEVICE,
// E-KILL-SWITCH and E-AI-TIMEOUT each say something different ("not ready on this device", "not available now",
// "slow"), in both catalogs, and the badge keeps its {seconds} placeholder. The catalogs are read from disk.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { MANUAL_CODES } from './extraction-port';
import { errorMessageKey } from './error-text';

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'locales');

function readCatalog(name: 'en' | 'te'): Record<string, string> {
  const parsed: unknown = JSON.parse(readFileSync(join(LOCALES, `${name}.json`), 'utf8'));
  expect(typeof parsed).toBe('object');
  return parsed as Record<string, string>;
}

const en = readCatalog('en');
const te = readCatalog('te');
const CATALOGS = { en, te } as const;

const THREE = ['E-AI-NO-DEVICE', 'E-KILL-SWITCH', 'E-AI-TIMEOUT'] as const;
const BADGES = [
  'ritual.details.badge.device',
  'ritual.details.badge.cloud',
  'ritual.details.badge.unknown',
] as const;
const CLOUD = [
  'ritual.cloud.title',
  'ritual.cloud.body',
  'ritual.cloud.preview',
  'ritual.cloud.use',
  'ritual.cloud.decline',
] as const;

describe('evidence-extractor R9.1: error labels for the helper', () => {
  test('evidence-extractor R9.1: the three codes map to three distinct keys, each named after its code', () => {
    const keys = THREE.map((code) => errorMessageKey(code));
    expect(keys).toEqual([
      'ritual.error.E-AI-NO-DEVICE',
      'ritual.error.E-KILL-SWITCH',
      'ritual.error.E-AI-TIMEOUT',
    ]);
    expect(new Set(keys).size).toBe(3);
    expect(keys).not.toContain('ritual.error.generic');
  });

  test('evidence-extractor R9.1: every manual code has its own key in both catalogs, none is the generic one', () => {
    const keys = MANUAL_CODES.map((code) => errorMessageKey(code));
    expect(new Set(keys).size).toBe(MANUAL_CODES.length);
    for (const key of keys) {
      for (const [name, catalog] of Object.entries(CATALOGS)) {
        expect(Object.hasOwn(catalog, key), `${name} ${key}`).toBe(true);
        expect((catalog[key] ?? '').trim().length, `${name} ${key}`).toBeGreaterThan(0);
      }
    }
  });

  test('evidence-extractor R9.1: the three texts differ from each other in en and in te', () => {
    for (const [name, catalog] of Object.entries(CATALOGS)) {
      const texts = THREE.map((code) => catalog[errorMessageKey(code)]);
      expect(new Set(texts).size, name).toBe(3);
    }
  });

  test('evidence-extractor R9.1: each text ends with something the person can do (fill the fields), and blames nobody', () => {
    expect(en['ritual.error.E-AI-NO-DEVICE']).toMatch(/fill these fields yourself/);
    expect(en['ritual.error.E-KILL-SWITCH']).toMatch(/fill these fields yourself/);
    expect(en['ritual.error.E-AI-TIMEOUT']).toMatch(/fill these fields yourself/);
    for (const catalog of [en, te]) {
      for (const code of THREE) {
        const text = catalog[errorMessageKey(code)] ?? '';
        expect(text).not.toMatch(/\b(safe|guarantee|you must|should have|urgent)\b/i);
        expect(text).not.toMatch(/[A-Z]{6,}/);
        expect(text).not.toContain('{');
      }
    }
  });

  test('evidence-extractor R9.1: an unknown or odd code uses the generic key, never a made-up one', () => {
    for (const code of [
      '',
      'e-ai-no-device',
      ' E-AI-NO-DEVICE',
      'E-AI-NO-DEVICE ',
      '__proto__',
      'constructor',
      '\u{1F600}',
    ]) {
      expect(errorMessageKey(code), JSON.stringify(code)).toBe('ritual.error.generic');
    }
  });
});

describe('evidence-extractor R9.1: strings for the consent panel and the badge', () => {
  test('evidence-extractor R9.1: the panel keys exist in en and te with different text', () => {
    for (const key of CLOUD) {
      expect((en[key] ?? '').length, `en ${key}`).toBeGreaterThan(0);
      expect((te[key] ?? '').length, `te ${key}`).toBeGreaterThan(0);
      expect(te[key], key).not.toBe(en[key]);
    }
  });

  test('evidence-extractor R9.1: the badge keys keep exactly one {seconds} placeholder in both catalogs', () => {
    for (const [name, catalog] of Object.entries(CATALOGS)) {
      for (const key of BADGES) {
        const text = catalog[key] ?? '';
        expect(text, `${name} ${key}`).toContain('{seconds}');
        expect(text.split('{seconds}').length - 1, `${name} ${key}`).toBe(1);
        expect(text.replace('{seconds}', '')).not.toMatch(/[{}]/);
      }
    }
    expect(te['ritual.details.badge.device']).not.toBe(en['ritual.details.badge.device']);
  });

  test('evidence-extractor R9.1: the badge says where the answer was made, in plain words', () => {
    expect(en['ritual.details.badge.device']).toMatch(/on-device/i);
    expect(en['ritual.details.badge.cloud']).toMatch(/cloud/i);
    expect(en['ritual.details.badge.cloud']).toMatch(/masked/i);
    expect(en['ritual.details.badge.unknown']).not.toMatch(/cloud|device/i);
  });

  test('evidence-extractor R9.1: both catalogs have the same new keys (parity)', () => {
    for (const key of [...THREE.map((c) => errorMessageKey(c)), ...BADGES, ...CLOUD]) {
      expect(Object.hasOwn(en, key), `en ${key}`).toBe(true);
      expect(Object.hasOwn(te, key), `te ${key}`).toBe(true);
    }
  });

  test('evidence-extractor R9.1: the panel never says the text is safe or promises recovery', () => {
    for (const catalog of [en, te]) {
      for (const key of [...CLOUD, ...BADGES]) {
        expect(catalog[key] ?? '').not.toMatch(/\b(safe|guarantee|recover|100%)\b/i);
      }
    }
  });
});
