// country-packs validator part A, meta: PACK-META-1 to 8 (R1.2, R5.1, R6.3, R10.x), isPackStale, P16, R9.3.
// Written before the code (task 4.1). Dates use a Gregorian leap rule and a day count written in this file.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { must } from '../test/must';
import { RELEASE_NOW, cloneJson, releaseReadyPack, validPack } from '../test/pack-fixtures';
import { isPackStale } from './pack-freshness';
import type { Pack, PackIssue } from './pack-types';
import { REQUIRED_LOCALES, validateMeta } from './validate-meta';

type Json = Record<string, unknown>;

// ---- independent date oracle ----
const DAY_MS = 86_400_000;
function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}
function daysIn(y: number, m: number): number {
  return must([31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]);
}
function fmt(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
/** Date string of the UTC day `n` days before the UTC day containing `now` (negative n: after). */
function dayOffset(now: number, n: number): string {
  let days = Math.floor(now / DAY_MS) - n;
  let y = 1970;
  while (days < 0) {
    y -= 1;
    days += isLeap(y) ? 366 : 365;
  }
  for (;;) {
    const len = isLeap(y) ? 366 : 365;
    if (days < len) break;
    days -= len;
    y += 1;
  }
  let m = 1;
  while (days >= daysIn(y, m)) {
    days -= daysIn(y, m);
    m += 1;
  }
  return fmt(y, m, days + 1);
}

// ---- helpers ----
function rules(issues: readonly PackIssue[]): string[] {
  return issues.map((i) => i.rule);
}
function expectShape(issues: readonly PackIssue[]): void {
  for (const i of issues) {
    expect(Object.keys(i).sort()).toEqual(['code', 'path', 'rule']);
    expect(i.code).toBe('GATE-PACK');
  }
}
function build(pack: Pack, meta: unknown = pack.meta): readonly PackIssue[] {
  return validateMeta(meta, pack, { mode: 'build' });
}
function withMeta(over: Json): { pack: Pack; meta: Json } {
  const pack = cloneJson(validPack());
  const meta = { ...(pack.meta as unknown as Json), ...over };
  return { pack, meta };
}
function has(issues: readonly PackIssue[], rule: string): boolean {
  return rules(issues).includes(rule);
}
const token = fc.stringMatching(/^[a-z0-9]{6,12}$/).map((s) => `zq9${s}`);

describe('country-packs R1.2: PACK-META-3 real calendar date', () => {
  test('country-packs R1.2: the base packs have clean meta', () => {
    const v = validPack();
    expect(build(v)).toEqual([]);
    const r = releaseReadyPack();
    expect(validateMeta(r.meta, r, { mode: 'release', now: RELEASE_NOW })).toEqual([]);
  });

  test('country-packs R1.2: named dates (30 Feb, non-leap 29 Feb, month 13 fail; leap 29 Feb passes)', () => {
    for (const bad of [
      '2026-02-30',
      '2025-02-29',
      '2026-13-01',
      '2026-00-10',
      '2026-04-31',
      '1900-02-29',
    ]) {
      const { pack, meta } = withMeta({ lastVerified: bad });
      expect(has(build(pack, meta), 'PACK-META-3')).toBe(true);
    }
    for (const good of ['2028-02-29', '2000-02-29', '2026-11-13']) {
      const { pack, meta } = withMeta({ lastVerified: good });
      expect(has(build(pack, meta), 'PACK-META-3')).toBe(false);
    }
  });

  test('country-packs R1.2: any generated y-m-d is accepted exactly when the calendar says so', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1900, max: 2400 }),
        fc.integer({ min: 0, max: 14 }),
        fc.integer({ min: 0, max: 33 }),
        (y, m, d) => {
          const valid = m >= 1 && m <= 12 && d >= 1 && d <= daysIn(y, m);
          const { pack, meta } = withMeta({ lastVerified: fmt(y, m, d) });
          expect(has(build(pack, meta), 'PACK-META-3')).toBe(!valid);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R1.2: non-date shapes fail', () => {
    for (const bad of [
      '',
      'yesterday',
      '2026-1-05',
      '2026-11-13T00:00:00Z',
      '13-11-2026',
      20261113,
      null,
      undefined,
    ]) {
      const { pack, meta } = withMeta({ lastVerified: bad });
      expect(has(build(pack, meta), 'PACK-META-3')).toBe(true);
    }
  });
});

