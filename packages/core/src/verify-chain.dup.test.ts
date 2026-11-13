// Wave 7 fix list items 1 and 2 (grim-judge): duplicate ids and non-array input.
// Guards the wave 7 fix: verifyChain rejects a chained log that repeats an id,
// and it fails closed (no throw, no ok) for input that is not an array.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { draftRunArb, forgeLog } from '../../../test/log-fixtures';
import type { CaseLog, EventDraft } from './case-event';
import type { MachineConfig } from './machine-config';
import { parseLog } from './parse-log';
import { reduceCase } from './reduce-case';
import { verifyChain } from './verify-chain';

const config: MachineConfig = {
  steps: [{ id: 'step.0', critical: true, requires: [] }],
  helpline: {
    label: 'Demo helpline',
    number: '0000',
    sourceUrl: 'https://example.org/demo',
    asOf: '2026-11-13',
  },
};

const open = (id: string): EventDraft => ({
  id,
  type: 'CASE_OPENED',
  payload: { country: 'IN', packVersion: 'demo-1' },
});
const fact = (id: string, value: string): EventDraft => ({
  id,
  type: 'FACT_CONFIRMED',
  payload: { key: 'utr', value },
});

/** A validly chained log where event 2 repeats the id of event 0. */
const dupLog = (): CaseLog =>
  forgeLog([open('evt-a'), fact('evt-b', 'DEMO-1'), fact('evt-a', 'DEMO-2')], [1, 2, 3]);

describe('verifyChain: duplicate ids', () => {
  test('foundation R8.8: a validly chained log with a repeated id is rejected at the second occurrence', () => {
    const r = verifyChain(dupLog());
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe('E-EVENT-INVALID');
      expect(r.error.index).toBe(2);
    }
  });

  test('foundation R8.8: a repeat with identical type and payload is still rejected', () => {
    const log = forgeLog([fact('same', 'DEMO-1'), fact('same', 'DEMO-1')], [1, 2]);
    const r = verifyChain(log);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe('E-EVENT-INVALID');
      expect(r.error.index).toBe(1);
    }
  });

  test('foundation R8.10: parseLog rejects the same log with the same code and index', () => {
    const r = parseLog(JSON.parse(JSON.stringify(dupLog())));
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe('E-EVENT-INVALID');
      expect(r.error.index).toBe(2);
    }
  });

  test('foundation R9.1: reduceCase rejects the same log with the same code and index', () => {
    const r = reduceCase(dupLog(), config);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe('E-EVENT-INVALID');
      expect(r.error.index).toBe(2);
    }
  });

  test('foundation R8.8: any chained log with an id repeated at i<j reports index j', () => {
    const run = draftRunArb(8).filter((r) => r.drafts.length >= 2);
    fc.assert(
      fc.property(run, fc.nat(), fc.nat(), ({ drafts, times }, a, b) => {
        const n = drafts.length;
        const i = a % (n - 1);
        const j = i + 1 + (b % (n - 1 - i));
        const dup = drafts.map((d, k) =>
          k === j ? { ...d, id: (drafts[i] as EventDraft).id } : d,
        );
        const log = forgeLog(dup, times);
        const r = verifyChain(log);
        expect(r.ok).toBe(false);
        if (!r.ok) {
          expect(r.error.code).toBe('E-EVENT-INVALID');
          expect(r.error.index).toBe(j);
        }
      }),
      fcConfig(),
    );
  });
});

describe('verifyChain: input that is not an array', () => {
  const inputs: readonly [string, unknown][] = [
    ['null', null],
    ['undefined', undefined],
    ['plain object', {}],
    ['string', 'abc'],
    ['empty string', ''],
    ['number', 5],
    ['array-like with length 0', { length: 0 }],
    ['array-like with entries', { length: 1, 0: {} }],
  ];

  test.each(inputs)(
    'foundation R8.8: %s returns E-CHAIN-BROKEN and does not throw',
    (_n, input) => {
      let r: ReturnType<typeof verifyChain> | undefined;
      expect(() => {
        r = verifyChain(input as CaseLog);
      }).not.toThrow();
      expect(r?.ok).toBe(false);
      if (r !== undefined && !r.ok) expect(r.error.code).toBe('E-CHAIN-BROKEN');
    },
  );
});
