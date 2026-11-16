// judge-board R3.1 to R3.5: the sample tamper check on demo/cases/hero-golden-hour.json (fictional data).
// The reference for the event count is the JSON file itself, read here. parseLog from core decides what is a
// valid log; an empty log has nothing to seal, so it is "invalid".
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { runSampleTamper, runSampleTamperOf } from './tamper-sample';

const SAMPLE_PATH = fileURLToPath(
  new URL('../../../../demo/cases/hero-golden-hour.json', import.meta.url),
);
const SAMPLE = JSON.parse(readFileSync(SAMPLE_PATH, 'utf8')) as { log: unknown[] };

test('judge-board R3.1 R3.2: the sample gives done, the copy fails and the original passes', () => {
  const result = runSampleTamper();
  expect(result.kind).toBe('done');
  if (result.kind === 'done') {
    expect(result.copyPasses).toBe(false);
    expect(result.originalPasses).toBe(true);
  }
});

test('judge-board R3.5: the event count is the length of the log in the sample file', () => {
  expect(SAMPLE.log.length).toBeGreaterThan(0);
  const result = runSampleTamper();
  expect(result.kind === 'done' ? result.events : -1).toBe(SAMPLE.log.length);
});

test('judge-board R3.1: the sample read from disk gives the same result as runSampleTamper', () => {
  expect(runSampleTamperOf(structuredClone(SAMPLE))).toEqual(runSampleTamper());
});

test('judge-board R3.3: the input is not changed and a second run gives the same result', () => {
  const raw = structuredClone(SAMPLE);
  const before = structuredClone(raw);
  const first = runSampleTamperOf(raw);
  expect(raw).toEqual(before);
  expect(runSampleTamperOf(raw)).toEqual(first);
});

test('judge-board R3.4: input that is not an object with a log gives invalid', () => {
  const bad: readonly unknown[] = [
    undefined,
    null,
    5,
    -0,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    '',
    'log',
    true,
    [],
    {},
    { log: 5 },
    { log: null },
    { log: 'x' },
    { log: {} },
    { log: [] },
    { log: [{}] },
    { log: [null] },
    { log: [[]] },
    { log: [[[[[[]]]]]] },
    { '': 1 },
    { constructor: { log: [] } },
    JSON.parse('{"__proto__": {"log": []}}') as unknown,
    JSON.parse('{"__proto__": {"log": 5}}') as unknown,
  ];
  for (const raw of bad) {
    expect(runSampleTamperOf(raw), JSON.stringify(raw)).toEqual({ kind: 'invalid' });
  }
});

test('judge-board R3.4: a log with one event changed is invalid, not a pass', () => {
  const raw = structuredClone(SAMPLE);
  const first = raw.log[1] as { at: number };
  first.at += 1;
  expect(runSampleTamperOf(raw)).toEqual({ kind: 'invalid' });
});

test('judge-board R3.4: a log with an event missing its fields is invalid', () => {
  const raw = structuredClone(SAMPLE);
  raw.log.push({ v: 1 });
  expect(runSampleTamperOf(raw)).toEqual({ kind: 'invalid' });
});

test('judge-board R3.4: an invalid result holds no text from the input', () => {
  const result = runSampleTamperOf({ log: [{ id: 'CANARY-JUDGE-4471' }] });
  expect(result).toEqual({ kind: 'invalid' });
  expect(JSON.stringify(result)).not.toContain('CANARY-JUDGE-4471');
});