describe('country-packs R6.1: PACK-META-1, 2 and 6 (META-2 and META-6 are design rules)', () => {
  test('country-packs R6.1 META-1: country must be IN, US or GB (the core country list)', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constantFrom('IN', 'US', 'GB', 'in', 'gb', 'UK', 'FR', '', 'India'),
          fc.string({ maxLength: 4 }),
        ),
        (c) => {
          const { pack, meta } = withMeta({ country: c });
          expect(has(build(pack, meta), 'PACK-META-1')).toBe(!['IN', 'US', 'GB'].includes(c));
        },
      ),
      fcConfig(),
    );
    for (const bad of [undefined, null, 1, ['IN']]) {
      const { pack, meta } = withMeta({ country: bad });
      expect(has(build(pack, meta), 'PACK-META-1')).toBe(true);
    }
  });

  test('country-packs R1.2 META-2: version length 1 to 32 (design rule for a well-formed meta)', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 45 }), (n) => {
        const { pack, meta } = withMeta({ version: 'v'.repeat(n) });
        expect(has(build(pack, meta), 'PACK-META-2')).toBe(n < 1 || n > 32);
      }),
      fcConfig(),
    );
    for (const bad of [undefined, null, 1.5, ['a']]) {
      const { pack, meta } = withMeta({ version: bad });
      expect(has(build(pack, meta), 'PACK-META-2')).toBe(true);
    }
  });

  test('country-packs R9.2 META-6: utcOffsetMinutes is an integer from -720 to 840 (an invalid offset is rejected)', () => {
    fc.assert(
      fc.property(fc.integer({ min: -1000, max: 1100 }), (n) => {
        const { pack, meta } = withMeta({ utcOffsetMinutes: n });
        expect(has(build(pack, meta), 'PACK-META-6')).toBe(n < -720 || n > 840);
      }),
      fcConfig(),
    );
    for (const bad of [-721, 841, 1.5, NaN, Infinity, -Infinity, '330', null, undefined]) {
      const { pack, meta } = withMeta({ utcOffsetMinutes: bad });
      expect(has(build(pack, meta), 'PACK-META-6')).toBe(true);
    }
    for (const ok of [-720, 0, 330, 840]) {
      const { pack, meta } = withMeta({ utcOffsetMinutes: ok });
      expect(has(build(pack, meta), 'PACK-META-6')).toBe(false);
    }
  });
});

