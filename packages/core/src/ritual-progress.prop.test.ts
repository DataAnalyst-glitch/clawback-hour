// Properties of ritualProgress (golden-hour-ritual R6.1, P1; design.md "nextStep, isBound, ritualProgress").
// Task: golden-hour-ritual task 1.2 (R6.1).
// The generators and the reference model are written here from the design text. They do not
// import or call any code under test.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { deepFreeze } from '../../../test/log-fixtures';
import type { MachineConfig, StepDef } from './machine-config';
import { ritualProgress } from './ritual-progress';

const HELPLINE = {
  label: 'Demo helpline',
  number: '0000',
  sourceUrl: 'https://example.org/demo',
  asOf: '2026-11-13',
} as const;

function cfg(steps: readonly StepDef[]): MachineConfig {
  return { steps, helpline: HELPLINE };
}

// ---- Generators ----
const SPECIAL_IDS = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf'] as const;
const stepIdArb = fc.oneof(
  fc.constantFrom(...SPECIAL_IDS),
  fc.stringMatching(/^[a-z0-9.-]{1,12}$/),
);
const unknownIdArb = fc.oneof(
  fc.constantFrom('', ' ', 'ghost', '\u{1F600}', 'STEP.0', 'a'.repeat(5_000)),
  fc.string({ unit: 'binary', maxLength: 20 }),
);

/** A valid DAG: step i requires only earlier steps, step 0 is critical and has no requires. */
const dagConfigArb: fc.Arbitrary<MachineConfig> = fc
  .integer({ min: 1, max: 7 })
  .chain((n) =>
    fc.tuple(
      fc.uniqueArray(stepIdArb, { minLength: n, maxLength: n }),
      fc.array(fc.boolean(), { minLength: n, maxLength: n }),
      fc.array(fc.array(fc.nat(), { maxLength: 4 }), { minLength: n, maxLength: n }),
    ),
  )
  .map(([ids, critical, reqs]) =>
    cfg(
      ids.map((id, i) => ({
        id,
        critical: i === 0 ? true : critical[i] === true,
        requires: i === 0 ? [] : [...new Set((reqs[i] ?? []).map((r) => ids[r % i] ?? ''))],
      })),
    ),
  );

/** Any mix of steps, including a pack with no steps at all. */
const looseConfigArb: fc.Arbitrary<MachineConfig> = fc
  .uniqueArray(stepIdArb, { minLength: 0, maxLength: 6 })
  .map((ids) => cfg(ids.map((id) => ({ id, critical: false, requires: [] }))));

function completedArb(config: MachineConfig): fc.Arbitrary<string[]> {
  const known = config.steps.map((s) => s.id);
  const piece =
    known.length === 0
      ? unknownIdArb
      : fc.oneof(
          { weight: 3, arbitrary: fc.constantFrom(...known) },
          { weight: 1, arbitrary: unknownIdArb },
        );
  return fc.array(piece, { maxLength: 16 });
}

const dagCase = dagConfigArb.chain((config) =>
  completedArb(config).map((completed) => [config, completed] as const),
);
const looseCase = looseConfigArb.chain((config) =>
  completedArb(config).map((completed) => [config, completed] as const),
);

// ---- Reference model ----
/** The design text: done = distinct completed ids that exist in the pack; total = step count. */
function refProgress(
  completed: readonly string[],
  config: MachineConfig,
): { done: number; total: number } {
  const known = new Set(config.steps.map((s) => s.id));
  const seen = new Set<string>();
  for (const id of completed) if (known.has(id)) seen.add(id);
  return { done: seen.size, total: config.steps.length };
}

