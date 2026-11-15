// Wave 7 fix list item 4: decide looks up ids as own properties only (foundation R10.2, R10.4).
// validateDraft may reject some of these ids, so decide is called directly with hand-built input.
// The inherited-value tests guard the wave 7 fix (own-property lookup, not plain `deadlines[id]`).
import { describe, expect, test } from 'vitest';
import type { EventDraft } from './case-event';
import { initialState, type CaseState } from './case-state';
import { decide } from './decide';
import type { MachineConfig } from './machine-config';

const config: MachineConfig = {
  steps: [{ id: 'step.0', critical: true, requires: [] }],
  helpline: {
    label: 'Demo helpline',
    number: '0000',
    sourceUrl: 'https://example.org/demo',
    asOf: '2026-11-13',
  },
};

const withDeadlines = (deadlines: Record<string, number>): CaseState => ({
  ...initialState(),
  phase: 'GOLDEN_HOUR',
  deadlines,
});

const deadlineDraft = (deadlineId: string, dueAt: number): EventDraft => ({
  id: 'evt-x',
  type: 'DEADLINE_SET',
  payload: { deadlineId, dueAt },
});
const stepDraft = (stepId: string): EventDraft => ({
  id: 'evt-x',
  type: 'STEP_COMPLETED',
  payload: { stepId },
});

const NAMES = ['toString', '__proto__', 'constructor', 'hasOwnProperty'] as const;

describe('decide: DEADLINE_SET uses own-property lookup', () => {
  test.each(NAMES)(
    'foundation R10.4: id %s on a plain deadlines object is allowed, not compared with an inherited value',
    (name) => {
      const r = decide(withDeadlines({}), deadlineDraft(name, 0), config);
      expect(r).toEqual({ ok: true, value: 'GOLDEN_HOUR' });
    },
  );

  test.each(NAMES)('foundation R10.4: a numeric value inherited under %s is ignored', (name) => {
    // Define the prototype key explicitly: a literal "__proto__" key would set the prototype instead.
    const proto: Record<string, number> = {};
    Object.defineProperty(proto, name, { value: 1_000_000, enumerable: true });
    const deadlines = Object.create(proto) as Record<string, number>;
    const r = decide(withDeadlines(deadlines), deadlineDraft(name, 5), config);
    expect(r).toEqual({ ok: true, value: 'GOLDEN_HOUR' });
  });

  test('foundation R10.4: an own "__proto__" deadline still blocks an earlier due date', () => {
    const deadlines = JSON.parse('{"__proto__": 100}') as Record<string, number>;
    expect(Object.hasOwn(deadlines, '__proto__')).toBe(true);
    const earlier = decide(withDeadlines(deadlines), deadlineDraft('__proto__', 5), config);
    expect(earlier.ok).toBe(false);
    if (!earlier.ok) expect(earlier.error.code).toBe('E-TRANSITION-DENIED');
    const later = decide(withDeadlines(deadlines), deadlineDraft('__proto__', 100), config);
    expect(later.ok).toBe(true);
  });

  test('foundation R10.4: an own deadline under a normal id still blocks an earlier due date', () => {
    const r = decide(withDeadlines({ 'dl.0': 100 }), deadlineDraft('dl.0', 99), config);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('E-TRANSITION-DENIED');
  });
});

describe('decide: STEP_COMPLETED with names that exist on every object', () => {
  test.each(NAMES)('foundation R10.2: step id %s is an unknown step and does not throw', (name) => {
    let r: ReturnType<typeof decide> | undefined;
    expect(() => {
      r = decide(withDeadlines({}), stepDraft(name), config);
    }).not.toThrow();
    expect(r?.ok).toBe(false);
    if (r !== undefined && !r.ok) expect(r.error.code).toBe('E-TRANSITION-DENIED');
  });

  test('foundation R10.2: step id "__proto__" built as an own key is denied without throwing', () => {
    const payload = JSON.parse('{"stepId": "__proto__"}') as Record<string, unknown>;
    const draft = { id: 'evt-x', type: 'STEP_COMPLETED', payload } as unknown as EventDraft;
    const r = decide(withDeadlines({}), draft, config);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('E-TRANSITION-DENIED');
  });
});
