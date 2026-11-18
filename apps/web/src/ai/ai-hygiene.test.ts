// evidence-extractor R9.4, R9.5, R5.1 (task 3.2): a static scan that keeps the model in one place, with no
// network, no storage, no log and no AI package in this build. Same approach as hero-hygiene.test.ts.
// This is a first guard and not proof. Assumptions, reported to the owner:
//  - full-line comments and block comments are removed before a scan, so a comment may name a thing it forbids;
//  - test files (*.test.ts, *.test.tsx, *.spec.ts, *.spec.tsx) are not scanned as sources;
//  - the repo's package.json files are the root, apps/*, packages/* and mcp/* (the workspaces).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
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

// T-074 (19 Nov 2026, D100(b)): the real adapter needs two narrow exceptions, each limited to one file.
// - firebase-runtime.ts is the only file that imports the Firebase SDK, and only these four entry points. It is
//   loaded with import() (firebase-port.ts), so the SDK is a lazy chunk.
// - appcheck-debug.ts is the only file that touches localStorage, and only to read the App Check debug token
//   the owner sets by hand (docs/RUNBOOK.md). Nothing in apps/web/src/ai writes to storage.
const SDK_FILE = 'ai/firebase-runtime.ts';
const SDK_SPECIFIERS = [
  'firebase/ai',
  'firebase/app',
  'firebase/app-check',
  'firebase/remote-config',
];
const DEBUG_TOKEN_FILE = 'ai/appcheck-debug.ts';

test('evidence-extractor R9.4: no source in apps/web/src/ai calls the network, storage, a log or eval', () => {
  for (const [name, pattern] of FORBIDDEN_IN_AI) {
    const offenders = aiSources().filter((file) => {
      const text = code(file);
      if (name === 'localStorage' && slash(file).endsWith(DEBUG_TOKEN_FILE)) {
        // Only a read is allowed here: every use is localStorage.getItem.
        return text.replaceAll(/localStorage\.getItem\(/g, '').includes('localStorage');
      }
      return pattern.test(text);
    });
    expect(offenders.map(slash), name).toEqual([]);
  }
});

test('evidence-extractor R9.5: only firebase-runtime.ts imports the Firebase SDK, and only four entry points', () => {
  const sdkFiles: string[] = [];
  for (const file of aiSources()) {
    const found = specifiers(code(file)).filter(isAiPackage);
    if (found.length === 0) continue;
    sdkFiles.push(slash(file));
    expect(slash(file).endsWith(SDK_FILE), slash(file)).toBe(true);
    for (const specifier of found) expect(SDK_SPECIFIERS, specifier).toContain(specifier);
  }
  expect(sdkFiles.filter((f) => f.endsWith(SDK_FILE))).toHaveLength(1);
});

test('evidence-extractor R9.5: firebase-runtime.ts is reached only through import()', () => {
  for (const file of [...aiSources(), ...otherSources()]) {
    const text = code(file);
    const staticImports = [
      ...text.matchAll(/\b(?:import|export)\s+(?!type\s)[^'";]*?\s*from\s*['"]([^'"]+)['"]/g),
    ].map((m) => m[1] ?? '');
    expect(
      staticImports.filter((s) => /(^|\/)firebase-runtime$/.test(s)),
      slash(file),
    ).toEqual([]);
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

// T-074 (19 Nov 2026): exactly one AI package is allowed: `firebase` 13.4.0 (exact pin) in the web app's
// dependencies. Any other Firebase, genai or generative-ai package, or firebase anywhere else, fails.
test('evidence-extractor R9.4: the only AI package is firebase 13.4.0 in the web app dependencies', () => {
  const files = packageFiles();
  expect(files.length).toBeGreaterThanOrEqual(5);
  const sections = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
  const found: string[] = [];
  for (const file of files) {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
    const where = slash(relative(ROOT, file));
    for (const section of sections) {
      const table: unknown = parsed[section] ?? {};
      if (typeof table !== 'object' || table === null) continue;
      for (const name of Object.keys(table)) {
        if (/firebase|genai|generative-ai/i.test(name)) {
          found.push(`${where} ${section} ${name} ${String(Reflect.get(table, name))}`);
        }
      }
    }
  }
  expect(found).toEqual(['apps/web/package.json dependencies firebase 13.4.0']);
});

// ---- (d) .env.example (R9.4) ----

// T-074, T-172 (19 Nov 2026): the five public names and the debug token name are listed, all with empty values.
test('evidence-extractor R9.4: .env.example lists the Firebase client names and the debug token, all empty', () => {
  const text = readFileSync(join(ROOT, '.env.example'), 'utf8');
  for (const name of [
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_APP_ID',
    'VITE_FIREBASE_APPCHECK_SITE_KEY',
    'VITE_APPCHECK_DEBUG_TOKEN',
  ]) {
    expect(
      text.split(/\r?\n/).map((l) => l.trim()),
      name,
    ).toContain(`${name}=`);
  }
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
