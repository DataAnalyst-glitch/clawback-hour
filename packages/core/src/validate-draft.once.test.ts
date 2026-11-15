// Wave 7 fix list item 3: validateDraft reads each payload value exactly once (foundation R8.7).
// Guards the wave 7 fix: it reads payload[key] once and uses that value for both rule and copy.
import { describe, expect, test } from 'vitest';
import { validateDraft } from './validate-draft';

/** A payload whose own accessors count reads and return `first` once, then `later`. */
function trapped(spec: Record<string, readonly [unknown, unknown]>): {
  payload: Record<string, unknown>;
  reads: Record<string, number>;
} {
  const payload: Record<string, unknown> = {};
  const reads: Record<string, number> = {};
  for (const [key, [first, later]] of Object.entries(spec)) {
    reads[key] = 0;
    Object.defineProperty(payload, key, {
      enumerable: true,
      configurable: true,
      get() {
        reads[key] = (reads[key] ?? 0) + 1;
        return reads[key] === 1 ? first : later;
      },
    });
  }
  return { payload, reads };
}

describe('validateDraft: single read per payload value', () => {
  test('foundation R8.7: a getter that turns invalid after the first read is read once and stores the validated value', () => {
    const { payload, reads } = trapped({ stepId: ['good.step', 'BAD STEP!'] });
    const r = validateDraft({ id: 'evt-1', type: 'STEP_COMPLETED', payload });
    expect(reads['stepId']).toBe(1);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.payload).toEqual({ stepId: 'good.step' });
  });

  test('foundation R8.7: every key of a two-field payload is read exactly once', () => {
    const { payload, reads } = trapped({
      deadlineId: ['dl.0', 'x y'],
      dueAt: [5, -1],
    });
    const r = validateDraft({ id: 'evt-2', type: 'DEADLINE_SET', payload });
    expect(reads['deadlineId']).toBe(1);
    expect(reads['dueAt']).toBe(1);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.payload).toEqual({ deadlineId: 'dl.0', dueAt: 5 });
  });

  test('foundation R8.7: a getter that is invalid first is rejected after one read', () => {
    const { payload, reads } = trapped({ stepId: ['BAD STEP!', 'good.step'] });
    const r = validateDraft({ id: 'evt-3', type: 'STEP_COMPLETED', payload });
    expect(r.ok).toBe(false);
    expect(reads['stepId']).toBe(1);
  });
});