describe('country-packs R5.1: PACK-META-4 required locales', () => {
  test('country-packs R5.1 META-4: locales must include REQUIRED_LOCALES for the country', () => {
    const sets: readonly (readonly string[])[] = [
      [],
      ['en'],
      ['te'],
      ['hi'],
      ['en', 'te'],
      ['en', 'hi'],
      ['te', 'hi'],
      ['en', 'te', 'hi'],
    ];
    fc.assert(
      fc.property(
        fc.constantFrom('IN', 'US', 'GB'),
        fc.constantFrom(...sets),
        (country, locales) => {
          const need = REQUIRED_LOCALES[country];
          const { pack, meta } = withMeta({ country, locales: [...locales] });
          expect(has(build(pack, meta), 'PACK-META-4')).toBe(
            !need.every((l) => locales.includes(l)),
          );
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R5.1 META-4: policy data says India needs en and te, US and GB need en', () => {
    expect([...REQUIRED_LOCALES.IN].sort()).toEqual(['en', 'te']);
    expect([...REQUIRED_LOCALES.US]).toEqual(['en']);
    expect([...REQUIRED_LOCALES.GB]).toEqual(['en']);
    const { pack, meta } = withMeta({ country: 'IN', locales: ['en'] });
    expect(has(build(pack, meta), 'PACK-META-4')).toBe(true);
  });
});

describe('country-packs R5.1: PACK-META-5 helpline contact', () => {
  const phoneNoSource = (): Pack => {
    const p = cloneJson(validPack());
    delete (p.contacts[0] as unknown as Json)['source'];
    return p;
  };

  test('country-packs R5.1 META-5: a ready pack fails when helplineContact is missing, unknown, not a phone, or has no source', () => {
    const cases: { pack: Pack; meta: Json }[] = [];
    const a = withMeta({});
    delete a.meta['helplineContact'];
    cases.push(a);
    cases.push(withMeta({ helplineContact: 'no-such-contact' }));
    cases.push(withMeta({ helplineContact: 'report-portal' })); // a url contact
    cases.push(withMeta({ helplineContact: '' }));
    cases.push(withMeta({ helplineContact: 7 }));
    const noSrc = phoneNoSource();
    cases.push({ pack: noSrc, meta: { ...(noSrc.meta as unknown as Json) } });
    for (const c of cases) {
      expect(c.meta['status'] ?? 'ready').toBe('ready');
      expect(has(build(c.pack, c.meta), 'PACK-META-5')).toBe(true);
    }
  });

  test('country-packs R5.1 META-5: the same problems are allowed when status is draft', () => {
    const a = withMeta({ status: 'draft' });
    delete a.meta['helplineContact'];
    expect(has(build(a.pack, a.meta), 'PACK-META-5')).toBe(false);
    for (const hc of ['no-such-contact', 'report-portal']) {
      const c = withMeta({ status: 'draft', helplineContact: hc });
      expect(has(build(c.pack, c.meta), 'PACK-META-5')).toBe(false);
    }
  });

  test('country-packs R5.1 META-5: a ready pack with a phone contact that has a source passes', () => {
    const { pack, meta } = withMeta({});
    expect(has(build(pack, meta), 'PACK-META-5')).toBe(false);
  });
});

describe('country-packs R10.3: the helpline is a phone number with a source, unless the pack is draft', () => {
  test('country-packs R10.3: a ready pack whose helpline is a url contact, unknown, or a phone without a source fails PACK-META-5', () => {
    const urlHelpline = withMeta({ helplineContact: 'report-portal' });
    expect(has(build(urlHelpline.pack, urlHelpline.meta), 'PACK-META-5')).toBe(true);
    const unknown = withMeta({ helplineContact: 'no-such-contact' });
    expect(has(build(unknown.pack, unknown.meta), 'PACK-META-5')).toBe(true);
    const noSource = cloneJson(validPack());
    delete (noSource.contacts[0] as unknown as Json)['source'];
    expect(has(build(noSource, noSource.meta), 'PACK-META-5')).toBe(true);
  });

  test('country-packs R10.3: a draft pack with the same helpline problems is not rejected for it', () => {
    for (const helplineContact of ['report-portal', 'no-such-contact']) {
      const { pack, meta } = withMeta({ status: 'draft', helplineContact });
      expect(has(build(pack, meta), 'PACK-META-5')).toBe(false);
    }
  });

  test('country-packs R10.3: a ready pack with a sourced phone helpline passes', () => {
    const { pack, meta } = withMeta({});
    expect(has(build(pack, meta), 'PACK-META-5')).toBe(false);
  });
});

describe('country-packs R10.4: isPackStale', () => {
  test('country-packs R10.4: stale exactly when more than 90 days old (90 not stale, 91 stale)', () => {
    expect(isPackStale(dayOffset(RELEASE_NOW, 90), RELEASE_NOW)).toBe(false);
    expect(isPackStale(dayOffset(RELEASE_NOW, 91), RELEASE_NOW)).toBe(true);
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 800 }), (n) => {
        expect(isPackStale(dayOffset(RELEASE_NOW, n), RELEASE_NOW)).toBe(n > 90);
      }),
      fcConfig(),
    );
  });

  test('country-packs R10.4: a custom maxDays moves the boundary', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 365 }), fc.integer({ min: 0, max: 400 }), (max, n) => {
        expect(isPackStale(dayOffset(RELEASE_NOW, n), RELEASE_NOW, max)).toBe(n > max);
      }),
      fcConfig(),
    );
  });

  test('country-packs R10.4: a future date is not stale', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 800 }), (n) => {
        expect(isPackStale(dayOffset(RELEASE_NOW, -n), RELEASE_NOW)).toBe(false);
      }),
      fcConfig(),
    );
  });

  test('country-packs R10.4: an invalid date is stale', () => {
    for (const bad of ['', 'abc', '2026-02-30', '2025-02-29', '2026-13-01', '2026-1-5']) {
      expect(isPackStale(bad, RELEASE_NOW)).toBe(true);
    }
  });
});

