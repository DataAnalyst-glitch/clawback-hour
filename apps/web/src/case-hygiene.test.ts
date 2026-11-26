// hero-path R3.5, R5.5, R6.2, R6.6, R4.3 (tasks 6.1 to 8.2): a static scan of apps/web/src/case/ and of the
// card., packet. and seal. catalog keys. Same approach as hero-hygiene.test.ts, which is not edited.
// This is a first guard and not proof. Assumptions, reported to the owner:
//  - the scan sees every non-test .ts and .tsx file in case/ and fails if an expected file is missing;
//  - the hard-coded text check is the same heuristic as hero-hygiene.test.ts: text between a closing and an
//    opening tag.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { CATALOGS } from './i18n/catalogs';

const SRC = fileURLToPath(new URL('.', import.meta.url));
const CASE = join(SRC, 'case');
const LOCALES = join(SRC, '..', 'locales');

const EXPECTED_FILES: readonly string[] = [
  'deadline-rows.ts',
  'case-card.ts',
  'case-card-screen.tsx',
  'packet-rows.ts',
  'copy-port.ts',
  'packet-screen.tsx',
  'seal-view.ts',
  'seal-screen.tsx',
  'tamper-copy.ts',
];

function sources(): string[] {
  if (!existsSync(CASE)) return [];
  return readdirSync(CASE)
    .filter((name) => /\.(ts|tsx)$/.test(name) && !/\.test\.(ts|tsx)$/.test(name))
    .map((name) => join(CASE, name));
}

function screens(): string[] {
  return sources().filter((file) => file.endsWith('.tsx'));
}

