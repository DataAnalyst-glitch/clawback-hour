// Properties of nextStep (golden-hour-ritual R1.2, P1; design.md "nextStep, isBound, ritualProgress").
// Task: golden-hour-ritual task 1.2 (R1.2).
// The generators and both reference models are written here from the design text. They do not
// import or call any code under test.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { deepFreeze } from '../../../test/log-fixtures';
import type { MachineConfig, StepDef } from './machine-config';
import { nextStep } from './next-step';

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
// Step ids may be any slug and also the names that break plain-object lookups (D105).
const SPECIAL_IDS = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'valueOf'] as const;
const stepIdArb = fc.oneof(
  fc.constantFrom(...SPECIAL_IDS),
  fc.stringMatching(/^[a-z0-9.-]{1,12}$/),
);

// Ids that a caller may put in `completed` even though no step has them.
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

/** Any requires at all: forward references, self references, cycles, ids no step has. */
const looseConfigArb: fc.Arbitrary<MachineConfig> = fc
  .uniqueArray(stepIdArb, { minLength: 0, maxLength: 6 })
  .chain((ids) => {
    const reqId =
      ids.length === 0
        ? fc.constant('ghost-req')
        : fc.oneof(fc.constantFrom(...ids), fc.constant('ghost-req'));
    return fc
      .tuple(
        fc.array(fc.boolean(), { minLength: ids.length, maxLength: ids.length }),
        fc.array(fc.array(reqId, { maxLength: 3 }), {
          minLength: ids.length,
          maxLength: ids.length,
        }),
      )
      .map(([critical, reqs]) =>
        cfg(
          ids.map((id, i) => ({
            id,
            critical: critical[i] === true,
            requires: reqs[i] ?? [],
          })),
        ),
      );
  });

/** Completed ids: mostly real step ids, with duplicates, any order, and some unknown ids. */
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

// ---- Reference models ----
/** The design text: first step in order, not completed, with every require completed. */
function refNext(completed: readonly string[], config: MachineConfig): StepDef | null {
  const done = new Set(completed);
  return config.steps.find((s) => !done.has(s.id) && s.requires.every((r) => done.has(r))) ?? null;
}

