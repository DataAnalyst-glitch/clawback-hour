// P16: the helpline is reachable in every phase (foundation R10.6, R11.2).
// Also checks the transitions table against R10.1 and the phase rank order against R10.10.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { FACT_KEYS, GENESIS_HASH, type FactKey } from './case-event';
import { initialState, type CaseState } from './case-state';
import { CASE_TRANSITIONS, PHASES, phaseRank } from './case-transitions';
import type { MachineConfig } from './machine-config';
import { selectHelpline } from './select-helpline';

const stateArb: fc.Arbitrary<CaseState> = fc.record({
  phase: fc.constantFrom(...PHASES),
  country: fc.constantFrom('IN' as const, 'US' as const, 'GB' as const, null),
  packVersion: fc.option(fc.string({ maxLength: 8 }), { nil: null }),
  openedAt: fc.option(fc.nat(), { nil: null }),
  completedSteps: fc.array(fc.string({ maxLength: 8 }), { maxLength: 4 }),
  facts: fc
    .dictionary(fc.constantFrom(...FACT_KEYS), fc.string({ maxLength: 8 }))
    .map((d) => d as Partial<Record<FactKey, string>>),
  deadlines: fc.dictionary(fc.string({ maxLength: 6 }), fc.nat()),
  closedReason: fc.constantFrom('resolved' as const, 'user_closed' as const, null),
  eventCount: fc.nat(),
  headHash: fc.constantFrom(GENESIS_HASH, 'a'.repeat(64)),
});

const configArb: fc.Arbitrary<MachineConfig> = fc.record({
  steps: fc.constant([{ id: 'call', critical: true, requires: [] as string[] }]),
  helpline: fc.record({
    label: fc.string({ minLength: 1, maxLength: 12 }),
    number: fc.stringMatching(/^[0-9]{3,6}$/),
    sourceUrl: fc.constant('https://example.org/x'),
    asOf: fc.constant('2026-11-13'),
  }),
});

describe('selectHelpline (P16)', () => {
  test('foundation R10.6: every phase returns the config helpline', () => {
    fc.assert(
      fc.property(stateArb, configArb, (state, config) => {
        expect(selectHelpline(state, config)).toEqual(config.helpline);
      }),
      fcConfig(),
    );
  });

  test('foundation R10.6: the helpline is there before the case starts and after it closes', () => {
    const config: MachineConfig = {
      steps: [{ id: 'call', critical: true, requires: [] }],
      helpline: {
        label: 'Demo helpline',
        number: '0000',
        sourceUrl: 'https://example.org/demo',
        asOf: '2026-11-13',
      },
    };
    expect(selectHelpline(initialState(), config)).toEqual(config.helpline);
    expect(selectHelpline({ ...initialState(), phase: 'CLOSED' }, config)).toEqual(config.helpline);
  });
});

describe('CASE_TRANSITIONS and phaseRank', () => {
  test('foundation R10.1: the table lists exactly the legal events per phase', () => {
    expect(CASE_TRANSITIONS.NOT_STARTED).toEqual(['CASE_OPENED']);
    const live = ['STEP_COMPLETED', 'FACT_CONFIRMED', 'DEADLINE_SET', 'CASE_CLOSED'];
    expect([...CASE_TRANSITIONS.GOLDEN_HOUR].sort()).toEqual([...live].sort());
    expect([...CASE_TRANSITIONS.BOUND].sort()).toEqual([...live, 'TRACKING_STARTED'].sort());
    expect([...CASE_TRANSITIONS.TRACKING].sort()).toEqual([...live].sort());
    expect(CASE_TRANSITIONS.CLOSED).toEqual([]);
  });

  test('foundation R10.10: phase rank follows NOT_STARTED < GOLDEN_HOUR < BOUND < TRACKING < CLOSED', () => {
    const order = ['NOT_STARTED', 'GOLDEN_HOUR', 'BOUND', 'TRACKING', 'CLOSED'] as const;
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 4 }), fc.integer({ min: 0, max: 4 }), (i, j) => {
        const a = order[i] as (typeof order)[number];
        const b = order[j] as (typeof order)[number];
        expect(phaseRank(a) < phaseRank(b)).toBe(i < j);
        expect(phaseRank(a) === phaseRank(b)).toBe(i === j);
      }),
      fcConfig(),
    );
  });
});
