// hero-path R5.3, R5.4 (P5, task 8.2): property tests for tamperCopy. Logs are built with core's appendEvent.
// Rules checked: a non-empty valid log's copy always fails verifyChain; the original equals a structuredClone
// taken before; the empty log gives an equal log; two calls agree. Edge values (D105) are in ids, text and times.
import { appendEvent, verifyChain, type CaseLog, type EventDraft } from '@clawback/core';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { runTamperDemo, tamperCopy } from './tamper-copy';

const TEXTS: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '\u{1F680}\u{1F47B}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  'x'.repeat(100_000),
  'plain',
  'a.b-c',
];
const TIMES: readonly number[] = [0, 1, 1000, Number.MAX_SAFE_INTEGER];

interface Spec {
  readonly kind: number;
  readonly text: string;
  readonly at: number;
}

const spec: fc.Arbitrary<Spec> = fc.record({
  kind: fc.integer({ min: 0, max: 3 }),
  text: fc.oneof(fc.constantFrom(...TEXTS), fc.string({ maxLength: 30 })),
  at: fc.oneof(fc.constantFrom(...TIMES), fc.nat({ max: 1_000_000 })),
});

function draftOf(s: Spec, index: number): EventDraft {
  const id = `e${String(index)}`;
  switch (s.kind) {
    case 0:
      return { id, type: 'STEP_COMPLETED', payload: { stepId: s.text } };
    case 1:
      return { id, type: 'FACT_CONFIRMED', payload: { key: 'utr', value: s.text } };
    case 2:
      return { id, type: 'DEADLINE_SET', payload: { deadlineId: s.text, dueAt: s.at } };
    default:
      return { id, type: 'CASE_CLOSED', payload: { reason: 'resolved' } };
  }
}

/** Drafts the core refuses are left out, so every log built here is valid. */
function build(specs: readonly Spec[]): CaseLog {
  let log: CaseLog = [];
  specs.forEach((s, index) => {
    const next = appendEvent(log, draftOf(s, index), s.at);
    if (next.ok) log = next.value;
  });
  return log;
}

const logs = fc.array(spec, { maxLength: 8 }).map(build);

test('hero-path R5.3: P5 for any non-empty valid log, verifyChain of the copy fails', () => {
  fc.assert(
    fc.property(logs, (log) => {
      fc.pre(log.length > 0);
      expect(verifyChain(log).ok).toBe(true);
      const result = verifyChain(tamperCopy(log));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('E-CHAIN-BROKEN');
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R5.3: P5 the original is deep-equal to a clone taken before and still verifies', () => {
  fc.assert(
    fc.property(logs, (log) => {
      const before = structuredClone(log);
      tamperCopy(log);
      runTamperDemo(log);
      expect(log).toEqual(before);
      expect(verifyChain(log).ok).toBe(true);
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R5.3: P5 only the first event changes, and only its time, by exactly 1', () => {
  fc.assert(
    fc.property(logs, (log) => {
      fc.pre(log.length > 0);
      const copy = tamperCopy(log);
      expect(copy).toHaveLength(log.length);
      expect(copy[0]).toEqual({ ...log[0], at: (log[0]?.at ?? 0) + 1 });
      expect(copy.slice(1)).toEqual(log.slice(1));
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R5.4: P5 two calls agree, and the demo result is the same each time', () => {
  fc.assert(
    fc.property(logs, (log) => {
      expect(tamperCopy(log)).toEqual(tamperCopy(log));
      const first = runTamperDemo(log);
      expect(runTamperDemo(log)).toEqual(first);
      if (log.length === 0) expect(first).toEqual({ kind: 'empty' });
      else expect(first).toEqual({ kind: 'done', copyPasses: false, originalPasses: true });
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R5.3: P5 the empty log gives an equal empty log', () => {
  expect(tamperCopy([])).toEqual([]);
});

// Fixed examples (D105). No seed is hard-coded.
test('hero-path R5.3: fixed example with an emoji fact and the largest safe time', () => {
  const log = build([
    { kind: 1, text: '\u{1F680}\u{1F47B}', at: Number.MAX_SAFE_INTEGER },
    { kind: 0, text: 'a.b-c', at: 0 },
  ]);
  expect(log.length).toBeGreaterThanOrEqual(1);
  expect(verifyChain(tamperCopy(log)).ok).toBe(false);
});

test('hero-path R5.3: fixed example with a 100,000 character text that the core refuses', () => {
  const log = build([
    { kind: 1, text: 'x'.repeat(100_000), at: 5 },
    { kind: 3, text: '', at: 6 },
  ]);
  expect(log).toHaveLength(1);
  expect(verifyChain(tamperCopy(log)).ok).toBe(false);
}, 60_000);
