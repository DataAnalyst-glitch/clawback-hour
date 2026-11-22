import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

// ui-final-polish R4.3: the violet accent lives only in the logo files and the share image art.

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCAN_DIRS = ['apps', 'packages', 'scripts', 'e2e', 'docs'];
const SKIP_DIRS = new Set(['node_modules', 'dist']);
const TEXT_EXT = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.cjs',
  '.jsx',
  '.json',
  '.css',
  '.html',
  '.svg',
  '.md',
  '.txt',
  '.yml',
  '.yaml',
  '.webmanifest',
  '.map',
]);
const NEEDLE = /5b3fd1/i;

const ALLOWED_FILES = new Set([
  'apps/web/public/icons/logo.svg',
  'apps/web/public/icons/favicon.svg',
  'scripts/brand-art.mjs',
  'scripts/brand-art.test.ts',
]);
const TEST_FILE = /\.(test|spec)\.(ts|tsx|mjs|js)$/;

function extOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i < 0 ? '' : name.slice(i).toLowerCase();
}

function walk(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (TEXT_EXT.has(extOf(name))) out.push(full);
  }
}

function isAllowed(rel: string): boolean {
  if (ALLOWED_FILES.has(rel)) return true;
  if (rel.startsWith('.kiro/specs/ui-final-polish/')) return true;
  return TEST_FILE.test(rel);
}

describe('ui-final-polish R4.3: violet accent guard', () => {
  test('ui-final-polish R4.3: 5b3fd1 appears only in the allowed files', () => {
    const files: string[] = [];
    for (const d of SCAN_DIRS) {
      try {
        walk(join(root, d), files);
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      }
    }
    expect(files.length).toBeGreaterThan(0);

    const offenders: string[] = [];
    for (const f of files) {
      const rel = relative(root, f).split(sep).join('/');
      if (isAllowed(rel)) continue;
      if (NEEDLE.test(readFileSync(f, 'utf8'))) offenders.push(rel);
    }
    expect(offenders).toEqual([]);
  });

  test('ui-final-polish R4.3: the needle matches any letter case', () => {
    expect(NEEDLE.test('#5B3FD1')).toBe(true);
    expect(NEEDLE.test('#5b3fd1')).toBe(true);
    expect(NEEDLE.test('#5b3fd2')).toBe(false);
  });
});
