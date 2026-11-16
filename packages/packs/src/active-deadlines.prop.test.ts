// P17: effective dates (country-packs R11.1, R11.2).
// Assumption: for an invalid incidentDate (not a real YYYY-MM-DD date) the stub signature returns
// a list, not an error, so we require an EMPTY list. Nothing is guessed into the result.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { must } from '../test/must';
import { cloneJson, validPack } from '../test/pack-fixtures';
import { activeDeadlines } from './active-deadlines';
import type { Pack, PackDeadline } from './pack-types';

const isLeap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dim = (y: number, m: number): number =>
  m === 2 ? (isLeap(y) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31;
const fmt = (y: number, m: number, d: number): string =>
  `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

const dateArb: fc.Arbitrary<string> = fc
  .tuple(fc.integer({ min: 2000, max: 2100 }), fc.integer({ min: 1, max: 12 }))
  .chain(([y, m]) => fc.integer({ min: 1, max: dim(y, m) }).map((d) => fmt(y, m, d)));

const badDateArb = fc.constantFrom(
  '',
  'abc',
  '2026-02-30',
  '2026-13-01',
  '2026-00-10',
  '2026-1-5',
  '2025-02-29',
  '2026-04-31',
);

const baseDeadline = (): PackDeadline => cloneJson(must(validPack().deadlines[0]));

const packArb: fc.Arbitrary<Pack> = fc
  .array(fc.option(dateArb, { nil: undefined }), { maxLength: 8 })
  .map((effs) => {
    const p = cloneJson(validPack()) as { deadlines: PackDeadline[] } & Pack;
    p.deadlines = effs.map((eff, i) => {
      const d = { ...baseDeadline(), id: `d${String(i)}` } as {
        -readonly [K in keyof PackDeadline]: PackDeadline[K];
      };
      if (eff !== undefined) d.effectiveFrom = eff;
      return d;
    });
    return p;
  });

describe('activeDeadlines (P17)', () => {
  test('country-packs R11.1: included exactly when there is no effectiveFrom or incidentDate >= effectiveFrom, order kept', () => {
    fc.assert(
      fc.property(packArb, dateArb, (pack, incident) => {
        const expected = pack.deadlines.filter(
          (d) => d.effectiveFrom === undefined || incident >= d.effectiveFrom,
        );
        expect(activeDeadlines(pack, incident)).toEqual(expected);
      }),
      fcConfig(),
    );
  });

  test('country-packs R11.1: a deadline without effectiveFrom is always included', () => {
    fc.assert(
      fc.property(dateArb, (incident) => {
        const pack = validPack();
        expect(activeDeadlines(pack, incident)).toEqual(pack.deadlines);
      }),
      fcConfig(),
    );
  });

  test('country-packs R11.1: the boundary day is included, the day before is not', () => {
    const pack = cloneJson(validPack()) as { deadlines: PackDeadline[] } & Pack;
    pack.deadlines = [{ ...baseDeadline(), id: 'later', effectiveFrom: '2026-04-01' }];
    expect(activeDeadlines(pack, '2026-04-01').map((d) => d.id)).toEqual(['later']);
    expect(activeDeadlines(pack, '2026-04-02').map((d) => d.id)).toEqual(['later']);
    expect(activeDeadlines(pack, '2026-03-31')).toEqual([]);
    expect(activeDeadlines(pack, '2025-12-31')).toEqual([]);
  });

  test('country-packs R11.2: the input pack is not mutated and the result holds only pack deadlines', () => {
    fc.assert(
      fc.property(packArb, dateArb, (pack, incident) => {
        const before = cloneJson(pack);
        const out = activeDeadlines(pack, incident);
        expect(pack).toEqual(before);
        for (const d of out) expect(pack.deadlines.some((x) => x.id === d.id)).toBe(true);
        const ids = out.map((d) => d.id);
        expect(new Set(ids).size).toBe(ids.length);
      }),
      fcConfig(),
    );
  });

  test('country-packs R11.2: the result is monotone, a later incident date never drops a deadline', () => {
    fc.assert(
      fc.property(packArb, dateArb, dateArb, (pack, a, b) => {
        const [early, late] = a <= b ? [a, b] : [b, a];
        const e = new Set(activeDeadlines(pack, early).map((d) => d.id));
        const l = new Set(activeDeadlines(pack, late).map((d) => d.id));
        for (const id of e) expect(l.has(id)).toBe(true);
      }),
      fcConfig(),
    );
  });

  test('country-packs R11.1: an invalid incidentDate gives an empty list (assumption stated in the file header)', () => {
    fc.assert(
      fc.property(packArb, badDateArb, (pack, bad) => {
        expect(activeDeadlines(pack, bad)).toEqual([]);
      }),
      fcConfig(),
    );
  });
});

// ---------- Edge values (D105, factory-line gate 2) ----------
// Expected results are read from active-deadlines.ts: an incident date that is not a real YYYY-MM-DD date
// gives an empty list, and a deadline whose own effectiveFrom is not a real date is left out.
const EDGE_LONG = 'Lng\u{1F383}'.repeat(25_000);
const EDGE_EMOJI = '\u{1F383}\u{1F987}';
const EDGE_NUMBERS: readonly number[] = [
  -0,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
];
// Digits that look like a date but are not ASCII: Arabic-Indic and full-width forms of 2026-01-05.
const ARABIC_INDIC_DATE = '\u0662\u0660\u0662\u0666-\u0660\u0661-\u0660\u0665';
const FULL_WIDTH_DATE = '\uFF12\uFF10\uFF12\uFF16-\uFF10\uFF11-\uFF10\uFF15';
const EDGE_TEXT: readonly string[] = [
  '',
  EDGE_EMOJI,
  EDGE_LONG,
  '__proto__',
  'constructor',
  ARABIC_INDIC_DATE,
  FULL_WIDTH_DATE,
  '2026-01-05\u0000',
  '2026-02-30',
];

function edgeShow(v: unknown): string {
  if (typeof v === 'string') return JSON.stringify(v.slice(0, 12));
  if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
  return typeof v;
}
function edgePackWith(deadlines: readonly PackDeadline[]): Pack {
  const p = cloneJson(validPack()) as { deadlines: PackDeadline[] } & Pack;
  p.deadlines = [...deadlines];
  return p;
}
/** The contract: no throw, pack unchanged, same result twice. */
function activeContract(pack: Pack, incident: unknown): readonly PackDeadline[] {
  const copy = structuredClone(pack);
  const a = activeDeadlines(pack, incident as string);
  const b = activeDeadlines(pack, incident as string);
  expect(pack).toEqual(copy);
  expect(a).toEqual(b);
  return a;
}

test('country-packs R11.1: an incident date that is empty, emoji, long, hostile, non-ASCII, malformed or a number gives an empty list', () => {
  const pack = validPack();
  expect(pack.deadlines.length).toBeGreaterThan(0);
  for (const v of [...EDGE_TEXT, ...EDGE_NUMBERS]) {
    expect(activeContract(pack, v), edgeShow(v)).toEqual([]);
  }
});

test('country-packs R11.1: a deadline whose effectiveFrom is not a real date is left out, a deadline without one stays', () => {
  const plain = cloneJson(must(validPack().deadlines[0]));
  const bad = [...EDGE_TEXT, ...EDGE_NUMBERS].map((v, i): PackDeadline => ({
    ...plain,
    id: `edge-${String(i)}`,
    effectiveFrom: v as string,
  }));
  const pack = edgePackWith([plain, ...bad]);
  expect(activeContract(pack, '2026-11-13')).toEqual([plain]);
  // Every bad value is left out for every later date too, not only for one incident date.
  for (const date of ['1990-01-01', '2100-12-31']) {
    expect(activeContract(pack, date), date).toEqual([plain]);
  }
});

test('country-packs R11.1: a pack with no deadlines gives an empty list for any incident date', () => {
  const pack = edgePackWith([]);
  for (const v of ['2026-11-13', ...EDGE_TEXT, ...EDGE_NUMBERS]) {
    expect(activeContract(pack, v), edgeShow(v)).toEqual([]);
  }
});

test('country-packs R11.1: a deadline id of __proto__ or constructor is just text and does not change the filter', () => {
  const base = cloneJson(must(validPack().deadlines[0]));
  const ids = ['__proto__', 'constructor', '', EDGE_EMOJI, EDGE_LONG];
  const list = ids.map((id): PackDeadline => ({ ...base, id }));
  const pack = edgePackWith(list);
  expect(activeContract(pack, '2026-11-13')).toEqual(list);
});
