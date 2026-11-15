import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { checkTestTitles, TITLE_EXEMPT } from './hygiene.mjs';

const pathArb = fc.constantFrom(
  'packages/core/src/a.test.ts',
  'apps/web/src/b.test.tsx',
  'scripts/c.test.ts',
  'e2e/flow.spec.ts',
  'apps/web/e2e/shell.spec.tsx',
);
const quoteArb = fc.constantFrom("'", '"', '`');
const numArb = fc.integer({ min: 0, max: 99 });

const problem = (path: string): string =>
  `GATE-TITLE ${path}: add a test title that starts with "<spec-slug> R<x.y>:"`;

describe('hygiene: test titles carry a requirement ID', () => {
  test('foundation R15.2: a title that starts with an ID passes, one without it fails', () => {
    fc.assert(
      fc.property(pathArb, quoteArb, numArb, numArb, (path, q, a, b) => {
        const withId = `test(${q}foundation R${String(a)}.${String(b)}: does a thing${q}, () => {});`;
        const withoutId = `test(${q}does a thing R${String(a)}.${String(b)}${q}, () => {});`;
        expect(checkTestTitles([{ path, text: withId }])).toEqual([]);
        expect(checkTestTitles([{ path, text: withoutId }])).toEqual([problem(path)]);
      }),
      fcConfig(),
    );
  });

  test('foundation R15.2: a title with several IDs passes', () => {
    const text = "test('foundation R13.1 R12.4: x', () => {});";
    expect(checkTestTitles([{ path: 'a/b.test.ts', text }])).toEqual([]);
    const three = "it('foundation R1.1 R2.2 R3.3: x', () => {});";
    expect(checkTestTitles([{ path: 'a/b.test.tsx', text: three }])).toEqual([]);
  });

  test('foundation R15.2: one matching title is enough for the whole file', () => {
    const text = [
      "test('foundation R4.1: first', () => {});",
      "test('plain title with no id', () => {});",
    ].join('\n');
    expect(checkTestTitles([{ path: 'a/b.test.ts', text }])).toEqual([]);
  });

  test('foundation R15.2: an ID in a string that is not the first argument of a call does not count', () => {
    const bad = [
      "const label = 'foundation R1.1: not a title';",
      "const titles = ['foundation R1.1: not a title'];",
      "const pair = { title: 'foundation R1.1: not a title' };",
      'const t = `foundation R1.1: not a title`;',
    ];
    for (const text of bad) {
      expect(checkTestTitles([{ path: 'x/y.test.ts', text }])).toEqual([problem('x/y.test.ts')]);
    }
  });

  test('foundation R15.2: describe, test.each and a title on the next line all count', () => {
    const good = [
      "describe('foundation R1.1: group', () => {});",
      "test.each(rows)('foundation R1.1: row %s', () => {});",
      "test(\n  'foundation R1.1: wrapped title',\n  () => {},\n);",
      'it(`foundation R1.1: template title`, () => {});',
    ];
    for (const text of good) {
      expect(checkTestTitles([{ path: 'x/y.test.ts', text }])).toEqual([]);
    }
  });

  test('foundation R15.2: files that are not test files are ignored', () => {
    const files = [
      { path: 'packages/core/src/index.ts', text: 'export const x = 1;' },
      { path: 'scripts/hygiene.mjs', text: '// no tests here' },
      { path: 'e2e/helpers.ts', text: 'export {};' },
      { path: 'README.md', text: 'nothing' },
      { path: 'apps/web/src/app.tsx', text: 'export {};' },
    ];
    expect(checkTestTitles(files)).toEqual([]);
  });

  test('foundation R15.2: the exempt path passes without a title and the list gives a reason', () => {
    const exempt = 'scripts/transcripts.test.ts';
    expect(checkTestTitles([{ path: exempt, text: "test('no id here', () => {});" }])).toEqual([]);
    const listed = JSON.stringify(TITLE_EXEMPT);
    expect(listed).toContain(exempt);
    expect(listed.length).toBeGreaterThan(exempt.length + 20);
  });

  test('foundation R15.2: a D-number title is not enough for a non-exempt path', () => {
    const text = "test('D93b: transcripts are redacted', () => {});";
    expect(checkTestTitles([{ path: 'scripts/other.test.ts', text }])).toEqual([
      problem('scripts/other.test.ts'),
    ]);
  });

  test('foundation R15.2: an ID outside a title, a missing colon or a short ID fails', () => {
    const bad = [
      '// foundation R1.1: only in a comment',
      "test('foundation R1.1 no colon', () => {});",
      "test('foundation R1: short id', () => {});",
      "test('Foundation r1.1: wrong case', () => {});",
      "test(' foundation R1.1: leading space', () => {});",
    ];
    for (const text of bad) {
      expect(checkTestTitles([{ path: 'x/y.test.ts', text }])).toEqual([problem('x/y.test.ts')]);
    }
  });

  test('foundation R15.2: each failing file gets one problem, in input order', () => {
    const files = [
      { path: 'a/one.test.ts', text: "test('nope', () => {});" },
      { path: 'a/two.test.ts', text: "test('foundation R2.2: ok', () => {});" },
      { path: 'e2e/three.spec.ts', text: "test('also nope', async () => {});" },
    ];
    const expected = [problem('a/one.test.ts'), problem('e2e/three.spec.ts')];
    expect(checkTestTitles(files)).toEqual(expected);
  });

  test('foundation R15.2: a kebab-case spec slug such as country-packs passes', () => {
    const good = [
      "test('country-packs R1.1: x', () => {});",
      "test('foundation R10.2 R10.3: x', () => {});",
      "it('golden-hour-ritual R2.1: x', () => {});",
      "test('country-packs R1.1 R2.2: x', () => {});",
      "describe(\n  'country-packs R1.1: wrapped',\n  () => {},\n);",
    ];
    for (const text of good) {
      expect(checkTestTitles([{ path: 'x/y.test.ts', text }])).toEqual([]);
    }
  });

  test('foundation R15.2: a non-kebab slug or an ID without R fails', () => {
    const bad = [
      "test('Country_Packs R1.1: x', () => {});",
      "test('country_packs R1.1: x', () => {});",
      "test('CountryPacks R1.1: x', () => {});",
      "test('country-packs 1.1: x', () => {});",
      "test('country-packs R1: x', () => {});",
      "test('country-packs r1.1: x', () => {});",
      "test('-country-packs R1.1: x', () => {});",
      "test('R1.1: x', () => {});",
    ];
    for (const text of bad) {
      expect(checkTestTitles([{ path: 'x/y.test.ts', text }])).toEqual([problem('x/y.test.ts')]);
    }
  });

  test('foundation R15.2: a kebab-case ID outside the first string argument still fails', () => {
    const bad = [
      "const label = 'country-packs R1.1: not a title';",
      "const titles = ['country-packs R1.1: not a title'];",
      "const pair = { title: 'country-packs R1.1: not a title' };",
      '// country-packs R1.1: only in a comment',
    ];
    for (const text of bad) {
      expect(checkTestTitles([{ path: 'x/y.test.ts', text }])).toEqual([problem('x/y.test.ts')]);
    }
  });

  test('foundation R15.2: the GATE-TITLE message names <spec-slug> R<x.y>', () => {
    const [message] = checkTestTitles([{ path: 'a/b.test.ts', text: 'export {};' }]);
    expect(message).toContain('<spec-slug> R<x.y>');
    expect(message).not.toContain('foundation R<x.y>');
  });

  test('foundation R15.2: an empty list of files gives no problems', () => {
    expect(checkTestTitles([])).toEqual([]);
  });
});
