// inclusive-ui R1.10, R2.3, R2.10, R3.1, R3.4, R4.1, R5.1, R5.5, R7.1 to R7.5 (tasks 3.5, 5.3, 5.4, 6.3): a static scan.
// Same approach as hero-hygiene.test.ts and ritual/screens-hygiene.test.ts; those files are not edited.
// This is a first guard and not proof. Assumptions, reported to the owner:
//  - "victim screen sources" are every non-test .tsx file in gate/, country/, ritual/, a11y/, help/, read-aloud/,
//    preferences/, app.tsx, hero-app.tsx and packages/ui-kit/src (with its icons/ folder);
//  - an onClick on a non-button element is a lower-case JSX tag other than `button` that carries `onClick=`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const SRC = fileURLToPath(new URL('.', import.meta.url));
const LOCALES = join(SRC, '..', 'locales');
const UI_KIT = join(SRC, '..', '..', '..', 'packages', 'ui-kit', 'src');

const isTest = (name: string): boolean => /\.(test|prop\.test|spec)\.tsx?$/.test(name);

function walk(dir: string, exts: readonly string[]): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((e) => entry.name.endsWith(e)) && !isTest(entry.name)) out.push(full);
  }
  return out;
}

function code(file: string): string {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

const rel = (file: string): string => relative(SRC, file).replaceAll('\\', '/');

const ALL_SOURCE = [...walk(SRC, ['.ts', '.tsx']), ...walk(UI_KIT, ['.ts', '.tsx'])];

function victimScreens(): string[] {
  const dirs = ['gate', 'country', 'ritual', 'a11y', 'help', 'read-aloud', 'preferences'];
  const single = ['app.tsx', 'hero-app.tsx'].map((n) => join(SRC, n)).filter((f) => existsSync(f));
  return [
    ...dirs.flatMap((d) => walk(join(SRC, d), ['.tsx'])),
    ...single,
    ...walk(UI_KIT, ['.tsx']),
  ];
}

function namers(pattern: RegExp): string[] {
  return ALL_SOURCE.filter((file) => pattern.test(code(file))).map(rel);
}

test('inclusive-ui R7.2: the scan sees the new adapter files', () => {
  const names = ALL_SOURCE.map(rel);
  for (const part of [
    'read-aloud/speech-adapter.ts',
    'read-aloud/speech-controller.ts',
    'read-aloud/use-read-aloud.ts',
    'read-aloud/what-to-read.ts',
    'help/share-adapter.ts',
    'help/report-online.ts',
    'help/family-message.ts',
    'ritual/helpline-bar.tsx',
  ]) {
    expect(
      names.some((n) => n.endsWith(part)),
      part,
    ).toBe(true);
  }
});

test('inclusive-ui R7.2: only speech-adapter.ts names speechSynthesis', () => {
  const found = namers(/speechSynthesis|SpeechSynthesisUtterance/);
  expect(found).toEqual(['read-aloud/speech-adapter.ts']);
});

test('inclusive-ui R7.2: only share-adapter.ts names navigator.share or navigator.clipboard', () => {
  expect(namers(/navigator\s*\.\s*(share|clipboard)\b|\bcanShare\b/)).toEqual([
    'help/share-adapter.ts',
  ]);
});

test('inclusive-ui R2.3: only the controller and the adapter call speak(', () => {
  const found = namers(/\.speak\s*\(/).sort();
  for (const file of found) {
    expect(['read-aloud/speech-adapter.ts', 'read-aloud/speech-controller.ts'], file).toContain(
      file,
    );
  }
});

test('inclusive-ui R2.3: no effect starts speech; the hook calls start only from a handler', () => {
  const file = join(SRC, 'read-aloud', 'use-read-aloud.ts');
  const text = existsSync(file) ? code(file) : '';
  expect(text.length).toBeGreaterThan(0);
  for (const effect of text.matchAll(/use(Layout)?Effect\s*\(([\s\S]*?)\n\s*\}\s*,\s*\[/g)) {
    expect(/\.start\s*\(/.test(effect[2] ?? ''), 'start inside an effect').toBe(false);
  }
  const others = ALL_SOURCE.filter(
    (f) => !rel(f).startsWith('read-aloud/') && /\bcreateSpeechController\s*\(/.test(code(f)),
  ).map(rel);
  expect(others).toEqual([]);
});

test('inclusive-ui R2.4: the hook stops speech on screen and language change and when the app is hidden', () => {
  const text = code(join(SRC, 'read-aloud', 'use-read-aloud.ts'));
  expect(text).toMatch(/\.stop\s*\(/);
  expect(text).toMatch(/visibilitychange/);
  expect(text).toMatch(/use(Layout)?Effect\s*\(/);
});

test('inclusive-ui R2.10: what-to-read.ts never touches typed or pasted values', () => {
  const text = code(join(SRC, 'read-aloud', 'what-to-read.ts'));
  expect(text).not.toMatch(/\bdetails\b|ackRef|paste|typed|\bview\./i);
});

test('inclusive-ui R7.1: the new modules make no network call and use no AI', () => {
  const files = ALL_SOURCE.filter((f) => /^(read-aloud|help|a11y|preferences)\//.test(rel(f)));
  expect(files.length).toBeGreaterThanOrEqual(8);
  for (const file of files) {
    const text = code(file);
    expect(
      /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/.test(text),
      rel(file),
    ).toBe(false);
    expect(/from\s+'[^']*\/ai\/|firebase/i.test(text), rel(file)).toBe(false);
  }
});

test('inclusive-ui R7.3: no inline style, inline HTML, eval or form in the new modules and ui-kit', () => {
  const files = ALL_SOURCE.filter(
    (f) => /^(read-aloud|help|a11y|preferences)\//.test(rel(f)) || f.startsWith(UI_KIT),
  );
  for (const file of files) {
    const text = code(file);
    expect(/\sstyle=/.test(text), rel(file)).toBe(false);
    expect(
      /dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML/.test(text),
      rel(file),
    ).toBe(false);
    expect(/\beval\s*\(|new Function\s*\(/.test(text), rel(file)).toBe(false);
    expect(/<form[\s>]/.test(text), rel(file)).toBe(false);
  }
});

test('inclusive-ui R3.4: no victim screen uses a positive tabIndex', () => {
  const found: string[] = [];
  for (const file of victimScreens()) {
    for (const m of code(file).matchAll(/tabIndex\s*=\s*\{?\s*['"]?\s*(\d+)/g)) {
      if (Number(m[1]) > 0) found.push(`${rel(file)}: ${m[0]}`);
    }
  }
  expect(found).toEqual([]);
});

test('inclusive-ui R3.1: no onClick on an element that is not a button', () => {
  const found: string[] = [];
  for (const file of victimScreens()) {
    for (const m of code(file).matchAll(/<(?!button\b)([a-z][a-z0-9]*)\b[^<]*?\bonClick\s*=/g)) {
      found.push(`${rel(file)}: <${m[1] ?? ''}>`);
    }
  }
  expect(found).toEqual([]);
});

// The keys of design 9.
const NEW_KEYS: readonly string[] = [
  'text.size.label',
  'text.size.normal',
  'text.size.large',
  'text.size.largest',
  'read.button',
  'read.stop',
  'read.reading',
  'read.noVoice',
  'read.noVoice.english',
  'read.unsupported',
  'read.gate.instruction',
  'help.noCall.title',
  'help.reportOnline',
  'help.family.text',
  'help.family.share',
  'help.family.copy',
  'help.family.copied',
  'help.family.copyFailed',
  'help.family.hint',
  'a11y.screenChanged',
  'preview.error.title',
  'preview.error.next',
];

function catalog(name: 'en.json' | 'te.json'): Record<string, string> {
  return JSON.parse(readFileSync(join(LOCALES, name), 'utf8')) as Record<string, string>;
}

const EN = catalog('en.json');
const TE = catalog('te.json');

test('inclusive-ui R7.5: every key of design 9 is in en.json and te.json, with text', () => {
  for (const key of NEW_KEYS) {
    expect(Object.hasOwn(EN, key), `en ${key}`).toBe(true);
    expect(Object.hasOwn(TE, key), `te ${key}`).toBe(true);
    expect((EN[key] ?? '').trim().length, `en ${key}`).toBeGreaterThan(0);
    expect((TE[key] ?? '').trim().length, `te ${key}`).toBeGreaterThan(0);
  }
});

test('inclusive-ui R7.5: en and te use the same placeholders for every new key', () => {
  const names = (text: string): string[] =>
    [...text.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1] ?? '').sort();
  for (const key of NEW_KEYS) expect(names(TE[key] ?? ''), key).toEqual(names(EN[key] ?? ''));
});

test('inclusive-ui R1.10: the English text of design 9 is the approved copy', () => {
  expect(EN['read.noVoice']).toBe('This phone has no voice for this language.');
  expect(EN['read.noVoice.english']).toBe('Read in English');
  expect(EN['read.unsupported']).toBe('This phone cannot read aloud. The words are on the screen.');
  expect(EN['help.noCall.title']).toBe('Cannot call? Report online');
  expect(EN['help.family.copyFailed']).toBe(
    'Could not copy. Select the message and copy it yourself.',
  );
  expect(EN['a11y.screenChanged']).toBe('Now showing: {title}');
});

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.?!])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function words(sentence: string): number {
  return sentence.split(/\s+/).filter((w) => /[\p{L}\p{N}{]/u.test(w)).length;
}

test('inclusive-ui R1.10: every new English sentence has at most 12 words', () => {
  const long: string[] = [];
  for (const key of NEW_KEYS) {
    for (const s of sentences(EN[key] ?? '')) if (words(s) > 12) long.push(`${key}: ${s}`);
  }
  expect(long).toEqual([]);
});

test('inclusive-ui R1.10: the sentence counter itself counts 12 and 13 correctly', () => {
  const twelve = 'one two three four five six seven eight nine ten eleven twelve.';
  expect(sentences(`${twelve} Next one.`)).toHaveLength(2);
  expect(words(twelve)).toBe(12);
  expect(words('a b c d e f g h i j k l m.')).toBe(13);
  expect(words('Please call {helpline} for me.')).toBe(5);
});

const BANNED: readonly string[] = [
  'ghost',
  'skull',
  'blood',
  'candle',
  'demon',
  'spirit',
  'seance',
  'haunted',
  'curse',
  'witch',
  'grave',
  'tomb',
  'dead',
  'death',
  'countdown',
  'urgent',
];

test('inclusive-ui R5.5: no new en or te string contains a banned spooky word', () => {
  for (const key of NEW_KEYS) {
    for (const [lang, text] of [
      ['en', EN[key] ?? ''],
      ['te', TE[key] ?? ''],
    ] as const) {
      for (const word of BANNED) {
        expect(text.toLowerCase().includes(word), `${lang} ${key} ${word}`).toBe(false);
      }
    }
  }
});

test('inclusive-ui R5.5: no ui-kit icon file name contains a banned spooky word', () => {
  const icons = walk(join(UI_KIT, 'icons'), ['.tsx']);
  // ui-final-polish R1.1 (task 3.1) added home-icon.tsx for the top bar Home button: 10 icons became 11.
  expect(icons.length).toBe(11);
  for (const file of icons) {
    const name = file.replaceAll('\\', '/').split('/').at(-1) ?? '';
    for (const word of BANNED)
      expect(name.toLowerCase().includes(word), `${name} ${word}`).toBe(false);
  }
});

test('inclusive-ui R4.1: the HelplineBar source renders the report-online link', () => {
  const text = code(join(SRC, 'ritual', 'helpline-bar.tsx'));
  expect(text).toMatch(/\breportOnline\b/);
  expect(text).toMatch(/t\(\s*'help\.reportOnline'/);
  expect(text).toMatch(/<a\b[^<]*href=/);
});

test('inclusive-ui R5.1: app.css imports the tokens and holds no raw hex colour', () => {
  const css = readFileSync(join(SRC, 'app.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  expect(css).toMatch(/tokens\.css/);
  expect(css.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([]);
});

test('inclusive-ui R1.4 R7.3: text size is set with setAttribute on html, nowhere with a style write', () => {
  const writers = namers(/data-text-size/).filter((f) => !f.endsWith('.css'));
  expect(writers.length).toBeGreaterThanOrEqual(1);
  for (const file of writers) {
    const text = code(join(SRC, file));
    expect(text, file).toMatch(/setAttribute\(\s*'data-text-size'/);
    expect(/\.style\s*\.|\.style\s*=/.test(text), file).toBe(false);
  }
});
