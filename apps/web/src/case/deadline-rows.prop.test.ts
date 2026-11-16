// hero-path R3.3 (P3, task 6.1): property tests for deadlineRows against a day-count oracle written here.
// The oracle uses only the Date global in UTC. It shares no code with the implementation or with core.
// Edge values from the factory-line D105 list are mixed into every date input.
import { getPack, type Pack, type PackDeadline } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { deadlineRows } from './deadline-rows';

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const INDIA: Pack = loaded.value;

const DAY = 86_400_000;
const START = Date.UTC(2000, 0, 1);

function iso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function isRealIso(s: unknown): boolean {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && iso(d.getTime()) === s;
}

function oracleWorkingDays(from: string, n: number, holidays: ReadonlySet<string>): string {
  let ms = new Date(`${from}T00:00:00Z`).getTime();
  let counted = 0;
  while (counted < n) {
    ms += DAY;
    const dow = new Date(ms).getUTCDay();
    if (dow !== 0 && dow !== 6 && !holidays.has(iso(ms))) counted += 1;
  }
  return iso(ms);
}

function oracleMonths(from: string, n: number): string {
  const [y, m, d] = from.split('-').map(Number) as [number, number, number];
  const index = y * 12 + (m - 1) + n;
  const year = Math.floor(index / 12);
  const month = index - year * 12;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return iso(Date.UTC(year, month, Math.min(d, last)));
}

function packWith(
  deadlines: readonly PackDeadline[],
  holidays: readonly string[],
  utcOffsetMinutes: number,
): Pack {
  return {
    ...INDIA,
    meta: { ...INDIA.meta, utcOffsetMinutes },
    deadlines,
    holidays: { dates: holidays },
  };
}

function rule(id: string, r: PackDeadline['rule'], anchor: PackDeadline['anchor']): PackDeadline {
  return {
    id,
    rule: r,
    anchor,
    messageKey: 'deadline.bankZeroLiability',
    source: { url: 'https://www.rbi.org.in/example', asOf: '2026-11-01' },
  };
}

const day = fc.integer({ min: 0, max: 36_500 }).map((n) => iso(START + n * DAY));
const offset = fc.integer({ min: -720, max: 840 });

const longText = 'x'.repeat(100_000);
const EDGE: readonly unknown[] = [
  -0,
  NaN,
  Infinity,
  -Infinity,
  '',
  null,
  undefined,
  { '': 1 },
  JSON.parse('{"__proto__":{"a":1}}') as unknown,
  { constructor: 'x' },
  '__proto__',
  'constructor',
  '\u{1F680}\u{1F47B}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  longText,
  [],
  [[[[[[]]]]]],
  '2026-02-30',
  '2026-13-01',
  '2026-11-06\n',
  '0000-00-00',
];

test('hero-path R3.3: P3 working days equal the oracle, whatever the pack offset', () => {
  fc.assert(
    fc.property(
      day,
      fc.integer({ min: 1, max: 40 }),
      fc.array(fc.integer({ min: 0, max: 80 }), { maxLength: 25 }),
      offset,
      (from, n, holidayOffsets, off) => {
        const base = new Date(`${from}T00:00:00Z`).getTime();
        const holidays = [...new Set(holidayOffsets.map((k) => iso(base + k * DAY)))];
        const pack = packWith([rule('w', { workingDays: n }, 'incident')], holidays, off);
        const [row] = deadlineRows(pack, from, 'en');
        const expected = oracleWorkingDays(from, n, new Set(holidays));
        expect(row?.outcome.kind).toBe('due');
        if (row?.outcome.kind === 'due') expect(row.outcome.dueDate).toBe(expected);
      },
    ),
    fcConfig(),
  );
});

test('hero-path R3.3: P3 months equal the oracle, including month ends and leap days', () => {
  fc.assert(
    fc.property(day, fc.integer({ min: 1, max: 36 }), offset, (from, n, off) => {
      const pack = packWith([rule('m', { months: n }, 'incident')], [], off);
      const [row] = deadlineRows(pack, from, 'en');
      expect(row?.outcome.kind).toBe('due');
      if (row?.outcome.kind === 'due') expect(row.outcome.dueDate).toBe(oracleMonths(from, n));
    }),
    fcConfig(),
  );
});