describe('nextStep (P1): order and prerequisites', () => {
  test('golden-hour-ritual R1.2: matches the reference model for any valid pack and any completed list', () => {
    fc.assert(
      fc.property(dagCase, ([config, completed]) => {
        expect(nextStep(completed, config)).toEqual(refNext(completed, config));
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.2: matches the reference model even when requires point forward, loop or are unknown', () => {
    fc.assert(
      fc.property(looseCase, ([config, completed]) => {
        expect(nextStep(completed, config)).toEqual(refNext(completed, config));
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.2: in a valid pack the next step is the first step that is not completed', () => {
    // A second, simpler oracle. In a DAG whose requires point backwards, the first step that is
    // not completed always has its requires completed, so the two rules must agree.
    fc.assert(
      fc.property(dagCase, ([config, completed]) => {
        const first = config.steps.find((s) => !completed.includes(s.id)) ?? null;
        expect(nextStep(completed, config)).toEqual(first);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.2: never returns a completed step or one with an unmet prerequisite', () => {
    fc.assert(
      fc.property(looseCase, ([config, completed]) => {
        const done = new Set(completed);
        const step = nextStep(completed, config);
        const stop =
          step === null ? config.steps.length : config.steps.findIndex((s) => s.id === step.id);
        if (step !== null) {
          expect(stop).toBeGreaterThanOrEqual(0);
          expect(done.has(step.id)).toBe(false);
          expect(step.requires.every((r) => done.has(r))).toBe(true);
        }
        // Every step before the answer is completed or blocked, so the order is the pack order.
        for (const earlier of config.steps.slice(0, stop)) {
          const blocked = !earlier.requires.every((r) => done.has(r));
          expect(done.has(earlier.id) || blocked).toBe(true);
        }
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.2: asking again after each answer finishes every step once, prerequisites first', () => {
    fc.assert(
      fc.property(dagConfigArb, (config) => {
        const done: string[] = [];
        for (let i = 0; i <= config.steps.length; i += 1) {
          const step = nextStep(done, config);
          if (step === null) break;
          expect(done).not.toContain(step.id);
          for (const r of step.requires) expect(done).toContain(r);
          done.push(step.id);
        }
        expect(nextStep(done, config)).toBeNull();
        expect([...done].sort()).toEqual(config.steps.map((s) => s.id).sort());
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R1.2: with nothing completed the answer is the first step of the pack', () => {
    fc.assert(
      fc.property(dagConfigArb, (config) => {
        expect(nextStep([], config)).toEqual(config.steps[0]);
      }),
      fcConfig(),
    );
  });
});

describe('nextStep (P1): the completed list is a set of ids', () => {
  test('golden-hour-ritual R1.2: order, duplicates and unknown ids in the completed list do not change the answer', () => {
    fc.assert(
      fc.property(
        dagCase,
        fc.array(unknownIdArb, { maxLength: 6 }),
        ([config, completed], junk) => {
          const base = nextStep(completed, config);
          const ids = new Set(config.steps.map((s) => s.id));
          const unknown = junk.filter((j) => !ids.has(j));
          expect(nextStep([...completed].reverse(), config)).toEqual(base);
          expect(nextStep([...completed, ...completed], config)).toEqual(base);
          expect(nextStep([...unknown, ...completed, ...unknown], config)).toEqual(base);
        },
      ),
      fcConfig(),
    );
  });
});

describe('nextStep (P1): no mutation', () => {
  test('golden-hour-ritual R1.2: frozen inputs are accepted and match their structuredClone snapshots afterwards', () => {
    fc.assert(
      fc.property(looseCase, ([config, completed]) => {
        const completedSnap = structuredClone(completed);
        const configSnap = structuredClone(config);
        const frozenCompleted = deepFreeze(structuredClone(completed));
        const frozenConfig = deepFreeze(structuredClone(config));
        const answer = nextStep(frozenCompleted, frozenConfig);
        expect(answer).toEqual(refNext(completedSnap, configSnap));
        expect(frozenCompleted).toEqual(completedSnap);
        expect(frozenConfig).toEqual(configSnap);
      }),
      fcConfig(),
    );
  });
});

describe('nextStep (P1): fixed examples and edge values (D105)', () => {
  const A: StepDef = { id: 'a', critical: true, requires: [] };
  const B: StepDef = { id: 'b', critical: true, requires: ['a'] };
  const C: StepDef = { id: 'c', critical: false, requires: ['a', 'b'] };
  const D: StepDef = { id: 'd', critical: false, requires: [] };
  const demo = cfg([A, B, C, D]);

  interface Example {
    readonly name: string;
    readonly completed: readonly string[];
    readonly expected: StepDef | null;
  }
  const FIXED: readonly Example[] = [
    { name: 'nothing done', completed: [], expected: A },
    { name: 'a done', completed: ['a'], expected: B },
    { name: 'b done without a', completed: ['b'], expected: A },
    { name: 'a and c done, b open', completed: ['a', 'c'], expected: B },
    { name: 'a and b done', completed: ['a', 'b'], expected: C },
    { name: 'a, b, c done', completed: ['a', 'b', 'c'], expected: D },
    { name: 'only d done', completed: ['d'], expected: A },
    { name: 'everything done', completed: ['a', 'b', 'c', 'd'], expected: null },
    { name: 'duplicates', completed: ['a', 'a', 'a'], expected: B },
    { name: 'unknown ids', completed: ['ghost', '', 'a'], expected: B },
    {
      name: 'prototype names that no step has',
      completed: ['__proto__', 'constructor', 'toString', 'hasOwnProperty'],
      expected: A,
    },
  ];

  test('golden-hour-ritual R1.2: fixed examples on a small pack', () => {
    for (const ex of FIXED) {
      expect({ name: ex.name, step: nextStep(ex.completed, demo) }).toEqual({
        name: ex.name,
        step: ex.expected,
      });
    }
  });

  test('golden-hour-ritual R1.2: step ids that are prototype names behave like any other id', () => {
    const p: StepDef = { id: '__proto__', critical: true, requires: [] };
    const c: StepDef = { id: 'constructor', critical: true, requires: ['__proto__'] };
    const t: StepDef = { id: 'toString', critical: false, requires: ['constructor'] };
    const config = cfg([p, c, t]);
    expect(nextStep([], config)).toEqual(p);
    expect(nextStep(['__proto__'], config)).toEqual(c);
    expect(nextStep(['constructor'], config)).toEqual(p);
    expect(nextStep(['__proto__', 'constructor'], config)).toEqual(t);
    expect(nextStep(['__proto__', 'constructor', 'toString'], config)).toBeNull();
    expect(nextStep(['toString'], config)).toEqual(p);
  });

  test('golden-hour-ritual R1.2: a step that is blocked is skipped, and the first open step wins', () => {
    const x: StepDef = { id: 'x', critical: true, requires: ['y'] };
    const y: StepDef = { id: 'y', critical: true, requires: [] };
    expect(nextStep([], cfg([x, y]))).toEqual(y);
    expect(nextStep(['y'], cfg([x, y]))).toEqual(x);
  });

  test('golden-hour-ritual R1.2: a pack with no steps has no next step', () => {
    expect(nextStep([], cfg([]))).toBeNull();
    expect(nextStep(['a', '__proto__'], cfg([]))).toBeNull();
  });

  test('golden-hour-ritual R1.2: a long pack and a long completed list are handled', () => {
    const steps: StepDef[] = Array.from({ length: 2_000 }, (_, i) => ({
      id: `s${String(i)}`,
      critical: i === 0,
      requires: i === 0 ? [] : [`s${String(i - 1)}`],
    }));
    const config = cfg(steps);
    const done = steps.slice(0, 1_999).map((s) => s.id);
    expect(nextStep(done, config)).toEqual(steps[1_999]);
    expect(nextStep([...done, 's1999'], config)).toBeNull();
    const junk = Array.from({ length: 10_000 }, (_, i) => `junk-${String(i)}`);
    expect(nextStep(junk, config)).toEqual(steps[0]);
  });
});
