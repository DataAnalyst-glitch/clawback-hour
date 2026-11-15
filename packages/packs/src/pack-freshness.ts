import { dayNumber, parseIsoDate } from '@clawback/core';

const DAY_MS = 86_400_000;

/**
 * True when `lastVerified` (YYYY-MM-DD) is more than `maxDays` before `now`. Default 90 days.
 * A date that is not a real calendar date, or a `now` that is not finite, counts as stale (unknown is not fresh).
 */
export function isPackStale(lastVerified: string, now: number, maxDays = 90): boolean {
  if (typeof lastVerified !== 'string' || !Number.isFinite(now)) return true;
  const parsed = parseIsoDate(lastVerified);
  if (!parsed.ok) return true;
  const ageDays = Math.floor(now / DAY_MS) - dayNumber(parsed.value);
  return ageDays > maxDays;
}
