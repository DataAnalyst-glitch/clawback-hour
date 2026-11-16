// hero-path R5.3, R5.4 (task 8.2): tamperCopy and runTamperDemo as examples. Logs come from core's appendEvent.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   tamperCopy(log: CaseLog): CaseLog            structuredClone with the first event's `at` + 1 (design)
//   runTamperDemo(log: CaseLog): TamperDemo      pure; the screen stores the result in React state only
//   TamperDemo = { kind: 'empty' } | { kind: 'done'; copyPasses: boolean; originalPasses: boolean }
import { appendEvent, verifyChain, type CaseLog, type EventDraft } from '@clawback/core';
import { afterEach, expect, test, vi } from 'vitest';
import { runTamperDemo, tamperCopy } from './tamper-copy';

function build(drafts: readonly EventDraft[], at = 1000): CaseLog {
  let log: CaseLog = [];
  drafts.forEach((draft, index) => {
    const next = appendEvent(log, draft, at + index);
    if (!next.ok) throw new Error(`fixture event ${String(index)} was refused`);
    log = next.value;
  });
  return log;
}

const THREE: readonly EventDraft[] = [
  { id: 'open-1', type: 'CASE_OPENED', payload: { country: 'IN', packVersion: '1.0.0' } },
  { id: 'step-tell', type: 'STEP_COMPLETED', payload: { stepId: 'tell' } },
  { id: 'fact-2', type: 'FACT_CONFIRMED', payload: { key: 'ack_ref', value: 'ACK-77-AB' } },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

test('hero-path R5.3: the copy of a valid log fails verifyChain with E-CHAIN-BROKEN at event 0', () => {
  const log = build(THREE);
  expect(verifyChain(log).ok).toBe(true);
  const result = verifyChain(tamperCopy(log));
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.error.code).toBe('E-CHAIN-BROKEN');
    expect(result.error.index).toBe(0);
  }
});

test('hero-path R5.3: only the first event time moves, by exactly 1; the rest is a plain clone', () => {
  const log = build(THREE);
  const copy = tamperCopy(log);
  expect(copy).toHaveLength(3);
  expect(copy[0]).toEqual({ ...log[0], at: (log[0]?.at ?? 0) + 1 });
  expect(copy[1]).toEqual(log[1]);
  expect(copy[2]).toEqual(log[2]);
});

test('hero-path R5.3: the copy shares no object with the original', () => {
  const log = build(THREE);
  const copy = tamperCopy(log);
  expect(copy).not.toBe(log);
  for (let i = 0; i < log.length; i += 1) {
    expect(copy[i]).not.toBe(log[i]);
    expect(copy[i]?.payload).not.toBe(log[i]?.payload);
  }
});

test('hero-path R5.3: the original is equal to a clone taken before and still verifies', () => {
  const log = build(THREE);
  const before = structuredClone(log);
  tamperCopy(log);
  expect(log).toEqual(before);
  expect(verifyChain(log).ok).toBe(true);
});

test('hero-path R5.3: a one-event log is also refused after the change', () => {
  const log = build(THREE.slice(0, 1));
  expect(verifyChain(tamperCopy(log)).ok).toBe(false);
});

test('hero-path R5.3: an empty log gives an equal empty log', () => {
  expect(tamperCopy([])).toEqual([]);
});

test('hero-path R5.3: a time at the largest safe integer still fails the check', () => {
  const log = build(THREE, Number.MAX_SAFE_INTEGER - 2);
  expect(verifyChain(log).ok).toBe(true);
  expect(verifyChain(tamperCopy(log)).ok).toBe(false);
});

test('hero-path R5.4: two taps give the same copy and the same result', () => {
  const log = build(THREE);
  expect(tamperCopy(log)).toEqual(tamperCopy(log));
  expect(runTamperDemo(log)).toEqual(runTamperDemo(log));
});

test('hero-path R5.4: the demo writes nothing to local or session storage', () => {
  const setItem = vi.fn();
  const removeItem = vi.fn();
  const clear = vi.fn();
  const getItem = vi.fn(() => null);
  const store = { setItem, removeItem, clear, getItem, length: 0, key: () => null };
  vi.stubGlobal('localStorage', store);
  vi.stubGlobal('sessionStorage', store);
  const log = build(THREE);
  tamperCopy(log);
  runTamperDemo(log);
  runTamperDemo(log);
  expect(setItem).not.toHaveBeenCalled();
  expect(removeItem).not.toHaveBeenCalled();
  expect(clear).not.toHaveBeenCalled();
});

test('hero-path R5.3: the demo says the copy fails and the original passes', () => {
  expect(runTamperDemo(build(THREE))).toEqual({
    kind: 'done',
    copyPasses: false,
    originalPasses: true,
  });
});

test('hero-path R5.3: the demo on an empty log is "empty" and the button stays off', () => {
  expect(runTamperDemo([])).toEqual({ kind: 'empty' });
});

test('hero-path R5.3: the demo does not hide a real problem: a broken original does not pass', () => {
  const log = build(THREE);
  const edited = log.map((e, i) => (i === 1 ? { ...e, at: e.at + 1 } : e));
  const result = runTamperDemo(edited);
  expect(result).toMatchObject({ kind: 'done', originalPasses: false });
});

test('hero-path R5.4: the demo leaves the original log unchanged', () => {
  const log = build(THREE);
  const before = structuredClone(log);
  runTamperDemo(log);
  expect(log).toEqual(before);
});
