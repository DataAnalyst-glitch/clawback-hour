// judge-board R1.1, R1.2 (P4): isJudgePath is true only for "/judge" and "/judge/". The reference is a plain
// membership test written here. Edge values (D105) are in the generator and in the fixed examples list.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { isJudgePath } from './judge-route';

const reference = (path: string): boolean => path === '/judge' || path === '/judge/';

const EDGE: readonly string[] = [
  '',
  '/',
  '/judge',
  '/judge/',
  '/judge//',
  '//judge',
  '/judgement',
  '/judge/x',
  '/JUDGE',
  '/judge?x=1',
  '/judge#a',
  '__proto__',
  'constructor',
  '/__proto__',
  '\u{1F47B}',
  '/judge\u{1F47B}',
  '/\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  '/judge'.repeat(5_000),
  'x'.repeat(100_000),
];

const near = fc.constantFrom('/judge', '/judge/', '/', '', '/judg', '/judges');
const decorated = fc
  .tuple(fc.string({ maxLength: 4 }), near, fc.string({ maxLength: 4 }))
  .map(([a, b, c]) => `${a}${b}${c}`);
const paths = fc.oneof(
  fc.constantFrom(...EDGE),
  fc.string({ maxLength: 30 }),
  decorated,
  fc.stringMatching(/^\/[a-z/]{0,12}$/),
);

test('judge-board R1.1: P4 isJudgePath agrees with the reference for any string', () => {
  fc.assert(
    fc.property(paths, (path) => {
      expect(isJudgePath(path)).toBe(reference(path));
    }),
    fcConfig(),
  );
}, 60_000);

test('judge-board R1.2: P4 a board path with text added still agrees with the reference', () => {
  fc.assert(
    fc.property(
      fc.string({ minLength: 1, maxLength: 5 }),
      fc.constantFrom('/judge', '/judge/'),
      (extra, base) => {
        expect(isJudgePath(extra + base)).toBe(reference(extra + base));
        expect(isJudgePath(base + extra)).toBe(reference(base + extra));
      },
    ),
    fcConfig(),
  );
});

test('judge-board R1.2: fixed examples keep their answer', () => {
  for (const path of EDGE) {
    expect(isJudgePath(path), JSON.stringify(path.slice(0, 20))).toBe(reference(path));
  }
}, 60_000);
