// P4, P7, P8, P10 (appendEvent side) and P20 for the hash chain.
// Expected hashes come from the rule in foundation R8.3 (see test/log-fixtures.ts), not from appendEvent.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import {
  deepFreeze,
  draftBodyArb,
  draftRunArb,
  forgeLog,
  timeArb,
} from '../../../test/log-fixtures';
import { appendEvent } from './append-event';
import { GENESIS_HASH, type CaseLog, type EventDraft } from './case-event';

function mustAppend(log: CaseLog, d: EventDraft, now: number): CaseLog {
  const r = appendEvent(log, d, now);
  if (!r.ok) throw new Error(`unexpected ${r.error.code}`);
  return r.value;
}

describe('appendEvent: building a chain (P4)', () => {
  test('foundation R8.4: appending legal drafts gives the log the rules describe', () => {
    fc.assert(
      fc.property(draftRunArb(), ({ drafts, times }) => {
        let log: CaseLog = [];
        drafts.forEach((d, i) => {
          log = mustAppend(log, d, times[i] ?? 0);
        });
        // Rule R8.3 applied by hand: the same drafts forged and re-hashed give the same log.
        expect(log).toEqual(forgeLog(drafts, times));
        log.forEach((e, i) => {
          expect(e.seq).toBe(i);
          expect(e.v).toBe(1);
          expect(e.prevHash).toBe(i === 0 ? GENESIS_HASH : log[i - 1]?.hash);
        });
      }),
      fcConfig(),
    );
  });
});

describe('appendEvent: idempotency and conflict (P7)', () => {
  test('foundation R8.5: the same draft twice equals once', () => {
    fc.assert(
      fc.property(
        draftRunArb(5),
        draftBodyArb,
        timeArb,
        timeArb,
        ({ drafts, times }, body, t1, t2) => {
          const base = forgeLog(drafts, times);
          const draft = { id: 'fresh-id', ...body } as EventDraft;
          const once = mustAppend(base, draft, t1);
          const twice = mustAppend(once, draft, t2); // a later `now` must not matter
          expect(twice).toEqual(once);
          expect(once).toHaveLength(base.length + 1);
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R8.6: an existing id with different content is E-EVENT-CONFLICT', () => {
    fc.assert(
      fc.property(draftRunArb(5), timeArb, ({ drafts, times }, now) => {
        fc.pre(drafts.length > 0);
        const log = forgeLog(drafts, times);
        const first = drafts[0] as EventDraft;
        const other: EventDraft =
          first.type === 'CASE_CLOSED'
            ? { id: first.id, type: 'TRACKING_STARTED', payload: {} }
            : { id: first.id, type: 'CASE_CLOSED', payload: { reason: 'resolved' } };
        const r = appendEvent(log, other, now);
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error.code).toBe('E-EVENT-CONFLICT');
      }),
      fcConfig(),
    );
  });
});

describe('appendEvent: no mutation (P8)', () => {
  test('foundation R8.4: the input log is untouched and a rejected draft returns no log', () => {
    fc.assert(
      fc.property(draftRunArb(5), draftBodyArb, timeArb, ({ drafts, times }, body, now) => {
        const log = deepFreeze(forgeLog(drafts, times));
        const before = JSON.stringify(log);
        const ok = appendEvent(log, { id: 'next-id', ...body } as EventDraft, now);
        expect(ok.ok).toBe(true);
        const bad = appendEvent(log, { id: 'bad id!', ...body } as EventDraft, now);
        expect(bad.ok).toBe(false);
        expect('value' in bad).toBe(false);
        expect(JSON.stringify(log)).toBe(before);
      }),
      fcConfig(),
    );
  });
});

describe('appendEvent: invalid drafts (P10)', () => {
  const stepDraft = (extra: object): unknown => ({
    id: 'e1',
    type: 'STEP_COMPLETED',
    payload: { stepId: 'call.bank', ...extra },
  });
  const cases: [string, unknown][] = [
    ['unknown payload key', stepDraft({ extra: 1 })],
    ['unknown type', { id: 'e1', type: 'MONEY_BACK', payload: {} }],
    ['wrong payload type', { id: 'e1', type: 'STEP_COMPLETED', payload: { stepId: 7 } }],
    ['id with a space', { id: 'a b', type: 'TRACKING_STARTED', payload: {} }],
    ['id too long', { id: 'a'.repeat(65), type: 'TRACKING_STARTED', payload: {} }],
    ['empty id', { id: '', type: 'TRACKING_STARTED', payload: {} }],
    ['payload on empty-payload type', { id: 'e1', type: 'TRACKING_STARTED', payload: { x: 1 } }],
    [
      'fact value over 64 characters',
      { id: 'e1', type: 'FACT_CONFIRMED', payload: { key: 'utr', value: 'x'.repeat(65) } },
    ],
    [
      'fact value with a line break',
      { id: 'e1', type: 'FACT_CONFIRMED', payload: { key: 'utr', value: 'a\nb' } },
    ],
    [
      'unknown fact key',
      { id: 'e1', type: 'FACT_CONFIRMED', payload: { key: 'password', value: 'x' } },
    ],
    ['negative dueAt', { id: 'e1', type: 'DEADLINE_SET', payload: { deadlineId: 'd', dueAt: -1 } }],
    [
      'fractional dueAt',
      { id: 'e1', type: 'DEADLINE_SET', payload: { deadlineId: 'd', dueAt: 1.5 } },
    ],
    ['extra top-level key', { id: 'e1', type: 'TRACKING_STARTED', payload: {}, at: 5 }],
    ['not an object', 'hello'],
  ];

  test.each(cases)('foundation R8.7: %s is E-EVENT-INVALID', (_name, draft) => {
    const r = appendEvent([], draft as EventDraft, 1000);
    expect(r).toMatchObject({ ok: false, error: { code: 'E-EVENT-INVALID' } });
  });

  test('foundation R8.1: a bad `now` is E-EVENT-INVALID', () => {
    const draft: EventDraft = { id: 'e1', type: 'TRACKING_STARTED', payload: {} };
    for (const now of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53]) {
      expect(appendEvent([], draft, now)).toMatchObject({
        ok: false,
        error: { code: 'E-EVENT-INVALID' },
      });
    }
  });
});

describe('appendEvent: errors leak nothing (P20)', () => {
  test('foundation R14.3: no error contains text from the draft', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z0-9]{6,12}$/), (tail) => {
        const canary = `CANARY-${tail}`;
        const log = forgeLog(
          [{ id: 'e0', type: 'FACT_CONFIRMED', payload: { key: 'utr', value: 'DEMO-1' } }],
          [1],
        );
        const drafts: unknown[] = [
          {
            id: 'e1',
            type: 'FACT_CONFIRMED',
            payload: { key: 'utr', value: canary + 'x'.repeat(70) },
          },
          {
            id: 'e1',
            type: 'FACT_CONFIRMED',
            payload: { key: 'utr', value: canary, [canary]: canary },
          },
          { id: 'e0', type: 'FACT_CONFIRMED', payload: { key: 'utr', value: canary } }, // conflict
          { id: canary + ' x', type: 'TRACKING_STARTED', payload: {} },
          { [canary]: canary },
        ];
        for (const d of drafts) {
          const r = appendEvent(log, d as EventDraft, 1);
          expect(r.ok).toBe(false);
          expect(JSON.stringify(r)).not.toContain(canary);
        }
      }),
      fcConfig(),
    );
  });
});
