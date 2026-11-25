// golden-hour-ritual task 3.1 (P16, R1.4, R6.2): the shipped catalogs (en, te) and the screen sources.
// Checks: same keys and same placeholders in en and te; no timer keys; the two required notices; copy-lint on
// the victim-facing texts (no pressure, promise or spooky words, no "!"); no text typed straight into a screen file;
// every key a screen asks for exists in both catalogs. The Telugu lists of pressure words need a native reader
// (T-162), so the word lists below are checked in English only. Telugu is an AI draft and must say so.
// Assumptions (design is silent), reported to the owner:
//  - the all-capital-word rule is applied to ritual.start.*, ritual.finale.* and ritual.error.* (the notices and
//    field labels name OTP, PIN, UPI on purpose);
//  - the "hard-coded text" scan is a heuristic: it flags text between a closing and an opening tag in .tsx files.
import { getPack } from '@clawback/packs';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { DETAIL_KEYS } from '../ritual/details';
import { CATALOGS } from './catalogs';

const EN = CATALOGS.en;
const TE = CATALOGS.te;
const KEYS = Object.keys(EN);

const PRESSURE: readonly RegExp[] = [
  /\burgent\b/i,
  /\bhurry\b/i,
  /\btoo late\b/i,
  /\blast chance\b/i,
  /\brunning out\b/i,
  /\btime is running\b/i,
  /\bact now\b/i,
  /\bcountdown\b/i,
  /\bdeadline\b/i,
];
const PROMISE: readonly RegExp[] = [
  /\bsafe\b/i,
  /\bsecured\b/i,
  /\bprotected\b/i,
  /\brecovered\b/i,
  /\bguarantee\b/i,
  /\bguaranteed\b/i,
  /\bmoney back\b/i,
];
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
  /\britual\b/i,
  /\bcandle\b/i,
];

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1] ?? '').sort();
}

test('golden-hour-ritual P16: en and te have the same keys', () => {
  expect(Object.keys(TE).sort()).toEqual([...KEYS].sort());
  expect(KEYS.length).toBeGreaterThan(40);
});

test('golden-hour-ritual P16: every text is filled, and has the same placeholders in en and te', () => {
  for (const key of KEYS) {
    const en = EN[key] ?? '';
    const te = TE[key] ?? '';
    expect(en.trim().length, key).toBeGreaterThan(0);
    expect(te.trim().length, key).toBeGreaterThan(0);
    expect(placeholders(te), key).toEqual(placeholders(en));
    expect(en.includes('{') && placeholders(en).length === 0, `stray brace in ${key}`).toBe(false);
  }
});

test('golden-hour-ritual R1.4: there is no timer, countdown or candle key', () => {
  for (const key of KEYS) {
    expect(key).not.toMatch(/timer|countdown|candle|expired/i);
  }
});

test('golden-hour-ritual R1.4: the Telugu catalog says it is an AI draft', () => {
  expect(TE['meta.translationStatus']).toContain('AI draft');
  expect(TE['meta.translationStatus']).toContain('T-162');
});

test('golden-hour-ritual R1.4: the two required notices are present, word for word', () => {
  expect(EN['ritual.notice.otp']).toBe('We never ask for your OTP, PIN or password.');
  expect(EN['ritual.notice.footer']).toBe(
    'Clawback Hour is not a law firm or a bank. This is not legal advice.',
  );
  expect(TE['ritual.notice.otp']).toContain('OTP');
  expect(TE['ritual.notice.footer']).toContain('Clawback Hour');
});

test('golden-hour-ritual R1.4 R6.2: victim-facing English text has no pressure, promise or spooky words', () => {
  for (const key of KEYS) {
    if (!key.startsWith('ritual.')) continue;
    const text = EN[key] ?? '';
    for (const pattern of [...PRESSURE, ...PROMISE, ...SPOOKY]) {
      expect(pattern.test(text), `${key}: ${String(pattern)}`).toBe(false);
    }
    expect(text.includes('!'), `${key}: !`).toBe(false);
    expect(TE[key]?.includes('!'), `${key} (te): !`).toBe(false);
  }
});

test('golden-hour-ritual R1.4 R6.2: start, finale and error texts have no all-capital word', () => {
  for (const key of KEYS) {
    if (!/^ritual\.(start|finale|error)\./.test(key)) continue;
    expect(/\b[A-Z]{3,}\b/.test(EN[key] ?? ''), key).toBe(false);
  }
});

test('golden-hour-ritual R6.2: the finale title and body exist and promise nothing', () => {
  for (const key of ['ritual.finale.title', 'ritual.finale.body']) {
    expect(EN[key]).toBeDefined();
    expect(TE[key]).toBeDefined();
  }
});

