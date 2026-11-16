// hero-path R1.3, R1.4 (task 1.1): example tests for the Pause Check rules and verdict.
// The rule list is written out here on purpose, so a change to the source list fails these tests.
import { expect, test } from 'vitest';
import { PAUSE_RULES, pauseVerdict } from './pause-check';

const RULES = ['PG-1', 'PG-2', 'PG-3', 'PG-4', 'PG-5'] as const;

test('hero-path R1.3: the five rule ids are PG-1 to PG-5, in this order', () => {
  expect([...PAUSE_RULES]).toEqual([...RULES]);
});

test('hero-path R1.4: no tick gives no-pattern', () => {
  expect(pauseVerdict([])).toEqual({ kind: 'no-pattern' });
});

test.each(RULES)('hero-path R1.4: the single tick %s gives stop with that id', (id) => {
  expect(pauseVerdict([id])).toEqual({ kind: 'stop', ids: [id] });
});

test('hero-path R1.4: all five ticks give stop with the five ids in rule order', () => {
  expect(pauseVerdict([...RULES])).toEqual({ kind: 'stop', ids: [...RULES] });
  expect(pauseVerdict([...RULES].reverse())).toEqual({ kind: 'stop', ids: [...RULES] });
});

test('hero-path R1.4: ids come back in rule order, whatever the tick order', () => {
  expect(pauseVerdict(['PG-5', 'PG-2'])).toEqual({ kind: 'stop', ids: ['PG-2', 'PG-5'] });
});

test('hero-path R1.4: repeated ticks give each id once', () => {
  expect(pauseVerdict(['PG-3', 'PG-3', 'PG-1', 'PG-3'])).toEqual({
    kind: 'stop',
    ids: ['PG-1', 'PG-3'],
  });
});

test('hero-path R1.4: unknown ids alone give no-pattern', () => {
  expect(pauseVerdict(['PG-0', 'PG-6', 'pg-1', ' PG-1', 'PG-1 ', 'PG-01'])).toEqual({
    kind: 'no-pattern',
  });
});

test('hero-path R1.4: unknown ids are ignored next to a real one', () => {
  expect(pauseVerdict(['nope', 'PG-4', 'PG-9'])).toEqual({ kind: 'stop', ids: ['PG-4'] });
});

test.each(['__proto__', 'constructor', 'toString', 'hasOwnProperty', 'prototype', ''])(
  'hero-path R1.4: the odd id %j is ignored',
  (id) => {
    expect(pauseVerdict([id])).toEqual({ kind: 'no-pattern' });
    expect(pauseVerdict([id, 'PG-2'])).toEqual({ kind: 'stop', ids: ['PG-2'] });
  },
);

test('hero-path R1.4: emoji and unicode ids are ignored', () => {
  expect(pauseVerdict(['\u{1F680}', '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41', 'PG-\u0661'])).toEqual({
    kind: 'no-pattern',
  });
});

test('hero-path R1.4: entries that are not strings are ignored', () => {
  const entries: readonly unknown[] = [
    -0,
    0,
    NaN,
    Infinity,
    -Infinity,
    null,
    undefined,
    true,
    {},
    { '': 1 },
    [],
    [['PG-1']],
    ['PG-1'],
    { toString: () => 'PG-1' },
    { id: 'PG-1' },
  ];
  expect(pauseVerdict(entries)).toEqual({ kind: 'no-pattern' });
  expect(pauseVerdict([...entries, 'PG-5'])).toEqual({ kind: 'stop', ids: ['PG-5'] });
});

test('hero-path R1.4: a deeply nested array entry is ignored', () => {
  let nested: unknown = 'PG-1';
  for (let i = 0; i < 200; i += 1) nested = [nested];
  expect(pauseVerdict([nested])).toEqual({ kind: 'no-pattern' });
});

test('hero-path R1.4: the input array is not changed', () => {
  const input = ['PG-5', 'PG-5', 'PG-1', 'x'];
  const before = structuredClone(input);
  pauseVerdict(input);
  expect(input).toEqual(before);
});

test('hero-path R1.4: the same input gives the same verdict twice, and a new object each time', () => {
  const a = pauseVerdict(['PG-2']);
  const b = pauseVerdict(['PG-2']);
  expect(a).toEqual(b);
  if (a.kind === 'stop' && b.kind === 'stop') expect(a.ids).not.toBe(b.ids);
});

test('hero-path R1.4: a 100,000-character id is ignored, and a ticked id still counts', () => {
  const long = 'PG-1'.repeat(25_000);
  expect(long.length).toBeGreaterThanOrEqual(100_000);
  expect(pauseVerdict([long])).toEqual({ kind: 'no-pattern' });
  expect(pauseVerdict([long, 'PG-3', `PG-3${'x'.repeat(100_000)}`])).toEqual({
    kind: 'stop',
    ids: ['PG-3'],
  });
}, 60_000);
