// Gap tests for exports that no other property test exercised (foundation R11.4).
// Expectations are written out from the rules in requirements.md, not computed by the code under test.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { EVENT_TYPES, type EventDraft } from './case-event';
import { initialState } from './case-state';
import { decide } from './decide';
import { PHASES, type Phase } from './case-transitions';
import type { MachineConfig } from './machine-config';

const config: MachineConfig = {
  steps: [{ id: 'call', critical: true, requires: [] }],
  helpline: {
    label: 'Demo helpline',
    number: '0000',
    sourceUrl: 'https://example.org/demo',
    asOf: '2026-11-13',
  },
};

// One draft per event type, all with valid payloads for the config above.
const draftFor = (type: (typeof EVENT_TYPES)[number], id: string): EventDraft => {
  switch (type) {
    case 'CASE_OPENED':
      return { id, type, payload: { country: 'IN', packVersion: 'demo-1' } };
    case 'STEP_COMPLETED':
      return { id, type, payload: { stepId: 'call' } };
    case 'FACT_CONFIRMED':
      return { id, type, payload: { key: 'utr', value: 'DEMO-1' } };
    case 'DEADLINE_SET':
      return { id, type, payload: { deadlineId: 'd1', dueAt: 10 } };
    case 'TRACKING_STARTED':
      return { id, type, payload: {} };
    case 'CASE_CLOSED':
      return { id, type, payload: { reason: 'resolved' } };
  }
};

// The legal table from R10.1, written out by hand.
const LEGAL: Readonly<Record<Phase, readonly string[]>> = {
  NOT_STARTED: ['CASE_OPENED'],
  GOLDEN_HOUR: ['STEP_COMPLETED', 'FACT_CONFIRMED', 'DEADLINE_SET', 'CASE_CLOSED'],
  BOUND: ['STEP_COMPLETED', 'FACT_CONFIRMED', 'DEADLINE_SET', 'CASE_CLOSED', 'TRACKING_STARTED'],
  TRACKING: ['STEP_COMPLETED', 'FACT_CONFIRMED', 'DEADLINE_SET', 'CASE_CLOSED'],
  CLOSED: [],
};

// The phase `decide` returns for a legal draft, written out by hand from R10.1, R10.4, R10.7 and
// R10.8. The only step in `config` is critical, so completing it in GOLDEN_HOUR reaches BOUND.
const expectedPhase = (phase: Phase, type: (typeof EVENT_TYPES)[number]): Phase => {
  switch (type) {
    case 'CASE_OPENED':
      return 'GOLDEN_HOUR';
    case 'TRACKING_STARTED':
      return 'TRACKING';
    case 'CASE_CLOSED':
      return 'CLOSED';
    case 'STEP_COMPLETED':
      return phase === 'GOLDEN_HOUR' ? 'BOUND' : phase;
    case 'FACT_CONFIRMED':
    case 'DEADLINE_SET':
      return phase;
  }
};

const phaseArb = fc.constantFrom(...PHASES);

describe('EVENT_TYPES', () => {
  test('foundation R8.1: the closed set is exactly the six named types, without repeats', () => {
    expect([...EVENT_TYPES].sort()).toEqual(
      [
        'CASE_CLOSED',
        'CASE_OPENED',
        'DEADLINE_SET',
        'FACT_CONFIRMED',
        'STEP_COMPLETED',
        'TRACKING_STARTED',
      ].sort(),
    );
    expect(new Set(EVENT_TYPES).size).toBe(EVENT_TYPES.length);
  });
});

describe('decide', () => {
  test('foundation R10.1: an event type outside the phase row is denied, whatever the id', () => {
    fc.assert(
      fc.property(
        phaseArb,
        fc.constantFrom(...EVENT_TYPES),
        fc.stringMatching(/^[A-Za-z0-9_-]{1,64}$/),
        (phase, type, id) => {
          const r = decide({ ...initialState(), phase }, draftFor(type, id), config);
          if (LEGAL[phase].includes(type)) {
            expect(r).toEqual({ ok: true, value: expectedPhase(phase, type) });
          } else {
            expect(r).toEqual({ ok: false, error: { code: 'E-TRANSITION-DENIED' } });
          }
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R10.7: the CLOSED phase denies every action', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...EVENT_TYPES),
        fc.stringMatching(/^[A-Za-z0-9_-]{1,64}$/),
        (type, id) => {
          const r = decide({ ...initialState(), phase: 'CLOSED' }, draftFor(type, id), config);
          expect(r).toMatchObject({ ok: false, error: { code: 'E-TRANSITION-DENIED' } });
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R10.8: TRACKING_STARTED is denied in every phase except BOUND', () => {
    fc.assert(
      fc.property(phaseArb, (phase) => {
        const r = decide(
          { ...initialState(), phase },
          { id: 'track-1', type: 'TRACKING_STARTED', payload: {} },
          config,
        );
        expect(r.ok).toBe(phase === 'BOUND');
        if (phase === 'BOUND') expect(r).toEqual({ ok: true, value: 'TRACKING' });
      }),
      fcConfig(),
    );
  });

  test('foundation R10.1: opening a case from NOT_STARTED moves to GOLDEN_HOUR', () => {
    expect(decide(initialState(), draftFor('CASE_OPENED', 'open-1'), config)).toEqual({
      ok: true,
      value: 'GOLDEN_HOUR',
    });
  });

  test('foundation R10.3: a step with an unmet prerequisite is denied', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z0-9.-]{1,20}$/), (extra) => {
        const cfg: MachineConfig = {
          ...config,
          steps: [
            { id: 'gate-first', critical: false, requires: [] },
            { id: 'call', critical: true, requires: ['gate-first'] },
          ],
        };
        const state = { ...initialState(), phase: 'GOLDEN_HOUR' as const };
        const draft: EventDraft = {
          id: extra,
          type: 'STEP_COMPLETED',
          payload: { stepId: 'call' },
        };
        const r = decide(state, draft, cfg);
        expect(r).toMatchObject({ ok: false, error: { code: 'E-TRANSITION-DENIED' } });
      }),
      fcConfig(),
    );
  });
});
