// Civil (calendar) dates without the Date global (country-packs R4.1, R4.2).
import { coreError, type CoreError } from './core-error';
import { err, ok, type Result } from './result';

export interface CivilDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  return month === 2 && isLeapYear(year) ? 29 : (MONTH_LENGTHS[month - 1] ?? 0);
}

function isDigitAt(s: string, i: number): boolean {
  const c = s.charCodeAt(i);
  return c >= 48 && c <= 57;
}

/** Real calendar dates only. Accepts exactly YYYY-MM-DD. */
export function parseIsoDate(s: string): Result<CivilDate, CoreError> {
  const bad = (): Result<CivilDate, CoreError> =>
    err(coreError('E-CONFIG-INVALID', { path: 'date' }));
  if (s.length !== 10) return bad();
  for (let i = 0; i < 10; i++) {
    if (i === 4 || i === 7) {
      if (s.charAt(i) !== '-') return bad();
    } else if (!isDigitAt(s, i)) {
      return bad();
    }
  }
  const year = Number(s.slice(0, 4));
  const month = Number(s.slice(5, 7));
  const day = Number(s.slice(8, 10));
  if (month < 1 || month > 12) return bad();
  if (day < 1 || day > daysInMonth(year, month)) return bad();
  return ok({ year, month, day });
}

function pad(n: number, width: number): string {
  return String(n).padStart(width, '0');
}

export function formatIsoDate(d: CivilDate): string {
  return `${pad(d.year, 4)}-${pad(d.month, 2)}-${pad(d.day, 2)}`;
}

/** Days since 1970-01-01 (proleptic Gregorian). */
export function dayNumber(d: CivilDate): number {
  const y = d.month <= 2 ? d.year - 1 : d.year;
  const era = Math.floor(y / 400);
  const yearOfEra = y - era * 400;
  const monthIndex = d.month > 2 ? d.month - 3 : d.month + 9;
  const dayOfYear = Math.floor((153 * monthIndex + 2) / 5) + d.day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146097 + dayOfEra - 719468;
}

export function fromDayNumber(n: number): CivilDate {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const dayOfEra = z - era * 146097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1460) +
      Math.floor(dayOfEra / 36524) -
      Math.floor(dayOfEra / 146096)) /
      365,
  );
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const monthIndex = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * monthIndex + 2) / 5) + 1;
  const month = monthIndex < 10 ? monthIndex + 3 : monthIndex - 9;
  const year = yearOfEra + era * 400 + (month <= 2 ? 1 : 0);
  return { year, month, day };
}

/** 0 = Sunday. Day 0 (1970-01-01) is a Thursday. */
export function weekday(n: number): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  const w = (((n + 4) % 7) + 7) % 7;
  return w as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

/** Clamps to the last day of the target month. Negative months go back. */
export function addMonths(d: CivilDate, months: number): CivilDate {
  const index = d.year * 12 + (d.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12 + 1;
  return { year, month, day: Math.min(d.day, daysInMonth(year, month)) };
}
