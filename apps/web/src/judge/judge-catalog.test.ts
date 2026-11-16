// judge-board R1.3, R2.1, R5.2, R5.4 and i18n rule 2: the judge.* keys and footer.judges in both catalog files.
// The files are read from disk, as in hero-hygiene.test.ts. Required keys come from the design's locale section.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const LOCALES = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..', 'locales');

function read(name: string): Record<string, string> {
  return JSON.parse(readFileSync(join(LOCALES, name), 'utf8')) as Record<string, string>;
}

const en = read('en.json');
const te = read('te.json');

const AGENTS: readonly string[] = [
  'pumpkin-smith',
  'web-weaver',
  'night-watch',
  'count-architect',
  'grim-judge',
  'crystal-ball',
  'night-janitor',
  'ghost-scribe',
];
const PRESETS: readonly string[] = [
  'otp-in-message',
  'card-odd-separators',
  'injection-otp',
  'very-long',
  'telugu-digits',
];

const REQUIRED: readonly string[] = [
  'footer.judges',
  'judge.title',
  'judge.intro',
  'judge.back',
  'judge.read.instruction',
  ...['title', 'intro', 'input', 'output', 'count', 'masked', 'notMasked', 'run'].map(
    (k) => `judge.lab.${k}`,
  ),
  ...PRESETS.map((id) => `judge.lab.preset.${id}`),
  ...[
    'title',
    'intro',
    'events',
    'run',
    'copyFails',
    'copyPasses',
    'originalPasses',
    'originalFails',
    'invalid',
  ].map((k) => `judge.seal.${k}`),
  ...['title', 'intro', 'run', 'results', 'valid', 'notValid', 'preview'].map(
    (k) => `judge.ledger.${k}`,
  ),
  ...['title', 'intro', 'aiDown', 'slow', 'offline'].map((k) => `judge.drill.${k}`),
  'judge.coven.title',
  'judge.coven.intro',
  ...AGENTS.map((id) => `judge.coven.role.${id}`),
  ...['title', 'specs', 'steering', 'hooks', 'agents', 'mcp', 'mcpConfig', 'workflow'].map(
    (k) => `judge.coven.how.${k}`,
  ),
];

const SECTION_TITLES: readonly string[] = [
  'judge.lab.title',
  'judge.seal.title',
  'judge.ledger.title',
  'judge.drill.title',
  'judge.coven.title',
];

const judgeKeys = (catalog: Record<string, string>): string[] =>
  Object.keys(catalog)
    .filter((k) => k.startsWith('judge.') || k === 'footer.judges')
    .sort();

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1] ?? '').sort();

test('judge-board R1.3: English and Telugu hold exactly the same judge.* keys and footer.judges', () => {
  expect(judgeKeys(te)).toEqual(judgeKeys(en));
});

test('judge-board R1.3: every required key is in both catalogs, with text', () => {
  for (const key of REQUIRED) {
    expect(Object.hasOwn(en, key), `en ${key}`).toBe(true);
    expect(Object.hasOwn(te, key), `te ${key}`).toBe(true);
    expect((en[key] ?? '').trim().length, `en ${key}`).toBeGreaterThan(0);
    expect((te[key] ?? '').trim().length, `te ${key}`).toBeGreaterThan(0);
  }
});

test('judge-board R1.3: the footer link text is exactly "For judges"', () => {
  expect(en['footer.judges']).toBe('For judges');
});

test('judge-board R5.2: each section title shows the themed name and its plain meaning in brackets', () => {
  for (const key of SECTION_TITLES) expect(en[key] ?? '', key).toMatch(/^.+ \(.+\)$/);
});

test('judge-board R2.6: no English judge text uses the word "safe", "guarantee" or "100%"', () => {
  for (const key of judgeKeys(en)) {
    const text = en[key] ?? '';
    expect(/\bsafe\b/i.test(text), `${key} safe`).toBe(false);
    expect(/guarantee/i.test(text), `${key} guarantee`).toBe(false);
    expect(text.includes('100%'), `${key} 100%`).toBe(false);
  }
});

test('judge-board R5.2: Telugu values differ from their key and are not empty', () => {
  for (const key of judgeKeys(te)) {
    const text = te[key] ?? '';
    expect(text.trim().length, key).toBeGreaterThan(0);
    expect(text, key).not.toBe(key);
  }
});

test('judge-board R2.2 R3.5: {count} and {events} are in both languages', () => {
  expect(placeholders(en['judge.lab.count'] ?? '')).toContain('count');
  expect(placeholders(te['judge.lab.count'] ?? '')).toContain('count');
  expect(placeholders(en['judge.seal.events'] ?? '')).toContain('events');
  expect(placeholders(te['judge.seal.events'] ?? '')).toContain('events');
});

test('judge-board R1.3: placeholders match between English and Telugu for every judge key', () => {
  for (const key of judgeKeys(en)) {
    expect(placeholders(te[key] ?? ''), key).toEqual(placeholders(en[key] ?? ''));
  }
});

test('judge-board R1.3: the English judge text has no "!" and no all-capital word of three letters or more', () => {
  for (const key of judgeKeys(en)) {
    const text = en[key] ?? '';
    expect(text.includes('!'), key).toBe(false);
    expect(/\b[A-Z]{3,}\b/.test(text.replace(/\bOTP\b|\bAPK\b|\bPIN\b/g, '')), key).toBe(false);
  }
});
