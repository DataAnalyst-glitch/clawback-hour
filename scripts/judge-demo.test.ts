// judge-board R6.1, R6.4, R6.6: the runner reads as offline, shell-free and secret-free.
// The runner starts child processes, so these tests read its source text and package.json.
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

const source = readFileSync(new URL('./judge-demo.mjs', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

function specifiers(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) out.push(m[1] ?? '');
  for (const m of text.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)) out.push(m[1] ?? '');
  for (const m of text.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) out.push(m[1] ?? '');
  for (const m of text.matchAll(/\brequire\(\s*['"]([^'"]+)['"]\s*\)/g)) out.push(m[1] ?? '');
  return out;
}

describe('judge-demo.mjs source', () => {
  test('judge-board R6.5: it prints the scorecard from formatScorecard in ./judge-scorecard.mjs', () => {
    expect(source).toMatch(
      /import\s*\{[^}]*\bformatScorecard\b[^}]*\}\s*from\s*['"]\.\/judge-scorecard\.mjs['"]/,
    );
  });

  test('judge-board R6.2: it takes the checks and the file lookup from ./judge-checks.mjs', () => {
    const m = /import\s*\{([^}]*)\}\s*from\s*['"]\.\/judge-checks\.mjs['"]/.exec(source);
    expect(m).not.toBeNull();
    const names = (m?.[1] ?? '').split(',').map((s) => s.trim());
    for (const n of ['CHECKS', 'resolveFiles', 'listTestFiles']) expect(names).toContain(n);
  });

  test('judge-board R6.1: it runs Vitest through spawnSync with the current Node, no shell', () => {
    expect(source).toContain('spawnSync');
    expect(source).toContain('process.execPath');
    expect(source).not.toMatch(/shell\s*:\s*true/);
    expect(source).not.toContain('exec(');
    expect(source).not.toContain('execSync');
  });

  test('judge-board R6.1: it makes no network call and holds no web address', () => {
    expect(source).not.toContain('fetch(');
    expect(source).not.toContain('http://');
    expect(source).not.toContain('https://');
  });

  test('judge-board R6.1: it imports only node: built-ins and the two local files', () => {
    const found = specifiers(source);
    expect(found.length).toBeGreaterThan(0);
    const allowed = new Set(['./judge-scorecard.mjs', './judge-checks.mjs']);
    for (const s of found) {
      expect(s.startsWith('node:') || allowed.has(s), s).toBe(true);
    }
    expect(found).toContain('./judge-scorecard.mjs');
    expect(found).toContain('./judge-checks.mjs');
  });

  test('judge-board R6.4: the exit code comes from allPassed', () => {
    expect(source).toMatch(/process\.exit(Code\s*=|\()[^;]*allPassed/);
  });

  test('judge-board R6.4: a check with no files is marked failed, not skipped', () => {
    expect(source).toContain('no test files');
  });

  test('judge-board R6.6: it never loads the Judge Lab presets, so no pasted text can be printed', () => {
    expect(source).not.toMatch(/lab-presets/);
    for (const s of specifiers(source)) expect(s).not.toMatch(/judge\//);
  });
});

describe('package.json', () => {
  test('judge-board R6.1: the judge-demo script runs the runner with node', () => {
    expect(pkg.scripts?.['judge-demo']).toBe('node scripts/judge-demo.mjs');
  });

  test('judge-board R6.1: no test-runner wrapper dependency was added', () => {
    const keys = [
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
    ];
    for (const banned of ['execa', 'zx', 'shelljs', 'cross-spawn', 'npm-run-all', 'concurrently']) {
      expect(keys).not.toContain(banned);
    }
  });
});
