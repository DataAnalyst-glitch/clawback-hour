// hero-path R1.6, R5.5, R6.2, R6.6 (task 4.3): a static scan of the hero-path screens and their catalog keys.
// Same approach as ritual/screens-hygiene.test.ts and i18n/catalogs.test.ts; those files are not edited.
// This is a first guard and not proof. Assumptions, reported to the owner:
//  - the scan covers every non-test .tsx file in gate/, country/, ui-kit/src and hero-app.tsx (the case/ folder
//    belongs to tasks 6 to 8 and is not scanned here);
//  - the hard-coded text check is the same heuristic as catalogs.test.ts: text between a closing and an opening tag.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { CATALOGS } from './i18n/catalogs';

const SRC = fileURLToPath(new URL('.', import.meta.url));
const LOCALES = join(SRC, '..', 'locales');
const UI_KIT = join(SRC, '..', '..', '..', 'packages', 'ui-kit', 'src');

function tsxIn(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith('.tsx') && !name.endsWith('.test.tsx'))
    .map((name) => join(dir, name));
}

function files(): string[] {
  const heroApp = join(SRC, 'hero-app.tsx');
  return [
    ...tsxIn(join(SRC, 'gate')),
    ...tsxIn(join(SRC, 'country')),
    ...tsxIn(UI_KIT),
    ...(existsSync(heroApp) ? [heroApp] : []),
  ];
}

