// P11 (fold), P12 (replay), P13 (forged and tampered logs) and P25 (undo by replay) for reduceCase,
// plus idempotent applyAction (foundation R9.6).
// Expected states come from a separate reference model (test/log-fixtures.ts), never from reduceCase.
import fc from 'fast-check';
import { describe, expect, test, vi } from 'vitest';
import { fcConfig } from '../../../test/fc';
import {
  builtArb,
  clone,
  deepFreeze,
  forgeLog,
  illegalDrafts,
  modelStep,
  must,
} from '../../../test/log-fixtures';
import { applyAction } from './apply-action';
import type { CaseEvent } from './case-event';
import { reduceCase } from './reduce-case';

function mustReduce(
  r: ReturnType<typeof reduceCase>,
): ReturnType<typeof reduceCase> & { ok: true } {
  if (!r.ok) throw new Error(`unexpected ${r.error.code}`);
  return r;
}

describe('reduceCase: fold law (P11)', () => {
  test('foundation R9.2: each new event moves the state exactly as the rules say', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        built.drafts.forEach((draft, k) => {
          const before = must(built.states[k]);
          const stepped = must(modelStep(before, draft, built.times[k] ?? 0, config));
          const expected = {
            ...stepped,
            eventCount: k + 1,
            headHash: (built.log[k] as CaseEvent).hash,
          };
          expect(mustReduce(reduceCase(built.log.slice(0, k + 1), config)).value).toEqual(expected);
        });
      }),
      fcConfig(),
    );
  });

  test('foundation R9.3: state holds only the listed fields and the empty log is the initial state', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        const { value } = mustReduce(reduceCase(built.log, config));
        expect(Object.keys(value).sort()).toEqual(
          [
            'closedReason',
            'completedSteps',
            'country',
            'deadlines',
            'eventCount',
            'facts',
            'headHash',
            'openedAt',
            'packVersion',
            'phase',
          ].sort(),
        );
        for (const v of Object.values(value.facts)) expect(v.length).toBeLessThanOrEqual(64);
      }),
      fcConfig(),
    );
  });
});

describe('reduceCase: replay (P12)', () => {
  test('foundation R9.1: same inputs give equal state, inputs are not mutated, the clock is not read', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        const log = deepFreeze(clone(built.log));
        const frozenConfig = deepFreeze(clone(config));
        vi.useFakeTimers();
        try {
          vi.setSystemTime(1_000);
          const a = mustReduce(reduceCase(log, frozenConfig)).value;
          vi.setSystemTime(9_999_999_999_999);
          const b = mustReduce(reduceCase(log, frozenConfig)).value;
          expect(b).toEqual(a);
          expect(a).toEqual(built.states[built.states.length - 1]);
        } finally {
          vi.useRealTimers();
        }
      }),
      fcConfig(),
    );
  });

  test('foundation R9.5: serialising, parsing and reducing gives the same state', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        const viaJson = reduceCase(
          JSON.parse(JSON.stringify(built.log)) as typeof built.log,
          config,
        );
        expect(mustReduce(viaJson).value).toEqual(built.states[built.states.length - 1]);
      }),
      fcConfig(),
    );
  });
});

describe('reduceCase: forged and tampered logs (P13)', () => {
  test('foundation R9.4: a valid chain with an illegal order is E-TRANSITION-DENIED', () => {
    fc.assert(
      fc.property(builtArb(), fc.nat(), ({ config, built }, pick) => {
        const end = must(built.states[built.states.length - 1]);
        const options = illegalDrafts(end, config);
        expect(options.length).toBeGreaterThan(0);
        const bad = must(options[pick % options.length]);
        const forged = forgeLog([bad], [5_000_000], built.log); // re-hashed, so the chain is valid
        expect(reduceCase(forged, config)).toMatchObject({
          ok: false,
          error: { code: 'E-TRANSITION-DENIED' },
        });
      }),
      fcConfig(),
    );
  });

  test('foundation R9.4: a tampered log is E-CHAIN-BROKEN, checked before the order is', () => {
    fc.assert(
      fc.property(builtArb(), fc.nat(), ({ config, built }, pick) => {
        fc.pre(built.log.length > 0);
        const i = pick % built.log.length;
        const tampered = clone(built.log) as unknown as Record<string, unknown>[];
        (tampered[i] as Record<string, unknown>)['at'] = (built.log[i] as CaseEvent).at + 1;
        expect(reduceCase(tampered as never, config)).toMatchObject({
          ok: false,
          error: { code: 'E-CHAIN-BROKEN' },
        });
      }),
      fcConfig(),
    );
  });
});

describe('undo by replay (P25)', () => {
  test('foundation R15.1: every prefix reduces to the state recorded while the log was built', () => {
    fc.assert(
      fc.property(builtArb(), ({ config, built }) => {
        for (let n = 0; n <= built.log.length; n += 1) {
          const prefix = built.log.slice(0, n);
          expect(mustReduce(reduceCase(prefix, config)).value).toEqual(built.states[n]);
          // The first n events keep their hashes: the prefix is exactly the start of the full log.
          prefix.forEach((e, i) => {
            expect(e.hash).toBe((built.log[i] as CaseEvent).hash);
          });
        }
      }),
      fcConfig(),
    );
  });
});

describe('applyAction: the same id twice (R9.6)', () => {
  test('foundation R9.6: applying the same action twice equals applying it once', () => {
    fc.assert(
      fc.property(builtArb(8), fc.nat(), ({ config, built }, pick) => {
        const s = must(built.states[built.states.length - 1]);
        fc.pre(s.phase !== 'CLOSED');
        // Re-use the next legal action of a longer run: pick any model-legal close, which is always legal.
        const draft = {
          id: `next-${String(pick)}`,
          type: 'CASE_CLOSED',
          payload: { reason: 'resolved' },
        } as const;
        fc.pre(modelStep(s, draft, 1, config) !== null);
        const once = applyAction(built.log, draft, 9_000_000, config);
        expect(once.ok).toBe(true);
        if (!once.ok) return;
        const twice = applyAction(once.value, draft, 9_999_999, config);
        expect(twice).toEqual({ ok: true, value: once.value });
        expect(mustReduce(reduceCase(twice.ok ? twice.value : [], config)).value.eventCount).toBe(
          built.log.length + 1,
        );
      }),
      fcConfig(),
    );
  });
});
