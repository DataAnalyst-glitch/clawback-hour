// hero-path R5.1, R5.2, R5.5 (task 8.1): sealView as examples. Logs are built with core's own appendEvent.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   sealView(log: CaseLog): SealView
//   SealView { head: string; count: number; code: 'OK' | 'E-CHAIN-BROKEN' | 'E-EVENT-INVALID' }
//   head = core headHash(log) (64 hex, or the genesis value for an empty log); code = verifyChain(log) result.
import {
  GENESIS_HASH,
  appendEvent,
  verifyChain,
  type CaseLog,
  type EventDraft,
} from '@clawback/core';
import { expect, test } from 'vitest';
import { isBroken, sealView } from './seal-view';

const CANARY = 'CANARY-SEAL-7731';

function build(drafts: readonly EventDraft[]): CaseLog {
  let log: CaseLog = [];
  drafts.forEach((draft, index) => {
    const next = appendEvent(log, draft, 1000 + index);
    if (!next.ok) throw new Error(`fixture event ${String(index)} was refused`);
    log = next.value;
  });
  return log;
}

const THREE: readonly EventDraft[] = [
  { id: 'open-1', type: 'CASE_OPENED', payload: { country: 'IN', packVersion: '1.0.0' } },
  { id: 'step-tell', type: 'STEP_COMPLETED', payload: { stepId: 'tell' } },
  { id: 'fact-2', type: 'FACT_CONFIRMED', payload: { key: 'ack_ref', value: CANARY } },
];

function broken(log: CaseLog, index: number): CaseLog {
  return log.map((event, i) => (i === index ? { ...event, at: event.at + 1 } : event));
}

test('hero-path R5.1: an empty log has the genesis value, zero events and a passing check', () => {
  expect(sealView([])).toEqual({ head: GENESIS_HASH, count: 0, code: 'OK' });
  expect(GENESIS_HASH).toBe('0'.repeat(64));
});

test('hero-path R5.1: the head is the last event hash, 64 hex characters, and the count is the length', () => {
  const log = build(THREE);
  const view = sealView(log);
  expect(view.head).toBe(log[2]?.hash);
  expect(view.head).toMatch(/^[0-9a-f]{64}$/);
  expect(view.count).toBe(3);
});

test('hero-path R5.2: a valid log checks OK', () => {
  const log = build(THREE);
  expect(verifyChain(log).ok).toBe(true);
  expect(sealView(log).code).toBe('OK');
});

test('hero-path R5.2: an edited event gives E-CHAIN-BROKEN, whichever event was edited', () => {
  const log = build(THREE);
  for (const index of [0, 1, 2]) {
    const view = sealView(broken(log, index));
    expect(view.code, String(index)).toBe('E-CHAIN-BROKEN');
    expect(view.count).toBe(3);
  }
});

test('hero-path R5.2: a broken log never puts event contents in the view', () => {
  const view = sealView(broken(build(THREE), 2));
  expect(JSON.stringify(view)).not.toContain(CANARY);
  expect(Object.keys(view).sort()).toEqual(['code', 'count', 'head']);
});

test('hero-path R5.2: a valid log does not put event contents in the view either', () => {
  expect(JSON.stringify(sealView(build(THREE)))).not.toContain(CANARY);
});

test('hero-path R5.1: the log is not changed and the view repeats', () => {
  const log = build(THREE);
  const before = structuredClone(log);
  const first = sealView(log);
  expect(sealView(log)).toEqual(first);
  expect(log).toEqual(before);
});

test('seal-crack R1.1: isBroken is true for E-CHAIN-BROKEN and E-EVENT-INVALID', () => {
  expect(isBroken({ head: GENESIS_HASH, count: 1, code: 'E-CHAIN-BROKEN' })).toBe(true);
  expect(isBroken({ head: GENESIS_HASH, count: 1, code: 'E-EVENT-INVALID' })).toBe(true);
});

test('seal-crack R1.3: isBroken is false for OK', () => {
  expect(isBroken({ head: GENESIS_HASH, count: 0, code: 'OK' })).toBe(false);
  expect(isBroken(sealView(build(THREE)))).toBe(false);
});

test('seal-crack R1.1: an edited real log is broken', () => {
  expect(isBroken(sealView(broken(build(THREE), 1)))).toBe(true);
});
