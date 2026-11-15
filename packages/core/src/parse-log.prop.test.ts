// P9 (export/import round trip, never throws) and P20 (no leak) for parseLog.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { clone, draftRunArb, forgeLog } from '../../../test/log-fixtures';
import type { CaseEvent } from './case-event';
import { parseLog } from './parse-log';

const logArb = draftRunArb(8).map((r) => forgeLog(r.drafts, r.times));

describe('parseLog (P9)', () => {
  test('foundation R8.10: a valid log survives a JSON round trip unchanged', () => {
    fc.assert(
      fc.property(logArb, (log) => {
        expect(parseLog(JSON.parse(JSON.stringify(log)))).toEqual({ ok: true, value: log });
      }),
      fcConfig(),
    );
  });

  test('foundation R8.10: anything that is not a log returns an error and never throws', () => {
    fc.assert(
      fc.property(fc.anything(), (x) => {
        const r = parseLog(x);
        if (Array.isArray(x) && x.length === 0) expect(r.ok).toBe(true);
        else expect(r.ok).toBe(false);
      }),
      fcConfig(),
    );
    for (const x of [null, undefined, 5, 'log', {}, [null], [1, 2], [[]], [{}]]) {
      expect(parseLog(x)).toMatchObject({ ok: false });
    }
  });

  test('foundation R8.10: a tampered import is E-CHAIN-BROKEN; a malformed one is E-EVENT-INVALID', () => {
    fc.assert(
      fc.property(logArb, fc.nat(), (log, pick) => {
        fc.pre(log.length > 0);
        const i = pick % log.length;
        const tampered = clone(log) as unknown as Record<string, unknown>[];
        (tampered[i] as Record<string, unknown>)['at'] = (log[i] as CaseEvent).at + 1;
        expect(parseLog(tampered)).toMatchObject({
          ok: false,
          error: { code: 'E-CHAIN-BROKEN', index: i },
        });

        const malformed = clone(log) as unknown as Record<string, unknown>[];
        (malformed[i] as Record<string, unknown>)['type'] = 'MONEY_BACK';
        expect(parseLog(malformed)).toMatchObject({
          ok: false,
          error: { code: 'E-EVENT-INVALID' },
        });
      }),
      fcConfig(),
    );
  });

  test('foundation R8.10: the parsed log is a copy, not the input', () => {
    const log = forgeLog([{ id: 'e0', type: 'TRACKING_STARTED', payload: {} }], [1]);
    const input = clone(log);
    const r = parseLog(input);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value).not.toBe(input);
      expect(r.value[0]).not.toBe(input[0]);
    }
  });
});

describe('parseLog: errors leak nothing (P20)', () => {
  test('foundation R14.3: no error contains text from the import', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z0-9]{6,12}$/), (tail) => {
        const canary = `CANARY-${tail}`;
        const log = forgeLog(
          [{ id: 'e0', type: 'FACT_CONFIRMED', payload: { key: 'utr', value: 'DEMO-1' } }],
          [1],
        );
        const tampered = clone(log) as unknown as { payload: Record<string, unknown> }[];
        (tampered[0] as { payload: Record<string, unknown> }).payload['value'] = canary;
        const malformed = [{ ...clone(log)[0], [canary]: canary }];
        const typed = [{ ...clone(log)[0], id: canary + ' bad' }];
        for (const input of [tampered, malformed, typed, [canary], { [canary]: canary }]) {
          const r = parseLog(input);
          expect(r.ok).toBe(false);
          expect(JSON.stringify(r)).not.toContain(canary);
        }
      }),
      fcConfig(),
    );
  });
});
