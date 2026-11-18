// evidence-extractor R9.4, R9.5, R5.1 (task 3.2): a static scan that keeps the model in one place, with no
// network, no storage, no log and no AI package in this build. Same approach as hero-hygiene.test.ts.
// This is a first guard and not proof. Assumptions, reported to the owner:
//  - full-line comments and block comments are removed before a scan, so a comment may name a thing it forbids;
//  - test files (*.test.ts, *.test.tsx, *.spec.ts, *.spec.tsx) are not scanned as sources;
//  - the repo's package.json files are the root, apps/*, packages/* and mcp/* (the workspaces).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const AI_DIR = fileURLToPath(new URL('.', import.meta.url));
const SRC = join(AI_DIR, '..');
const ROOT = join(AI_DIR, '..', '..', '..', '..');
const CORE_SRC = join(ROOT, 'packages', 'core', 'src');
const EVALS_TABLE = join(AI_DIR, 'evals', 'evals.test.ts');

const FICTIONAL_LONG_RUNS: readonly string[] = [
  '410012345678',
  '604455667788',
  '410099887766',
  '000011112222',
];

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

const isTestFile = (file: string): boolean => /\.(test|spec)\.tsx?$/.test(file);
const slash = (file: string): string => file.replaceAll('\\', '/');

function code(file: string): string {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function specifiers(text: string): string[] {
  return [
    ...text.matchAll(
      /\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(?\s*['"]([^'"]+)['"]|\brequire\(\s*['"]([^'"]+)['"]/g,
    ),
  ].map((match) => match[1] ?? match[2] ?? match[3] ?? '');
}

const isAiPackage = (specifier: string): boolean => /^(firebase|@firebase|@google)/.test(specifier);

const aiSources = (): string[] => walk(AI_DIR).filter((file) => !isTestFile(file));
const otherSources = (): string[] =>
  walk(SRC).filter((file) => !isTestFile(file) && !slash(file).includes('/src/ai/'));

// ---- (a) the ai folder: no network, storage, log or eval (R9.4, R9.5) ----

test('evidence-extractor R9.4: the scan sees the model modules in apps/web/src/ai', () => {
  const names = aiSources().map(slash);
  for (const part of [
    'ai/normalise.ts',
    'ai/cite.ts',
    'ai/schema.ts',
    'ai/build-request.ts',
    'ai/model-port.ts',
    'ai/validate-answer.ts',
    'ai/pipeline.ts',
    'ai/pipeline-port.ts',
    'ai/model-ports.ts',
    'ai/firebase-port.ts',
    'ai/evals/run-evals.ts',
  ]) {
    expect(
      names.some((n) => n.endsWith(part)),
      part,
    ).toBe(true);
  }
});

const FORBIDDEN_IN_AI: readonly [string, RegExp][] = [
  ['fetch(', /\bfetch\s*\(/],
  ['XMLHttpRequest', /XMLHttpRequest/],
  ['WebSocket', /WebSocket/],
  ['sendBeacon', /sendBeacon/],
  ['eval(', /\beval\s*\(/],
  ['new Function', /new\s+Function/],
  ['console.', /\bconsole\./],
  ['localStorage', /localStorage/],
  ['sessionStorage', /sessionStorage/],
  ['http://', /http:\/\//],
  ['https://', /https:\/\//],
  ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
];

test('evidence-extractor R9.4: no source in apps/web/src/ai calls the network, storage, a log or eval', () => {
  for (const [name, pattern] of FORBIDDEN_IN_AI) {
    const offenders = aiSources().filter((file) => pattern.test(code(file)));
    expect(offenders.map(slash), name).toEqual([]);
  }
});

test('evidence-extractor R9.5: no source in apps/web/src/ai imports an AI or Firebase package', () => {
  for (const file of aiSources()) {
    for (const specifier of specifiers(code(file))) {
      expect(isAiPackage(specifier), `${slash(file)} ${specifier}`).toBe(false);
    }
  }
});

// ---- (b) the rest of the app: one door (R9.4) ----

test('evidence-extractor R9.4: no file outside apps/web/src/ai and ritual/ai-ports.ts creates or calls a model port', () => {
  const offenders: string[] = [];
  for (const file of otherSources()) {
    if (slash(file).endsWith('apps/web/src/ritual/ai-ports.ts')) continue;
    const text = code(file);
    if (/ModelPort|createFakeModel|createFirebaseModel/.test(text)) offenders.push(slash(file));
    if (specifiers(text).some((s) => /(^|\/)ai(\/|$)/.test(s))) offenders.push(slash(file));
  }
  expect(offenders).toEqual([]);
});

test('evidence-extractor R9.4: no file outside apps/web/src/ai imports an AI or Firebase package', () => {
  for (const file of otherSources()) {
    for (const specifier of specifiers(code(file))) {
      expect(isAiPackage(specifier), `${slash(file)} ${specifier}`).toBe(false);
    }
  }
});

test('evidence-extractor R9.4: ritual/ai-ports.ts reaches the model only through apps/web/src/ai', () => {
  const file = join(SRC, 'ritual', 'ai-ports.ts');
  expect(existsSync(file)).toBe(true);
  for (const specifier of specifiers(code(file))) {
    expect(isAiPackage(specifier), specifier).toBe(false);
  }
});

// ---- (c) no AI package in any package.json (R9.4) ----

function packageFiles(): string[] {
  const files = [join(ROOT, 'package.json')];
  for (const group of ['apps', 'packages', 'mcp']) {
    const dir = join(ROOT, group);
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, entry.name, 'package.json');
      if (entry.isDirectory() && existsSync(file)) files.push(file);
    }
  }
  return files;
}

test('evidence-extractor R9.4: no package.json lists a Firebase or generative AI package', () => {
  const files = packageFiles();
  expect(files.length).toBeGreaterThanOrEqual(5);
  const sections = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
  for (const file of files) {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
    for (const section of sections) {
      const names = Object.keys(parsed[section] ?? {});
      for (const name of names) {
        expect(/firebase|genai|generative-ai/i.test(name), `${slash(file)} ${name}`).toBe(false);
      }
    }
  }
});

// ---- (d) .env.example (R9.4) ----

test('evidence-extractor R9.4: .env.example has no Firebase client name yet and no key value', () => {
  const text = readFileSync(join(ROOT, '.env.example'), 'utf8');
  expect(text.includes('VITE_FIREBASE')).toBe(false);
  expect(/AIza[0-9A-Za-z_-]{10,}/.test(text)).toBe(false);
  for (const line of text.split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)\s*=(.*)$/.exec(line);
    if (match === null) continue;
    const name = match[1] ?? '';
    const value = (match[2] ?? '').trim();
    if (/KEY|TOKEN|SECRET/.test(name)) expect(value, name).toBe('');
  }
});

// ---- (e) core stays below the apps (R5.1, R9.4) ----

test('evidence-extractor R5.1: packages/core imports nothing from apps', () => {
  const files = walk(CORE_SRC).filter((file) => !isTestFile(file));
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    for (const specifier of specifiers(code(file))) {
      expect(
        /(^|\/)apps\/|^@clawback\/web|netlify\/functions/.test(specifier),
        `${slash(file)} ${specifier}`,
      ).toBe(false);
      expect(isAiPackage(specifier), `${slash(file)} ${specifier}`).toBe(false);
    }
  }
});

// ---- (f) the eval table file (R9.4, R10.2) ----

test('evidence-extractor R10.2: the eval table file reads no environment and holds no real-looking identifier', () => {
  expect(existsSync(EVALS_TABLE)).toBe(true);
  const text = readFileSync(EVALS_TABLE, 'utf8');
  expect(text.includes('process.env')).toBe(false);
  expect(text.includes('import.meta.env')).toBe(false);
  for (const run of text.match(/[0-9]{10,}/g) ?? []) {
    expect(FICTIONAL_LONG_RUNS, run).toContain(run);
  }
  expect(/AIza[0-9A-Za-z_-]{10,}/.test(text)).toBe(false);
});

test('evidence-extractor R10.2: no source in apps/web/src/ai holds a long digit run outside the fictional list', () => {
  for (const file of aiSources()) {
    for (const run of code(file).match(/[0-9]{10,}/g) ?? []) {
      expect(FICTIONAL_LONG_RUNS, `${slash(file)} ${run}`).toContain(run);
    }
  }
});
