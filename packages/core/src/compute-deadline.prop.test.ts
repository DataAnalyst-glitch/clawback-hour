// Properties of computeDeadline (country-packs R4.1 to R4.4, R9.1).
// Every expectation comes from oracles written in this file, never from the code under test.
// Offsets are fixed minutes; daylight saving is not modelled.
//
// Assumption on check order (design "Deadline algorithm" step 1): anchorAt === null returns unknown
// for every valid rule and a valid context. For an invalid context combined with a null anchor the
// design does not fix the order, so the test only requires "unknown or E-CONFIG-INVALID, never a number".
// A non-null anchor that is not a safe integer >= 0 is an error even for 'asap' (step 1 comes before step 2).
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { computeDeadline, type DeadlineContext } from './compute-deadline';
import type { DeadlineRule } from './deadline-rule';

const MS_DAY = 86_400_000;
const MS_MIN = 60_000;

// ---- Oracles ----
interface D {
  year: number;
  month: number;
  day: number;
}
function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}
const MONTH_LEN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function monthLen(y: number, m: number): number {
  return m === 2 && isLeap(y) ? 29 : (MONTH_LEN[m - 1] ?? 0);
}
function pad(n: number, w: number): string {
  return String(n).padStart(w, '0');
}
function iso(d: D): string {
  return `${pad(d.year, 4)}-${pad(d.month, 2)}-${pad(d.day, 2)}`;
}
/** Days since 1970-01-01 by counting years and months one at a time (dates from 1970 on). */
function oracleDay(d: D): number {
  let n = 0;
  for (let y = 1970; y < d.year; y++) n += isLeap(y) ? 366 : 365;
  for (let m = 1; m < d.month; m++) n += monthLen(d.year, m);
  return n + d.day - 1;
}
/** Inverse by walking forward one day at a time. */
function oracleDate(n: number): D {
  let year = 1970;
  let month = 1;
  let day = 1;
  for (let i = 0; i < n; i++) {
    day++;
    if (day > monthLen(year, month)) {
      day = 1;
      month++;
      if (month > 12) {
        month = 1;
        year++;
      }
    }
  }
  return { year, month, day };
}
/** Zeller's congruence, converted to 0 = Sunday. */
function zeller(d: D): number {
  const m = d.month < 3 ? d.month + 12 : d.month;
  const y = d.month < 3 ? d.year - 1 : d.year;
  const k = y % 100;
  const j = Math.floor(y / 100);
  const h =
    (d.day + Math.floor((13 * (m + 1)) / 5) + k + Math.floor(k / 4) + Math.floor(j / 4) + 5 * j) %
    7;
  return (h + 6) % 7;
}
function oracleAddMonths(d: D, months: number): D {
  const idx = d.year * 12 + (d.month - 1) + months;
  const year = Math.floor(idx / 12);
  const month = idx - year * 12 + 1;
  return { year, month, day: Math.min(d.day, monthLen(year, month)) };
}
function localDay(anchorAt: number, offset: number): number {
  return Math.floor((anchorAt + offset * MS_MIN) / MS_DAY);
}
/** Day-by-day working-day counter. Holidays are compared as ISO strings. */
function oracleWorkingDays(
  anchorAt: number,
  offset: number,
  holidays: readonly string[],
  n: number,
): string {
  let day = localDay(anchorAt, offset);
  let counted = 0;
  while (counted < n) {
    day += 1;
    const date = oracleDate(day);
    const wd = zeller(date);
    if (wd !== 0 && wd !== 6 && !holidays.includes(iso(date))) counted += 1;
  }
  return iso(oracleDate(day));
}
function parseIso(s: string): D {
  const [y, m, d] = s.split('-').map(Number);
  return { year: y as number, month: m as number, day: d as number };
}
function oracleDueAt(dueDate: string, offset: number): number {
  return (oracleDay(parseIso(dueDate)) + 1) * MS_DAY - 1 - offset * MS_MIN;
}
/** UTC ms of a local civil time in a fixed offset. */
function msAt(date: D, minuteOfDay: number, offset: number): number {
  return oracleDay(date) * MS_DAY + (minuteOfDay - offset) * MS_MIN;
}

// ---- Generators ----
const offsetArb: fc.Arbitrary<number> = fc.oneof(
  fc.constantFrom(330, 0, -300),
  fc.integer({ min: -48, max: 56 }).map((k) => k * 15),
);
const localDateArb: fc.Arbitrary<D> = fc
  .tuple(fc.integer({ min: 2020, max: 2030 }), fc.integer({ min: 1, max: 12 }), fc.nat({ max: 30 }))
  .map(([year, month, n]) => ({ year, month, day: (n % monthLen(year, month)) + 1 }));
