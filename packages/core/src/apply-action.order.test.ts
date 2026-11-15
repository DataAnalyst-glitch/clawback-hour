// Wave 7 fix list item 5: applyAction order is validateDraft, verifyChain, duplicate id check,
// reduceCase, decide, appendEvent (foundation R10.2, R10.9; design.md L207-211).
// Guards the wave 7 fix: the chain check runs before the duplicate check, so a tampered
// log plus a draft with an existing id returns E-CHAIN-BROKEN, not ok or E-EVENT-CONFLICT.
import { describe, expect, test } from 'vitest';
import { clone, forgeLog } from '../../../test/log-fixtures';
import type { CaseLog, EventDraft } from './case-event';
import { applyAction } from './apply-action';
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

const open: EventDraft = {
  id: 'evt-0',
  type: 'CASE_OPENED',
  payload: { country: 'IN', packVersion: 'demo-1' },
};
const validLog = (): CaseLog => forgeLog([open], [1000]);

function tamperedPayload(): CaseLog {
  const copy = clone(validLog()) as unknown as { payload: { packVersion: string } }[];
  (copy[0] as { payload: { packVersion: string } }).payload.packVersion = 'demo-2';
  return copy as unknown as CaseLog;
}

function tamperedHash(): CaseLog {
  const copy = clone(validLog()) as unknown as { hash: string }[];
  (copy[0] as { hash: string }).hash = 'a'.repeat(64);
  return copy as unknown as CaseLog;
}

describe('applyAction: order of checks', () => {
  test.each([
    ['payload', tamperedPayload],
    ['hash', tamperedHash],
  ])(
    'foundation R10.9: tampered %s plus a draft with the same id and content gives E-CHAIN-BROKEN',
    (_n, make) => {
      const log = make();
      let r: ReturnType<typeof applyAction> | undefined;
      expect(() => {
        r = applyAction(log, open, 2000, config);
      }).not.toThrow();
      expect(r?.ok).toBe(false);
      if (r !== undefined && !r.ok) expect(r.error.code).toBe('E-CHAIN-BROKEN');
    },
  );

  test.each([
    ['payload', tamperedPayload],
    ['hash', tamperedHash],
  ])(
    'foundation R10.9: tampered %s plus a draft with the same id and other content gives E-CHAIN-BROKEN',
    (_n, make) => {
      const other: EventDraft = {
        id: 'evt-0',
        type: 'CASE_OPENED',
        payload: { country: 'US', packVersion: 'demo-9' },
      };
      const r = applyAction(make(), other, 2000, config);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.code).toBe('E-CHAIN-BROKEN');
    },
  );

  test('foundation R10.2: a valid log and a same-content draft returns the log unchanged', () => {
    const log = validLog();
    const r = applyAction(log, open, 2000, config);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toEqual(log);
  });

  test('foundation R10.2: a valid log and a draft with the same id but other content gives E-EVENT-CONFLICT', () => {
    const other: EventDraft = {
      id: 'evt-0',
      type: 'CASE_OPENED',
      payload: { country: 'US', packVersion: 'demo-9' },
    };
    const r = applyAction(validLog(), other, 2000, config);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe('E-EVENT-CONFLICT');
  });
});
