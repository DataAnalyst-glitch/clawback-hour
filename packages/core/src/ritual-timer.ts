// ritualTimer: the 15 minute candle, derived from the open time and `now` (golden-hour-ritual R1.1,
// R1.4). Pure: time is an argument. The timer never stops the ritual.
import { coreError, type CoreError } from './core-error';
import { err, ok, type Result } from './result';

export const RITUAL_DURATION_MS = 900_000;

export interface RitualTimer {
  readonly elapsedMs: number;
  readonly remainingMs: number;
  readonly expired: boolean;
}

const invalid = (path: string): Result<never, CoreError> =>
  err(coreError('E-CONFIG-INVALID', { path }));

const valid = (n: number): boolean => Number.isSafeInteger(n) && n >= 0;

export function ritualTimer(
  openedAt: number | null,
  now: number,
  durationMs: number = RITUAL_DURATION_MS,
): Result<RitualTimer, CoreError> {
  if (!valid(now)) return invalid('now');
  if (openedAt !== null && !valid(openedAt)) return invalid('openedAt');
  if (!valid(durationMs)) return invalid('durationMs');

  // `+ 0` turns -0 into +0, so no field ever holds -0.
  const duration = durationMs + 0;
  if (openedAt === null) return ok({ elapsedMs: 0, remainingMs: duration, expired: false });

  const elapsed = now >= openedAt ? now - openedAt + 0 : 0;
  const expired = elapsed >= duration;
  return ok({ elapsedMs: elapsed, remainingMs: expired ? 0 : duration - elapsed, expired });
}
