// evidence-extractor R9.5, R9.4 (T-074, D120 budgets): the Firebase SDK must not be in the entry chunk. This
// walks the static value imports from apps/web/src/main.tsx (not `import type`, not import()) through relative
// files and the workspace packages, and checks that no firebase package and no firebase-runtime.ts is reachable.
// Assumptions, reported to the owner:
//  - comments are stripped before scanning (a small scanner that skips quoted strings), so comment text never counts;
//  - an inline `import { type X } from` is treated as a value import (the conservative choice);
//  - style and asset files (.css, .json, .svg, .png) are not followed;
//  - a workspace subpath that cannot be resolved is recorded and still checked by name.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = resolve(SRC, '..', '..', '..');
const ENTRY = join(SRC, 'main.tsx');

const slash = (file: string): string => file.replaceAll('\\', '/');

/** Removes // and block comments. Quoted strings are copied as they are, so 'https://x' survives. */
function stripComments(text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const c = text.charAt(i);
    const next = text.charAt(i + 1);
    if (c === '/' && next === '/') {
      while (i < text.length && text.charAt(i) !== '\n') i += 1;
      continue;
    }
    if (c === '/' && next === '*') {
      const end = text.indexOf('*/', i + 2);
      i = end === -1 ? text.length : end + 2;
      out += ' ';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < text.length && text.charAt(j) !== c) {
        if (text.charAt(j) === '\\') j += 1;
        else if (c !== '`' && text.charAt(j) === '\n') break;
        j += 1;
      }
      out += text.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    out += c;
    i += 1;
  }
  return out;
}

/** Module specifiers of static value imports and re-exports. `import type` and `export type` are skipped. */
function staticValueSpecifiers(text: string): string[] {
  const code = stripComments(text);
  const found: string[] = [];
  for (const m of code.matchAll(
    /\b(?:import|export)\s+(?!type\b)[^'";]*?\bfrom\s*['"]([^'"]+)['"]/g,
  )) {
    found.push(m[1] ?? '');
  }
  for (const m of code.matchAll(/\bimport\s*['"]([^'"]+)['"]/g)) found.push(m[1] ?? '');
  return found;
}

const CODE_EXTENSIONS = ['.ts', '.tsx'];

function fileFor(base: string): string | null {
  const candidates = [base, ...CODE_EXTENSIONS.map((e) => base + e)];
  for (const e of CODE_EXTENSIONS) candidates.push(join(base, `index${e}`));
  for (const candidate of candidates) {
    if (CODE_EXTENSIONS.some((e) => candidate.endsWith(e)) && existsSync(candidate)) {
      try {
        readFileSync(candidate, 'utf8');
        return candidate;
      } catch {
        // A directory named like a file: try the next candidate.
      }
    }
  }
  return null;
}

function exportTarget(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null) {
    for (const key of ['import', 'default', 'types']) {
      const inner = exportTarget(Reflect.get(value, key));
      if (inner !== null) return inner;
    }
  }
  return null;
}

function workspaceFile(specifier: string): { file: string | null; note: string } {
  const [, rest = ''] = /^@clawback\/(.+)$/.exec(specifier) ?? [];
  const [name = '', ...sub] = rest.split('/');
  const dir = join(ROOT, 'packages', name);
  const manifest = join(dir, 'package.json');
  if (!existsSync(manifest)) return { file: null, note: `${specifier}: no package` };
  const pkg: unknown = JSON.parse(readFileSync(manifest, 'utf8'));
  const exports: unknown =
    typeof pkg === 'object' && pkg !== null ? Reflect.get(pkg, 'exports') : null;
  const main: unknown = typeof pkg === 'object' && pkg !== null ? Reflect.get(pkg, 'main') : null;
  const key = sub.length === 0 ? '.' : `./${sub.join('/')}`;
  let target: string | null = null;
  if (typeof exports === 'object' && exports !== null)
    target = exportTarget(Reflect.get(exports, key));
  else if (key === '.' && typeof exports === 'string') target = exports;
  if (target === null && key === '.' && typeof main === 'string') target = main;
  if (target === null) return { file: null, note: `${specifier}: subpath not in exports` };
  const file = fileFor(join(dir, target));
  return file === null
    ? { file: null, note: `${specifier}: ${target} is not a code file` }
    : { file, note: '' };
}

interface Graph {
  readonly files: Set<string>;
  readonly specifiers: Set<string>;
  readonly unresolved: string[];
}

function walkGraph(entry: string): Graph {
  const files = new Set<string>();
  const specifiers = new Set<string>();
  const unresolved: string[] = [];
  const queue: string[] = [entry];
  while (queue.length > 0) {
    const file = queue.pop();
    if (file === undefined || files.has(file)) continue;
    files.add(file);
    for (const specifier of staticValueSpecifiers(readFileSync(file, 'utf8'))) {
      specifiers.add(specifier);
      if (specifier.startsWith('.')) {
        const target = fileFor(resolve(dirname(file), specifier.replace(/\.js$/, '')));
        if (target === null) {
          if (!/\.(css|json|svg|png|webp|woff2?)(\?.*)?$/.test(specifier)) {
            unresolved.push(`${slash(file)} -> ${specifier}`);
          }
        } else queue.push(target);
      } else if (specifier.startsWith('@clawback/')) {
        const { file: target, note } = workspaceFile(specifier);
        if (target === null) unresolved.push(note);
        else queue.push(target);
      }
    }
  }
  return { files, specifiers, unresolved };
}