describe('country-packs R10.4: release rules PACK-META-7 and PACK-META-8', () => {
  const rel = (meta: unknown, now?: number): readonly PackIssue[] => {
    const pack = releaseReadyPack();
    return validateMeta(
      meta,
      pack,
      now === undefined ? { mode: 'release' } : { mode: 'release', now },
    );
  };
  const relMeta = (over: Json): Json => ({
    ...(releaseReadyPack().meta as unknown as Json),
    ...over,
  });

  test('country-packs R6.3 META-7: release rejects status draft and versions ending -draft; build accepts', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z0-9.]{1,12}$/), (stem) => {
        const m1 = relMeta({ status: 'draft' });
        const m2 = relMeta({ version: `${stem}-draft` });
        expect(has(rel(m1, RELEASE_NOW), 'PACK-META-7')).toBe(true);
        expect(has(rel(m2, RELEASE_NOW), 'PACK-META-7')).toBe(true);
        const p1 = cloneJson(releaseReadyPack());
        expect(has(validateMeta(m1, p1, { mode: 'build' }), 'PACK-META-7')).toBe(false);
        expect(has(validateMeta(m2, p1, { mode: 'build' }), 'PACK-META-7')).toBe(false);
        // a ready, non-draft version does not trigger it
        expect(has(rel(relMeta({ version: stem }), RELEASE_NOW), 'PACK-META-7')).toBe(false);
      }),
      fcConfig(),
    );
  });

  test('country-packs R10.4 META-8: release rejects lastVerified older than 90 days, accepts 90 and newer', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 400 }), (n) => {
        const meta = relMeta({ lastVerified: dayOffset(RELEASE_NOW, n) });
        expect(has(rel(meta, RELEASE_NOW), 'PACK-META-8')).toBe(n > 90);
        expect(
          has(
            validateMeta(meta, releaseReadyPack(), { mode: 'build', now: RELEASE_NOW }),
            'PACK-META-8',
          ),
        ).toBe(false);
      }),
      fcConfig(),
    );
  });

  test('country-packs R10.4 META-8: release without now gives PACK-META-8; build without now does not', () => {
    const meta = relMeta({});
    expect(has(rel(meta), 'PACK-META-8')).toBe(true);
    expect(has(validateMeta(meta, releaseReadyPack(), { mode: 'build' }), 'PACK-META-8')).toBe(
      false,
    );
  });

  test('country-packs R10.4: release rejects lastVerified older than 90 days (fixed examples at 89, 90, 91 and 400 days)', () => {
    const verdict = (n: number): boolean =>
      has(rel(relMeta({ lastVerified: dayOffset(RELEASE_NOW, n) }), RELEASE_NOW), 'PACK-META-8');
    expect(verdict(89)).toBe(false);
    expect(verdict(90)).toBe(false);
    expect(verdict(91)).toBe(true);
    expect(verdict(400)).toBe(true);
  });

  test('country-packs R10.4: the same stale date passes in build mode and the issue holds no pack value', () => {
    fc.assert(
      fc.property(fc.integer({ min: 91, max: 800 }), (n) => {
        const meta = relMeta({ lastVerified: dayOffset(RELEASE_NOW, n) });
        const issues = rel(meta, RELEASE_NOW);
        expect(has(issues, 'PACK-META-8')).toBe(true);
        expectShape(issues);
        expect(JSON.stringify(issues)).not.toContain(dayOffset(RELEASE_NOW, n));
        expect(has(validateMeta(meta, releaseReadyPack(), { mode: 'build' }), 'PACK-META-8')).toBe(
          false,
        );
      }),
      fcConfig(),
    );
  });

  test('country-packs R10.4 P16: one stale date (91 days) fails release with META-8 while build still passes', () => {
    const pack = cloneJson(releaseReadyPack());
    const meta = { ...(pack.meta as unknown as Json), lastVerified: dayOffset(RELEASE_NOW, 91) };
    const relIssues = validateMeta(meta, pack, { mode: 'release', now: RELEASE_NOW });
    expect(has(relIssues, 'PACK-META-8')).toBe(true);
    expectShape(relIssues);
    expect(validateMeta(meta, pack, { mode: 'build', now: RELEASE_NOW })).toEqual([]);
  });
});

