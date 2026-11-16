// golden-hour-ritual task 3.2 support (R6.1): the "Step N of M" numbers.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { progressParams } from './progress-params';

test('golden-hour-ritual R6.1: the shown step is one past the done steps, and never past the total', () => {
  expect(progressParams({ done: 0, total: 7 })).toEqual({ current: 1, total: 7 });
  expect(progressParams({ done: 1, total: 7 })).toEqual({ current: 2, total: 7 });
  expect(progressParams({ done: 6, total: 7 })).toEqual({ current: 7, total: 7 });
  expect(progressParams({ done: 7, total: 7 })).toEqual({ current: 7, total: 7 });
  expect(progressParams({ done: 0, total: 0 })).toEqual({ current: 0, total: 0 });
});

test('golden-hour-ritual R6.1: current is between 0 and total for any numbers', () => {
  fc.assert(
    fc.property(fc.nat(1000), fc.nat(1000), (done, extra) => {
      const total = done + extra;
      const shown = progressParams({ done, total });
      expect(shown.total).toBe(total);
      expect(shown.current).toBeLessThanOrEqual(total);
      expect(shown.current).toBe(extra > 0 ? done + 1 : total);
    }),
    fcConfig(),
  );
});