describe('ritualProgress (P1): counting', () => {
  test('golden-hour-ritual R6.1: matches the reference model for any pack and any completed list', () => {
    fc.assert(
      fc.property(looseCase, ([config, completed]) => {
        expect(ritualProgress(completed, config)).toEqual(refProgress(completed, config));
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.1: matches the reference model for a valid pack', () => {
    fc.assert(
      fc.property(dagCase, ([config, completed]) => {
        expect(ritualProgress(completed, config)).toEqual(refProgress(completed, config));
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.1: the result has exactly done and total, whole numbers, 0 <= done <= total', () => {
    fc.assert(
      fc.property(looseCase, ([config, completed]) => {
        const r = ritualProgress(completed, config);
        expect(Object.keys(r).sort()).toEqual(['done', 'total']);
        expect(Number.isSafeInteger(r.done)).toBe(true);
        expect(Number.isSafeInteger(r.total)).toBe(true);
        expect(r.done).toBeGreaterThanOrEqual(0);
        expect(r.done).toBeLessThanOrEqual(r.total);
        expect(r.total).toBe(config.steps.length);
        // A candle is lit for every done step: the number is never larger than the pack.
        expect(r.done).toBeLessThanOrEqual(new Set(completed).size);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.1: nothing completed gives done 0 and total of the pack', () => {
    fc.assert(
      fc.property(looseConfigArb, (config) => {
        expect(ritualProgress([], config)).toEqual({ done: 0, total: config.steps.length });
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.1: completing every step gives done equal to total', () => {
    fc.assert(
      fc.property(dagConfigArb, (config) => {
        const all = config.steps.map((s) => s.id);
        expect(ritualProgress(all, config)).toEqual({ done: all.length, total: all.length });
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.1: done equals total only when every step id is completed', () => {
    fc.assert(
      fc.property(dagCase, ([config, completed]) => {
        const r = ritualProgress(completed, config);
        const every = config.steps.every((s) => completed.includes(s.id));
        expect(r.done === r.total).toBe(every);
      }),
      fcConfig(),
    );
  });
});

describe('ritualProgress (P1): the completed list is a set of ids', () => {
  test('golden-hour-ritual R6.1: order and duplicates do not change the count', () => {
    fc.assert(
      fc.property(looseCase, ([config, completed]) => {
        const base = ritualProgress(completed, config);
        expect(ritualProgress([...completed].reverse(), config)).toEqual(base);
        expect(ritualProgress([...completed, ...completed], config)).toEqual(base);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.1: ids that no step has are ignored', () => {
    fc.assert(
      fc.property(
        looseCase,
        fc.array(unknownIdArb, { maxLength: 6 }),
        ([config, completed], junk) => {
          const ids = new Set(config.steps.map((s) => s.id));
          const unknown = junk.filter((j) => !ids.has(j));
          expect(ritualProgress([...unknown, ...completed, ...unknown], config)).toEqual(
            ritualProgress(completed, config),
          );
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.1: completing one more step never lowers done and raises it by one when the id is new', () => {
    fc.assert(
      fc.property(dagCase, fc.nat(), ([config, completed], pick) => {
        const next = config.steps[pick % config.steps.length];
        expect(next).toBeDefined();
        const id = next?.id ?? '';
        const before = ritualProgress(completed, config);
        const after = ritualProgress([...completed, id], config);
        expect(after.total).toBe(before.total);
        expect(after.done).toBe(before.done + (completed.includes(id) ? 0 : 1));
      }),
      fcConfig(),
    );
  });
});

describe('ritualProgress (P1): no mutation', () => {
  test('golden-hour-ritual R6.1: frozen inputs are accepted and match their structuredClone snapshots afterwards', () => {
    fc.assert(
      fc.property(looseCase, ([config, completed]) => {
        const completedSnap = structuredClone(completed);
        const configSnap = structuredClone(config);
        const frozenCompleted = deepFreeze(structuredClone(completed));
        const frozenConfig = deepFreeze(structuredClone(config));
        const r = ritualProgress(frozenCompleted, frozenConfig);
        expect(r).toEqual(refProgress(completedSnap, configSnap));
        expect(frozenCompleted).toEqual(completedSnap);
        expect(frozenConfig).toEqual(configSnap);
      }),
      fcConfig(),
    );
  });
});

describe('ritualProgress (P1): fixed examples and edge values (D105)', () => {
  const A: StepDef = { id: 'a', critical: true, requires: [] };
  const B: StepDef = { id: 'b', critical: true, requires: ['a'] };
  const C: StepDef = { id: 'c', critical: false, requires: ['a', 'b'] };
  const demo = cfg([A, B, C]);

  interface Example {
    readonly name: string;
    readonly completed: readonly string[];
    readonly done: number;
  }
  const FIXED: readonly Example[] = [
    { name: 'nothing done', completed: [], done: 0 },
    { name: 'one step', completed: ['a'], done: 1 },
    { name: 'two steps', completed: ['a', 'b'], done: 2 },
    { name: 'all steps', completed: ['a', 'b', 'c'], done: 3 },
    { name: 'duplicates count once', completed: ['a', 'a', 'a'], done: 1 },
    { name: 'unknown ids are ignored', completed: ['ghost', '', 'a'], done: 1 },
    { name: 'order does not matter', completed: ['c', 'b', 'a'], done: 3 },
    {
      name: 'prototype names that no step has are ignored',
      completed: ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf'],
      done: 0,
    },
    {
      name: 'emoji and long ids are ignored',
      completed: ['\u{1F600}', 'x'.repeat(5_000)],
      done: 0,
    },
  ];

  test('golden-hour-ritual R6.1: fixed examples on a small pack', () => {
    for (const ex of FIXED) {
      expect({ name: ex.name, progress: ritualProgress(ex.completed, demo) }).toEqual({
        name: ex.name,
        progress: { done: ex.done, total: 3 },
      });
    }
  });

  test('golden-hour-ritual R6.1: step ids that are prototype names are counted once when the pack has them', () => {
    const config = cfg([
      { id: '__proto__', critical: true, requires: [] },
      { id: 'constructor', critical: true, requires: ['__proto__'] },
      { id: 'toString', critical: false, requires: [] },
    ]);
    expect(ritualProgress(['constructor', 'constructor'], config)).toEqual({ done: 1, total: 3 });
    expect(ritualProgress(['__proto__'], config)).toEqual({ done: 1, total: 3 });
    expect(ritualProgress(['__proto__', 'constructor', 'toString'], config)).toEqual({
      done: 3,
      total: 3,
    });
    expect(ritualProgress(['valueOf', 'hasOwnProperty'], config)).toEqual({ done: 0, total: 3 });
  });

  test('golden-hour-ritual R6.1: a pack with no steps gives 0 of 0', () => {
    expect(ritualProgress([], cfg([]))).toEqual({ done: 0, total: 0 });
    expect(ritualProgress(['a', '__proto__'], cfg([]))).toEqual({ done: 0, total: 0 });
  });

  test('golden-hour-ritual R6.1: a long pack and a long completed list are counted', () => {
    const steps: StepDef[] = Array.from({ length: 2_000 }, (_, i) => ({
      id: `s${String(i)}`,
      critical: i === 0,
      requires: [],
    }));
    const config = cfg(steps);
    const all = steps.map((s) => s.id);
    expect(ritualProgress(all, config)).toEqual({ done: 2_000, total: 2_000 });
    expect(ritualProgress([...all, ...all], config)).toEqual({ done: 2_000, total: 2_000 });
    const junk = Array.from({ length: 10_000 }, (_, i) => `junk-${String(i)}`);
    expect(ritualProgress(junk, config)).toEqual({ done: 0, total: 2_000 });
  });
});
