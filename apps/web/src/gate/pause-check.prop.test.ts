// hero-path R1.4 (P1, task 1.1): property tests for pauseVerdict against an independent subset oracle.
// Edge values from the factory-line D105 list are mixed into every generated input.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { pauseVerdict, type PauseVerdict } from './pause-check';

const RULES = ['PG-1', 'PG-2', 'PG-3', 'PG-4', 'PG-5'] as const;

// Oracle: which of the five ids appear (as exact strings) among the entries; empty means no-pattern.
function oracle(entries: readonly unknown[]): PauseVerdict {
  const hit = RULES.filter((rule) => entries.some((e) => typeof e === 'string' && e === rule));
  return hit.length === 0 ? { kind: 'no-pattern' } : { kind: 'stop', ids: hit };
}

const longId = 'x'.repeat(100_000);
const EDGE: readonly unknown[] = [
  -0,
  NaN,
  Infinity,
  -Infinity,
  '',
  { '': 1 },
  JSON.parse('{"__proto__":{"a":1}}') as unknown,
  { constructor: 'PG-1' },
  '__proto__',
  'constructor',
  '\u{1F680}\u0C24\u0C46',
  longId,
  [],
  [[[[[[]]]]]],
  [['PG-1']],
  null,
  undefined,
];

const junk = fc.oneof(fc.constantFrom(...EDGE), fc.anything(), fc.string({ maxLength: 12 }));
const rule = fc.constantFrom(...RULES);
const entry = fc.oneof({ weight: 2, arbitrary: rule }, { weight: 3, arbitrary: junk });
const entries = fc.array(entry, { maxLength: 30 });

test('hero-path R1.4: the verdict equals the subset oracle for any entries', () => {
  fc.assert(
    fc.property(entries, (input) => {
      expect(pauseVerdict(input)).toEqual(oracle(input));
    }),
    fcConfig(),
  );
});

test('hero-path R1.4: stop iff at least one real rule id is ticked', () => {
  fc.assert(
    fc.property(fc.subarray([...RULES]), fc.array(junk, { maxLength: 10 }), (subset, noise) => {
      const verdict = pauseVerdict([...noise.filter((n) => typeof n !== 'string'), ...subset]);
      expect(verdict.kind).toBe(subset.length > 0 ? 'stop' : 'no-pattern');
    }),
    fcConfig(),
  );
});

test('hero-path R1.4: the ids are the ticked subset in rule order, without repeats', () => {
  fc.assert(
    fc.property(fc.subarray([...RULES]), (subset) => {
      const verdict = pauseVerdict([...subset].reverse());
      if (subset.length === 0) {
        expect(verdict).toEqual({ kind: 'no-pattern' });
        return;
      }
      expect(verdict).toEqual({ kind: 'stop', ids: RULES.filter((r) => subset.includes(r)) });
    }),
    fcConfig(),
  );
});

test('hero-path R1.4: the order and repeats of the input do not change the verdict', () => {
  fc.assert(
    fc.property(
      fc
        .array(entry, { maxLength: 20 })
        .chain((list) =>
          fc.tuple(
            fc.constant(list),
            fc.shuffledSubarray(list, { minLength: list.length, maxLength: list.length }),
            fc.nat({ max: 3 }),
          ),
        ),
      ([list, shuffled, extra]) => {
        const repeated = [...shuffled];
        for (let i = 0; i < extra; i += 1) repeated.push(...list);
        expect(pauseVerdict(repeated)).toEqual(pauseVerdict(list));
      },
    ),
    fcConfig(),
  );
});

test('hero-path R1.4: adding a tick never turns stop into no-pattern', () => {
  fc.assert(
    fc.property(entries, entry, (input, added) => {
      const before = pauseVerdict(input);
      const after = pauseVerdict([...input, added]);
      if (before.kind === 'stop') {
        expect(after.kind).toBe('stop');
        if (after.kind === 'stop') for (const id of before.ids) expect(after.ids).toContain(id);
      }
    }),
    fcConfig(),
  );
});

test('hero-path R1.4: the input is not changed, and the verdict is the same on a second call', () => {
  fc.assert(
    fc.property(entries, (input) => {
      const before = structuredClone(input);
      const first = pauseVerdict(input);
      expect(input).toEqual(before);
      expect(pauseVerdict(input)).toEqual(first);
    }),
    fcConfig(),
  );
});

// Fixed examples: a past counterexample cannot silently return (D105). No seed is hard-coded.
const FIXED: readonly (readonly [readonly unknown[], PauseVerdict])[] = [
  [[], { kind: 'no-pattern' }],
  [[-0, NaN, Infinity, -Infinity, ''], { kind: 'no-pattern' }],
  [[{ '': 1 }, [], [[]]], { kind: 'no-pattern' }],
  [['__proto__', 'constructor'], { kind: 'no-pattern' }],
  [['__proto__', 'PG-2', 'constructor'], { kind: 'stop', ids: ['PG-2'] }],
  [['\u{1F680}', 'PG-5', '\u{1F680}'], { kind: 'stop', ids: ['PG-5'] }],
  [[longId, 'PG-4'], { kind: 'stop', ids: ['PG-4'] }],
  [['PG-5', 'PG-4', 'PG-3', 'PG-2', 'PG-1', 'PG-1'], { kind: 'stop', ids: [...RULES] }],
];

test.each(FIXED)(
  'hero-path R1.4: fixed example %#',
  (input, expected) => {
    expect(pauseVerdict(input)).toEqual(expected);
  },
  60_000,
);