function code(file: string): string {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function offenders(pattern: RegExp): string[] {
  return files().filter((file) => pattern.test(code(file)));
}

const EN = CATALOGS.en;
const TE = CATALOGS.te;

test('hero-path R6.6: the scan sees the hero-path screen files', () => {
  const names = files().map((f) => f.replaceAll('\\', '/'));
  expect(names.length).toBeGreaterThanOrEqual(9);
  for (const part of [
    'gate/pause-gate.tsx',
    'gate/pause-check-screen.tsx',
    'country/country-picker.tsx',
    'country/country-preview.tsx',
    'ui-kit/src/button.tsx',
    'ui-kit/src/card.tsx',
    'ui-kit/src/notice.tsx',
    'ui-kit/src/field.tsx',
    'src/hero-app.tsx',
  ]) {
    expect(
      names.some((n) => n.endsWith(part)),
      part,
    ).toBe(true);
  }
});

test('hero-path R6.6: no inline style, no inline HTML, no eval, no form element in a screen', () => {
  expect(offenders(/\sstyle=/)).toEqual([]);
  expect(offenders(/dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML/)).toEqual([]);
  expect(offenders(/\beval\s*\(|new Function\s*\(/)).toEqual([]);
  expect(offenders(/<form[\s>]/)).toEqual([]);
});

test('hero-path R1.6: no screen makes a network call or submits anything', () => {
  expect(offenders(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/)).toEqual([]);
  expect(offenders(/\.submit\s*\(|requestSubmit/)).toEqual([]);
});

test('hero-path R6.6: no screen uses a timer, a countdown or a candle', () => {
  expect(offenders(/countdown|candle/i)).toEqual([]);
  expect(offenders(/setInterval/)).toEqual([]);
});

test('hero-path R6.6: no screen writes to the console', () => {
  expect(offenders(/console\./)).toEqual([]);
});

test('hero-path R6.2: the hero-path screens hold no text typed straight into a tag', () => {
  const found: string[] = [];
  for (const file of files()) {
    for (const match of code(file).matchAll(/(?<![=-])>\s*([A-Za-z][^<>{}=\n]{2,}?)\s*</g)) {
      found.push(`${file}: ${match[1] ?? ''}`);
    }
  }
  expect(found).toEqual([]);
});

test('hero-path R6.2: every literal key a hero-path screen asks for exists in both catalogs', () => {
  const asked = new Set<string>();
  for (const file of files()) {
    for (const match of code(file).matchAll(/\bt\('([A-Za-z0-9_.-]+)'/g)) asked.add(match[1] ?? '');
  }
  for (const key of asked) {
    expect(Object.hasOwn(EN, key), `en ${key}`).toBe(true);
    expect(Object.hasOwn(TE, key), `te ${key}`).toBe(true);
  }
});

const SPOOKY: readonly RegExp[] = [
  /\bdemon\b/i,
  /\bghost\b/i,
  /\bspirit\b/i,
  /\bseance\b/i,
  /\bhaunted\b/i,
  /\bcurse\b/i,
  /\bwitch\b/i,
  /\bgrave\b/i,
  /\btomb\b/i,
  /\bdead\b/i,
  /\bdeath\b/i,
];
const SAFE = /\bsafe\b/i;

test('hero-path R1.6: no English gate text uses the word "safe"', () => {
  const keys = Object.keys(EN).filter((k) => k.startsWith('gate.'));
  expect(keys.length).toBeGreaterThanOrEqual(17);
  for (const key of keys) expect(SAFE.test(EN[key] ?? ''), key).toBe(false);
});

test('hero-path R1.6: no English gate text uses a spooky word', () => {
  for (const key of Object.keys(EN).filter((k) => k.startsWith('gate.'))) {
    for (const pattern of SPOOKY)
      expect(pattern.test(EN[key] ?? ''), `${key} ${String(pattern)}`).toBe(false);
  }
});

const HERO_KEYS: readonly string[] = [
  'gate.question.title',
  'gate.answer.yes',
  'gate.answer.no',
  'gate.check.title',
  'gate.check.intro',
  'gate.rule.PG-1',
  'gate.rule.PG-2',
  'gate.rule.PG-3',
  'gate.rule.PG-4',
  'gate.rule.PG-5',
  'gate.check.cta',
  'gate.check.back',
  'gate.stop.title',
  'gate.stop.body',
  'gate.stop.callback',
  'gate.none.title',
  'gate.none.body',
  'picker.label',
  'picker.country.IN',
  'picker.country.GB',
  'picker.country.US',
  'picker.full.label',
  'picker.preview.label',
  'preview.body',
  'preview.contacts.title',
  'preview.deadlines.title',
  'preview.source.link',
  'preview.asOf',
  'preview.effective',
  'preview.empty',
  'preview.back',
  'preview.englishOnly',
  'preview.bank.text',
];

test('hero-path R6.2: every hero-path key exists in the English and Telugu catalogs, with text', () => {
  for (const key of HERO_KEYS) {
    expect(Object.hasOwn(EN, key), `en ${key}`).toBe(true);
    expect(Object.hasOwn(TE, key), `te ${key}`).toBe(true);
    expect((EN[key] ?? '').trim().length, `en ${key}`).toBeGreaterThan(0);
    expect((TE[key] ?? '').trim().length, `te ${key}`).toBeGreaterThan(0);
  }
});

test('hero-path R6.2: every gate., picker. and preview. key is in both catalog files, with the same placeholders', () => {
  const read = (name: string): Record<string, string> =>
    JSON.parse(readFileSync(join(LOCALES, name), 'utf8')) as Record<string, string>;
  const en = read('en.json');
  const te = read('te.json');
  const heroKeys = (c: Record<string, string>): string[] =>
    Object.keys(c)
      .filter((k) => /^(gate|picker|preview)\./.test(k))
      .sort();
  expect(heroKeys(te)).toEqual(heroKeys(en));
  const placeholders = (text: string): string[] =>
    [...text.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1] ?? '').sort();
  for (const key of heroKeys(en))
    expect(placeholders(te[key] ?? ''), key).toEqual(placeholders(en[key] ?? ''));
});

test('hero-path R1.5 R2.4: the exact English copy of the Gate, the stop and no-pattern texts', () => {
  expect(EN['gate.question.title']).toBe('Have you already sent money, an OTP or a code?');
  expect(EN['gate.answer.yes']).toBe('Yes, I have');
  expect(EN['gate.answer.no']).toBe('No, not yet');
  expect(EN['gate.stop.title']).toBe('Stop. Call the official number yourself.');
  expect(EN['gate.none.title']).toBe('No known scam pattern found.');
  expect(EN['gate.none.body']).toContain('That does not mean it is genuine.');
  expect(EN['preview.bank.text']).toBe('Call your bank on the number printed on your card');
});

test('hero-path R6.2: the hero-path English text has no "!" and no all-capital word of three letters or more', () => {
  for (const key of HERO_KEYS) {
    const text = EN[key] ?? '';
    expect(text.includes('!'), key).toBe(false);
    expect(/\b[A-Z]{3,}\b/.test(text.replace(/\bOTP\b|\bAPK\b/g, '')), key).toBe(false);
  }
});

test('hero-path R1.6: the gate rules use no pressure, promise or countdown words in English', () => {
  const banned = [
    /\burgent\b/i,
    /\bhurry\b/i,
    /\bact now\b/i,
    /\bguarantee/i,
    /\bcountdown\b/i,
    /\bmoney back\b/i,
  ];
  for (const key of HERO_KEYS.filter((k) => k.startsWith('gate.'))) {
    for (const pattern of banned)
      expect(pattern.test(EN[key] ?? ''), `${key} ${String(pattern)}`).toBe(false);
  }
});
