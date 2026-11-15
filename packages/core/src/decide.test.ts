// Transition guard, example cases from the design state diagram (foundation R10.1 to R10.10).
// Own-key lookups (__proto__, toString) are covered in decide-own-keys.test.ts and not repeated here.
import { describe, expect, test } from 'vitest';
import { EVENT_TYPES, type EventDraft, type EventType } from './case-event';
import { initialState, type CaseState } from './case-state';
import { decide } from './decide';
import type { Phase } from './case-transitions';
import type { MachineConfig } from './machine-config';

const config: MachineConfig = {
  steps: [
    { id: 'a', critical: true, requires: [] },
    { id: 'b', critical: true, requires: ['a'] },
    { id: 'c', critical: false, requires: [] },
  ],
  helpline: {
    label: 'Demo helpline',
    number: '0000',
    sourceUrl: 'https://example.org/demo',
    asOf: '2026-11-13',
  },
};

const at = (phase: Phase, overrides: Partial<CaseState> = {}): CaseState => ({
  ...initialState(),
  phase,
  ...overrides,
});

const draftOf = {
  CASE_OPENED: {
    id: 'evt-1',
    type: 'CASE_OPENED',
    payload: { country: 'IN', packVersion: 'demo-1' },
  },
  STEP_COMPLETED: { id: 'evt-1', type: 'STEP_COMPLETED', payload: { stepId: 'a' } },
  FACT_CONFIRMED: {
    id: 'evt-1',
    type: 'FACT_CONFIRMED',
    payload: { key: 'ack_ref', value: 'DEMO-0001' },
  },
  DEADLINE_SET: { id: 'evt-1', type: 'DEADLINE_SET', payload: { deadlineId: 'dl', dueAt: 100 } },
  TRACKING_STARTED: { id: 'evt-1', type: 'TRACKING_STARTED', payload: {} },
  CASE_CLOSED: { id: 'evt-1', type: 'CASE_CLOSED', payload: { reason: 'user_closed' } },
} satisfies Record<EventType, EventDraft>;

const step = (stepId: string): EventDraft => ({
  id: 'evt-2',
  type: 'STEP_COMPLETED',
  payload: { stepId },
});
const deadline = (deadlineId: string, dueAt: number): EventDraft => ({
  id: 'evt-2',
  type: 'DEADLINE_SET',
  payload: { deadlineId, dueAt },
});

const expectDenied = (state: CaseState, draft: EventDraft): void => {
  const r = decide(state, draft, config);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.error.code).toBe('E-TRANSITION-DENIED');
};

describe('decide: opening a case', () => {
  test('foundation R10.1: CASE_OPENED from NOT_STARTED moves to GOLDEN_HOUR', () => {
    expect(decide(at('NOT_STARTED'), draftOf.CASE_OPENED, config)).toEqual({
      ok: true,
      value: 'GOLDEN_HOUR',
    });
  });

  test('foundation R10.1: CASE_OPENED from GOLDEN_HOUR is denied', () => {
    expectDenied(at('GOLDEN_HOUR'), draftOf.CASE_OPENED);
  });

  test.each(EVENT_TYPES.filter((t) => t !== 'CASE_OPENED'))(
    'foundation R10.1: %s is denied in NOT_STARTED',
    (type) => {
      expectDenied(at('NOT_STARTED'), draftOf[type]);
    },
  );
});

describe('decide: a closed case', () => {
  test.each(EVENT_TYPES)('foundation R10.7: %s is denied in CLOSED', (type) => {
    expectDenied(at('CLOSED', { completedSteps: ['a'] }), draftOf[type]);
  });
});

describe('decide: TRACKING_STARTED', () => {
  test('foundation R10.8: TRACKING_STARTED from BOUND moves to TRACKING', () => {
    expect(decide(at('BOUND'), draftOf.TRACKING_STARTED, config)).toEqual({
      ok: true,
      value: 'TRACKING',
    });
  });

  test.each<Phase>(['NOT_STARTED', 'GOLDEN_HOUR', 'TRACKING', 'CLOSED'])(
    'foundation R10.8: TRACKING_STARTED is denied in %s',
    (phase) => {
      expectDenied(at(phase), draftOf.TRACKING_STARTED);
    },
  );
});

