// judge-board R6.3, R6.4 (P3): for any list of results, the counts, the summary, allPassed, the line
// count and the order follow a reference written here. Edge values are part of the generators.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import { formatScorecard } from './judge-scorecard.mjs';

interface Result {
  name: string;
  passed: boolean;
  tests: number;
}

const TITLE = 'Judge scorecard (offline, no keys)';

const EDGE_NAMES: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  'toString',
  'Treat (passed): fake',
  'caf\u00e9 \u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
  '\u{1f383}\u{1f56f}\ufe0f',
  'x'.repeat(30_000),
];

const nameArb = fc.oneof(
  fc.constantFrom(...EDGE_NAMES),
  fc.string({ maxLength: 40 }).filter((s) => !/[\r\n]/.test(s)),
  fc
    .array(fc.constantFrom('a', ' ', '\u00e9', '\u{1f600}', '\u0c24', '(', ')', ':'), {
      maxLength: 20,
    })
    .map((parts) => parts.join('')),
);

const testsArb = fc.oneof(
  fc.integer({ min: 0, max: 100_000 }),
  fc.constantFrom(
    -0,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    -1,
    0.5,
    1,
    2,
  ),
);

const resultArb: fc.Arbitrary<Result> = fc.record({
  name: nameArb,
  passed: fc.boolean(),
  tests: testsArb,
});

const listArb = fc.array(resultArb, { maxLength: 12 });

function isTreat(r: Result): boolean {
  return r.passed && Number.isInteger(r.tests) && r.tests > 0;
}

function printedCount(r: Result): number {
  return Number.isInteger(r.tests) && r.tests >= 0 ? r.tests : 0;
}

function referenceLine(r: Result): string {
  const n = printedCount(r);
  const word = n === 1 ? 'test' : 'tests';
  return `${isTreat(r) ? 'Treat (passed)' : 'Trick (failed)'}: ${r.name} (${String(n)} ${word})`;
}

function reference(rows: readonly Result[]): { text: string; allPassed: boolean } {
  const treats = rows.filter(isTreat).length;
  const lines = [
    TITLE,
    ...rows.map(referenceLine),
    `${String(treats)} of ${String(rows.length)} checks passed.`,
  ];
  return { text: lines.join('\n'), allPassed: rows.length > 0 && treats === rows.length };
}

const FIXED: readonly (readonly Result[])[] = [
  [],
  [{ name: '', passed: true, tests: 0 }],
  [{ name: '__proto__', passed: true, tests: 1 }],
  [
    { name: 'constructor', passed: true, tests: Number.NaN },
    { name: '\u{1f383}', passed: false, tests: Number.POSITIVE_INFINITY },
    { name: 'x'.repeat(30_000), passed: true, tests: -0 },
  ],
  [
    { name: 'a', passed: true, tests: 2 },
    { name: 'a', passed: true, tests: 2 },
  ],
];

describe('formatScorecard properties (P3)', () => {
  test('judge-board R6.3: the text equals the reference line by line, in input order', () => {
    fc.assert(
      fc.property(listArb, (rows) => {
        expect(formatScorecard(rows).text).toBe(reference(rows).text);
      }),
      fcConfig(),
    );
  });

  test('judge-board R6.3: Treat lines, Trick lines and line count match the entries', () => {
    fc.assert(
      fc.property(listArb, (rows) => {
        const lines = formatScorecard(rows).text.split('\n');
        expect(lines).toHaveLength(rows.length + 2);
        const body = lines.slice(1, -1);
        expect(body.filter((l) => l.startsWith('Treat (passed): ')).length).toBe(
          rows.filter(isTreat).length,
        );
        expect(body.filter((l) => l.startsWith('Trick (failed): ')).length).toBe(
          rows.filter((r) => !isTreat(r)).length,
        );
      }),
      fcConfig(),
    );
  });

  test('judge-board R6.3: the summary line holds the computed counts', () => {
    fc.assert(
      fc.property(listArb, (rows) => {
        const lines = formatScorecard(rows).text.split('\n');
        expect(lines[lines.length - 1]).toBe(
          `${String(rows.filter(isTreat).length)} of ${String(rows.length)} checks passed.`,
        );
      }),
      fcConfig(),
    );
  });

  test('judge-board R6.4: allPassed is true only for a non-empty list with no Trick', () => {
    fc.assert(
      fc.property(listArb, (rows) => {
        expect(formatScorecard(rows).allPassed).toBe(reference(rows).allPassed);
      }),
      fcConfig(),
    );
  });

  test('judge-board R6.4: a list of only passing checks with tests is always a pass', () => {
    const goodArb = fc.array(
      fc.record({
        name: nameArb,
        passed: fc.constant(true),
        tests: fc.integer({ min: 1, max: 5000 }),
      }),
      { minLength: 1, maxLength: 8 },
    );
    fc.assert(
      fc.property(goodArb, (rows) => {
        expect(formatScorecard(rows).allPassed).toBe(true);
      }),
      fcConfig(),
    );
  });

  test('judge-board R6.3: each result line holds only a fixed prefix, the given name and a fixed count suffix', () => {
    fc.assert(
      fc.property(listArb, (rows) => {
        const body = formatScorecard(rows).text.split('\n').slice(1, -1);
        rows.forEach((r, i) => {
          const line = body[i] ?? '';
          const rest = line.slice(line.indexOf(': ') + 2);
          expect(rest.startsWith(r.name)).toBe(true);
          expect(rest.slice(r.name.length)).toMatch(/^ \(\d+ tests?\)$/);
        });
      }),
      fcConfig(),
    );
  });

  test('judge-board R6.5: the input list is never changed', () => {
    fc.assert(
      fc.property(listArb, (rows) => {
        const before = structuredClone(rows);
        formatScorecard(rows);
        expect(rows).toEqual(before);
        for (const [i, r] of rows.entries()) {
          expect(Object.is(r.tests, before[i]?.tests)).toBe(true);
        }
      }),
      fcConfig(),
    );
  });

  test('judge-board R6.3: the same input gives the same output twice', () => {
    fc.assert(
      fc.property(listArb, (rows) => {
        expect(formatScorecard(rows)).toEqual(formatScorecard(rows));
      }),
      fcConfig(),
    );
  });

  test.each(FIXED.map((rows, i) => [i, rows] as const))(
    'judge-board R6.3: fixed example %i matches the reference',
    (_i, rows) => {
      const out = formatScorecard(rows);
      const ref = reference(rows);
      expect(out.text).toBe(ref.text);
      expect(out.allPassed).toBe(ref.allPassed);
    },
    60_000,
  );
});
