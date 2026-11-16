// hero-path R3.3, R3.4, R3.6 (task 6.1): deadlineRows as examples. Dates are worked out by hand below.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   deadlineRows(pack: Pack, incidentDate: string | null, locale: AppLocale): readonly DeadlineRow[]
//   DeadlineRow { id, messageKey, sourceUrl: string | null, asOf, outcome }
//   outcome: { kind: 'asap' } | { kind: 'unknown' } | { kind: 'due'; dueDate: 'YYYY-MM-DD'; dateText }
//          | { kind: 'error'; code: 'E-CONFIG-INVALID' }
import { getPack, type Pack, type PackDeadline } from '@clawback/packs';
import { afterEach, expect, test, vi } from 'vitest';
import { deadlineRows } from './deadline-rows';

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const INDIA: Pack = loaded.value;

const SOURCE = { url: 'https://www.rbi.org.in/example', asOf: '2026-11-01' } as const;

function deadline(over: Partial<PackDeadline> & Pick<PackDeadline, 'id' | 'rule'>): PackDeadline {
  return {
    anchor: 'incident',
    messageKey: 'deadline.bankZeroLiability',
    source: SOURCE,
    ...over,
  };
}

function packWith(
  deadlines: readonly PackDeadline[],
  holidays: readonly string[] = [],
  utcOffsetMinutes = 330,
): Pack {
  return {
    ...INDIA,
    meta: { ...INDIA.meta, utcOffsetMinutes },
    deadlines,
    holidays: { dates: holidays },
  };
}

function outcomeOf(pack: Pack, date: string | null) {
  return deadlineRows(pack, date, 'en').map((row) => row.outcome);
}

afterEach(() => {
  vi.useRealTimers();
});

// 2026-11-06 is a Friday (2026-11-01 is a Sunday).
test('hero-path R3.3: 3 working days from Friday 2026-11-06 is Wednesday 2026-11-11', () => {
  const pack = packWith([deadline({ id: 'wd', rule: { workingDays: 3 } })]);
  const [outcome] = outcomeOf(pack, '2026-11-06');
  expect(outcome).toMatchObject({ kind: 'due', dueDate: '2026-11-11' });
});

test('hero-path R3.3: a holiday inside the count moves the date by one working day', () => {
  const pack = packWith([deadline({ id: 'wd', rule: { workingDays: 3 } })], ['2026-11-10']);
  const [outcome] = outcomeOf(pack, '2026-11-06');
  expect(outcome).toMatchObject({ kind: 'due', dueDate: '2026-11-12' });
});

test('hero-path R3.3: a holiday on a weekend does not count twice', () => {
  const pack = packWith([deadline({ id: 'wd', rule: { workingDays: 1 } })], ['2026-11-07']);
  const [outcome] = outcomeOf(pack, '2026-11-06');
  expect(outcome).toMatchObject({ kind: 'due', dueDate: '2026-11-09' });
});

test.each([
  ['2026-01-31', 1, '2026-02-28'],
  ['2026-11-06', 13, '2027-12-06'],
  ['2024-02-29', 12, '2025-02-28'],
  ['2026-10-31', 4, '2027-02-28'],
])('hero-path R3.3: %s plus %i months is %s', (from, months, expected) => {
  const pack = packWith([deadline({ id: 'mo', rule: { months } })]);
  const [outcome] = outcomeOf(pack, from);
  expect(outcome).toMatchObject({ kind: 'due', dueDate: expected });
});

test('hero-path R3.3: the pack offset does not move a date counted from a calendar day', () => {
  for (const offset of [-720, -330, 0, 330, 840]) {
    const pack = packWith([deadline({ id: 'wd', rule: { workingDays: 3 } })], [], offset);
    expect(outcomeOf(pack, '2026-11-06')[0], String(offset)).toMatchObject({
      kind: 'due',
      dueDate: '2026-11-11',
    });
  }
});

test('hero-path R3.3: the bundled India pack gives one unknown row and one asap row', () => {
  const rows = deadlineRows(INDIA, '2026-11-06', 'en');
  expect(rows.map((r) => r.id)).toEqual(['bank-zero-liability', 'report-1930']);
  expect(rows[0]?.outcome).toEqual({ kind: 'unknown' });
  expect(rows[1]?.outcome).toEqual({ kind: 'asap' });
  expect(rows[0]?.messageKey).toBe('deadline.bankZeroLiability');
  expect(rows[1]?.messageKey).toBe('deadline.report1930');
});

test('hero-path R3.3 R3.4: a deadline with a verified URL carries it, a marked one carries none', () => {
  const rows = deadlineRows(INDIA, '2026-11-06', 'en');
  expect(rows[0]?.sourceUrl).toBe(
    'https://www.rbi.org.in/Scripts/BS_ViewMasCirculardetails.aspx?id=11040',
  );
  expect(rows[0]?.asOf).toBe('2017-07-06');
  expect(rows[1]?.sourceUrl).toBeNull();
  expect(rows[1]?.asOf).toBe('2026-11-15');
});

test('hero-path R3.3: a missing incident date never gives a date', () => {
  for (const date of [null, '']) {
    for (const row of deadlineRows(INDIA, date, 'en')) {
      expect(row.outcome.kind, String(date)).not.toBe('due');
      expect(['unknown', 'asap']).toContain(row.outcome.kind);
    }
  }
  const pack = packWith([
    deadline({ id: 'wd', rule: { workingDays: 3 } }),
    deadline({ id: 'mo', rule: { months: 2 } }),
  ]);
  expect(outcomeOf(pack, null)).toEqual([{ kind: 'unknown' }, { kind: 'unknown' }]);
});

