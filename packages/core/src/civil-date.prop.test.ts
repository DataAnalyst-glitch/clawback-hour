// Properties of civil dates (country-packs R4.1, R4.2).
// Every expectation comes from oracles written in this file, never from the functions under test.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import {
  addMonths,
  dayNumber,
  formatIsoDate,
  fromDayNumber,
  parseIsoDate,
  weekday,
  type CivilDate,
} from './civil-date';

// ---- Oracles ----
function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}
const MONTH_LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function monthLen(y: number, m: number): number {
  return m === 2 && isLeap(y) ? 29 : (MONTH_LEN[m - 1] ?? 0);
}
/** Days since 1970-01-01 by counting years and months one at a time. */
function oracleDay(d: CivilDate): number {
  let n = 0;
  if (d.year >= 1970) {
    for (let y = 1970; y < d.year; y++) n += isLeap(y) ? 366 : 365;
  } else {
    for (let y = d.year; y < 1970; y++) n -= isLeap(y) ? 366 : 365;
  }
  for (let m = 1; m < d.month; m++) n += monthLen(d.year, m);
  return n + d.day - 1;
}
/** Zeller's congruence, converted to 0 = Sunday. */
function zeller(d: CivilDate): number {
  const m = d.month < 3 ? d.month + 12 : d.month;
  const y = d.month < 3 ? d.year - 1 : d.year;
  const k = y % 100;
  const j = Math.floor(y / 100);
  const h =
    (d.day + Math.floor((13 * (m + 1)) / 5) + k + Math.floor(k / 4) + Math.floor(j / 4) + 5 * j) %
    7;
  return (h + 6) % 7; // h: 0 = Saturday
}
/** Month arithmetic with clamping, done on a month index. */
function oracleAddMonths(d: CivilDate, months: number): CivilDate {
  const idx = d.year * 12 + (d.month - 1) + months;
  const year = Math.floor(idx / 12);
  const month = idx - year * 12 + 1;
  return { year, month, day: Math.min(d.day, monthLen(year, month)) };
}
function pad(n: number, w: number): string {
  return String(n).padStart(w, '0');
}

const validDate: fc.Arbitrary<CivilDate> = fc
  .tuple(fc.integer({ min: 1900, max: 2200 }), fc.integer({ min: 1, max: 12 }), fc.nat({ max: 30 }))
  .map(([year, month, n]) => ({ year, month, day: (n % monthLen(year, month)) + 1 }));

function parsed(s: string): CivilDate {
  const r = parseIsoDate(s);
  if (!r.ok) throw new Error(`expected ${s} to parse`);
  return r.value;
}

