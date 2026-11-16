// judge-board R6.1, R6.2, R6.4: the fixed checks of `npm run judge-demo` and the file matching.
// A rename of a test file must never let a check run nothing: every real check must resolve a file.
import fc from 'fast-check';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { CHECKS, listTestFiles, resolveFiles } from './judge-checks.mjs';

interface Check {
  name: string;
  patterns: readonly string[];
}

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const EXPECTED_NAMES: readonly string[] = [
  'Masking (hide OTPs and card numbers)',
  'Seal and chain (a changed case fails)',
  'Pack validation (sources and shape)',
  'Judge Lab presets (hostile pastes)',
  'Tamper demo (copy fails, original passes)',
];

const ALLOWED_DIRS: readonly string[] = [
  'packages/core/src/',
  'packages/packs/src/',
  'apps/web/src/judge/',
  'apps/web/src/case/',
];

/** Reference matcher: `*` is any run of characters except `/`; everything else is literal. */
function matches(pattern: string, file: string): boolean {
  const source = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('[^/]*');
  return new RegExp(`^${source}$`).test(file);
}

function reference(check: Check, files: readonly string[]): string[] {
  const out: string[] = [];
  for (const f of files) {
    if (check.patterns.some((p) => matches(p, f)) && !out.includes(f)) out.push(f);
  }
  return out;
}

const fake: Check = {
  name: 'Fake',
  patterns: ['packages/core/src/mask-sensitive*.test.ts', 'apps/web/src/case/tamper-copy*.test.ts'],
};

describe('resolveFiles with fake file lists', () => {
  test('judge-board R6.4: an empty file list gives an empty result', () => {
    expect(resolveFiles(fake, [])).toEqual([]);
  });

  test('judge-board R6.2: a wildcard in the last segment matches the name prefix', () => {
    const files = [
      'packages/core/src/mask-sensitive.prop.test.ts',
      'packages/core/src/mask-sensitive.test.ts',
      'packages/core/src/other.test.ts',
    ];
    expect(resolveFiles(fake, files)).toEqual([
      'packages/core/src/mask-sensitive.prop.test.ts',
      'packages/core/src/mask-sensitive.test.ts',
    ]);
  });

  test('judge-board R6.2: the star does not cross a slash', () => {
    const files = [
      'packages/core/src/deep/mask-sensitive.test.ts',
      'packages/core/src/mask-sensitive/inner.test.ts',
      'packages/core/mask-sensitive.test.ts',
    ];
    expect(resolveFiles(fake, files)).toEqual([]);
  });

  test('judge-board R6.2: no match in another directory', () => {
    expect(resolveFiles(fake, ['packages/packs/src/mask-sensitive.test.ts'])).toEqual([]);
  });

  test('judge-board R6.2: the dot in a pattern is literal', () => {
    expect(resolveFiles(fake, ['packages/core/src/mask-sensitiveXtestXts'])).toEqual([]);
  });

  test('judge-board R6.2: files that match two patterns are listed once, in input order', () => {
    const both: Check = {
      name: 'Both',
      patterns: ['a/*.test.ts', 'a/b*.test.ts'],
    };
    const files = ['a/z.test.ts', 'a/bb.test.ts', 'a/c.test.ts'];
    expect(resolveFiles(both, files)).toEqual(['a/z.test.ts', 'a/bb.test.ts', 'a/c.test.ts']);
  });

  test('judge-board R6.2: a repeated file in the input is listed once', () => {
    const f = 'apps/web/src/case/tamper-copy.test.ts';
    expect(resolveFiles(fake, [f, f])).toEqual([f]);
  });

  test('judge-board R6.2: a pattern without a star is an exact match', () => {
    const exact: Check = { name: 'Exact', patterns: ['a/one.test.ts'] };
    expect(resolveFiles(exact, ['a/one.test.ts', 'a/one.test.tsx'])).toEqual(['a/one.test.ts']);
  });

  test('judge-board R6.2: a check with no patterns resolves nothing', () => {
    expect(resolveFiles({ name: 'None', patterns: [] }, ['a/one.test.ts'])).toEqual([]);
  });

  test('judge-board R6.2: the input list is not changed', () => {
    const files = ['packages/core/src/mask-sensitive.test.ts', 'x'];
    const before = structuredClone(files);
    resolveFiles(fake, files);
    expect(files).toEqual(before);
  });
});

