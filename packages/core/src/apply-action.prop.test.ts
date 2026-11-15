// applyAction: denied and invalid actions leave the log unchanged (foundation R10.9),
// and a legal action appends exactly one event (foundation R10.2).
// Expectations come from the reference model in test/log-fixtures.ts, never from decide or reduceCase.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import {
  builtArb,
  clone,
  deepFreeze,
  illegalDrafts,
  modelStep,
  must,
} from '../../../test/log-fixtures';
import { applyAction } from './apply-action';
import type { CaseEvent, EventDraft } from './case-event';
import { reduceCase } from './reduce-case';

describe('applyAction: denied actions (R10.9)', () => {
  test('foundation R10.9: an illegal draft is E-TRANSITION-DENIED and the log is unchanged', () => {
    fc.assert(
      fc.property(
        builtArb(),
        fc.nat(),
        fc.nat({ max: 1_000_000 }),
        ({ config, built }, pick, dt) => {
          const end = must(built.states[built.states.length - 1]);
          const options = illegalDrafts(end, config);
          expect(options.length).toBeGreaterThan(0);
          const bad = must(options[pick % options.length]);
          const before = clone(built.log);
          const frozen = deepFreeze(clone(built.log));
          const lastAt = built.times[built.times.length - 1] ?? 0;
          const result = applyAction(frozen, bad, lastAt + dt, config);
          expect(result).toMatchObject({ ok: false, error: { code: 'E-TRANSITION-DENIED' } });
          expect(frozen).toEqual(before);
        },
      ),
      fcConfig(),
    );
  });
});

describe('applyAction: invalid drafts (R10.9, R8.7)', () => {
  test('foundation R10.9: an unknown type or an extra payload key is E-EVENT-INVALID and the log is unchanged', () => {
    fc.assert(
      fc.property(builtArb(), fc.boolean(), ({ config, built }, unknownType) => {
        const bad = (unknownType
          ? { id: 'bad-1', type: 'LOAN_APPROVED', payload: {} }
          : {
              id: 'bad-1',
              type: 'TRACKING_STARTED',
              payload: { extra: 'x' },
            }) as unknown as EventDraft;
        const before = clone(built.log);
        const frozen = deepFreeze(clone(built.log));
        const result = applyAction(frozen, bad, 5_000_000, config);
        expect(result).toMatchObject({ ok: false, error: { code: 'E-EVENT-INVALID' } });
        expect(frozen).toEqual(before);
      }),
      fcConfig(),
    );
  });
});

describe('applyAction: a legal action (R10.2)', () => {
  test('foundation R10.2: a model-legal draft appends exactly one event with the given id and time', () => {
    fc.assert(
      fc.property(builtArb(), fc.nat({ max: 1_000_000 }), ({ config, built }, dt) => {
        const s = must(built.states[built.states.length - 1]);
        fc.pre(s.phase !== 'NOT_STARTED' && s.phase !== 'CLOSED');
        const draft: EventDraft = {
          id: 'next-legal',
          type: 'FACT_CONFIRMED',
          payload: { key: 'utr', value: 'DEMO-OK' },
        };
        const expected = modelStep(s, draft, 0, config);
        if (expected === null) throw new Error('fixture: the model denied a draft it should allow');
        const now = (built.times[built.times.length - 1] ?? 0) + dt;
        const frozen = deepFreeze(clone(built.log));
        const result = applyAction(frozen, draft, now, config);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        expect(result.value.length).toBe(built.log.length + 1);
        built.log.forEach((e, i) => {
          expect((result.value[i] as CaseEvent).hash).toBe(e.hash);
        });
        const added = must(result.value[result.value.length - 1]);
        expect(added.id).toBe(draft.id);
        expect(added.at).toBe(now);
        const state = reduceCase(result.value, config);
        expect(state.ok).toBe(true);
        if (!state.ok) return;
        expect(state.value.phase).toBe(expected.phase);
        expect(state.value.eventCount).toBe(expected.eventCount);
        expect(state.value.facts).toEqual(expected.facts);
      }),
      fcConfig(),
    );
  });
});
