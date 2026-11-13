import { describe, expect, test } from 'vitest';
import { GENESIS_HASH } from './case-event';
import { initialState } from './case-state';
import { validateDraft } from './validate-draft';

const invalid = (draft: unknown, path?: string) => {
  const r = validateDraft(draft);
  expect(r.ok).toBe(false);
  if (!r.ok) {
    expect(r.error.code).toBe('E-EVENT-INVALID');
    if (path !== undefined) expect(r.error.path).toBe(path);
  }
};
const valid = (draft: unknown) => {
  const r = validateDraft(draft);
  expect(r).toEqual({ ok: true, value: draft });
};

describe('validateDraft examples', () => {
  test('foundation R8.2: the genesis hash is 64 zeros', () => {
    expect(GENESIS_HASH).toBe('0'.repeat(64));
  });

  test('foundation R9.3: the initial state holds only the listed fields', () => {
    expect(initialState()).toEqual({
      phase: 'NOT_STARTED',
      country: null,
      packVersion: null,
      openedAt: null,
      completedSteps: [],
      facts: {},
      deadlines: {},
      closedReason: null,
      eventCount: 0,
      headHash: GENESIS_HASH,
    });
  });

  test('foundation R8.1: id is 1 to 64 characters of A-Z a-z 0-9 _ -', () => {
    const base = { type: 'TRACKING_STARTED', payload: {} };
    valid({ id: 'a', ...base });
    valid({ id: 'A'.repeat(64), ...base });
    valid({ id: 'step_1-done', ...base });
    invalid({ id: '', ...base }, 'id');
    invalid({ id: 'a'.repeat(65), ...base }, 'id');
    invalid({ id: 'has space', ...base }, 'id');
    invalid({ id: 'dot.id', ...base }, 'id');
    invalid({ id: 7, ...base }, 'id');
  });

  test('foundation R8.7: type outside the closed set is invalid', () => {
    invalid({ id: 'x', type: 'CASE_DELETED', payload: {} }, 'type');
    invalid({ id: 'x', type: 'case_opened', payload: {} }, 'type');
  });

  test('foundation R8.7: the draft itself has exactly id, type and payload', () => {
    // Unknown key names come from the input, so the error path never repeats them (R14.3).
    invalid({ id: 'x', type: 'TRACKING_STARTED', payload: {}, at: 1 }, '');
    invalid({ id: 'x', type: 'TRACKING_STARTED' }, 'payload');
    invalid(null);
    invalid([]);
    invalid('draft');
  });

  test('foundation R8.7: CASE_OPENED needs country IN, US or GB and packVersion of 1-32 chars', () => {
    valid({ id: 'o', type: 'CASE_OPENED', payload: { country: 'IN', packVersion: '2026.11.13' } });
    invalid(
      { id: 'o', type: 'CASE_OPENED', payload: { country: 'FR', packVersion: '1' } },
      'payload.country',
    );
    invalid(
      { id: 'o', type: 'CASE_OPENED', payload: { country: 'IN', packVersion: '' } },
      'payload.packVersion',
    );
    invalid(
      { id: 'o', type: 'CASE_OPENED', payload: { country: 'IN', packVersion: 'v'.repeat(33) } },
      'payload.packVersion',
    );
    invalid({ id: 'o', type: 'CASE_OPENED', payload: { country: 'IN' } }, 'payload.packVersion');
  });

  test('foundation R8.7: STEP_COMPLETED stepId is 1-48 chars of a-z 0-9 . -', () => {
    valid({ id: 's', type: 'STEP_COMPLETED', payload: { stepId: 'call.helpline-1930' } });
    invalid({ id: 's', type: 'STEP_COMPLETED', payload: { stepId: 'Call' } }, 'payload.stepId');
    invalid(
      { id: 's', type: 'STEP_COMPLETED', payload: { stepId: 'a'.repeat(49) } },
      'payload.stepId',
    );
  });

  test('foundation R9.3: FACT_CONFIRMED value is one line of at most 64 characters', () => {
    valid({ id: 'f', type: 'FACT_CONFIRMED', payload: { key: 'utr', value: 'DEMO-UTR-0001' } });
    valid({ id: 'f', type: 'FACT_CONFIRMED', payload: { key: 'ack_ref', value: 'x'.repeat(64) } });
    invalid(
      { id: 'f', type: 'FACT_CONFIRMED', payload: { key: 'utr', value: 'x'.repeat(65) } },
      'payload.value',
    );
    invalid(
      { id: 'f', type: 'FACT_CONFIRMED', payload: { key: 'utr', value: '' } },
      'payload.value',
    );
    for (const br of ['\n', '\r', '\u2028', '\u2029', '\u0085', '\v', '\f']) {
      invalid(
        { id: 'f', type: 'FACT_CONFIRMED', payload: { key: 'utr', value: `a${br}b` } },
        'payload.value',
      );
    }
    invalid(
      { id: 'f', type: 'FACT_CONFIRMED', payload: { key: 'otp', value: '1' } },
      'payload.key',
    );
  });

  test('foundation R8.7: DEADLINE_SET needs a slug id and a non-negative safe integer dueAt', () => {
    valid({ id: 'd', type: 'DEADLINE_SET', payload: { deadlineId: 'bank.dispute', dueAt: 0 } });
    invalid(
      { id: 'd', type: 'DEADLINE_SET', payload: { deadlineId: 'x', dueAt: -1 } },
      'payload.dueAt',
    );
    invalid(
      { id: 'd', type: 'DEADLINE_SET', payload: { deadlineId: 'x', dueAt: 1.5 } },
      'payload.dueAt',
    );
    invalid(
      {
        id: 'd',
        type: 'DEADLINE_SET',
        payload: { deadlineId: 'x', dueAt: Number.MAX_SAFE_INTEGER + 1 },
      },
      'payload.dueAt',
    );
    invalid(
      { id: 'd', type: 'DEADLINE_SET', payload: { deadlineId: 'x', dueAt: '5' } },
      'payload.dueAt',
    );
  });

  test('foundation R8.7: TRACKING_STARTED payload is empty; CASE_CLOSED reason is closed set', () => {
    invalid({ id: 't', type: 'TRACKING_STARTED', payload: { x: 1 } }, 'payload');
    valid({ id: 'c', type: 'CASE_CLOSED', payload: { reason: 'user_closed' } });
    invalid({ id: 'c', type: 'CASE_CLOSED', payload: { reason: 'gave_up' } }, 'payload.reason');
  });

  test('foundation R8.7: an unknown payload key is invalid', () => {
    invalid({ id: 's', type: 'STEP_COMPLETED', payload: { stepId: 'a', note: 'hi' } }, 'payload');
  });

  test('foundation R8.7: payload must be a plain object', () => {
    invalid({ id: 's', type: 'TRACKING_STARTED', payload: [] }, 'payload');
    invalid({ id: 's', type: 'TRACKING_STARTED', payload: null }, 'payload');
    invalid({ id: 's', type: 'TRACKING_STARTED', payload: new Map() }, 'payload');
  });
});
