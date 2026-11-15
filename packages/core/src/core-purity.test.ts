// P22: core imports nothing but its own files and two @noble/hashes entry points, and its
// package.json lists exactly one runtime dependency at an exact version (foundation R3.3, R7.3, R7.4).
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const ALLOWED_PACKAGE_IMPORTS: readonly string[] = [
  '@noble/hashes/sha2.js',
  '@noble/hashes/utils.js',
];

const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"`])([^'"`]+)\1/g;

/** Every module specifier named by an import, export-from, dynamic import or require. */
function specifiersOf(text: string): string[] {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const found: string[] = [];
  for (const m of code.matchAll(SPECIFIER)) {
    const spec = m[2];
    if (spec !== undefined) found.push(spec);
  }
  return found;
}

function isAllowed(specifier: string): boolean {
  return specifier.startsWith('./') || ALLOWED_PACKAGE_IMPORTS.includes(specifier);
}

/** The specifiers in a source text that core may not import. */
function forbiddenImports(text: string): string[] {
  return specifiersOf(text).filter((s) => !isAllowed(s));
}

const srcDir = fileURLToPath(new URL('.', import.meta.url));

function sourceFiles(): string[] {
  return readdirSync(srcDir).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

describe('core purity (P22)', () => {
  test('foundation R7.4: every core source import is relative or an allowed @noble/hashes entry', () => {
    const files = sourceFiles();
    expect(files.length).toBeGreaterThan(0);
    const problems: string[] = [];
    for (const file of files) {
      const text = readFileSync(new URL(file, import.meta.url), 'utf8');
      for (const spec of forbiddenImports(text)) problems.push(`${file}: ${spec}`);
    }
    expect(problems).toEqual([]);
  });

  test('foundation R7.3: package.json has exactly one runtime dependency, pinned exactly', () => {
    const parsed: unknown = JSON.parse(
      readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    );
    expect(isRecord(parsed)).toBe(true);
    if (!isRecord(parsed)) return;
    const deps = parsed['dependencies'];
    expect(isRecord(deps)).toBe(true);
    if (!isRecord(deps)) return;
    expect(Object.keys(deps)).toEqual(['@noble/hashes']);
    const version = deps['@noble/hashes'];
    expect(typeof version === 'string' ? version : '').toMatch(/^\d+\.\d+\.\d+$/);
  });

  test('foundation R3.3: the scanner flags node built-ins, other packages and paths outside core', () => {
    const fixture = [
      "import { readFileSync } from 'node:fs';",
      "import lodash from 'lodash';",
      "import { x } from '../../apps/web/x';",
      "export { y } from 'node:crypto';",
      "const z = await import('left-pad');",
    ].join('\n');
    expect(forbiddenImports(fixture)).toEqual([
      'node:fs',
      'lodash',
      '../../apps/web/x',
      'node:crypto',
      'left-pad',
    ]);
  });

  test('foundation R3.3: the scanner accepts relative imports and the two allowed entries', () => {
    const fixture = [
      "import { sha256 } from '@noble/hashes/sha2.js';",
      "import { bytesToHex } from '@noble/hashes/utils.js';",
      "import type { CaseLog } from './case-event';",
      "export { ok } from './result';",
      "// import evil from 'node:fs';",
      "/* export * from 'lodash'; */",
    ].join('\n');
    expect(forbiddenImports(fixture)).toEqual([]);
  });

  test('foundation R7.4: bare @noble/hashes subpaths other than the two entries are flagged', () => {
    expect(forbiddenImports("import { sha1 } from '@noble/hashes/legacy.js';")).toEqual([
      '@noble/hashes/legacy.js',
    ]);
    expect(forbiddenImports("import x from '@noble/hashes';")).toEqual(['@noble/hashes']);
  });
});
