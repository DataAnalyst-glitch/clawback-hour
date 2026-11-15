// Case state machine properties P14, P15, P17, P18 (foundation R10.x, R14.x).
// Expectations come from the rules in requirements.md and the reference model in
// test/log-fixtures.ts. They never come from decide or reduceCase (R11.8).
// P16 (selectHelpline in every phase) lives in select-helpline.prop.test.ts and in the model test.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import {
  builtArb,
  clone,
  deepFreeze,
  draftBodyArb,
  forgeLog,
  illegalDrafts,
  modelStep,
  must,
  RANK,
} from '../../../test/log-fixtures';
import { applyAction } from './apply-action';
import type { EventDraft } from './case-event';
import type { CaseState } from './case-state';
import { CORE_ERROR_CODES } from './core-error';
import { reduceCase } from './reduce-case';

const isLive = (phase: CaseState['phase']): boolean =>
  phase === 'GOLDEN_HOUR' || phase === 'BOUND' || phase === 'TRACKING';

describe('case machine: step order (P14, R10.3)', () => {
  test('foundation R10.3: a step is accepted only when it exists, is not done and its prerequisites are done', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        const end = must(built.states[built.states.length - 1]);
        const now = (built.times[built.times.length - 1] ?? 0) + 1;
        const frozen = deepFreeze(clone(built.log));
        const stepIds = [...config.steps.map((s) => s.id), 'ghost.step'];
        for (const stepId of stepIds) {
          const draft: EventDraft = {
            id: 'probe-step',
            type: 'STEP_COMPLETED',
            payload: { stepId },
          };
          const def = config.steps.find((s) => s.id === stepId);
          const allowed =
            isLive(end.phase) &&
            def !== undefined &&
            !end.completedSteps.includes(stepId) &&
            def.requires.every((r) => end.completedSteps.includes(r));
          const result = applyAction(frozen, draft, now, config);
          expect(result.ok).toBe(allowed);
          if (!result.ok) expect(result.error.code).toBe('E-TRANSITION-DENIED');
        }
      }),
      fcConfig(),
    );
  });

  test('foundation R10.3: a completed step is denied again under a different id', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        const end = must(built.states[built.states.length - 1]);
        fc.pre(isLive(end.phase) && end.completedSteps.length > 0);
        const now = (built.times[built.times.length - 1] ?? 0) + 1;
        for (const stepId of end.completedSteps) {
          const draft: EventDraft = {
            id: 'probe-again',
            type: 'STEP_COMPLETED',
            payload: { stepId },
          };
          const result = applyAction(deepFreeze(clone(built.log)), draft, now, config);
          expect(result).toMatchObject({ ok: false, error: { code: 'E-TRANSITION-DENIED' } });
        }
      }),
      fcConfig(),
    );
  });
});

describe('case machine: deadlines (P15, R10.5)', () => {
  test('foundation R10.5: an earlier dueAt is denied, an equal or later dueAt is accepted', () => {
    fc.assert(
      fc.property(
        builtArb(),
        fc.integer({ min: 0, max: 1_000_000 }),
        fc.integer({ min: 1, max: 1_000_000 }),
        ({ config, built }, base, delta) => {
          const end = must(built.states[built.states.length - 1]);
          fc.pre(isLive(end.phase));
          const at = (built.times[built.times.length - 1] ?? 0) + 1;
          const seeded = forgeLog(
            [
              {
                id: 'seed-dl',
                type: 'DEADLINE_SET',
                payload: { deadlineId: 'dl.probe', dueAt: base },
              },
            ],
            [at],
            built.log,
          );
          const set = (dueAt: number): ReturnType<typeof applyAction> =>
            applyAction(
              deepFreeze(clone(seeded)),
              { id: 'probe-dl', type: 'DEADLINE_SET', payload: { deadlineId: 'dl.probe', dueAt } },
              at + 1,
              config,
            );
          if (base - delta >= 0) {
            expect(set(base - delta)).toMatchObject({
              ok: false,
              error: { code: 'E-TRANSITION-DENIED' },
            });
          }
          expect(set(base).ok).toBe(true);
          const later = set(base + delta);
          expect(later.ok).toBe(true);
          if (!later.ok) return;
          const state = reduceCase(later.value, config);
          expect(state.ok).toBe(true);
          if (!state.ok) return;
          expect(state.value.deadlines['dl.probe']).toBe(base + delta);
        },
      ),
      fcConfig(),
    );
  });
});