describe('evidence-extractor R9.5: the scanner', () => {
  test('evidence-extractor R9.5: comments never count, quoted slashes survive, type imports are skipped', () => {
    const sample = [
      "// import { a } from 'firebase/app';",
      "/* import { b } from 'firebase/ai'; */",
      "import type { T } from 'firebase/remote-config';",
      "export type { U } from '@firebase/x';",
      "import { v } from './v'; const url = 'https://example.test/a';",
      "import { w } from './w';",
      "import './side-effect';",
      "export * from './star';",
      "const lazy = () => import('./lazy');",
    ].join('\n');
    expect(staticValueSpecifiers(sample).sort()).toEqual(
      ['./side-effect', './star', './v', './w'].sort(),
    );
  });

  test('evidence-extractor R9.5: a multi-line import clause is found', () => {
    const sample = "import {\n  a,\n  b,\n} from 'firebase/app';";
    expect(staticValueSpecifiers(sample)).toEqual(['firebase/app']);
  });
});

describe('evidence-extractor R9.5: the entry chunk has no Firebase SDK (D120)', () => {
  const graph = walkGraph(ENTRY);

  test('evidence-extractor R9.5: sanity: the walk reaches app.tsx and at least 10 files', () => {
    const names = [...graph.files].map(slash);
    expect(names.some((n) => n.endsWith('apps/web/src/app.tsx'))).toBe(true);
    expect(names.length).toBeGreaterThanOrEqual(10);
    expect(names.some((n) => n.endsWith('packages/core/src/index.ts'))).toBe(true);
  });

  test('evidence-extractor R9.5: no reachable static import is a firebase package', () => {
    const offenders = [...graph.specifiers].filter((s) => /^(@?firebase)(\/|$)/.test(s));
    expect(offenders).toEqual([]);
    for (const note of graph.unresolved) {
      // An import that could not be resolved to a file is still not allowed to name firebase.
      expect(/firebase/i.test(note), note).toBe(false);
    }
  });

  test('evidence-extractor R9.5: firebase-runtime.ts is not reachable through static imports', () => {
    const names = [...graph.files].map(slash);
    expect(names.filter((n) => n.endsWith('ai/firebase-runtime.ts'))).toEqual([]);
    expect([...graph.specifiers].filter((s) => /firebase-runtime/.test(s))).toEqual([]);
  });

  test('evidence-extractor R9.5: no unresolved import is a relative code file (no blind spot)', () => {
    // Workspace subpaths that are not code files (for example a .css export) are recorded, not failed.
    expect(graph.unresolved.filter((note) => note.includes(' -> '))).toEqual([]);
  });
});

// T-074 (19 Nov 2026, live test finding 2): the Trusted Types policy for reCAPTCHA is created by the lazy Firebase
// chunk only, so a page that never uses the helper never has it, and the entry chunk stays small.
describe('evidence-extractor R9.5: the reCAPTCHA Trusted Types policy is not in the entry chunk', () => {
  const graph = walkGraph(ENTRY);
  const policyFile = join(SRC, 'recaptcha-trusted-types.ts');

  test('evidence-extractor R9.5: the policy file exists, so the checks below name a real file', () => {
    expect(existsSync(policyFile)).toBe(true);
  });

  test('evidence-extractor R9.5: recaptcha-trusted-types is not reachable from main.tsx through static imports', () => {
    const names = [...graph.files].map(slash);
    expect(names.filter((n) => n.endsWith('recaptcha-trusted-types.ts'))).toEqual([]);
    expect([...graph.specifiers].filter((s) => /recaptcha-trusted-types/.test(s))).toEqual([]);
  });

  test('evidence-extractor R9.5: only firebase-runtime.ts imports it, so it travels with the lazy chunk', () => {
    const importers: string[] = [];
    for (const entry of readdirSync(SRC, { recursive: true, encoding: 'utf8' })) {
      const file = join(SRC, entry);
      if (!/\.(ts|tsx)$/.test(file) || /\.test\.(ts|tsx)$/.test(file)) continue;
      if (statSync(file).isDirectory()) continue;
      const specifiers = staticValueSpecifiers(readFileSync(file, 'utf8'));
      if (specifiers.some((s) => /recaptcha-trusted-types/.test(s))) importers.push(slash(file));
    }
    expect(importers).toHaveLength(1);
    expect(importers[0]?.endsWith('ai/firebase-runtime.ts')).toBe(true);
  });

  test('evidence-extractor R9.5: the Firebase files are still reached only through import()', () => {
    const names = [...graph.files].map(slash);
    expect(names.filter((n) => /ai\/firebase-(runtime|port)\.ts$/.test(n))).toEqual([]);
    expect([...graph.specifiers].filter((s) => /firebase/.test(s))).toEqual([]);
  });
});