function code(file: string): string {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function offenders(pattern: RegExp, list: readonly string[] = sources()): string[] {
  return list.filter((file) => pattern.test(code(file)));
}

const EN = CATALOGS.en;
const TE = CATALOGS.te;

test('hero-path R6.6: the scan sees every file of the case folder', () => {
  const names = sources().map((f) => f.replaceAll('\\', '/'));
  for (const part of EXPECTED_FILES) {
    expect(
      names.some((n) => n.endsWith(`/case/${part}`)),
      part,
    ).toBe(true);
  }
});

test('hero-path R6.6: no case file has an inline style, inline HTML, eval or a form element', () => {
  expect(offenders(/\sstyle=/)).toEqual([]);
  expect(offenders(/dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML/)).toEqual([]);
  expect(offenders(/\beval\s*\(|new Function\s*\(/)).toEqual([]);
  expect(offenders(/<form[\s>]/)).toEqual([]);
});

test('hero-path R4.5: no case file makes a network call or submits anything', () => {
  expect(offenders(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/)).toEqual([]);
  expect(offenders(/\.submit\s*\(|requestSubmit|type="submit"/)).toEqual([]);
});

test('hero-path R3.5: no case file has a timer, a countdown or a candle', () => {
  expect(offenders(/countdown|candle|\bdiya\b/i)).toEqual([]);
  expect(offenders(/setInterval/)).toEqual([]);
  expect(offenders(/\boverdue\b|\bmissed\b/i)).toEqual([]);
});

test('hero-path R6.6: no case file writes to the console', () => {
  expect(offenders(/console\./)).toEqual([]);
});

test('hero-path R4.3 R5.4: no case file reaches the clipboard, the navigator or any storage', () => {
  expect(offenders(/navigator/)).toEqual([]);
  expect(offenders(/localStorage|sessionStorage|indexedDB|document\.cookie/)).toEqual([]);
});

test('hero-path R3.3: no case file reads the clock or uses randomness', () => {
  expect(offenders(/Date\.now\s*\(|new Date\s*\(\s*\)|performance\.now|Math\.random/)).toEqual([]);
});

test('hero-path R6.4: no case screen sets a fixed pixel width, so the text size classes can work', () => {
  expect(offenders(/\b\d+px\b/, screens())).toEqual([]);
  expect(offenders(/\bwidth\s*:/, screens())).toEqual([]);
});

test('hero-path R6.2: the case screens hold no text typed straight into a tag', () => {
  const found: string[] = [];
  for (const file of screens()) {
    for (const match of code(file).matchAll(/(?<![=-])>\s*([A-Za-z][^<>{}=\n]{2,}?)\s*</g)) {
      found.push(`${file}: ${match[1] ?? ''}`);
    }
  }
  expect(found).toEqual([]);
});

test('hero-path R6.2: every literal key a case file asks for exists in both catalogs', () => {
  const asked = new Set<string>();
  for (const file of sources()) {
    for (const match of code(file).matchAll(/\bt\('([A-Za-z0-9_.-]+)'/g)) asked.add(match[1] ?? '');
  }
  for (const key of asked) {
    expect(Object.hasOwn(EN, key), `en ${key}`).toBe(true);
    expect(Object.hasOwn(TE, key), `te ${key}`).toBe(true);
  }
});

const EXPECTED_EN: Readonly<Record<string, string>> = {
  'card.title': 'Your case card',
  'card.next.title': 'Your next step',
  'card.next.none': 'No more steps are needed right now.',
  'card.dates.title': 'Dates to know',
  'card.date.unknown': 'Not known yet.',
  'card.date.due': 'Around {date}',
  'card.date.check': 'Check with your bank or the official page.',
  'card.open.cta': 'See your case card',
  'card.packet.cta': 'Open the complaint packet',
  'card.seal.cta': 'Open the case seal',
  'card.back': 'Back to your case card',
  'card.source.link': 'Source',
  'packet.title': 'Complaint packet',
  'packet.hint': 'Copy each value into the official form yourself. We never send anything for you.',
  // smoke-fixes R3.1 added the opening sentence of the Incident description.
  'packet.description.intro': 'I was targeted by an online scam.',
  'packet.toFill': 'To fill',
  'packet.copy': 'Copy {field}',
  'packet.copied': 'Copied',
  'packet.error.E-COPY-FAILED': 'Copying did not work. Select the text and copy it yourself.',
  'packet.portal.link': 'Open the official portal',
  'seal.title': 'Case seal',
  'seal.body': 'This code changes if anyone edits the case.',
  'seal.head.label': 'Seal code',
  'seal.events': '{count} events in this case.',
  'seal.check.cta': 'Check the seal',
  'seal.check.ok': 'The seal matches. The case has not been changed.',
  'seal.check.fail': 'The seal does not match. Keep what you have and start a new case if needed.',
  'seal.check.code': 'Code: {code}',
  'seal.tamper.cta': 'Try to change the case (demo)',
  'seal.tamper.result':
    'We changed a copy. The seal check on the copy fails, as it should. Your real case is untouched.',
  'seal.tamper.original': 'Your real case still checks out.',
  'seal.tamper.empty': 'There is nothing to change yet.',
  // ui-final-polish R6.2 (task 3.8) added the stamp keys; the note also says what the seal does not check.
  'seal.stamp.label': 'Sealed',
  'seal.stamp.note':
    'This seal matches the case kept on this device. It does not check that the report is true.',
  // seal-crack (D143, tasks 1 and 4) added the broken stamp, the announcement and the sound toggle keys.
  // The stamp is shown in capitals by CSS (text-transform on .seal-broken-stamp), not by the text itself.
  'seal.broken.stamp': 'Broken',
  'seal.broken.announce': 'Seal broken',
  'seal.sound.label': 'Wax-crack sound',
  'seal.sound.on': 'On',
  'seal.sound.off': 'Off',
};

test('hero-path R6.2: the English text of every card., packet. and seal. key is the agreed text', () => {
  for (const [key, text] of Object.entries(EXPECTED_EN)) {
    expect(Object.hasOwn(EN, key), key).toBe(true);
    expect(EN[key], key).toBe(text);
  }
});

test('hero-path R6.2: every new key exists in the Telugu catalog with text and the same placeholders', () => {
  const placeholders = (text: string): string[] =>
    [...text.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1] ?? '').sort();
  for (const key of Object.keys(EXPECTED_EN)) {
    expect(Object.hasOwn(TE, key), `te ${key}`).toBe(true);
    expect((TE[key] ?? '').trim().length, `te ${key}`).toBeGreaterThan(0);
    expect(placeholders(TE[key] ?? ''), key).toEqual(placeholders(EN[key] ?? ''));
  }
});

test('hero-path R6.2: the locale files hold the same card., packet. and seal. keys', () => {
  const read = (name: string): Record<string, string> =>
    JSON.parse(readFileSync(join(LOCALES, name), 'utf8')) as Record<string, string>;
  const en = read('en.json');
  const te = read('te.json');
  const keys = (c: Record<string, string>): string[] =>
    Object.keys(c)
      .filter((k) => /^(card|packet|seal)\./.test(k))
      .sort();
  expect(keys(en)).toEqual(Object.keys(EXPECTED_EN).sort());
  expect(keys(te)).toEqual(keys(en));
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

test('hero-path R5.5 R6.2: no English card., packet. or seal. text says "safe" or uses a spooky word', () => {
  const keys = Object.keys(EN).filter((k) => /^(card|packet|seal)\./.test(k));
  expect(keys.length).toBe(Object.keys(EXPECTED_EN).length);
  for (const key of keys) {
    expect(/\bsafe\b/i.test(EN[key] ?? ''), key).toBe(false);
    for (const pattern of SPOOKY)
      expect(pattern.test(EN[key] ?? ''), `${key} ${String(pattern)}`).toBe(false);
  }
});

test('hero-path R3.5 R6.2: no English case text uses pressure, promise or countdown words, "!" or capitals', () => {
  const banned = [
    /\burgent\b/i,
    /\bhurry\b/i,
    /\bguarantee/i,
    /\bcountdown\b/i,
    /\bmoney back\b/i,
    /\boverdue\b/i,
    /\bmissed\b/i,
    /\bmust\b/i,
  ];
  for (const key of Object.keys(EXPECTED_EN)) {
    const text = EN[key] ?? '';
    expect(text.includes('!'), key).toBe(false);
    expect(/\b[A-Z]{3,}\b/.test(text.replace(/E-COPY-FAILED/g, '')), key).toBe(false);
    for (const pattern of banned)
      expect(pattern.test(text), `${key} ${String(pattern)}`).toBe(false);
  }
});