describe('resolveFiles property', () => {
  const segment = fc.constantFrom(
    'a',
    'b',
    'mask-',
    'x.test.ts',
    '.ts',
    '*',
    '__proto__',
    '\u{1f383}',
  );
  const pathArb = fc
    .array(fc.constantFrom('a', 'b', 'c', '__proto__', 'constructor', '\u{1f383}'), {
      minLength: 1,
      maxLength: 3,
    })
    .chain((dirs) =>
      fc
        .array(segment, { minLength: 1, maxLength: 3 })
        .map((parts) => [...dirs, parts.join('').replaceAll('*', '')].join('/')),
    );
  const patternArb = fc
    .tuple(pathArb, fc.constantFrom('', '*', 'x*', '*.ts', 'mask-*.test.ts'))
    .map(([p, tail]) => (tail === '' ? p : `${p.slice(0, p.lastIndexOf('/') + 1)}${tail}`));

  test('judge-board R6.2: resolveFiles equals the reference matcher, order kept, no duplicates', () => {
    fc.assert(
      fc.property(
        fc.array(patternArb, { maxLength: 3 }),
        fc.array(pathArb, { maxLength: 12 }),
        (patterns, files) => {
          const check: Check = { name: 'P', patterns };
          const withPatternsAsFiles = [...files, ...patterns.map((p) => p.replaceAll('*', 'q'))];
          expect(resolveFiles(check, withPatternsAsFiles)).toEqual(
            reference(check, withPatternsAsFiles),
          );
        },
      ),
      fcConfig(),
    );
  });
});

describe('the real checks', () => {
  const checks: readonly Check[] = CHECKS;
  const files = listTestFiles(ROOT);

  test('judge-board R6.2: there are exactly the five checks, in order', () => {
    expect(checks.map((c) => c.name)).toEqual(EXPECTED_NAMES);
  });

  test('judge-board R6.2: names are unique and not empty', () => {
    const names = checks.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
    for (const n of names) expect(n.trim()).not.toBe('');
  });

  test('judge-board R6.2: every check has patterns that point only into the allowed directories', () => {
    for (const c of checks) {
      expect(c.patterns.length, c.name).toBeGreaterThan(0);
      for (const p of c.patterns) {
        const dir = ALLOWED_DIRS.find((d) => p.startsWith(d));
        expect(dir, `${c.name}: ${p}`).toBeDefined();
        const rest = p.slice((dir ?? '').length);
        expect(rest, p).not.toContain('/');
        expect(rest, p).not.toBe('');
        expect(p).not.toContain('..');
        expect(p).not.toContain('\\');
        expect(p.endsWith('.test.ts') || p.endsWith('.test.tsx'), p).toBe(true);
      }
    }
  });

  test('judge-board R6.4: every real check resolves at least one real test file', () => {
    const empty = checks.filter((c) => resolveFiles(c, files).length === 0).map((c) => c.name);
    expect(empty, 'checks that would run no test file').toEqual([]);
  });

  test('judge-board R6.2: the masking, seal, pack and tamper checks resolve known files', () => {
    const by = (name: string): string[] => {
      const c = checks.find((x) => x.name === name);
      return c === undefined ? [] : resolveFiles(c, files);
    };
    expect(by(EXPECTED_NAMES[0] ?? '')).toContain('packages/core/src/mask-sensitive.prop.test.ts');
    expect(by(EXPECTED_NAMES[1] ?? '')).toContain('packages/core/src/verify-chain.prop.test.ts');
    expect(by(EXPECTED_NAMES[2] ?? '')).toContain('packages/packs/src/validate-pack.prop.test.ts');
    expect(by(EXPECTED_NAMES[4] ?? '')).toContain('apps/web/src/case/tamper-copy.test.ts');
  });

  test('judge-board R6.2: every resolved file is a real listed test file, each listed once', () => {
    for (const c of checks) {
      const out = resolveFiles(c, files);
      expect(new Set(out).size).toBe(out.length);
      for (const f of out) expect(files).toContain(f);
    }
  });
});

describe('listTestFiles', () => {
  const files = listTestFiles(ROOT);

  test('judge-board R6.2: paths are repo-relative, posix, test files only, and sorted', () => {
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) {
      expect(f).not.toContain('\\');
      expect(f.startsWith('/')).toBe(false);
      expect(/^[A-Za-z]:/.test(f)).toBe(false);
      expect(/\.test\.tsx?$/.test(f), f).toBe(true);
    }
    expect(files).toEqual([...files].sort());
  });

  test('judge-board R6.2: the listing is not recursive and stays inside the pattern directories', () => {
    const dirs = new Set(
      CHECKS.flatMap((c) => c.patterns.map((p) => p.slice(0, p.lastIndexOf('/') + 1))),
    );
    for (const f of files) {
      expect(dirs.has(f.slice(0, f.lastIndexOf('/') + 1)), f).toBe(true);
    }
  });

  test('judge-board R6.2: a known core test file is listed', () => {
    expect(files).toContain('packages/core/src/mask-sensitive.prop.test.ts');
  });
});