describe('civil-date: day numbers and weekdays (R4.1)', () => {
  test('country-packs R4.1: fromDayNumber(dayNumber(d)) equals d', () => {
    fc.assert(
      fc.property(validDate, (d) => {
        expect(fromDayNumber(dayNumber(d))).toEqual(d);
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: dayNumber matches an independent year-by-year count', () => {
    fc.assert(
      fc.property(validDate, (d) => {
        expect(dayNumber(d)).toBe(oracleDay(d));
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: consecutive day numbers are consecutive dates', () => {
    fc.assert(
      fc.property(validDate, (d) => {
        const next: CivilDate =
          d.day < monthLen(d.year, d.month)
            ? { ...d, day: d.day + 1 }
            : d.month < 12
              ? { year: d.year, month: d.month + 1, day: 1 }
              : { year: d.year + 1, month: 1, day: 1 };
        expect(dayNumber(next) - dayNumber(d)).toBe(1);
        expect(fromDayNumber(dayNumber(d) + 1)).toEqual(next);
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: 1970-01-01 is day 0 and a Thursday', () => {
    const epoch = { year: 1970, month: 1, day: 1 };
    expect(dayNumber(epoch)).toBe(0);
    expect(fromDayNumber(0)).toEqual(epoch);
    expect(weekday(0)).toBe(4);
  });

  test('country-packs R4.1: weekday agrees with Zeller for every generated date', () => {
    fc.assert(
      fc.property(validDate, (d) => {
        expect(weekday(oracleDay(d))).toBe(zeller(d));
        expect(weekday(dayNumber(d))).toBe(zeller(d));
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: weekday advances by one each day, wrapping 6 to 0', () => {
    fc.assert(
      fc.property(fc.integer({ min: -40000, max: 80000 }), (n) => {
        expect(weekday(n + 1)).toBe((weekday(n) + 1) % 7);
      }),
      fcConfig(),
    );
  });
});

describe('civil-date: ISO parse and format (R4.1)', () => {
  test('country-packs R4.1: formatIsoDate(parseIsoDate(s)) round-trips valid ISO dates', () => {
    fc.assert(
      fc.property(validDate, (d) => {
        const s = `${pad(d.year, 4)}-${pad(d.month, 2)}-${pad(d.day, 2)}`;
        expect(parsed(s)).toEqual(d);
        expect(formatIsoDate(parsed(s))).toBe(s);
        expect(formatIsoDate(d)).toBe(s);
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: leap-day rule (4, except centuries unless 400)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1900, max: 2200 }), (y) => {
        const r = parseIsoDate(`${pad(y, 4)}-02-29`);
        expect(r.ok).toBe(isLeap(y));
        if (!r.ok) expect(r.error.code).toBe('E-CONFIG-INVALID');
      }),
      fcConfig(),
    );
    for (const y of [1900, 2100, 2200, 2023]) {
      expect(parseIsoDate(`${String(y)}-02-29`).ok).toBe(false);
    }
    for (const y of [2000, 2024, 2096]) expect(parseIsoDate(`${String(y)}-02-29`).ok).toBe(true);
  });

  test('country-packs R4.1: days beyond the month length are rejected, the last day is accepted', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1900, max: 2200 }), fc.integer({ min: 1, max: 12 }), (y, m) => {
        const len = monthLen(y, m);
        const at = (day: number): string => `${pad(y, 4)}-${pad(m, 2)}-${pad(day, 2)}`;
        expect(parseIsoDate(at(len)).ok).toBe(true);
        const bad = parseIsoDate(at(len + 1));
        expect(bad.ok).toBe(false);
        if (!bad.ok) expect(bad.error.code).toBe('E-CONFIG-INVALID');
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: rejects month 0 and 13, day 0 and 32, 30 February', () => {
    for (const s of [
      '2026-00-10',
      '2026-13-10',
      '2026-01-00',
      '2026-01-32',
      '2026-02-30',
      '2024-02-30',
    ]) {
      const r = parseIsoDate(s);
      expect(r.ok, s).toBe(false);
      if (!r.ok) expect(r.error.code).toBe('E-CONFIG-INVALID');
    }
  });

  test('country-packs R4.1: rejects wrong shapes', () => {
    for (const s of [
      '2026-1-5',
      '20260105',
      '',
      ' 2026-01-05',
      '2026-01-05 ',
      '2026- 01-05',
      '2026/01/05',
      '26-01-05',
      '2026-01-5',
      'abcd-ef-gh',
    ]) {
      const r = parseIsoDate(s);
      expect(r.ok, JSON.stringify(s)).toBe(false);
      if (!r.ok) expect(r.error.code).toBe('E-CONFIG-INVALID');
    }
  });

  test('country-packs R4.1: arbitrary strings never throw and only valid shapes parse', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 20 }), (s) => {
        const r = parseIsoDate(s);
        if (r.ok) {
          expect(/^\d{4}-\d{2}-\d{2}$/.test(s)).toBe(true);
          expect(r.value.day).toBeLessThanOrEqual(monthLen(r.value.year, r.value.month));
        } else {
          expect(r.error.code).toBe('E-CONFIG-INVALID');
        }
      }),
      fcConfig(),
    );
  });
});

describe('civil-date: addMonths (R4.2)', () => {
  test('country-packs R4.2: equals an independent month-index reference', () => {
    fc.assert(
      fc.property(validDate, fc.integer({ min: -600, max: 600 }), (d, k) => {
        expect(addMonths(d, k)).toEqual(oracleAddMonths(d, k));
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.2: result is always a real date and never earlier for a positive step', () => {
    fc.assert(
      fc.property(validDate, fc.integer({ min: 1, max: 600 }), (d, k) => {
        const r = addMonths(d, k);
        expect(r.month).toBeGreaterThanOrEqual(1);
        expect(r.month).toBeLessThanOrEqual(12);
        expect(r.day).toBeGreaterThanOrEqual(1);
        expect(r.day).toBeLessThanOrEqual(monthLen(r.year, r.month));
        expect(dayNumber(r)).toBeGreaterThan(dayNumber(d));
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.2: adding 12k months keeps month and day, except 29 Feb to a non-leap year', () => {
    fc.assert(
      fc.property(validDate, fc.integer({ min: -20, max: 20 }), (d, k) => {
        const r = addMonths(d, 12 * k);
        expect(r.year).toBe(d.year + k);
        expect(r.month).toBe(d.month);
        const expectedDay = d.month === 2 && d.day === 29 && !isLeap(r.year) ? 28 : d.day;
        expect(r.day).toBe(expectedDay);
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.2: 31 January plus 1 month is the last day of February (leap rule)', () => {
    expect(addMonths({ year: 2023, month: 1, day: 31 }, 1)).toEqual({
      year: 2023,
      month: 2,
      day: 28,
    });
    expect(addMonths({ year: 2024, month: 1, day: 31 }, 1)).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });
    expect(addMonths({ year: 2100, month: 1, day: 31 }, 1)).toEqual({
      year: 2100,
      month: 2,
      day: 28,
    });
    expect(addMonths({ year: 2000, month: 1, day: 31 }, 1)).toEqual({
      year: 2000,
      month: 2,
      day: 29,
    });
  });

  test('country-packs R4.2: 30 January plus 13 months clamps into the next February', () => {
    expect(addMonths({ year: 2023, month: 1, day: 30 }, 13)).toEqual({
      year: 2024,
      month: 2,
      day: 29,
    });
    expect(addMonths({ year: 2024, month: 1, day: 30 }, 13)).toEqual({
      year: 2025,
      month: 2,
      day: 28,
    });
  });

  test('country-packs R4.2: zero months is the identity and 29 Feb plus 12 months is 28 Feb', () => {
    fc.assert(
      fc.property(validDate, (d) => {
        expect(addMonths(d, 0)).toEqual(d);
      }),
      fcConfig(),
    );
    expect(addMonths({ year: 2024, month: 2, day: 29 }, 12)).toEqual({
      year: 2025,
      month: 2,
      day: 28,
    });
    expect(addMonths({ year: 2024, month: 2, day: 29 }, 48)).toEqual({
      year: 2028,
      month: 2,
      day: 29,
    });
  });

  test('country-packs R4.2: year boundaries carry correctly', () => {
    expect(addMonths({ year: 2026, month: 11, day: 15 }, 2)).toEqual({
      year: 2027,
      month: 1,
      day: 15,
    });
    expect(addMonths({ year: 2026, month: 1, day: 15 }, -1)).toEqual({
      year: 2025,
      month: 12,
      day: 15,
    });
  });
});

// ---- Edge values (D105, factory-line gate 2) ----
// Strings that look like a date to a loose parser but are not YYYY-MM-DD in ASCII digits.
const EDGE_DATE_STRINGS: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '\u{1F600}\u{1F600}\u{1F600}\u{1F600}-\u{1F600}\u{1F600}-\u{1F600}\u{1F600}',
  '\u0662\u0660\u0662\u0666-\u0660\u0661-\u0660\u0665', // Arabic-Indic digits, 10 characters
  '\uFF12\uFF10\uFF12\uFF16-\uFF10\uFF11-\uFF10\uFF15', // full-width digits, 10 characters
  '2026-01-05\u0000',
  '2026-01-0\u{1F600}',
  '0'.repeat(10_000),
];

describe('civil-date: edge values (R4.1, R4.2)', () => {
  test('country-packs R4.1: parseIsoDate rejects each fixed edge string with E-CONFIG-INVALID and never throws', () => {
    for (const s of EDGE_DATE_STRINGS) {
      const r = parseIsoDate(s);
      expect(r.ok, JSON.stringify(s.slice(0, 20))).toBe(false);
      if (!r.ok) expect(r.error.code).toBe('E-CONFIG-INVALID');
    }
  });

  test('country-packs R4.1: for any unicode string, parseIsoDate succeeds only for ASCII YYYY-MM-DD of a real date', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string({ unit: 'binary', maxLength: 24 }),
          fc.string({ unit: 'grapheme', maxLength: 12 }),
          fc.constantFrom(...EDGE_DATE_STRINGS),
        ),
        (s) => {
          const r = parseIsoDate(s);
          if (r.ok) {
            expect(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(s)).toBe(true);
            expect(r.value.day).toBeLessThanOrEqual(monthLen(r.value.year, r.value.month));
          } else {
            expect(r.error.code).toBe('E-CONFIG-INVALID');
          }
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R4.2: negative zero months and day numbers behave exactly like zero', () => {
    const d: CivilDate = { year: 2026, month: 1, day: 31 };
    expect(addMonths(d, -0)).toEqual(d);
    expect(addMonths(d, -0)).toEqual(addMonths(d, 0));
    expect(fromDayNumber(-0)).toEqual(fromDayNumber(0));
    expect(weekday(-0)).toBe(weekday(0));
    // toBe uses Object.is, so day zero must be +0, never -0.
    expect(dayNumber({ year: 1970, month: 1, day: 1 })).toBe(0);
    expect(fromDayNumber(0)).toEqual({ year: 1970, month: 1, day: 1 });
  });

  test('country-packs R4.1: NaN and infinite numbers never throw and never turn into a real date', () => {
    const isRealDate = (x: CivilDate): boolean =>
      Number.isSafeInteger(x.year) && Number.isSafeInteger(x.month) && Number.isSafeInteger(x.day);
    const bad = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    const base: CivilDate = { year: 2026, month: 1, day: 31 };
    for (const n of bad) {
      const label = String(n);
      expect(isRealDate(addMonths(base, n)), `addMonths ${label}`).toBe(false);
      expect(isRealDate(fromDayNumber(n)), `fromDayNumber ${label}`).toBe(false);
      expect(Number.isNaN(weekday(n)), `weekday ${label}`).toBe(true);
      expect(Number.isFinite(dayNumber({ ...base, day: n })), `dayNumber ${label}`).toBe(false);
    }
  });

  test('country-packs R4.2: addMonths does not change its input date', () => {
    fc.assert(
      fc.property(validDate, fc.integer({ min: -600, max: 600 }), (d, k) => {
        const copy = structuredClone(d);
        addMonths(d, k);
        expect(d).toEqual(copy);
      }),
      fcConfig(),
    );
  });
});