describe('decide: STEP_COMPLETED', () => {
  test('foundation R10.3: an unknown step is denied', () => {
    expectDenied(at('GOLDEN_HOUR'), step('zzz'));
  });

  test('foundation R10.3: an already completed step is denied', () => {
    expectDenied(at('GOLDEN_HOUR', { completedSteps: ['a'] }), step('a'));
  });

  test('foundation R10.3: a step whose prerequisite is missing is denied', () => {
    expectDenied(at('GOLDEN_HOUR'), step('b'));
  });

  test('foundation R10.3: a step whose prerequisite is met is allowed', () => {
    const r = decide(at('GOLDEN_HOUR', { completedSteps: ['a'] }), step('c'), config);
    expect(r.ok).toBe(true);
    const b = decide(at('GOLDEN_HOUR', { completedSteps: ['a'] }), step('b'), config);
    expect(b.ok).toBe(true);
  });

  test('foundation R10.4: completing the last critical step in GOLDEN_HOUR moves to BOUND', () => {
    expect(decide(at('GOLDEN_HOUR', { completedSteps: ['a'] }), step('b'), config)).toEqual({
      ok: true,
      value: 'BOUND',
    });
  });

  test('foundation R10.4: a critical step that is not the last stays in GOLDEN_HOUR', () => {
    expect(decide(at('GOLDEN_HOUR'), step('a'), config)).toEqual({
      ok: true,
      value: 'GOLDEN_HOUR',
    });
  });

  test('foundation R10.3: a non-critical step stays in GOLDEN_HOUR', () => {
    expect(decide(at('GOLDEN_HOUR', { completedSteps: ['a'] }), step('c'), config)).toEqual({
      ok: true,
      value: 'GOLDEN_HOUR',
    });
  });

  test('foundation R10.4: completing a step in BOUND stays BOUND and never moves back', () => {
    expect(decide(at('BOUND', { completedSteps: ['a', 'b'] }), step('c'), config)).toEqual({
      ok: true,
      value: 'BOUND',
    });
  });
});

describe('decide: later phases', () => {
  test.each<Phase>(['BOUND', 'TRACKING'])(
    'foundation R10.1: CASE_OPENED is denied in %s',
    (phase) => {
      expectDenied(at(phase), draftOf.CASE_OPENED);
    },
  );

  test('foundation R10.1: STEP_COMPLETED is allowed in TRACKING and stays TRACKING', () => {
    expect(decide(at('TRACKING', { completedSteps: ['a', 'b'] }), step('c'), config)).toEqual({
      ok: true,
      value: 'TRACKING',
    });
  });

  test.each<Phase>(['BOUND', 'TRACKING'])(
    'foundation R10.1: DEADLINE_SET is allowed in %s',
    (phase) => {
      expect(decide(at(phase), deadline('dl', 100), config)).toEqual({
        ok: true,
        value: phase,
      });
    },
  );
});

describe('decide: FACT_CONFIRMED', () => {
  test.each<Phase>(['GOLDEN_HOUR', 'BOUND', 'TRACKING'])(
    'foundation R10.1: FACT_CONFIRMED keeps the phase %s',
    (phase) => {
      expect(decide(at(phase), draftOf.FACT_CONFIRMED, config)).toEqual({
        ok: true,
        value: phase,
      });
    },
  );
});

describe('decide: DEADLINE_SET', () => {
  const withDeadline = at('GOLDEN_HOUR', { deadlines: { dl: 100 } });

  test('foundation R10.5: the same due date is allowed', () => {
    expect(decide(withDeadline, deadline('dl', 100), config)).toEqual({
      ok: true,
      value: 'GOLDEN_HOUR',
    });
  });

  test('foundation R10.5: a later due date is allowed', () => {
    expect(decide(withDeadline, deadline('dl', 101), config).ok).toBe(true);
  });

  test('foundation R10.5: an earlier due date is denied', () => {
    expectDenied(withDeadline, deadline('dl', 99));
  });

  test('foundation R10.5: a new deadline id is allowed at any due date', () => {
    expect(decide(withDeadline, deadline('other', 1), config).ok).toBe(true);
  });
});

describe('decide: closing a case', () => {
  test.each<Phase>(['GOLDEN_HOUR', 'BOUND', 'TRACKING'])(
    'foundation R10.7: CASE_CLOSED from %s moves to CLOSED',
    (phase) => {
      expect(decide(at(phase), draftOf.CASE_CLOSED, config)).toEqual({
        ok: true,
        value: 'CLOSED',
      });
    },
  );

  test('foundation R10.7: CASE_CLOSED in NOT_STARTED is denied', () => {
    expectDenied(at('NOT_STARTED'), draftOf.CASE_CLOSED);
  });
});

describe('decide: denial carries only a code', () => {
  test('foundation R10.9: every denied result has the code E-TRANSITION-DENIED and no other keys', () => {
    const denials: ReturnType<typeof decide>[] = [
      decide(at('NOT_STARTED'), draftOf.STEP_COMPLETED, config),
      decide(at('CLOSED'), draftOf.CASE_CLOSED, config),
      decide(at('GOLDEN_HOUR'), draftOf.TRACKING_STARTED, config),
      decide(at('GOLDEN_HOUR'), step('zzz'), config),
      decide(at('GOLDEN_HOUR'), step('b'), config),
      decide(at('GOLDEN_HOUR', { deadlines: { dl: 100 } }), deadline('dl', 99), config),
    ];
    for (const r of denials) {
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.error.code).toBe('E-TRANSITION-DENIED');
        expect(Object.keys(r.error)).toEqual(['code']);
      }
    }
  });
});