describe('country-packs R9.3: meta issues never hold a pack value', () => {
  test('country-packs R9.3: injected values never appear in serialised issues', () => {
    fc.assert(
      fc.property(token, fc.constantFrom<'build' | 'release'>('build', 'release'), (tok, mode) => {
        const pack = cloneJson(validPack());
        const meta = {
          schemaVersion: 1,
          country: tok,
          version: tok.repeat(5),
          status: tok,
          lastVerified: tok,
          locales: [tok],
          helplineContact: tok,
          utcOffsetMinutes: tok,
          [tok]: tok,
        };
        const issues = validateMeta(meta, pack, { mode, now: RELEASE_NOW });
        expect(issues.length).toBeGreaterThan(0);
        expectShape(issues);
        expect(JSON.stringify(issues)).not.toContain(tok);
      }),
      fcConfig(),
    );
  });
});

// ---------- Edge values (D105, factory-line gate 2) ----------
// Fixed examples. Expected issue lists are read from validate-meta.ts and pack-freshness.ts: a bad field gives
// exactly the issue at its path. No test searches issue text for a value.
describe('country-packs edge values: meta (fixed examples)', () => {
  const LONG = 'Lng\u{1F383}'.repeat(25_000);
  const EMOJI = '\u{1F383}\u{1F987}';
  const NUMBERS: readonly number[] = [
    -0,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];
  /** Values that are not usable as a country, a date, a locale or a contact id. */
  const BAD_VALUES: readonly unknown[] = ['', EMOJI, LONG, '__proto__', 'constructor', ...NUMBERS];
  const HOSTILE_KEYS = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', ''] as const;

  const nested = (depth: number): unknown => {
    let v: unknown = [];
    for (let i = 0; i < depth; i++) v = [v];
    return v;
  };
  const setOwn = (o: object, k: string, v: unknown): void => {
    Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true });
  };
  const exact = (rule: string, path: string): PackIssue => ({ code: 'GATE-PACK', rule, path });
  const show = (v: unknown): string => {
    if (typeof v === 'string') return JSON.stringify(v.slice(0, 12));
    if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
    return Array.isArray(v) ? 'array' : typeof v;
  };

  /** The contract: no throw, meta and pack unchanged, same result twice, exact issue shape. */
  function metaContract(
    pack: Pack,
    meta: unknown,
    opts?: Parameters<typeof validateMeta>[2],
  ): readonly PackIssue[] {
    const metaCopy = structuredClone(meta);
    const packCopy = structuredClone(pack);
    const a = validateMeta(meta, pack, opts);
    const b = validateMeta(meta, pack, opts);
    expect(meta).toEqual(metaCopy);
    expect(pack).toEqual(packCopy);
    expect(a).toEqual(b);
    expectShape(a);
    return a;
  }

  /** Build mode on validPack with one meta field replaced. */
  function withField(field: string, value: unknown): readonly PackIssue[] {
    const { pack, meta } = withMeta({});
    meta[field] = value;
    return metaContract(pack, meta, { mode: 'build' });
  }
  function expectField(
    field: string,
    values: readonly unknown[],
    expected: readonly PackIssue[],
  ): void {
    for (const v of values) {
      expect(withField(field, v), `${field} ${show(v)}`).toEqual(expected);
    }
  }

  test('country-packs R1.2: a meta that is not a record (number, text, list, null, undefined) is PACK-SHAPE-1 at meta, in both modes', () => {
    const inputs: readonly unknown[] = [
      ...NUMBERS,
      '',
      EMOJI,
      LONG,
      [],
      nested(200),
      null,
      undefined,
    ];
    for (const mode of ['build', 'release'] as const) {
      for (const v of inputs) {
        const issues = metaContract(validPack(), v, { mode, now: RELEASE_NOW });
        expect(issues, `${mode} ${show(v)}`).toEqual([exact('PACK-SHAPE-1', 'meta')]);
      }
    }
  });

  test('country-packs R1.2: __proto__, constructor and other hostile keys on a valid meta are unknown keys', () => {
    for (const key of HOSTILE_KEYS) {
      const { pack, meta } = withMeta({});
      setOwn(meta, key, 'x');
      expect(metaContract(pack, meta, { mode: 'build' }), key).toEqual([
        exact('PACK-SHAPE-1', 'meta'),
      ]);
    }
  });

  test('country-packs R6.1: a country that is empty, emoji, long, hostile or a number is PACK-META-1 at the country', () => {
    expectField('country', BAD_VALUES, [exact('PACK-META-1', 'meta.country')]);
  });

  test('country-packs R1.2: a version that is empty, very long or a number is PACK-META-2; emoji and hostile words that fit are accepted', () => {
    expectField('version', ['', LONG, ...NUMBERS], [exact('PACK-META-2', 'meta.version')]);
    for (const ok of ['\u{1F383}'.repeat(3), '__proto__', 'constructor']) {
      expect(withField('version', ok), show(ok)).toEqual([]);
    }
  });

  test('country-packs R1.2: a lastVerified that is empty, emoji, long, hostile or a number is PACK-META-3 at the date', () => {
    expectField('lastVerified', BAD_VALUES, [exact('PACK-META-3', 'meta.lastVerified')]);
  });

  test('country-packs R5.1: locales that are not a list, or a list with an empty, emoji, long, hostile, numeric or array entry, are PACK-META-4', () => {
    const expected = [exact('PACK-META-4', 'meta.locales')];
    expectField('locales', [...BAD_VALUES, {}], expected);
    expectField('locales', [[], nested(200)], expected);
    for (const v of BAD_VALUES) {
      expect(withField('locales', ['en', 'te', v]), `entry ${show(v)}`).toEqual(expected);
    }
  });

  test('country-packs R5.1: a helplineContact that names no contact (empty, emoji, long, hostile or a number) is PACK-META-5 on a ready pack, and fine on a draft', () => {
    expectField('helplineContact', BAD_VALUES, [exact('PACK-META-5', 'meta.helplineContact')]);
    for (const v of BAD_VALUES) {
      const { pack, meta } = withMeta({ status: 'draft' });
      meta['helplineContact'] = v;
      expect(metaContract(pack, meta, { mode: 'build' }), `draft ${show(v)}`).toEqual([]);
    }
  });

  test('country-packs R9.2: NaN and the infinities as the UTC offset are PACK-META-6; -0 is an integer inside the range and is accepted', () => {
    expectField(
      'utcOffsetMinutes',
      [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, '', EMOJI, LONG],
      [exact('PACK-META-6', 'meta.utcOffsetMinutes')],
    );
    expect(withField('utcOffsetMinutes', -0)).toEqual([]);
    expect(withField('utcOffsetMinutes', -0)).toEqual(withField('utcOffsetMinutes', 0));
  });

  test('country-packs R1.2: a status or schemaVersion that is empty, emoji, long, hostile or a number is PACK-SHAPE-1 at that field', () => {
    expectField('status', BAD_VALUES, [exact('PACK-SHAPE-1', 'meta.status')]);
    expectField(
      'schemaVersion',
      [...BAD_VALUES, '1'],
      [exact('PACK-SHAPE-1', 'meta.schemaVersion')],
    );
  });

  test('country-packs R1.2: a note that is not text is PACK-SHAPE-1; an empty, emoji or very long note is accepted', () => {
    expectField('note', NUMBERS, [exact('PACK-SHAPE-1', 'meta.note')]);
    for (const ok of ['', EMOJI, LONG]) {
      expect(withField('note', ok), show(ok)).toEqual([]);
    }
  });

  test('country-packs R10.4: in release mode, a now that is NaN or infinite gives PACK-META-8; -0 is finite and a 1970 now is not stale for a later date', () => {
    const base = cloneJson(releaseReadyPack());
    for (const now of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(metaContract(base, base.meta, { mode: 'release', now }), show(now)).toEqual([
        exact('PACK-META-8', 'meta.lastVerified'),
      ]);
    }
    expect(metaContract(base, base.meta, { mode: 'release', now: -0 })).toEqual([]);
  });

  test('country-packs R10.4: isPackStale treats a bad date, or a now that is NaN or infinite, as stale, and -0 as the year 1970', () => {
    const cases: readonly string[] = ['', EMOJI, LONG, '__proto__', 'constructor'];
    for (const bad of cases) expect(isPackStale(bad, RELEASE_NOW), show(bad)).toBe(true);
    for (const n of NUMBERS) {
      expect(isPackStale(n as unknown as string, RELEASE_NOW), show(n)).toBe(true);
    }
    for (const now of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(isPackStale('2026-11-13', now), show(now)).toBe(true);
    }
    expect(isPackStale('2026-11-13', -0)).toBe(false);
    expect(isPackStale('1970-01-01', -0)).toBe(false);
    expect(isPackStale('1970-01-01', -0)).toBe(isPackStale('1970-01-01', 0));
  });
});