const leapDayArb: fc.Arbitrary<D> = fc.constantFrom(
  { year: 2020, month: 2, day: 29 },
  { year: 2024, month: 2, day: 29 },
  { year: 2028, month: 2, day: 29 },
  { year: 2020, month: 12, day: 31 },
  { year: 2023, month: 12, day: 31 },
);
const anyDateArb = fc.oneof(
  { weight: 4, arbitrary: localDateArb },
  { weight: 1, arbitrary: leapDayArb },
);
const minuteArb = fc.integer({ min: 0, max: 1439 });
const anchorArb: fc.Arbitrary<{ anchorAt: number; offset: number }> = fc
  .tuple(anyDateArb, minuteArb, offsetArb)
  .map(([d, minute, offset]) => ({ anchorAt: msAt(d, minute, offset), offset }));
/** Holidays near the anchor, as ISO strings, possibly repeated. */
function holidaysFor(anchorAt: number, offset: number): fc.Arbitrary<string[]> {
  const start = localDay(anchorAt, offset);
  return fc
    .array(fc.integer({ min: 0, max: 40 }), { maxLength: 25 })
    .map((ks) => ks.map((k) => iso(oracleDate(start + k))));
}
const casesArb = anchorArb.chain(({ anchorAt, offset }) =>
  holidaysFor(anchorAt, offset).map((holidays) => ({ anchorAt, offset, holidays })),
);

function run(
  rule: DeadlineRule,
  anchorAt: number | null,
  offset: number,
  holidays: readonly string[] = [],
) {
  const ctx: DeadlineContext = { utcOffsetMinutes: offset, holidays };
  return computeDeadline(rule, anchorAt, ctx);
}
function due(
  rule: DeadlineRule,
  anchorAt: number,
  offset: number,
  holidays: readonly string[] = [],
) {
  const r = run(rule, anchorAt, offset, holidays);
  if (!r.ok) throw new Error('expected ok');
  if (r.value.kind !== 'due') throw new Error('expected due');
  return r.value;
}

