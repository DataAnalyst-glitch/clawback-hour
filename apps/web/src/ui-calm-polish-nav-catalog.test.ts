// ui-calm-polish task 1.8 (R9.2, R9.4, R9.18; tone.md, i18n.md): the new navigation and resume catalog keys.
// Expected RED until task 3.16 (the keys are not in en.json or te.json yet).
// The Telugu strings are an AI draft that the owner reviews after the run; this test checks only that they exist,
// carry the same placeholders and contain no forbidden English promise words.
import { expect, test } from 'vitest';
import { CATALOGS } from './i18n/catalogs';

const KEYS = [
  'ritual.nav.back',
  'ritual.nav.forward',
  'ritual.nav.skip',
  'ritual.nav.backToSteps',
  'ritual.nav.stepperLabel',
  'ritual.nav.step',
  'ritual.nav.state.done',
  'ritual.nav.state.current',
  'ritual.nav.state.notYet',
  'ritual.nav.reopened',
  'ritual.resume.title',
  'ritual.resume.body',
  'ritual.resume.continue',
] as const;

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();
}

for (const locale of ['en', 'te'] as const) {
  test(`ui-calm-polish R9.18: every new key exists in ${locale} and is not empty`, () => {
    for (const key of KEYS) {
      const value = CATALOGS[locale][key];
      expect(value, `${locale} ${key}`).toBeDefined();
      expect((value ?? '').trim(), `${locale} ${key}`).not.toBe('');
    }
  });
}

test('ui-calm-polish R9.18: en and te carry the same placeholders for every new key', () => {
  for (const key of KEYS) {
    expect(placeholders(CATALOGS.te[key] ?? ''), key).toEqual(placeholders(CATALOGS.en[key] ?? ''));
  }
});

test('ui-calm-polish R9.18: en ritual.nav.step has {current}, {total} and {state} and nothing else', () => {
  expect(placeholders(CATALOGS.en['ritual.nav.step'] ?? '')).toEqual(['current', 'state', 'total']);
});

test('ui-calm-polish R9.18: the stepper name reads "Step 2 of 6, done" in English', () => {
  const template = CATALOGS.en['ritual.nav.step'] ?? '';
  const name = template
    .replace('{current}', '2')
    .replace('{total}', '6')
    .replace('{state}', CATALOGS.en['ritual.nav.state.done'] ?? '');
  expect(name).toBe('Step 2 of 6, done');
});

test('ui-calm-polish R9.3: there is no ritual.nav.firstScreen key (the first screen is not intercepted, no notice)', () => {
  expect(CATALOGS.en['ritual.nav.firstScreen']).toBeUndefined();
  expect(CATALOGS.te['ritual.nav.firstScreen']).toBeUndefined();
});

test('ui-calm-polish R9.4: the Resume_Choice button is exactly "Continue where you left off"', () => {
  expect(CATALOGS.en['ritual.resume.continue']).toBe('Continue where you left off');
});

test('ui-calm-polish R9.2: the three state words are distinct so the dots differ for screen readers', () => {
  const words = ['done', 'current', 'notYet'].map((s) => CATALOGS.en[`ritual.nav.state.${s}`]);
  expect(new Set(words).size).toBe(3);
});

test('ui-calm-polish R9.4: no new key promises safety or uses pressure words (tone.md)', () => {
  const banned = /\b(safe|must|urgent|guarantee[ds]?)\b/i;
  for (const locale of ['en', 'te'] as const) {
    for (const key of KEYS) {
      const value = CATALOGS[locale][key] ?? '';
      expect(banned.test(value), `${locale} ${key}: ${value}`).toBe(false);
    }
  }
});

test('ui-calm-polish R9.4: no new key is written in capitals or ends with an exclamation mark (tone.md)', () => {
  for (const key of KEYS) {
    const value = CATALOGS.en[key] ?? '';
    expect(value.endsWith('!'), key).toBe(false);
    expect(value === value.toUpperCase() && /[A-Z]/.test(value), key).toBe(false);
  }
});
