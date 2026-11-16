// golden-hour-ritual task 3.3 support (R2.3): the real scheduler runs once after the delay, and can be cancelled.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { browserScheduler } from './scheduler';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test('golden-hour-ritual R2.3: the callback runs once, after the delay and not before', () => {
  const fn = vi.fn();
  browserScheduler.after(8000, fn);
  vi.advanceTimersByTime(7999);
  expect(fn).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(fn).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(60_000);
  expect(fn).toHaveBeenCalledTimes(1);
});

test('golden-hour-ritual R2.3: a cancelled call never runs, and cancelling twice is harmless', () => {
  const fn = vi.fn();
  const cancel = browserScheduler.after(8000, fn);
  cancel();
  cancel();
  vi.advanceTimersByTime(60_000);
  expect(fn).not.toHaveBeenCalled();
});