test('hero-path R3.3: a shown date is never before the incident day, and never a number or empty', () => {
  fc.assert(
    fc.property(day, fc.integer({ min: 1, max: 20 }), (from, n) => {
      const pack = packWith([rule('w', { workingDays: n }, 'incident')], [], 330);
      const [row] = deadlineRows(pack, from, 'en');
      if (row?.outcome.kind === 'due') {
        expect(isRealIso(row.outcome.dueDate)).toBe(true);
        expect(row.outcome.dueDate > from).toBe(true);
        expect(row.outcome.dateText.length).toBeGreaterThan(0);
      }
    }),
    fcConfig(),
  );
});

test('hero-path R3.3: a missing or unreal incident date never gives a date, and nothing throws', () => {
  const junk = fc.oneof(fc.constantFrom(...EDGE), fc.string({ maxLength: 14 }), fc.constant(null));
  const pack = packWith(
    [
      rule('w', { workingDays: 3 }, 'incident'),
      rule('m', { months: 13 }, 'incident'),
      rule('a', 'asap', 'incident'),
    ],
    [],
    330,
  );
  fc.assert(
    fc.property(junk, (input) => {
      // Edge values that are not strings are passed on purpose: the rows must still hold no date.
      const rows = deadlineRows(pack, input as string | null, 'en');
      // Without a usable date every pack deadline is still listed, as "not known yet" or asap.
      expect(rows).toHaveLength(3);
      if (!isRealIso(input)) {
        for (const row of rows) expect(row.outcome.kind).not.toBe('due');
      }
    }),
    fcConfig(),
  );
});

test('hero-path R3.3: anchors bank-notice and claim give unknown for every incident date', () => {
  fc.assert(
    fc.property(fc.oneof(day, fc.constant(null)), fc.integer({ min: 1, max: 30 }), (from, n) => {
      const pack = packWith(
        [
          rule('a', { workingDays: n }, 'bank-notice'),
          rule('b', { months: n }, 'claim'),
          rule('c', { workingDays: n }, 'claim'),
        ],
        [],
        330,
      );
      for (const row of deadlineRows(pack, from, 'en')) {
        expect(row.outcome).toEqual({ kind: 'unknown' });
      }
    }),
    fcConfig(),
  );
});

test('hero-path R3.3: rows follow pack order, repeat exactly, and leave the pack unchanged', () => {
  fc.assert(
    fc.property(
      day,
      fc.array(fc.integer({ min: 1, max: 10 }), { minLength: 1, maxLength: 5 }),
      (from, ns) => {
        const deadlines = ns.map((n, i) => rule(`d${String(i)}`, { workingDays: n }, 'incident'));
        const pack = packWith(deadlines, [], 330);
        const before = structuredClone(pack);
        const first = deadlineRows(pack, from, 'en');
        expect(first.map((r) => r.id)).toEqual(deadlines.map((d) => d.id));
        expect(deadlineRows(pack, from, 'en')).toEqual(first);
        expect(pack).toEqual(before);
      },
    ),
    fcConfig(),
  );
});

// Fixed examples: a past counterexample cannot silently return (D105). No seed is hard-coded.
const FIXED_EDGE: readonly unknown[] = [
  -0,
  NaN,
  Infinity,
  -Infinity,
  '',
  null,
  { '': 1 },
  '__proto__',
  'constructor',
  '\u{1F680}',
  [],
  [[[[]]]],
  '2026-02-30',
  longText,
];

test.each(FIXED_EDGE.map((value, index) => [index, value] as const))(
  'hero-path R3.3: fixed edge date %i gives no date',
  (_index, value) => {
    for (const row of deadlineRows(INDIA, value as string | null, 'en')) {
      expect(row.outcome.kind).not.toBe('due');
    }
  },
  60_000,
);

test('hero-path R3.3: fixed month-end examples', () => {
  const cases: readonly (readonly [string, number, string])[] = [
    ['2024-01-31', 1, '2024-02-29'],
    ['2023-01-31', 1, '2023-02-28'],
    ['2026-12-31', 2, '2027-02-28'],
    ['2000-02-29', 48, '2004-02-29'],
  ];
  for (const [from, n, expected] of cases) {
    const pack = packWith([rule('m', { months: n }, 'incident')], [], 330);
    const [row] = deadlineRows(pack, from, 'en');
    expect(oracleMonths(from, n), from).toBe(expected);
    expect(row?.outcome, from).toMatchObject({ kind: 'due', dueDate: expected });
  }
});
