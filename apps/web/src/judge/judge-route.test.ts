// judge-board R1.1, R1.2: isJudgePath as examples. Only "/judge" and "/judge/" open the board.
import { expect, test } from 'vitest';
import { isJudgePath } from './judge-route';

test('judge-board R1.1: "/judge" and "/judge/" are the board path', () => {
  expect(isJudgePath('/judge')).toBe(true);
  expect(isJudgePath('/judge/')).toBe(true);
});

test('judge-board R1.2: the root path is not the board path', () => {
  expect(isJudgePath('/')).toBe(false);
});

test('judge-board R1.2: near misses are not the board path', () => {
  const near: readonly string[] = [
    '/judgement',
    '/judge/x',
    '/judge//',
    '//judge',
    '',
    '/JUDGE',
    '/Judge',
    '/judge?x=1',
    '/judge#a',
    'judge',
    '/judge ',
    ' /judge',
    '/judge/index.html',
    '/judges',
    '/x/judge',
    '/judge\n',
    '/judge\u0000',
    '/ju\u200Bdge',
  ];
  for (const path of near) expect(isJudgePath(path), JSON.stringify(path)).toBe(false);
});

test('judge-board R1.2: edge strings never throw and are not the board path', () => {
  const edges: readonly string[] = [
    '__proto__',
    'constructor',
    '/__proto__',
    '\u{1F47B}',
    '/\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
    '/'.repeat(100_000),
    '/judge'.repeat(10_000),
  ];
  for (const path of edges) expect(isJudgePath(path)).toBe(false);
}, 60_000);