test('hero-path R3.3: bank-notice and claim anchors give unknown even with an incident date', () => {
  const pack = packWith([
    deadline({ id: 'a', rule: { workingDays: 3 }, anchor: 'bank-notice' }),
    deadline({ id: 'b', rule: { months: 13 }, anchor: 'claim' }),
    deadline({ id: 'c', rule: { months: 13 }, anchor: 'incident' }),
  ]);
  const outcomes = outcomeOf(pack, '2026-11-06');
  expect(outcomes[0]).toEqual({ kind: 'unknown' });
  expect(outcomes[1]).toEqual({ kind: 'unknown' });
  expect(outcomes[2]?.kind).toBe('due');
});

test('hero-path R3.3: an asap rule on the incident anchor gives asap', () => {
  const pack = packWith([deadline({ id: 'x', rule: 'asap' })]);
  expect(outcomeOf(pack, '2026-11-06')).toEqual([{ kind: 'asap' }]);
});

test('hero-path R3.3: a deadline that starts after the incident date is not listed', () => {
  const pack = packWith([
    deadline({ id: 'late', rule: { months: 1 }, effectiveFrom: '2026-12-01' }),
    deadline({ id: 'always', rule: { months: 1 } }),
  ]);
  expect(deadlineRows(pack, '2026-11-06', 'en').map((r) => r.id)).toEqual(['always']);
  expect(deadlineRows(pack, '2026-12-01', 'en').map((r) => r.id)).toEqual(['late', 'always']);
});

test('hero-path R3.3: a date that is not a real date gives no date', () => {
  const pack = packWith([deadline({ id: 'wd', rule: { workingDays: 3 } })]);
  for (const bad of [
    '2026-02-30',
    '2026-13-01',
    '06-11-2026',
    '2026-11-6',
    ' 2026-11-06',
    '\u{1F680}',
  ]) {
    for (const outcome of outcomeOf(pack, bad)) expect(outcome.kind, bad).not.toBe('due');
  }
});

test('hero-path R3.3: a core error becomes an E-CONFIG-INVALID row and not a date', () => {
  const badHoliday = packWith([deadline({ id: 'wd', rule: { workingDays: 3 } })], ['not-a-date']);
  expect(outcomeOf(badHoliday, '2026-11-06')).toEqual([
    { kind: 'error', code: 'E-CONFIG-INVALID' },
  ]);
  const badOffset = packWith([deadline({ id: 'wd', rule: { workingDays: 3 } })], [], 5000);
  expect(outcomeOf(badOffset, '2026-11-06')).toEqual([{ kind: 'error', code: 'E-CONFIG-INVALID' }]);
});

test('hero-path R3.6: the shown date text is the Intl text for the language and the pack country', () => {
  const pack = packWith([deadline({ id: 'wd', rule: { workingDays: 3 } })]);
  for (const locale of ['en', 'te'] as const) {
    const [row] = deadlineRows(pack, '2026-11-06', locale);
    const expected = new Intl.DateTimeFormat(`${locale}-IN`, { timeZone: 'UTC' }).format(
      new Date(Date.UTC(2026, 10, 11)),
    );
    expect(row?.outcome).toEqual({ kind: 'due', dueDate: '2026-11-11', dateText: expected });
  }
});

test('hero-path R3.3: ids that are __proto__ or empty stay in pack order', () => {
  const pack = packWith([
    deadline({ id: '__proto__', rule: 'asap' }),
    deadline({ id: '', rule: 'asap' }),
    deadline({ id: 'constructor', rule: 'asap' }),
  ]);
  expect(deadlineRows(pack, '2026-11-06', 'en').map((r) => r.id)).toEqual([
    '__proto__',
    '',
    'constructor',
  ]);
});

test('hero-path R3.3: the pack is not changed and the clock is never read', () => {
  const pack = packWith([deadline({ id: 'wd', rule: { workingDays: 3 } })], ['2026-11-10']);
  const before = structuredClone(pack);
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2020-01-01T00:00:00Z'));
  const first = deadlineRows(pack, '2026-11-06', 'en');
  vi.setSystemTime(new Date('2031-12-31T23:59:59Z'));
  const second = deadlineRows(pack, '2026-11-06', 'en');
  expect(second).toEqual(first);
  expect(pack).toEqual(before);
});

test('hero-path R3.3 R3.4: a deadline with no official source link never shows a date (cite-or-drop)', () => {
  const marked = deadline({
    id: 'marked',
    rule: { workingDays: 3 },
    source: { status: 'needs-official-url', asOf: '2026-11-01' },
  });
  const noUrl = deadline({
    id: 'no-url',
    rule: { workingDays: 3 },
    source: { asOf: '2026-11-01' },
  });
  const sourced = deadline({ id: 'sourced', rule: { workingDays: 3 } });
  const rows = deadlineRows(packWith([marked, noUrl, sourced]), '2026-11-06', 'en');
  expect(rows.map((row) => row.outcome.kind)).toEqual(['unknown', 'unknown', 'due']);
  expect(rows.map((row) => row.sourceUrl)).toEqual([null, null, SOURCE.url]);
});
