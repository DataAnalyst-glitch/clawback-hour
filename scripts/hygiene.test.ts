import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { checkFileNames, checkPins, isKebabCase, isSourceFile, keepExisting } from './hygiene.mjs';

const exactVersion = fc
  .tuple(fc.nat(30), fc.nat(30), fc.nat(30))
  .map(([a, b, c]) => `${String(a)}.${String(b)}.${String(c)}`);

const rangeVersion = fc.oneof(
  exactVersion.map((v) => `^${v}`),
  exactVersion.map((v) => `~${v}`),
  exactVersion.map((v) => `>=${v}`),
  exactVersion.map((v) => `${v} - 99.0.0`),
  fc.constantFrom('*', 'latest', 'x', '1.x', '1', '1.2', ''),
);

describe('hygiene: exact pins', () => {
  test('foundation R1.5: exact versions and workspace or file links pass', () => {
    fc.assert(
      fc.property(
        fc.dictionary(fc.stringMatching(/^[a-z@][a-z0-9/-]{0,20}$/), exactVersion),
        (deps) => {
          expect(
            checkPins({ dependencies: deps, devDependencies: deps }, 'p/package.json'),
          ).toEqual([]);
        },
      ),
      fcConfig(),
    );
    expect(checkPins({ dependencies: { a: 'workspace:*', b: 'file:../b' } }, 'x')).toEqual([]);
    expect(checkPins({ dependencies: { a: '1.2.3-beta.1' } }, 'x')).toEqual([]);
  });

  test('foundation R1.5: any version range fails with GATE-PIN', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(
          'dependencies',
          'devDependencies',
          'peerDependencies',
          'optionalDependencies',
        ),
        rangeVersion,
        (field, version) => {
          const problems = checkPins({ [field]: { dep: version } }, 'w/package.json');
          expect(problems).toHaveLength(1);
          expect(problems[0]).toContain('GATE-PIN');
          expect(problems[0]).toContain('w/package.json');
        },
      ),
      fcConfig(),
    );
  });
});

describe('hygiene: kebab-case names', () => {
  test('foundation R3.5: kebab-case names with dotted suffixes pass', () => {
    for (const name of [
      'sha256-hex.ts',
      'sha256-hex.prop.test.ts',
      'check-commit-message.mjs',
      'index.ts',
      'case-machine.model.prop.test.ts',
    ]) {
      expect(isKebabCase(name), name).toBe(true);
    }
  });

  test('foundation R3.5: camelCase, PascalCase, snake_case and spaces fail', () => {
    for (const name of [
      'shaHex.ts',
      'App.tsx',
      'case_state.ts',
      'my file.ts',
      '-x.ts',
      'a--b.ts',
    ]) {
      expect(isKebabCase(name), name).toBe(false);
    }
  });

  test('foundation R3.5: only source files are checked, and offenders are reported', () => {
    expect(isSourceFile('packages/core/src/Bad.ts')).toBe(true);
    expect(isSourceFile('scripts/hooks/x.mjs')).toBe(true);
    expect(isSourceFile('README.md')).toBe(false);
    expect(isSourceFile('packages/core/package.json')).toBe(false);
    expect(isSourceFile('node_modules/x/Bad.ts')).toBe(false);
    expect(
      checkFileNames([
        'packages/core/src/good-name.ts',
        'packages/core/src/BadName.ts',
        'apps/web/src/App.tsx',
        'docs/DECISIONS.md',
      ]),
    ).toEqual([
      'GATE-NAME packages/core/src/BadName.ts: use kebab-case',
      'GATE-NAME apps/web/src/App.tsx: use kebab-case',
    ]);
  });
});

describe('hygiene: deleted files', () => {
  test('foundation R1.5: a tracked file that is gone from disk is not read', () => {
    const listed = [
      'package.json',
      'netlify/functions/package.json',
      'mcp/pack-validator/package.json',
    ];
    const onDisk = new Set(['package.json', 'mcp/pack-validator/package.json']);
    const kept = keepExisting(listed, (p) => onDisk.has(p));
    expect(kept).toEqual(['package.json', 'mcp/pack-validator/package.json']);
  });

  test('foundation R1.5: keepExisting keeps exactly the paths that exist, in order (property)', () => {
    fc.assert(
      fc.property(fc.array(fc.string()), fc.array(fc.string()), (paths, present) => {
        const set = new Set(present);
        expect(keepExisting(paths, (p) => set.has(p))).toEqual(paths.filter((p) => set.has(p)));
      }),
      fcConfig(),
    );
  });
});