test('golden-hour-ritual P16: the keys that screens build at run time exist in both catalogs', () => {
  const pack = getPack('IN');
  expect(pack.ok).toBe(true);
  const stepIds = pack.ok ? pack.value.steps.map((s) => s.id) : [];
  const wanted = [
    ...DETAIL_KEYS.map((k) => `ritual.details.field.${k}`),
    ...stepIds.map((id) => `ritual.step.${id}.why`),
    ...[
      'E-VALIDATION',
      'E-TRANSITION-DENIED',
      'E-STORAGE',
      'E-AI-TIMEOUT',
      'E-AI-INVALID',
      'E-KILL-SWITCH',
      'E-RATE-LIMIT',
      'E-OFFLINE',
    ].map((code) => `ritual.error.${code}`),
    // ui-calm-polish R5.3 removed the helpline line from the teleprompter.
    ...['intro', 'amount', 'when', 'reference', 'bank', 'beneficiary', 'ack'].map(
      (id) => `ritual.teleprompter.${id}`,
    ),
  ];
  expect(stepIds.length).toBeGreaterThan(0);
  for (const key of wanted) {
    expect(Object.hasOwn(EN, key), `en ${key}`).toBe(true);
    expect(Object.hasOwn(TE, key), `te ${key}`).toBe(true);
  }
});

// ---- screen sources ----

const SRC = fileURLToPath(new URL('..', import.meta.url));

function screenFiles(): string[] {
  const out: string[] = [join(SRC, 'app.tsx')];
  const ritual = join(SRC, 'ritual');
  for (const name of readdirSync(ritual)) {
    // Test files (.test, .prop.test, .spec) hold hostile edge values on purpose; only screens are scanned.
    if (name.endsWith('.tsx') && !/\.(?:test|spec)\.tsx$/.test(name)) out.push(join(ritual, name));
  }
  return out;
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

test('golden-hour-ritual P16: the screen files hold no text typed straight into a tag', () => {
  const files = screenFiles();
  expect(files.length).toBeGreaterThan(1);
  const found: string[] = [];
  for (const file of files) {
    const source = stripComments(readFileSync(file, 'utf8'));
    for (const match of source.matchAll(/(?<![=-])>\s*([A-Za-z][^<>{}=\n]{2,}?)\s*</g)) {
      found.push(`${file}: ${match[1] ?? ''}`);
    }
  }
  expect(found).toEqual([]);
});

test('golden-hour-ritual P16: every literal key a screen asks for exists in both catalogs', () => {
  const asked = new Set<string>();
  for (const file of screenFiles()) {
    const source = stripComments(readFileSync(file, 'utf8'));
    for (const match of source.matchAll(/\bt\('([A-Za-z0-9_.-]+)'/g)) asked.add(match[1] ?? '');
  }
  expect(asked.size).toBeGreaterThan(10);
  for (const key of asked) {
    expect(Object.hasOwn(EN, key), `en ${key}`).toBe(true);
    expect(Object.hasOwn(TE, key), `te ${key}`).toBe(true);
  }
});

// seal-crack R8.1, R8.2, R8.3 (Property 7): the new seal keys exist in en and te, filled, and calm.
const SEAL_CRACK_KEYS = [
  'seal.broken.stamp',
  'seal.broken.announce',
  'seal.sound.label',
  'seal.sound.on',
  'seal.sound.off',
] as const;

test('seal-crack R8.1: Property 7 every new seal key exists in en and te with text', () => {
  fc.assert(
    fc.property(fc.constantFrom(...SEAL_CRACK_KEYS), fc.constantFrom('en', 'te'), (key, locale) => {
      const value = CATALOGS[locale][key];
      expect(Object.hasOwn(CATALOGS[locale], key), `${locale} ${key}`).toBe(true);
      expect((value ?? '').trim().length, `${locale} ${key}`).toBeGreaterThan(0);
    }),
    fcConfig(),
  );
});

test('seal-crack R8.1: the English stamp and announcement texts are fixed by the spec', () => {
  // Owner decision (25 Nov): the text is "Broken"; the screen shows caps through CSS text-transform (paper.css).
  expect(EN['seal.broken.stamp']).toBe('Broken');
  expect(EN['seal.broken.announce']).toBe('Seal broken');
});

test('seal-crack R8.2: new seal keys have no promise, pressure or "!" words and the same placeholders', () => {
  for (const key of SEAL_CRACK_KEYS) {
    for (const [locale, value] of [
      ['en', EN[key] ?? ''],
      ['te', TE[key] ?? ''],
    ] as const) {
      for (const re of [...PRESSURE, ...PROMISE])
        expect(re.test(value), `${locale} ${key}`).toBe(false);
      expect(value.includes('!'), `${locale} ${key}`).toBe(false);
    }
    expect(placeholders(TE[key] ?? ''), key).toEqual(placeholders(EN[key] ?? ''));
  }
});

test('seal-crack R8.3: new key names follow <screen>.<element>.<purpose>', () => {
  for (const key of SEAL_CRACK_KEYS) expect(key).toMatch(/^seal\.[a-z]+\.[a-z]+$/);
});
