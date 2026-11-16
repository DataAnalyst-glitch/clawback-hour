// Properties of isBound (golden-hour-ritual R6.2, R6.3, P1; design.md "nextStep, isBound, ritualProgress").
// Task: golden-hour-ritual task 1.2 (R6.2, R6.3).
// The generators and the reference model are written here from the design text. They do not
// import or call any code under test.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { deepFreeze } from '../../../test/log-fixtures';
import { isBound } from './is-bound';
import type { MachineConfig, StepDef } from './machine-config';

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

/** Any mix of steps, including packs with no critical step at all. */
const looseConfigArb: fc.Arbitrary<MachineConfig> = fc
  .uniqueArray(stepIdArb, { minLength: 0, maxLength: 6 })
  .chain((ids) =>
    fc
      .array(fc.boolean(), { minLength: ids.length, maxLength: ids.length })
      .map((critical) =>
        cfg(ids.map((id, i) => ({ id, critical: critical[i] === true, requires: [] }))),
      ),
  );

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
/** The design text: bound when every step with critical: true is in completed. */
function refBound(completed: readonly string[], config: MachineConfig): boolean {
  const done = new Set(completed);
  return config.steps.every((s) => !s.critical || done.has(s.id));
}

describe('isBound (P1): critical steps only', () => {
  test('golden-hour-ritual R6.3: matches the reference model for any pack and any completed list', () => {
    fc.assert(
      fc.property(looseCase, ([config, completed]) => {
        expect(isBound(completed, config)).toBe(refBound(completed, config));
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.3: matches the reference model for a valid pack', () => {
    fc.assert(
      fc.property(dagCase, ([config, completed]) => {
        expect(isBound(completed, config)).toBe(refBound(completed, config));
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.2: completing every step binds the case', () => {
    fc.assert(
      fc.property(dagConfigArb, (config) => {
        expect(
          isBound(
            config.steps.map((s) => s.id),
            config,
          ),
        ).toBe(true);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.3: leaving out any one critical step means not bound', () => {
    fc.assert(
      fc.property(dagConfigArb, fc.nat(), (config, pick) => {
        const critical = config.steps.filter((s) => s.critical);
        const left = critical[pick % critical.length];
        expect(left).toBeDefined();
        const done = config.steps.map((s) => s.id).filter((id) => id !== left?.id);
        expect(isBound(done, config)).toBe(false);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.3: nothing completed is not bound, and optional steps alone never bind', () => {
    fc.assert(
      fc.property(dagConfigArb, (config) => {
        expect(isBound([], config)).toBe(false);
        const optionalOnly = config.steps.filter((s) => !s.critical).map((s) => s.id);
        expect(isBound(optionalOnly, config)).toBe(false);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.2: completing the critical steps alone binds, optional steps stay open', () => {
    fc.assert(
      fc.property(dagConfigArb, (config) => {
        const criticalOnly = config.steps.filter((s) => s.critical).map((s) => s.id);
        expect(isBound(criticalOnly, config)).toBe(true);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R6.2: adding completed ids never un-binds a case', () => {
    fc.assert(
      fc.property(
        dagCase,
        fc.array(unknownIdArb, { maxLength: 5 }),
        ([config, completed], more) => {
          const before = isBound(completed, config);
          const all = config.steps.map((s) => s.id);
          expect(isBound([...completed, ...more, ...all], config)).toBe(true);
          if (before) expect(isBound([...completed, ...more], config)).toBe(true);
        },
      ),
      fcConfig(),
    );
  });
});

describe('isBound (P1): the completed list is a set of ids', () => {
  test('golden-hour-ritual R6.3: order, duplicates and unknown ids do not change the answer', () => {
    fc.assert(
      fc.property(
        dagCase,
        fc.array(unknownIdArb, { maxLength: 6 }),
        ([config, completed], junk) => {
          const base = isBound(completed, config);
          const ids = new Set(config.steps.map((s) => s.id));
          const unknown = junk.filter((j) => !ids.has(j));
          expect(isBound([...completed].reverse(), config)).toBe(base);
          expect(isBound([...completed, ...completed], config)).toBe(base);
          expect(isBound([...unknown, ...completed, ...unknown], config)).toBe(base);
        },
      ),
      fcConfig(),
    );
  });
});

describe('isBound (P1): no mutation', () => {
  test('golden-hour-ritual R6.3: frozen inputs are accepted and match their structuredClone snapshots afterwards', () => {
    fc.assert(
      fc.property(looseCase, ([config, completed]) => {
        const completedSnap = structuredClone(completed);
        const configSnap = structuredClone(config);
        const frozenCompleted = deepFreeze(structuredClone(completed));
        const frozenConfig = deepFreeze(structuredClone(config));
        expect(isBound(frozenCompleted, frozenConfig)).toBe(refBound(completedSnap, configSnap));
        expect(frozenCompleted).toEqual(completedSnap);
        expect(frozenConfig).toEqual(configSnap);
      }),
      fcConfig(),
    );
  });
});

describe('isBound (P1): fixed examples and edge values (D105)', () => {
  const A: StepDef = { id: 'a', critical: true, requires: [] };
  const B: StepDef = { id: 'b', critical: true, requires: ['a'] };
  const C: StepDef = { id: 'c', critical: false, requires: ['a', 'b'] };
  const demo = cfg([A, B, C]);

  interface Example {
    readonly name: string;
    readonly completed: readonly string[];
    readonly bound: boolean;
  }
  const FIXED: readonly Example[] = [
    { name: 'nothing done', completed: [], bound: false },
    { name: 'only the first critical step', completed: ['a'], bound: false },
    { name: 'only the second critical step', completed: ['b'], bound: false },
    { name: 'both critical steps', completed: ['a', 'b'], bound: true },
    { name: 'both critical steps in reverse order', completed: ['b', 'a'], bound: true },
    { name: 'everything', completed: ['a', 'b', 'c'], bound: true },
    { name: 'optional step only', completed: ['c'], bound: false },
    { name: 'duplicates of one critical step', completed: ['a', 'a', 'a'], bound: false },
    { name: 'unknown ids do not help', completed: ['ghost', '', 'z'], bound: false },
    {
      name: 'prototype names do not help',
      completed: ['__proto__', 'constructor', 'toString', 'hasOwnProperty'],
      bound: false,
    },
    { name: 'unknown ids do not hurt', completed: ['a', 'b', 'ghost', ''], bound: true },
  ];

  test('golden-hour-ritual R6.3: fixed examples on a small pack', () => {
    for (const ex of FIXED) {
      expect({ name: ex.name, bound: isBound(ex.completed, demo) }).toEqual({
        name: ex.name,
        bound: ex.bound,
      });
    }
  });

  test('golden-hour-ritual R6.3: critical steps named like prototype members must still be completed', () => {
    const config = cfg([
      { id: '__proto__', critical: true, requires: [] },
      { id: 'constructor', critical: true, requires: ['__proto__'] },
      { id: 'toString', critical: false, requires: [] },
    ]);
    expect(isBound([], config)).toBe(false);
    expect(isBound(['__proto__'], config)).toBe(false);
    expect(isBound(['constructor'], config)).toBe(false);
    expect(isBound(['__proto__', 'constructor'], config)).toBe(true);
    expect(isBound(['toString'], config)).toBe(false);
  });

  test('golden-hour-ritual R6.2: a config with no critical step is bound (pins the literal rule; the pack validator rejects such a pack)', () => {
    // Pack validation rejects such a pack, so this only pins the literal rule "every critical
    // step is completed" for the case where there is none.
    expect(isBound([], cfg([{ id: 'a', critical: false, requires: [] }]))).toBe(true);
    expect(isBound([], cfg([]))).toBe(true);
  });

  test('golden-hour-ritual R6.3: a long pack with one missing critical step at the end is not bound', () => {
    const steps: StepDef[] = Array.from({ length: 2_000 }, (_, i) => ({
      id: `s${String(i)}`,
      critical: true,
      requires: [],
    }));
    const config = cfg(steps);
    const done = steps.slice(0, 1_999).map((s) => s.id);
    expect(isBound(done, config)).toBe(false);
    expect(isBound([...done, 's1999'], config)).toBe(true);
    const junk = Array.from({ length: 10_000 }, (_, i) => `junk-${String(i)}`);
    expect(isBound(junk, config)).toBe(false);
  });
});
