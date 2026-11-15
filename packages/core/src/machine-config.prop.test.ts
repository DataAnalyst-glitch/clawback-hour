// P21: validateMachineConfig accepts a config if and only if the rules in foundation R10.11 hold.
// Valid configs are built by construction; each invalid one breaks exactly one rule on purpose.
// Expectations come from the rules, never from validateMachineConfig.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { validateMachineConfig } from './machine-config';
import type { Helpline, MachineConfig, StepDef } from './machine-config';

const helplineArb: fc.Arbitrary<Helpline> = fc.record({
  label: fc.stringMatching(/^[A-Za-z][A-Za-z ]{0,20}$/),
  number: fc.stringMatching(/^[0-9]{3,12}$/),
  sourceUrl: fc
    .stringMatching(/^[a-z]{3,10}\.example\.org\/[a-z]{0,8}$/)
    .map((s) => `https://${s}`),
  asOf: fc
    .tuple(
      fc.integer({ min: 2020, max: 2030 }),
      fc.integer({ min: 1, max: 12 }),
      fc.integer({ min: 1, max: 28 }),
    )
    .map(([y, m, d]) => `${String(y)}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`),
});

/** A valid DAG: step i may only require steps with a smaller index, and step 0 is critical. */
const stepsArb: fc.Arbitrary<StepDef[]> = fc
  .integer({ min: 1, max: 7 })
  .chain((n) =>
    fc.tuple(
      fc.array(fc.boolean(), { minLength: n, maxLength: n }),
      fc.array(fc.array(fc.nat(), { maxLength: 3 }), { minLength: n, maxLength: n }),
    ),
  )
  .map(([critical, reqs]) =>
    critical.map((c, i) => ({
      id: `step.${String(i)}`,
      critical: i === 0 ? true : c,
      requires: [...new Set(i === 0 ? [] : (reqs[i] ?? []).map((r) => `step.${String(r % i)}`))],
    })),
  );

const validArb: fc.Arbitrary<MachineConfig> = fc.record({ steps: stepsArb, helpline: helplineArb });

function expectInvalid(c: unknown): void {
  const r = validateMachineConfig(c);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.error.code).toBe('E-CONFIG-INVALID');
}

describe('validateMachineConfig (P21)', () => {
  test('foundation R10.11: a config built to satisfy every rule is accepted unchanged', () => {
    fc.assert(
      fc.property(validArb, (c) => {
        const r = validateMachineConfig(c);
        expect(r).toEqual({ ok: true, value: c });
      }),
      fcConfig(),
    );
  });

  test('foundation R10.11: duplicate step ids are refused', () => {
    fc.assert(
      fc.property(validArb, fc.nat(), (c, pick) => {
        const dup = c.steps[pick % c.steps.length] as StepDef;
        expectInvalid({ ...c, steps: [...c.steps, { ...dup, requires: [] }] });
      }),
      fcConfig(),
    );
  });

  test('foundation R10.11: a prerequisite that names no step is refused', () => {
    fc.assert(
      fc.property(validArb, fc.nat(), (c, pick) => {
        const i = pick % c.steps.length;
        const steps = c.steps.map((s, j) =>
          j === i ? { ...s, requires: [...s.requires, 'ghost'] } : s,
        );
        expectInvalid({ ...c, steps });
      }),
      fcConfig(),
    );
  });

  test('foundation R10.11: a prerequisite cycle is refused', () => {
    fc.assert(
      fc.property(validArb, (c) => {
        // Two extra steps that require each other form a loop, whatever else is in the config.
        const loop = [
          { id: 'loop.a', critical: true, requires: ['loop.b'] },
          { id: 'loop.b', critical: false, requires: ['loop.a'] },
        ];
        expectInvalid({ ...c, steps: [...c.steps, ...loop] });
        expectInvalid({ ...c, steps: [{ id: 'self', critical: true, requires: ['self'] }] });
      }),
      fcConfig(),
    );
  });

  test('foundation R10.11: a config with no critical step is refused', () => {
    fc.assert(
      fc.property(validArb, (c) => {
        expectInvalid({ ...c, steps: c.steps.map((s) => ({ ...s, critical: false })) });
        expectInvalid({ ...c, steps: [] });
      }),
      fcConfig(),
    );
  });

  test('foundation R10.11: a helpline with an empty label or number, a non-https URL or no date is refused', () => {
    fc.assert(
      fc.property(validArb, (c) => {
        const h = c.helpline;
        expectInvalid({ ...c, helpline: { ...h, label: '' } });
        expectInvalid({ ...c, helpline: { ...h, number: '' } });
        expectInvalid({
          ...c,
          helpline: { ...h, sourceUrl: h.sourceUrl.replace('https:', 'http:') },
        });
        expectInvalid({ ...c, helpline: { ...h, sourceUrl: '' } });
        expectInvalid({ ...c, helpline: { ...h, asOf: '' } });
        expectInvalid({ ...c, helpline: { ...h, asOf: 'next week' } });
      }),
      fcConfig(),
    );
  });

  test('foundation R10.11: input that is not a config never throws and is refused', () => {
    fc.assert(
      fc.property(fc.anything(), (x) => {
        expectInvalid(x);
      }),
      fcConfig(),
    );
    for (const x of [null, undefined, 1, 'x', [], {}, { steps: 1, helpline: 2 }]) expectInvalid(x);
  });
});
