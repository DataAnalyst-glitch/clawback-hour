// hero-path R5.1, R5.2 (task 8.1): property tests for sealView over logs built with core's appendEvent.
// The oracle reads the last event hash directly and counts the array; verifyChain is the rule of record for
// "valid". Edge values from the factory-line D105 list are mixed into ids, text and times.
import {
  GENESIS_HASH,
  appendEvent,
  verifyChain,
  type CaseLog,
  type EventDraft,
} from '@clawback/core';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { isBroken, sealView } from './seal-view';

const CANARY = 'CANARY-SEAL-7731';
const TEXTS: readonly string[] = [
  CANARY,
  '',
  '__proto__',
  'constructor',
  '\u{1F680}\u{1F47B}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  'x'.repeat(100_000),
  'plain',
];
const TIMES: readonly number[] = [0, 1, 1000, Number.MAX_SAFE_INTEGER];

interface Spec {
  readonly kind: number;
  readonly text: string;
  readonly at: number;
  readonly id: string;
}

const spec: fc.Arbitrary<Spec> = fc.record({
  kind: fc.integer({ min: 0, max: 3 }),
  text: fc.oneof(fc.constantFrom(...TEXTS), fc.string({ maxLength: 30 })),
  at: fc.oneof(fc.constantFrom(...TIMES), fc.nat({ max: 1_000_000 })),
  id: fc.oneof(
    fc.constantFrom('', '__proto__', 'constructor', '\u{1F680}'),
    fc.string({ maxLength: 8 }),
  ),
});

function draftOf(s: Spec, index: number): EventDraft {
  const id = `e${String(index)}${/^[A-Za-z0-9_-]{0,20}$/.test(s.id) ? s.id : ''}`;
  switch (s.kind) {
    case 0:
      return { id, type: 'STEP_COMPLETED', payload: { stepId: s.text } };
    case 1:
      return { id, type: 'FACT_CONFIRMED', payload: { key: 'ack_ref', value: s.text } };
    case 2:
      return { id, type: 'DEADLINE_SET', payload: { deadlineId: s.text, dueAt: s.at } };
    default:
      return { id, type: 'CASE_CLOSED', payload: { reason: 'user_closed' } };
  }
}

/** Events the core refuses (bad text) are left out, so every log here is valid. */
function build(specs: readonly Spec[]): CaseLog {
  let log: CaseLog = [];
  specs.forEach((s, index) => {
    const next = appendEvent(log, draftOf(s, index), s.at);
    if (next.ok) log = next.value;
  });
  return log;
}

const logs = fc.array(spec, { maxLength: 8 }).map(build);

test('hero-path R5.1: P5 the head is the last event hash (or genesis), the count is the length, valid is OK', () => {
  fc.assert(
    fc.property(logs, (log) => {
      expect(verifyChain(log).ok).toBe(true);
      const view = sealView(log);
      const last = log.at(-1);
      expect(view.head).toBe(last === undefined ? GENESIS_HASH : last.hash);
      expect(view.head).toMatch(/^[0-9a-f]{64}$/);
      expect(view.count).toBe(log.length);
      expect(view.code).toBe('OK');
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R5.2: any edited event gives E-CHAIN-BROKEN and no event text reaches the view', () => {
  fc.assert(
    fc.property(logs, fc.nat({ max: 20 }), (log, pick) => {
      fc.pre(log.length > 0);
      const index = pick % log.length;
      const edited = log.map((e, i) => (i === index ? { ...e, at: e.at + 1 } : e));
      const view = sealView(edited);
      expect(view.code).toBe('E-CHAIN-BROKEN');
      expect(view.count).toBe(log.length);
      const text = JSON.stringify(view);
      for (const piece of TEXTS) if (piece.length > 3) expect(text.includes(piece)).toBe(false);
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R5.1: the view has exactly three keys and the log is not changed', () => {
  fc.assert(
    fc.property(logs, (log) => {
      const before = structuredClone(log);
      const view = sealView(log);
      expect(Object.keys(view).sort()).toEqual(['code', 'count', 'head']);
      expect(log).toEqual(before);
      expect(sealView(log)).toEqual(view);
    }),
    fcConfig(),
  );
}, 60_000);

// Fixed examples (D105). No seed is hard-coded.
test('hero-path R5.1: fixed example with the largest safe time and an emoji id', () => {
  const log = build([
    { kind: 2, text: 'due.one', at: Number.MAX_SAFE_INTEGER, id: '\u{1F680}' },
    { kind: 1, text: '\u{1F680}\u{1F47B}', at: 0, id: '' },
  ]);
  expect(log.length).toBeGreaterThanOrEqual(1);
  expect(sealView(log)).toEqual({ head: log.at(-1)?.hash, count: log.length, code: 'OK' });
});

test('seal-crack R1.1, R1.3, R1.4: Property 1 the mark shows if and only if verifyChain fails, never from contents', () => {
  fc.assert(
    fc.property(logs, fc.nat({ max: 20 }), fc.boolean(), (log, pick, edit) => {
      fc.pre(!edit || log.length > 0);
      const subject = edit
        ? log.map((e, i) => (i === pick % log.length ? { ...e, at: e.at + 1 } : e))
        : log;
      const view = sealView(subject);
      expect(isBroken(view)).toBe(!verifyChain(subject).ok);
      expect(isBroken(view)).toBe(view.code !== 'OK');
      expect(edit).toBe(isBroken(view));
    }),
    fcConfig(),
  );
}, 60_000);