describe('compute-deadline: working days (R4.1, R4.4)', () => {
  test('country-packs R4.1: workingDays n equals a day-by-day reference count', () => {
    fc.assert(
      fc.property(
        casesArb,
        fc.integer({ min: 1, max: 10 }),
        ({ anchorAt, offset, holidays }, n) => {
          const out = due({ workingDays: n }, anchorAt, offset, holidays);
          const expected = oracleWorkingDays(anchorAt, offset, holidays, n);
          expect(out.dueDate).toBe(expected);
          expect(out.dueAt).toBe(oracleDueAt(expected, offset));
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R4.1: the due day is never a Saturday, Sunday or listed holiday', () => {
    fc.assert(
      fc.property(
        casesArb,
        fc.integer({ min: 1, max: 10 }),
        ({ anchorAt, offset, holidays }, n) => {
          const out = due({ workingDays: n }, anchorAt, offset, holidays);
          const wd = zeller(parseIso(out.dueDate));
          expect(wd).not.toBe(0);
          expect(wd).not.toBe(6);
          expect(holidays).not.toContain(out.dueDate);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R4.1: the anchor day never counts, so the due day is strictly after it', () => {
    fc.assert(
      fc.property(
        casesArb,
        fc.integer({ min: 1, max: 10 }),
        ({ anchorAt, offset, holidays }, n) => {
          const out = due({ workingDays: n }, anchorAt, offset, holidays);
          const anchorDay = localDay(anchorAt, offset);
          expect(oracleDay(parseIso(out.dueDate))).toBeGreaterThan(anchorDay);
          // n counted days need at least n calendar days.
          expect(oracleDay(parseIso(out.dueDate)) - anchorDay).toBeGreaterThanOrEqual(n);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R4.1: one more working day never gives an earlier due date', () => {
    fc.assert(
      fc.property(casesArb, fc.integer({ min: 1, max: 9 }), ({ anchorAt, offset, holidays }, n) => {
        const a = due({ workingDays: n }, anchorAt, offset, holidays);
        const b = due({ workingDays: n + 1 }, anchorAt, offset, holidays);
        expect(oracleDay(parseIso(b.dueDate))).toBeGreaterThan(oracleDay(parseIso(a.dueDate)));
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: a holiday on the anchor day itself changes nothing', () => {
    fc.assert(
      fc.property(anchorArb, fc.integer({ min: 1, max: 10 }), ({ anchorAt, offset }, n) => {
        const anchorIso = iso(oracleDate(localDay(anchorAt, offset)));
        expect(due({ workingDays: n }, anchorAt, offset, [anchorIso])).toEqual(
          due({ workingDays: n }, anchorAt, offset, []),
        );
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: the offset decides which local day the anchor is on', () => {
    // 22:00 UTC on a Friday is already Saturday in +330 but still Friday in 0.
    const fridayUtc = oracleDay({ year: 2026, month: 11, day: 13 }) * MS_DAY + 22 * 60 * MS_MIN;
    expect(due({ workingDays: 1 }, fridayUtc, 0).dueDate).toBe('2026-11-16'); // Friday anchor, next working day Monday
    expect(due({ workingDays: 1 }, fridayUtc, 330).dueDate).toBe('2026-11-16'); // Saturday anchor, still Monday
    expect(due({ workingDays: 1 }, fridayUtc, -300).dueDate).toBe('2026-11-16');
    // 22:00 UTC on a Thursday: Friday in +330, Thursday in 0.
    const thursdayUtc = oracleDay({ year: 2026, month: 11, day: 12 }) * MS_DAY + 22 * 60 * MS_MIN;
    expect(due({ workingDays: 1 }, thursdayUtc, 0).dueDate).toBe('2026-11-13');
    expect(due({ workingDays: 1 }, thursdayUtc, 330).dueDate).toBe('2026-11-16');
  });

  test('country-packs R4.1: example, Friday anchor, workingDays 3, Monday holiday', () => {
    // Fri 2026-11-13 is day 20770 since 1970-01-01: 56 years to 2026-01-01 are 56*365 + 14 leap days
    // (1972..2024) = 20454; Jan to Oct add 304 days and 12 more reach the 13th, so 20454 + 316 = 20770.
    // 20770 % 7 = 1 and day 0 is a Thursday, so (4 + 1) = 5 = Friday.
    // Offset +330 (India), anchor 10:00 local = 04:30 UTC, so the local day is still the 13th.
    // Count forward from the anchor day, which does not count:
    //   Sat 14 no (weekend), Sun 15 no (weekend), Mon 16 no (listed holiday),
    //   Tue 17 = 1, Wed 18 = 2, Thu 19 = 3.
    // Due date is Thursday 2026-11-19, day 20776.
    // dueAt = (20776 + 1) * 86400000 - 1 - 330 * 60000, the last millisecond of the 19th at +05:30.
    const anchorAt = 20770 * MS_DAY + (10 * 60 - 330) * MS_MIN;
    const out = due({ workingDays: 3 }, anchorAt, 330, ['2026-11-16']);
    expect(out).toEqual({
      kind: 'due',
      dueDate: '2026-11-19',
      dueAt: 20777 * MS_DAY - 1 - 330 * MS_MIN,
    });
    // Without the holiday Monday counts: Mon 16 = 1, Tue 17 = 2, Wed 18 = 3.
    expect(due({ workingDays: 3 }, anchorAt, 330, []).dueDate).toBe('2026-11-18');
  });

  test('country-packs R4.1: a Saturday holiday does not count twice and a long holiday run is skipped', () => {
    const anchorAt = msAt({ year: 2026, month: 11, day: 13 }, 600, 0);
    const holidays = ['2026-11-14', '2026-11-16', '2026-11-17', '2026-11-18'];
    // Mon 16, Tue 17, Wed 18 are holidays. Thu 19 = 1, Fri 20 = 2, Mon 23 = 3.
    expect(due({ workingDays: 3 }, anchorAt, 0, holidays).dueDate).toBe('2026-11-23');
  });

  test('country-packs R4.1: holidays outside the walked range are ignored', () => {
    const anchorAt = msAt({ year: 2026, month: 11, day: 13 }, 600, 0);
    expect(
      due({ workingDays: 1 }, anchorAt, 0, ['2026-11-13', '2025-11-17', '2027-11-17']).dueDate,
    ).toBe('2026-11-16');
  });
});

describe('compute-deadline: months (R4.2, R4.4)', () => {
  test('country-packs R4.2: months n equals independent month arithmetic with month-end clamping', () => {
    fc.assert(
      fc.property(anchorArb, fc.integer({ min: 1, max: 24 }), ({ anchorAt, offset }, n) => {
        const local = oracleDate(localDay(anchorAt, offset));
        const expected = iso(oracleAddMonths(local, n));
        const out = due({ months: n }, anchorAt, offset, []);
        expect(out.dueDate).toBe(expected);
        expect(out.dueAt).toBe(oracleDueAt(expected, offset));
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.2: holidays and weekends do not move a months deadline', () => {
    fc.assert(
      fc.property(
        casesArb,
        fc.integer({ min: 1, max: 24 }),
        ({ anchorAt, offset, holidays }, n) => {
          expect(due({ months: n }, anchorAt, offset, holidays)).toEqual(
            due({ months: n }, anchorAt, offset, []),
          );
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R4.2: the due day of month is at most the anchor day of month, and equal unless clamped', () => {
    fc.assert(
      fc.property(anchorArb, fc.integer({ min: 1, max: 24 }), ({ anchorAt, offset }, n) => {
        const local = oracleDate(localDay(anchorAt, offset));
        const out = parseIso(due({ months: n }, anchorAt, offset, []).dueDate);
        expect(out.day).toBeLessThanOrEqual(local.day);
        if (out.day !== local.day) expect(out.day).toBe(monthLen(out.year, out.month));
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.2: 31 January plus 1 month is the last day of February', () => {
    const jan31 = (year: number): number => msAt({ year, month: 1, day: 31 }, 720, 0);
    expect(due({ months: 1 }, jan31(2027), 0).dueDate).toBe('2027-02-28');
    expect(due({ months: 1 }, jan31(2028), 0).dueDate).toBe('2028-02-29');
    expect(due({ months: 1 }, jan31(2100), 0).dueDate).toBe('2100-02-28');
  });

  test('country-packs R4.2: 30 January plus 13 months clamps into the next February', () => {
    expect(due({ months: 13 }, msAt({ year: 2027, month: 1, day: 30 }, 720, 0), 0).dueDate).toBe(
      '2028-02-29',
    );
    expect(due({ months: 13 }, msAt({ year: 2028, month: 1, day: 30 }, 720, 0), 0).dueDate).toBe(
      '2029-02-28',
    );
  });

  test('country-packs R4.2: 29 February 2028 plus 12 months is 28 February 2029', () => {
    expect(due({ months: 12 }, msAt({ year: 2028, month: 2, day: 29 }, 720, 0), 0).dueDate).toBe(
      '2029-02-28',
    );
    expect(due({ months: 48 }, msAt({ year: 2024, month: 2, day: 29 }, 720, 0), 0).dueDate).toBe(
      '2028-02-29',
    );
  });

  test('country-packs R4.2: the local day, not the UTC day, is the base of the month sum', () => {
    // 2027-01-31 22:00 UTC is 2027-02-01 03:30 in +330: the base date is 1 February.
    const t = msAt({ year: 2027, month: 1, day: 31 }, 22 * 60, 0);
    expect(due({ months: 1 }, t, 330).dueDate).toBe('2027-03-01');
    expect(due({ months: 1 }, t, 0).dueDate).toBe('2027-02-28');
  });
});

describe('compute-deadline: due time (R4.4, P10)', () => {
  test('country-packs R4.4: kind due implies dueAt is later than anchorAt, for both rules', () => {
    fc.assert(
      fc.property(
        casesArb,
        fc.oneof(
          fc.integer({ min: 1, max: 10 }).map((n): DeadlineRule => ({ workingDays: n })),
          fc.integer({ min: 1, max: 24 }).map((n): DeadlineRule => ({ months: n })),
        ),
        ({ anchorAt, offset, holidays }, rule) => {
          const out = due(rule, anchorAt, offset, holidays);
          expect(out.dueAt).toBeGreaterThan(anchorAt);
          expect(Number.isSafeInteger(out.dueAt)).toBe(true);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R4.4: dueAt is the last millisecond of the due local day', () => {
    fc.assert(
      fc.property(
        casesArb,
        fc.oneof(
          fc.integer({ min: 1, max: 10 }).map((n): DeadlineRule => ({ workingDays: n })),
          fc.integer({ min: 1, max: 24 }).map((n): DeadlineRule => ({ months: n })),
        ),
        ({ anchorAt, offset, holidays }, rule) => {
          const out = due(rule, anchorAt, offset, holidays);
          const dueDay = oracleDay(parseIso(out.dueDate));
          expect(localDay(out.dueAt, offset)).toBe(dueDay);
          expect(localDay(out.dueAt + 1, offset)).toBe(dueDay + 1);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R4.4: the due day is later than the anchor local day, so dueAt is after the anchor even at 23:59:59.999', () => {
    fc.assert(
      fc.property(anyDateArb, offsetArb, fc.integer({ min: 1, max: 10 }), (d, offset, n) => {
        const lastMs = (oracleDay(d) + 1) * MS_DAY - 1 - offset * MS_MIN;
        expect(due({ workingDays: n }, lastMs, offset, []).dueAt).toBeGreaterThan(lastMs);
        expect(due({ months: n }, lastMs, offset, []).dueAt).toBeGreaterThan(lastMs);
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.4: output is deterministic and does not change its inputs', () => {
    fc.assert(
      fc.property(
        casesArb,
        fc.integer({ min: 1, max: 10 }),
        ({ anchorAt, offset, holidays }, n) => {
          const copy = [...holidays];
          const a = run({ workingDays: n }, anchorAt, offset, holidays);
          const b = run({ workingDays: n }, anchorAt, offset, holidays);
          expect(a).toEqual(b);
          expect(holidays).toEqual(copy);
        },
      ),
      fcConfig(),
    );
  });
});

describe('compute-deadline: unknown, asap and numbers (R4.3, R9.1)', () => {
  const ruleArb: fc.Arbitrary<DeadlineRule> = fc.oneof(
    fc.constant<DeadlineRule>('asap'),
    fc.integer({ min: 1, max: 60 }).map((n): DeadlineRule => ({ workingDays: n })),
    fc.integer({ min: 1, max: 60 }).map((n): DeadlineRule => ({ months: n })),
  );

  test('country-packs R4.3: asap returns kind asap with no date keys', () => {
    fc.assert(
      fc.property(casesArb, ({ anchorAt, offset, holidays }) => {
        const r = run('asap', anchorAt, offset, holidays);
        expect(r.ok).toBe(true);
        if (r.ok) {
          expect(r.value).toEqual({ kind: 'asap' });
          expect(Object.keys(r.value)).toEqual(['kind']);
          expect('dueDate' in r.value).toBe(false);
          expect('dueAt' in r.value).toBe(false);
        }
      }),
      fcConfig(),
    );
  });

  test('country-packs R9.1: a null anchor returns unknown for every valid rule', () => {
    fc.assert(
      fc.property(
        ruleArb,
        offsetArb,
        fc.array(fc.constantFrom('2026-11-16', '2027-01-26'), { maxLength: 3 }),
        (rule, offset, holidays) => {
          const r = run(rule, null, offset, holidays);
          expect(r.ok).toBe(true);
          if (r.ok) {
            expect(r.value).toEqual({ kind: 'unknown' });
            expect(Object.keys(r.value)).toEqual(['kind']);
          }
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R9.1: a null anchor with an invalid context is unknown or E-CONFIG-INVALID, never a number', () => {
    // Assumption: the design does not fix whether the context is checked before the null shortcut.
    for (const offset of [721, -721, 1.5, Number.NaN]) {
      const r = run({ workingDays: 3 }, null, offset);
      if (r.ok) expect(r.value).toEqual({ kind: 'unknown' });
      else expect(r.error.code).toBe('E-CONFIG-INVALID');
    }
    const bad = run({ months: 3 }, null, 0, ['2026-02-30']);
    if (bad.ok) expect(bad.value).toEqual({ kind: 'unknown' });
    else expect(bad.error.code).toBe('E-CONFIG-INVALID');
  });

  test('country-packs R9.1: no outcome holds a number unless the anchor was a safe integer', () => {
    fc.assert(
      fc.property(
        ruleArb,
        fc.oneof(
          fc.constant(null),
          fc.integer({ min: -1000, max: 10_000_000_000_000 }),
          fc.double({ noNaN: false }),
          fc.constantFrom(
            Number.MAX_SAFE_INTEGER + 2,
            2 ** 60,
            Number.POSITIVE_INFINITY,
            Number.NEGATIVE_INFINITY,
          ),
        ),
        offsetArb,
        (rule, anchor, offset) => {
          const r = run(rule, anchor, offset);
          const validAnchor =
            typeof anchor === 'number' && Number.isSafeInteger(anchor) && anchor >= 0;
          if (r.ok && 'dueAt' in r.value) {
            expect(validAnchor).toBe(true);
            expect(Number.isFinite(r.value.dueAt)).toBe(true);
          }
          if (!validAnchor && anchor !== null) {
            expect(r.ok).toBe(false);
            if (!r.ok) expect(r.error.code).toBe('E-CONFIG-INVALID');
          }
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R9.1: unknown never turns into 0 or a date', () => {
    const r = run({ workingDays: 3 }, null, 330, []);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(JSON.stringify(r.value)).toBe('{"kind":"unknown"}');
    }
  });
});

describe('compute-deadline: invalid input table (R4.4, R9.2)', () => {
  const good = msAt({ year: 2026, month: 11, day: 13 }, 600, 0);

  function expectError(r: ReturnType<typeof run>, label: string): void {
    expect(r.ok, label).toBe(false);
    if (!r.ok) {
      expect(r.error.code, label).toBe('E-CONFIG-INVALID');
      expect(typeof r.error.path, label).toBe('string');
      expect((r.error.path ?? '').length, label).toBeGreaterThan(0);
    }
  }

  test('country-packs R9.2: anchor that is not a safe integer >= 0 gives E-CONFIG-INVALID with a path', () => {
    const anchors: [string, number][] = [
      ['negative', -1],
      ['fraction', 1.5],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
      ['-Infinity', Number.NEGATIVE_INFINITY],
      ['above safe range', Number.MAX_SAFE_INTEGER + 1],
    ];
    for (const [label, a] of anchors) {
      expectError(run({ workingDays: 3 }, a, 0), `workingDays ${label}`);
      expectError(run({ months: 3 }, a, 0), `months ${label}`);
      expectError(run('asap', a, 0), `asap ${label}`);
    }
  });

  test('country-packs R9.2: offset that is not an integer from -720 to 840 gives E-CONFIG-INVALID with a path', () => {
    for (const offset of [
      -721,
      841,
      1000,
      -1000,
      1.5,
      330.25,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]) {
      expectError(run({ workingDays: 3 }, good, offset), `offset ${String(offset)}`);
      expectError(run({ months: 3 }, good, offset), `offset ${String(offset)} months`);
    }
  });

  test('country-packs R9.2: the offset bounds -720 and 840 are accepted', () => {
    expect(run({ workingDays: 3 }, good, -720).ok).toBe(true);
    expect(run({ workingDays: 3 }, good, 840).ok).toBe(true);
  });

  test('country-packs R9.2: a holiday that is not a real ISO date gives E-CONFIG-INVALID with a path', () => {
    for (const h of [
      '2026-02-30',
      '2027-02-29',
      '2026-13-01',
      '2026-00-10',
      '2026-1-5',
      '20261105',
      '',
      'holiday',
      ' 2026-11-16',
      '2026-11-16 ',
    ]) {
      expectError(
        run({ workingDays: 3 }, good, 0, ['2026-11-17', h]),
        `holiday ${JSON.stringify(h)}`,
      );
    }
  });

  test('country-packs R9.2: an invalid holiday is an error even when it lies outside the counted range', () => {
    expectError(run({ workingDays: 1 }, good, 0, ['1999-02-30']), 'far holiday');
  });

  test('country-packs R9.2: rules outside the design are rejected', () => {
    const bad: [string, unknown][] = [
      ['workingDays 0', { workingDays: 0 }],
      ['workingDays 61', { workingDays: 61 }],
      ['workingDays 1.5', { workingDays: 1.5 }],
      ['months 0', { months: 0 }],
      ['months 61', { months: 61 }],
      ['months -1', { months: -1 }],
      ['string rule', 'soon'],
      ['both keys', { workingDays: 3, months: 3 }],
      ['extra key', { workingDays: 3, x: 1 }],
      ['null rule', null],
    ];
    for (const [label, rule] of bad) {
      expectError(run(rule as DeadlineRule, good, 0), label);
    }
  });

  test('country-packs R9.2: any context and anchor input never throws and errors only with E-CONFIG-INVALID', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant<DeadlineRule>('asap'),
          fc.integer({ min: 1, max: 60 }).map((n): DeadlineRule => ({ workingDays: n })),
        ),
        fc.oneof(fc.constant(null), fc.double(), fc.integer({ min: 0, max: 2_000_000_000_000 })),
        fc.oneof(fc.double(), fc.integer({ min: -2000, max: 2000 })),
        fc.array(fc.string({ maxLength: 12 }), { maxLength: 4 }),
        (rule, anchor, offset, holidays) => {
          const r = run(rule, anchor, offset, holidays);
          if (!r.ok) expect(r.error.code).toBe('E-CONFIG-INVALID');
        },
      ),
      fcConfig(),
    );
  });
});
