// judge-board R6.3, R6.4, R6.5: the scorecard text comes from one pure function.
// Fixed examples with exact expected text. The property test is in judge-scorecard.prop.test.ts.
import { describe, expect, test } from 'vitest';
import { formatScorecard } from './judge-scorecard.mjs';

interface Result {
  name: string;
  passed: boolean;
  tests: number;
}

const TITLE = 'Judge scorecard (offline, no keys)';
const longName = 'n'.repeat(20_000);

describe('formatScorecard examples', () => {
  test('judge-board R6.4: an empty list prints the title and 0 of 0, and is not a pass', () => {
    const out = formatScorecard([]);
    expect(out.text).toBe(`${TITLE}\n0 of 0 checks passed.`);
    expect(out.allPassed).toBe(false);
  });

  test('judge-board R6.3: a passed check with tests is a Treat line', () => {
    const out = formatScorecard([{ name: 'Masking', passed: true, tests: 12 }]);
    expect(out.text).toBe(`${TITLE}\nTreat (passed): Masking (12 tests)\n1 of 1 checks passed.`);
    expect(out.allPassed).toBe(true);
  });

  test('judge-board R6.3: exactly one test uses the singular word', () => {
    const out = formatScorecard([{ name: 'Seal', passed: true, tests: 1 }]);
    expect(out.text.split('\n')[1]).toBe('Treat (passed): Seal (1 test)');
  });

  test('judge-board R6.4: a failed check is a Trick line and the run is not a pass', () => {
    const out = formatScorecard([{ name: 'Packs', passed: false, tests: 4 }]);
    expect(out.text).toBe(`${TITLE}\nTrick (failed): Packs (4 tests)\n0 of 1 checks passed.`);
    expect(out.allPassed).toBe(false);
  });

  test('judge-board R6.4: a passed check that ran 0 tests is a Trick (0 tests)', () => {
    const out = formatScorecard([{ name: 'Lab', passed: true, tests: 0 }]);
    expect(out.text).toBe(`${TITLE}\nTrick (failed): Lab (0 tests)\n0 of 1 checks passed.`);
    expect(out.allPassed).toBe(false);
  });

  test('judge-board R6.4: one Trick among Treats makes allPassed false and keeps input order', () => {
    const rows: Result[] = [
      { name: 'B', passed: true, tests: 2 },
      { name: 'A', passed: false, tests: 3 },
      { name: 'C', passed: true, tests: 1 },
    ];
    const out = formatScorecard(rows);
    expect(out.text).toBe(
      [
        TITLE,
        'Treat (passed): B (2 tests)',
        'Trick (failed): A (3 tests)',
        'Treat (passed): C (1 test)',
        '2 of 3 checks passed.',
      ].join('\n'),
    );
    expect(out.allPassed).toBe(false);
  });

  test('judge-board R6.4: only Treats give allPassed true', () => {
    const out = formatScorecard([
      { name: 'one', passed: true, tests: 5 },
      { name: 'two', passed: true, tests: 9 },
    ]);
    expect(out.allPassed).toBe(true);
    expect(out.text.endsWith('2 of 2 checks passed.')).toBe(true);
  });

  test('judge-board R6.3: the text has no trailing newline', () => {
    expect(formatScorecard([{ name: 'x', passed: true, tests: 1 }]).text.endsWith('\n')).toBe(
      false,
    );
    expect(formatScorecard([]).text.endsWith('\n')).toBe(false);
  });

  test.each([
    ['unicode', 'Masking \u0c24\u0c46\u0c32\u0c41\u0c17\u0c41 caf\u00e9'],
    ['emoji', 'Seal \u{1f383}\u{1f56f}\ufe0f'],
    ['empty string', ''],
    ['__proto__', '__proto__'],
    ['constructor', 'constructor'],
    ['very long', longName],
  ])('judge-board R6.3: a %s name is printed unchanged', (_label, name) => {
    const out = formatScorecard([{ name, passed: true, tests: 3 }]);
    expect(out.text.split('\n')[1]).toBe(`Treat (passed): ${name} (3 tests)`);
    expect(out.allPassed).toBe(true);
  });

  test.each([
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
    ['negative zero', -0],
    ['negative', -3],
    ['fraction', 1.5],
  ])('judge-board R6.4: tests %s never makes a Treat and prints 0 tests', (_label, tests) => {
    const out = formatScorecard([{ name: 'x', passed: true, tests }]);
    expect(out.text.split('\n')[1]).toBe('Trick (failed): x (0 tests)');
    expect(out.allPassed).toBe(false);
  });

  test('judge-board R6.5: the input list is not changed', () => {
    const rows: Result[] = [
      { name: 'a', passed: true, tests: 1 },
      { name: 'b', passed: false, tests: 0 },
    ];
    const before = structuredClone(rows);
    formatScorecard(rows);
    expect(rows).toEqual(before);
  });
});