describe('case machine: phases (P17, R10.1, R10.4, R10.7, R10.8, R10.10)', () => {
  test('foundation R10.10: phase rank never decreases along a log and phases match the model', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        let previous = -1;
        for (let k = 0; k <= built.log.length; k += 1) {
          const state = reduceCase(built.log.slice(0, k), config);
          expect(state.ok).toBe(true);
          if (!state.ok) return;
          const expected = must(built.states[k]);
          expect(state.value.phase).toBe(expected.phase);
          const rank = RANK[state.value.phase];
          expect(rank).toBeGreaterThanOrEqual(previous);
          previous = rank;
        }
      }),
      fcConfig(),
    );
  });

  test('foundation R10.4: the phase is BOUND exactly when all critical steps are done', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        const critical = config.steps.filter((s) => s.critical).map((s) => s.id);
        for (let k = 0; k <= built.log.length; k += 1) {
          const state = reduceCase(built.log.slice(0, k), config);
          expect(state.ok).toBe(true);
          if (!state.ok) return;
          const allCritical = critical.every((id) => state.value.completedSteps.includes(id));
          const phase = state.value.phase;
          if (phase === 'GOLDEN_HOUR' || phase === 'BOUND') {
            expect(phase === 'BOUND').toBe(allCritical);
          }
          if (phase === 'TRACKING') expect(allCritical).toBe(true);
        }
      }),
      fcConfig(),
    );
  });

  test('foundation R10.7: CLOSED denies every action and leaves the log unchanged', () => {
    fc.assert(
      fc.property(
        builtArb(),
        draftBodyArb,
        fc.nat({ max: 1_000_000 }),
        ({ config, built }, body, dt) => {
          const end = must(built.states[built.states.length - 1]);
          fc.pre(isLive(end.phase));
          const at = (built.times[built.times.length - 1] ?? 0) + 1;
          const closed = forgeLog(
            [{ id: 'closing', type: 'CASE_CLOSED', payload: { reason: 'user_closed' } }],
            [at],
            built.log,
          );
          const before = clone(closed);
          const frozen = deepFreeze(clone(closed));
          const draft = { id: 'probe-closed', ...body } as EventDraft;
          const result = applyAction(frozen, draft, at + dt, config);
          expect(result).toMatchObject({ ok: false, error: { code: 'E-TRANSITION-DENIED' } });
          expect(frozen).toEqual(before);
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R10.8: TRACKING_STARTED is accepted only in BOUND', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        const end = must(built.states[built.states.length - 1]);
        const now = (built.times[built.times.length - 1] ?? 0) + 1;
        const draft: EventDraft = { id: 'probe-track', type: 'TRACKING_STARTED', payload: {} };
        const result = applyAction(deepFreeze(clone(built.log)), draft, now, config);
        expect(result.ok).toBe(end.phase === 'BOUND');
        if (!result.ok) expect(result.error.code).toBe('E-TRANSITION-DENIED');
      }),
      fcConfig(),
    );
  });

  test('foundation R10.1: an action outside the transition table is denied (open twice, act before open)', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        const end = must(built.states[built.states.length - 1]);
        const now = (built.times[built.times.length - 1] ?? 0) + 1;
        const open: EventDraft = {
          id: 'probe-open',
          type: 'CASE_OPENED',
          payload: { country: 'IN', packVersion: 'demo-1' },
        };
        const fact: EventDraft = {
          id: 'probe-fact',
          type: 'FACT_CONFIRMED',
          payload: { key: 'utr', value: 'DEMO-1' },
        };
        const opened = applyAction(deepFreeze(clone(built.log)), open, now, config);
        expect(opened.ok).toBe(end.phase === 'NOT_STARTED');
        const factResult = applyAction(deepFreeze(clone(built.log)), fact, now, config);
        expect(factResult.ok).toBe(isLive(end.phase));
      }),
      fcConfig(),
    );
  });
});

describe('case machine: denied and invalid actions (P18, R10.9, R14.1, R14.2)', () => {
  test('foundation R14.2: every denied action returns a code from CORE_ERROR_CODES and the log is unchanged', () => {
    fc.assert(
      fc.property(builtArb(), fc.nat(), ({ config, built }, pick) => {
        const end = must(built.states[built.states.length - 1]);
        const options = illegalDrafts(end, config);
        const bad = must(options[pick % options.length]);
        const before = clone(built.log);
        const frozen = deepFreeze(clone(built.log));
        const result = applyAction(
          frozen,
          bad,
          (built.times[built.times.length - 1] ?? 0) + 1,
          config,
        );
        expect(result.ok).toBe(false);
        if (result.ok) return;
        expect(CORE_ERROR_CODES).toContain(result.error.code);
        expect(Object.keys(result.error).every((k) => ['code', 'index', 'path'].includes(k))).toBe(
          true,
        );
        expect(frozen).toEqual(before);
      }),
      fcConfig(),
    );
  });

  test('foundation R10.9: an invalid or conflicting draft returns a listed code and leaves the log unchanged', () => {
    fc.assert(
      fc.property(builtArb(), fc.boolean(), ({ config, built }, unknownType) => {
        const bad = (unknownType
          ? { id: 'bad-1', type: 'LOAN_APPROVED', payload: {} }
          : {
              id: 'bad-2',
              type: 'TRACKING_STARTED',
              payload: { extra: 'x' },
            }) as unknown as EventDraft;
        const conflict: EventDraft = {
          id: 'evt-0',
          type: 'FACT_CONFIRMED',
          payload: { key: 'utr', value: 'DEMO-CONFLICT' },
        };
        for (const draft of built.log.length > 0 ? [bad, conflict] : [bad]) {
          const before = clone(built.log);
          const frozen = deepFreeze(clone(built.log));
          const result = applyAction(frozen, draft, 9_000_000, config);
          expect(result.ok).toBe(false);
          if (result.ok) return;
          expect(CORE_ERROR_CODES).toContain(result.error.code);
          expect(frozen).toEqual(before);
        }
        if (built.log.length > 0) {
          const r = applyAction(built.log, conflict, 9_000_000, config);
          expect(r).toMatchObject({ ok: false, error: { code: 'E-EVENT-CONFLICT' } });
        }
      }),
      fcConfig(),
    );
  });

  test('foundation R10.2: a fresh valid draft is accepted exactly when the reference model allows it', () => {
    fc.assert(
      fc.property(builtArb(), draftBodyArb, ({ config, built }, body) => {
        const end = must(built.states[built.states.length - 1]);
        const now = (built.times[built.times.length - 1] ?? 0) + 1;
        const draft = { id: 'probe-fresh', ...body } as EventDraft;
        const frozen = deepFreeze(clone(built.log));
        const before = clone(built.log);
        const result = applyAction(frozen, draft, now, config);
        const expected = modelStep(end, draft, now, config);
        expect(result.ok).toBe(expected !== null);
        if (!result.ok) {
          expect(result.error.code).toBe('E-TRANSITION-DENIED');
          expect(frozen).toEqual(before);
        }
      }),
      fcConfig(),
    );
  });
});
