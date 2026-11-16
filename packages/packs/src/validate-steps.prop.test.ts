// Validator part B: steps, contacts, deadlines, holidays (country-packs task 4.3).
// Rules from the design, "Validation rules": PACK-STEP-1, PACK-DL-1, PACK-HOL-1.
// Assumption: each validator takes the WHOLE pack object (contactRef needs the contacts list)
// and reports paths that start with the section name ("steps", "contacts", "deadlines", "holidays").
// Oracles below (slug shape, calendar dates, order) are written here, not copied from code.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { must } from '../test/must';
import { cloneJson, validPack } from '../test/pack-fixtures';
import {
  validateContacts,
  validateDeadlines,
  validateHolidays,
  validateSteps,
} from './validate-steps';

type Json = Record<string, unknown>;
type Issue = { code: string; rule: string; path: string };

// ---- independent oracles ----
const isLeap = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dim = (y: number, m: number): number =>
  m === 2 ? (isLeap(y) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31;
const pad = (n: number, w: number): string => String(n).padStart(w, '0');
const fmt = (y: number, m: number, d: number): string => `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`;

const dateArb: fc.Arbitrary<string> = fc
  .tuple(fc.integer({ min: 1990, max: 2100 }), fc.integer({ min: 1, max: 12 }))
  .chain(([y, m]) => fc.integer({ min: 1, max: dim(y, m) }).map((d) => fmt(y, m, d)));

const badDateArb: fc.Arbitrary<string> = fc.oneof(
  fc.integer({ min: 1990, max: 2100 }).map((y) => fmt(y, 13, 1)),
  fc.integer({ min: 1990, max: 2100 }).map((y) => fmt(y, 0, 1)),
  fc.integer({ min: 1990, max: 2100 }).map((y) => fmt(y, 1, 0)),
  fc.integer({ min: 1990, max: 2100 }).map((y) => fmt(y, 4, 31)),
  fc.integer({ min: 1990, max: 2100 }).map((y) => fmt(y, 2, 30)),
  fc
    .integer({ min: 1990, max: 2100 })
    .filter((y) => !isLeap(y))
    .map((y) => fmt(y, 2, 29)),
  fc.constantFrom('', '2026-1-5', '26-01-05', '2026/01/05', 'not-a-date', '2026-01-05T00:00:00Z'),
);

const slugArb = fc.stringMatching(/^[a-z0-9.-]{1,48}$/);
const badSlugArb: fc.Arbitrary<string> = fc.oneof(
  fc
    .tuple(
      fc.stringMatching(/^[a-z0-9]{0,10}$/),
      fc.constantFrom('_', 'A', 'Z', ' ', '/', 'é'),
      fc.stringMatching(/^[a-z0-9]{0,10}$/),
    )
    .map(([a, c, b]) => a + c + b),
  fc.stringMatching(/^[a-z0-9.-]{49}$/),
  fc.constant(''),
);

function pack(): Json {
  return cloneJson(validPack()) as unknown as Json;
}
const arr = (p: Json, k: string): Json[] => p[k] as Json[];
/** One element of a pack section; the test knows it exists. */
const el = (p: Json, k: string, i: number): Json => must(arr(p, k)[i]);

function expectIssues(issues: readonly Issue[], rule: string | null, prefix: string): void {
  expect(issues.length).toBeGreaterThan(0);
  for (const i of issues) {
    expect(Object.keys(i).sort()).toEqual(['code', 'path', 'rule']);
    expect(i.code).toBe('GATE-PACK');
    expect(typeof i.rule).toBe('string');
    expect(i.path.startsWith(prefix)).toBe(true);
  }
  if (rule !== null) expect(issues.some((i) => i.rule === rule)).toBe(true);
}

const steps = (p: Json): readonly Issue[] => validateSteps(p, { mode: 'build' });
const contacts = (p: Json): readonly Issue[] => validateContacts(p, { mode: 'build' });
const deadlines = (p: Json): readonly Issue[] => validateDeadlines(p, { mode: 'build' });
const holidays = (p: Json): readonly Issue[] => validateHolidays(p, { mode: 'build' });

// ---------------- steps ----------------
describe('validateSteps (PACK-STEP-1)', () => {
  test('country-packs R2.2: the fixture pack has no step issues and input is not mutated', () => {
    const p = pack();
    const before = cloneJson(p);
    expect(steps(p)).toEqual([]);
    expect(p).toEqual(before);
  });

  test('country-packs R2.2: any chain of unique slug ids with earlier-only requires is accepted', () => {
    const chainArb = fc
      .uniqueArray(slugArb, { minLength: 1, maxLength: 8 })
      .chain((ids) =>
        fc.tuple(
          fc.constant(ids),
          fc.tuple(...ids.map((_, i) => fc.subarray(ids.slice(0, i)))),
          fc.tuple(...ids.map(() => fc.boolean())),
          fc.integer({ min: 0, max: ids.length - 1 }),
          fc.tuple(...ids.map(() => fc.boolean())),
        ),
      );
    fc.assert(
      fc.property(chainArb, ([ids, reqs, crit, criticalIdx, useRef]) => {
        const p = pack();
        const base = arr(p, 'steps')[0] as Json;
        p['steps'] = ids.map((id, i) => {
          const s = cloneJson(base);
          s['id'] = id;
          s['titleKey'] = `step.${id}.title`;
          s['critical'] = i === criticalIdx ? true : crit[i];
          s['requires'] = reqs[i];
          if (useRef[i]) s['contactRef'] = 'helpline-main';
          else delete s['contactRef'];
          return s;
        });
        expect(steps(p)).toEqual([]);
      }),
      fcConfig(),
    );
  });

  test('country-packs R2.2: a step id that is not [a-z0-9.-]{1,48} is rejected, without echoing the id', () => {
    fc.assert(
      fc.property(badSlugArb, (bad) => {
        const p = pack();
        el(p, 'steps', 2)['id'] = bad;
        const issues = steps(p);
        expectIssues(issues, 'PACK-STEP-1', 'steps');
        // Same reasoning as the contacts test: compare with a fixed invalid id instead of a substring.
        const reference = pack();
        el(reference, 'steps', 2)['id'] = '_';
        expect(issues).toEqual(steps(reference));
      }),
      fcConfig(),
    );
  });

  test('country-packs R2.2: regression examples for underscore, upper case and 49 characters', () => {
    for (const bad of ['file_report', 'File-report', 'a'.repeat(49)]) {
      const p = pack();
      el(p, 'steps', 2)['id'] = bad;
      expectIssues(steps(p), 'PACK-STEP-1', 'steps');
    }
    const p = pack();
    el(p, 'steps', 2)['id'] = 'a'.repeat(48);
    expect(steps(p)).toEqual([]);
  });

  test('country-packs R2.2: any slug id of 1 to 48 allowed characters is accepted', () => {
    fc.assert(
      fc.property(
        slugArb.filter((s) => s !== 'call-helpline' && s !== 'tell-bank'),
        (id) => {
          const p = pack();
          el(p, 'steps', 2)['id'] = id;
          expect(steps(p)).toEqual([]);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R2.2: a duplicate step id is rejected', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1 }), (i) => {
        const p = pack();
        const s = arr(p, 'steps');
        must(s[2])['id'] = must(s[i])['id'];
        expectIssues(steps(p), 'PACK-STEP-1', 'steps');
      }),
      fcConfig(),
    );
  });

  test('country-packs R2.2: a forward reference in requires is rejected, a self reference is rejected', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), fc.integer({ min: 0, max: 2 }), (i, j) => {
        fc.pre(j >= i);
        const p = pack();
        const s = arr(p, 'steps');
        must(s[i])['requires'] = [
          ...(must(s[i])['requires'] as string[]),
          must(s[j])['id'] as string,
        ];
        expectIssues(steps(p), 'PACK-STEP-1', 'steps');
      }),
      fcConfig(),
    );
  });

  test('country-packs R2.2: requires naming an unknown id is rejected', () => {
    fc.assert(
      fc.property(
        slugArb.filter((s) => !['call-helpline', 'tell-bank', 'file-report'].includes(s)),
        (ghost) => {
          const p = pack();
          el(p, 'steps', 1)['requires'] = ['call-helpline', ghost];
          expectIssues(steps(p), 'PACK-STEP-1', 'steps');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R2.3: list order is meaningful; moving a dependent step before its dependency is rejected', () => {
    const p = pack();
    const s = arr(p, 'steps');
    [s[0], s[1]] = [must(s[1]), must(s[0])];
    expectIssues(steps(p), 'PACK-STEP-1', 'steps');
  });

  test('country-packs R2.2: contactRef must name an existing contact', () => {
    fc.assert(
      fc.property(
        slugArb.filter((s) => s !== 'helpline-main' && s !== 'report-portal'),
        (ghost) => {
          const p = pack();
          el(p, 'steps', 0)['contactRef'] = ghost;
          expectIssues(steps(p), 'PACK-STEP-1', 'steps');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R2.3: a pack with no critical step is rejected; one critical step is enough', () => {
    const none = pack();
    for (const s of arr(none, 'steps')) s['critical'] = false;
    expectIssues(steps(none), 'PACK-STEP-1', 'steps');

    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 }), (keep) => {
        const p = pack();
        arr(p, 'steps').forEach((s, i) => (s['critical'] = i === keep));
        expect(steps(p)).toEqual([]);
      }),
      fcConfig(),
    );
  });

  test('country-packs R2.2: unknown keys on a step are rejected, whatever the key and value', () => {
    fc.assert(
      fc.property(
        fc
          .stringMatching(/^[a-zA-Z]{1,12}$/)
          .filter(
            (k) =>
              ![
                'id',
                'titleKey',
                'critical',
                'requires',
                'contactRef',
                'source',
                'secondary',
                '__proto__',
                'constructor',
                'toString',
                'valueOf',
                'hasOwnProperty',
              ].includes(k),
          ),
        fc.oneof(fc.string(), fc.integer(), fc.boolean()),
        fc.integer({ min: 0, max: 2 }),
        (key, value, i) => {
          const p = pack();
          el(p, 'steps', i)[key] = value;
          expectIssues(steps(p), null, 'steps');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R2.2: the validator never changes the pack it reads', () => {
    fc.assert(
      fc.property(badSlugArb, fc.boolean(), (bad, flip) => {
        const p = pack();
        el(p, 'steps', 2)['id'] = bad;
        if (flip) el(p, 'steps', 0)['critical'] = false;
        const before = cloneJson(p);
        steps(p);
        expect(p).toEqual(before);
      }),
      fcConfig(),
    );
  });
});

// ---------------- contacts ----------------
describe('validateContacts (contact shape)', () => {
  test('country-packs R2.2: the fixture contacts have no issues', () => {
    expect(contacts(pack())).toEqual([]);
  });

  test('country-packs R2.2: contact ids must be unique slugs', () => {
    fc.assert(
      fc.property(badSlugArb, (bad) => {
        const p = pack();
        el(p, 'contacts', 1)['id'] = bad;
        const issues = contacts(p);
        expectIssues(issues, null, 'contacts');
        // A substring check is unsound: short ids such as "A" occur in "GATE-PACK". Instead, the
        // issues must be identical to those for a fixed invalid id, so the id value is never echoed.
        const reference = pack();
        el(reference, 'contacts', 1)['id'] = '_';
        expect(issues).toEqual(contacts(reference));
      }),
      fcConfig(),
    );
    const dup = pack();
    el(dup, 'contacts', 1)['id'] = el(dup, 'contacts', 0)['id'];
    expectIssues(contacts(dup), null, 'contacts');
  });

  test('country-packs R2.2: any slug id for a contact is accepted when unique', () => {
    fc.assert(
      fc.property(
        slugArb.filter((s) => s !== 'helpline-main'),
        (id) => {
          const p = pack();
          el(p, 'contacts', 1)['id'] = id;
          expect(contacts(p)).toEqual([]);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R2.2: type must be phone, url or instruction', () => {
    fc.assert(
      fc.property(
        fc.string().filter((s) => !['phone', 'url', 'instruction'].includes(s)),
        (bad) => {
          const p = pack();
          el(p, 'contacts', 0)['type'] = bad;
          expectIssues(contacts(p), null, 'contacts');
        },
      ),
      fcConfig(),
    );
    for (const ok of ['phone', 'url', 'instruction']) {
      const p = pack();
      el(p, 'contacts', 1)['type'] = ok;
      expect(contacts(p)).toEqual([]);
    }
  });

  test('country-packs R2.2: empty name, value or purposeKey is rejected', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('name', 'value', 'purposeKey'),
        fc.integer({ min: 0, max: 1 }),
        (field, i) => {
          const p = pack();
          el(p, 'contacts', i)[field] = '';
          expectIssues(contacts(p), null, 'contacts');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R2.2: unknown keys on a contact are rejected', () => {
    const p = pack();
    el(p, 'contacts', 0)['extra'] = 'x';
    expectIssues(contacts(p), null, 'contacts');
  });
});

// ---------------- deadlines ----------------
describe('validateDeadlines (PACK-DL-1)', () => {
  const setRule = (rule: unknown): Json => {
    const p = pack();
    el(p, 'deadlines', 0)['rule'] = rule;
    return p;
  };

  test('country-packs R4.1: the fixture deadlines have no issues', () => {
    expect(deadlines(pack())).toEqual([]);
  });

  test('country-packs R4.1: workingDays and months from 1 to 60, and the string asap, are accepted', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 60 }),
        fc.constantFrom('workingDays', 'months'),
        (n, key) => {
          expect(deadlines(setRule({ [key]: n }))).toEqual([]);
        },
      ),
      fcConfig(),
    );
    expect(deadlines(setRule('asap'))).toEqual([]);
  });

  test('country-packs R4.1: integers outside 1 to 60 are rejected', () => {
    const outside = fc.oneof(
      fc.integer({ min: 61, max: 100000 }),
      fc.integer({ min: -100000, max: 0 }),
    );
    fc.assert(
      fc.property(outside, fc.constantFrom('workingDays', 'months'), (n, key) => {
        expectIssues(deadlines(setRule({ [key]: n })), 'PACK-DL-1', 'deadlines');
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: non-integer numbers are rejected', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1, max: 60, noNaN: true }).filter((x) => !Number.isInteger(x)),
        fc.constantFrom('workingDays', 'months'),
        (x, key) => {
          expectIssues(deadlines(setRule({ [key]: x })), 'PACK-DL-1', 'deadlines');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R4.1: regression examples 0, 61, 1.5, -1 and the string "3" fail', () => {
    for (const bad of [0, 61, 1.5, -1, '3']) {
      expectIssues(deadlines(setRule({ workingDays: bad })), 'PACK-DL-1', 'deadlines');
      expectIssues(deadlines(setRule({ months: bad })), 'PACK-DL-1', 'deadlines');
    }
  });

  test('country-packs R4.1: any string other than exactly asap fails; other shapes fail', () => {
    fc.assert(
      fc.property(
        fc.string().filter((s) => s !== 'asap'),
        (s) => {
          expectIssues(deadlines(setRule(s)), 'PACK-DL-1', 'deadlines');
        },
      ),
      fcConfig(),
    );
    for (const bad of [
      'ASAP',
      ' asap',
      'asap ',
      null,
      5,
      true,
      [],
      {},
      { days: 3 },
      { workingDays: 3, months: 3 },
    ]) {
      expectIssues(deadlines(setRule(bad)), 'PACK-DL-1', 'deadlines');
    }
  });

  test('country-packs R4.1: anchor must be incident, bank-notice or claim', () => {
    for (const ok of ['incident', 'bank-notice', 'claim']) {
      const p = pack();
      el(p, 'deadlines', 0)['anchor'] = ok;
      expect(deadlines(p)).toEqual([]);
    }
    fc.assert(
      fc.property(
        fc.string().filter((s) => !['incident', 'bank-notice', 'claim'].includes(s)),
        (bad) => {
          const p = pack();
          el(p, 'deadlines', 0)['anchor'] = bad;
          expectIssues(deadlines(p), 'PACK-DL-1', 'deadlines');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R4.1: deadline ids must be unique slugs', () => {
    fc.assert(
      fc.property(badSlugArb, (bad) => {
        const p = pack();
        el(p, 'deadlines', 1)['id'] = bad;
        expectIssues(deadlines(p), 'PACK-DL-1', 'deadlines');
      }),
      fcConfig(),
    );
    const dup = pack();
    el(dup, 'deadlines', 1)['id'] = el(dup, 'deadlines', 0)['id'];
    expectIssues(deadlines(dup), 'PACK-DL-1', 'deadlines');
  });

  test('country-packs R4.1: an empty messageKey is rejected', () => {
    const p = pack();
    el(p, 'deadlines', 0)['messageKey'] = '';
    expectIssues(deadlines(p), 'PACK-DL-1', 'deadlines');
  });

  test('country-packs R11.1: effectiveFrom must be a real calendar date when present', () => {
    fc.assert(
      fc.property(dateArb, (d) => {
        const p = pack();
        el(p, 'deadlines', 0)['effectiveFrom'] = d;
        expect(deadlines(p)).toEqual([]);
      }),
      fcConfig(),
    );
    fc.assert(
      fc.property(badDateArb, (d) => {
        const p = pack();
        el(p, 'deadlines', 0)['effectiveFrom'] = d;
        expectIssues(deadlines(p), 'PACK-DL-1', 'deadlines');
      }),
      fcConfig(),
    );
  });

  test('country-packs R11.1: regression examples for the leap rule', () => {
    const cases: [string, boolean][] = [
      ['2024-02-29', true],
      ['2000-02-29', true],
      ['1900-02-29', false],
      ['2100-02-29', false],
      ['2026-02-29', false],
    ];
    for (const [d, ok] of cases) {
      const p = pack();
      el(p, 'deadlines', 0)['effectiveFrom'] = d;
      if (ok) expect(deadlines(p)).toEqual([]);
      else expectIssues(deadlines(p), 'PACK-DL-1', 'deadlines');
    }
  });

  test('country-packs R4.1: unknown keys on a deadline are rejected', () => {
    const p = pack();
    el(p, 'deadlines', 0)['extra'] = 1;
    expectIssues(deadlines(p), null, 'deadlines');
  });
});

// ---------------- holidays ----------------
describe('validateHolidays (PACK-HOL-1)', () => {
  const withHolidays = (dates: unknown, source?: unknown): Json => {
    const p = pack();
    const h: Json = { dates };
    if (source !== undefined) h['source'] = source;
    p['holidays'] = h;
    return p;
  };
  const source = (): unknown => cloneJson(el(pack(), 'contacts', 0)['source']);
  const sortedUnique = fc
    .uniqueArray(dateArb, { minLength: 1, maxLength: 10 })
    .map((a) => [...a].sort());

  test('country-packs R4.1: an empty list without a source is fine; an empty list with a source is fine', () => {
    expect(holidays(withHolidays([]))).toEqual([]);
    expect(holidays(withHolidays([], source()))).toEqual([]);
  });

  test('country-packs R4.1: sorted unique valid dates with a source are accepted', () => {
    fc.assert(
      fc.property(sortedUnique, (dates) => {
        expect(holidays(withHolidays(dates, source()))).toEqual([]);
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: a non-empty list without a source is rejected', () => {
    fc.assert(
      fc.property(sortedUnique, (dates) => {
        expectIssues(holidays(withHolidays(dates)), 'PACK-HOL-1', 'holidays');
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: an invalid date is rejected', () => {
    fc.assert(
      fc.property(sortedUnique, badDateArb, (dates, bad) => {
        const list = [...dates, bad];
        expectIssues(holidays(withHolidays(list, source())), 'PACK-HOL-1', 'holidays');
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: a duplicate date is rejected', () => {
    fc.assert(
      fc.property(sortedUnique, (dates) => {
        const list = [...dates, must(dates[dates.length - 1])];
        expectIssues(holidays(withHolidays(list, source())), 'PACK-HOL-1', 'holidays');
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: dates that are not ascending are rejected', () => {
    fc.assert(
      fc.property(fc.uniqueArray(dateArb, { minLength: 2, maxLength: 10 }), (dates) => {
        const asc = [...dates].sort();
        const desc = [...asc].reverse();
        expectIssues(holidays(withHolidays(desc, source())), 'PACK-HOL-1', 'holidays');
      }),
      fcConfig(),
    );
  });

  test('country-packs R4.1: regression example, 2024-02-29 is a real holiday date, 2025-02-29 is not', () => {
    expect(holidays(withHolidays(['2024-02-29'], source()))).toEqual([]);
    expectIssues(holidays(withHolidays(['2025-02-29'], source())), 'PACK-HOL-1', 'holidays');
  });
});

// ---------------- issues never carry pack values ----------------
describe('issue shape', () => {
  test('country-packs R2.2: an issue holds only code, rule and path, with no value from the pack', () => {
    const marker = 'zz-marker-value';
    const p = pack();
    el(p, 'steps', 1)['contactRef'] = marker;
    el(p, 'deadlines', 0)['anchor'] = marker;
    el(p, 'contacts', 0)['type'] = marker;
    p['holidays'] = { dates: [marker] };
    const all = [...steps(p), ...contacts(p), ...deadlines(p), ...holidays(p)];
    expectIssues(all, null, '');
    expect(JSON.stringify(all)).not.toContain(marker);
  });
});

// ---------------- edge values (D105, factory-line gate 2) ----------------
// Fixed examples. Every expected issue list below is read from validate-steps.ts: a value that fails a
// check gives exactly the issue at that path, nothing else. No test searches issue text for a value.
describe('validate-steps: edge values (fixed examples)', () => {
  const LONG = 'Lng\u{1F383}'.repeat(25_000);
  const EMOJI = '\u{1F383}\u{1F987}';
  const NUMBERS: readonly number[] = [
    -0,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];
  /** Text and number values that are never a valid slug, a non-empty key, a date or a boolean. */
  const BAD_VALUES: readonly unknown[] = ['', EMOJI, LONG, '__proto__', ...NUMBERS];
  const HOSTILE_KEYS = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', ''] as const;

  const nested = (depth: number): unknown => {
    let v: unknown = [];
    for (let i = 0; i < depth; i++) v = [v];
    return v;
  };
  const setOwn = (o: object, k: string, v: unknown): void => {
    Object.defineProperty(o, k, { value: v, enumerable: true, writable: true, configurable: true });
  };
  const exact = (rule: string, path: string): Issue => ({ code: 'GATE-PACK', rule, path });
  const show = (v: unknown): string => {
    if (typeof v === 'string') return JSON.stringify(v.slice(0, 12));
    if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
    return Array.isArray(v) ? 'array' : typeof v;
  };

  type Run = (p: unknown) => readonly Issue[];
  const runSteps: Run = (p) => validateSteps(p, { mode: 'build' });
  const runContacts: Run = (p) => validateContacts(p, { mode: 'build' });
  const runDeadlines: Run = (p) => validateDeadlines(p, { mode: 'build' });
  const runHolidays: Run = (p) => validateHolidays(p, { mode: 'build' });

  /** The contract: no throw, no mutation, same result twice, exact issue shape. */
  function contract(run: Run, input: unknown): readonly Issue[] {
    const copy = structuredClone(input);
    const a = run(input);
    const b = run(input);
    expect(input).toEqual(copy);
    expect(a).toEqual(b);
    for (const i of a) {
      expect(Object.keys(i).sort()).toEqual(['code', 'path', 'rule']);
      expect(i.code).toBe('GATE-PACK');
      expect(typeof i.rule).toBe('string');
      expect(typeof i.path).toBe('string');
    }
    return a;
  }

  function expectEach(
    label: string,
    run: Run,
    values: readonly unknown[],
    build: (v: unknown) => Json,
    expected: readonly Issue[],
  ): void {
    for (const v of values) {
      expect(contract(run, build(v)), `${label} ${show(v)}`).toEqual(expected);
    }
  }

  const holidaySource = (): unknown => cloneJson(el(pack(), 'contacts', 0)['source']);

  test('country-packs R2.2 R4.1: an own __proto__, constructor, toString, hasOwnProperty or empty key on a step, contact or deadline is an unknown key', () => {
    const runners = { steps: runSteps, contacts: runContacts, deadlines: runDeadlines } as const;
    const sizes = { steps: 3, contacts: 2, deadlines: 2 } as const;
    fc.assert(
      fc.property(
        fc.constantFrom<'steps' | 'contacts' | 'deadlines'>('steps', 'contacts', 'deadlines'),
        fc.nat(),
        fc.constantFrom(...HOSTILE_KEYS),
        fc.oneof(fc.string(), fc.integer(), fc.boolean()),
        (section, n, key, value) => {
          const p = pack();
          const i = n % sizes[section];
          setOwn(el(p, section, i), key, value);
          expect(contract(runners[section], p)).toEqual([
            exact('PACK-SHAPE-1', `${section}[${String(i)}]`),
          ]);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R2.2: hostile own keys on a step, contact and deadline, as fixed examples', () => {
    for (const key of HOSTILE_KEYS) {
      for (const [section, run] of [
        ['steps', runSteps],
        ['contacts', runContacts],
        ['deadlines', runDeadlines],
      ] as const) {
        const p = pack();
        setOwn(el(p, section, 0), key, 'x');
        expect(contract(run, p), `${section} ${key}`).toEqual([
          exact('PACK-SHAPE-1', `${section}[0]`),
        ]);
      }
    }
  });

  test('country-packs R2.2: an invalid step id (empty, emoji, 125,000 characters, __proto__, -0, NaN, infinities) is PACK-STEP-1 at the id', () => {
    expectEach(
      'step id',
      runSteps,
      BAD_VALUES,
      (v) => {
        const p = pack();
        el(p, 'steps', 2)['id'] = v;
        return p;
      },
      [exact('PACK-STEP-1', 'steps[2].id')],
    );
  });

  test('country-packs R2.2: "constructor" is a valid slug, so a step, contact and deadline may use it as an id', () => {
    const s = pack();
    el(s, 'steps', 2)['id'] = 'constructor';
    expect(contract(runSteps, s)).toEqual([]);
    const c = pack();
    el(c, 'contacts', 1)['id'] = 'constructor';
    expect(contract(runContacts, c)).toEqual([]);
    const d = pack();
    el(d, 'deadlines', 1)['id'] = 'constructor';
    expect(contract(runDeadlines, d)).toEqual([]);
  });

  test('country-packs R2.2: a requires entry that is empty, hostile, long, emoji, a number or an array is PACK-STEP-1 at that entry; an empty requires is fine', () => {
    expectEach(
      'requires',
      runSteps,
      [...BAD_VALUES, 'constructor', nested(200)],
      (v) => {
        const p = pack();
        el(p, 'steps', 1)['requires'] = [v];
        return p;
      },
      [exact('PACK-STEP-1', 'steps[1].requires[0]')],
    );
    const empty = pack();
    el(empty, 'steps', 1)['requires'] = [];
    expect(contract(runSteps, empty)).toEqual([]);
  });

  test('country-packs R2.2: a contactRef that names no contact, or is not text, is PACK-STEP-1 at the contactRef', () => {
    expectEach(
      'contactRef',
      runSteps,
      [...BAD_VALUES, 'constructor', 'toString'],
      (v) => {
        const p = pack();
        el(p, 'steps', 0)['contactRef'] = v;
        return p;
      },
      [exact('PACK-STEP-1', 'steps[0].contactRef')],
    );
  });

  test('country-packs R2.2: an empty or numeric titleKey is PACK-SHAPE-1; emoji and very long keys are accepted', () => {
    expectEach(
      'titleKey',
      runSteps,
      ['', ...NUMBERS],
      (v) => {
        const p = pack();
        el(p, 'steps', 0)['titleKey'] = v;
        return p;
      },
      [exact('PACK-SHAPE-1', 'steps[0].titleKey')],
    );
    for (const ok of [EMOJI, LONG]) {
      const p = pack();
      el(p, 'steps', 0)['titleKey'] = ok;
      expect(contract(runSteps, p)).toEqual([]);
    }
  });

  test('country-packs R2.3: -0, NaN and the infinities as critical are PACK-SHAPE-1 at the flag', () => {
    expectEach(
      'critical',
      runSteps,
      NUMBERS,
      (v) => {
        const p = pack();
        el(p, 'steps', 0)['critical'] = v;
        return p;
      },
      [exact('PACK-SHAPE-1', 'steps[0].critical')],
    );
  });

  test('country-packs R2.2: steps that are empty, not a list, or a list holding an array', () => {
    const empty = pack();
    empty['steps'] = [];
    expect(contract(runSteps, empty)).toEqual([exact('PACK-STEP-1', 'steps')]);
    expectEach(
      'steps value',
      runSteps,
      [...NUMBERS, '', LONG, {}],
      (v) => {
        const p = pack();
        p['steps'] = v;
        return p;
      },
      [exact('PACK-STEP-1', 'steps')],
    );
    const deep = pack();
    deep['steps'] = [nested(200)];
    expect(contract(runSteps, deep)).toEqual([
      exact('PACK-SHAPE-1', 'steps[0]'),
      exact('PACK-STEP-1', 'steps'),
    ]);
  });

  test('country-packs R2.2: an invalid contact id, or an empty or numeric name, value or purposeKey, is PACK-SHAPE-1 at that field', () => {
    expectEach(
      'contact id',
      runContacts,
      BAD_VALUES,
      (v) => {
        const p = pack();
        el(p, 'contacts', 1)['id'] = v;
        return p;
      },
      [exact('PACK-SHAPE-1', 'contacts[1].id')],
    );
    for (const field of ['name', 'value', 'purposeKey']) {
      expectEach(
        `contact ${field}`,
        runContacts,
        ['', ...NUMBERS],
        (v) => {
          const p = pack();
          el(p, 'contacts', 0)[field] = v;
          return p;
        },
        [exact('PACK-SHAPE-1', `contacts[0].${field}`)],
      );
      for (const ok of [EMOJI, LONG]) {
        const p = pack();
        el(p, 'contacts', 0)[field] = ok;
        expect(contract(runContacts, p), `${field} ${show(ok)}`).toEqual([]);
      }
    }
  });

  test('country-packs R2.2: a contact type that is empty, hostile, long, emoji, numeric or another word is PACK-SHAPE-1 at the type', () => {
    expectEach(
      'contact type',
      runContacts,
      [...BAD_VALUES, 'constructor', 'Phone'],
      (v) => {
        const p = pack();
        el(p, 'contacts', 0)['type'] = v;
        return p;
      },
      [exact('PACK-SHAPE-1', 'contacts[0].type')],
    );
  });

  test('country-packs R4.1: -0, NaN, the infinities, hostile keys and non-record values as a deadline rule are PACK-DL-1 at the rule', () => {
    for (const key of ['workingDays', 'months']) {
      expectEach(
        `${key} count`,
        runDeadlines,
        NUMBERS,
        (v) => {
          const p = pack();
          el(p, 'deadlines', 0)['rule'] = { [key]: v };
          return p;
        },
        [exact('PACK-DL-1', 'deadlines[0].rule')],
      );
    }
    for (const key of HOSTILE_KEYS) {
      const rule = {};
      setOwn(rule, key, 3);
      const p = pack();
      el(p, 'deadlines', 0)['rule'] = rule;
      expect(contract(runDeadlines, p), `rule key ${key}`).toEqual([
        exact('PACK-DL-1', 'deadlines[0].rule'),
      ]);
    }
    expectEach(
      'rule value',
      runDeadlines,
      [...BAD_VALUES, 'constructor', [], nested(200), {}],
      (v) => {
        const p = pack();
        el(p, 'deadlines', 0)['rule'] = v;
        return p;
      },
      [exact('PACK-DL-1', 'deadlines[0].rule')],
    );
  });

  test('country-packs R4.1: an invalid deadline id, anchor, messageKey or effectiveFrom is PACK-DL-1 at that field', () => {
    expectEach(
      'deadline id',
      runDeadlines,
      BAD_VALUES,
      (v) => {
        const p = pack();
        el(p, 'deadlines', 1)['id'] = v;
        return p;
      },
      [exact('PACK-DL-1', 'deadlines[1].id')],
    );
    expectEach(
      'anchor',
      runDeadlines,
      [...BAD_VALUES, 'constructor'],
      (v) => {
        const p = pack();
        el(p, 'deadlines', 0)['anchor'] = v;
        return p;
      },
      [exact('PACK-DL-1', 'deadlines[0].anchor')],
    );
    expectEach(
      'messageKey',
      runDeadlines,
      ['', ...NUMBERS],
      (v) => {
        const p = pack();
        el(p, 'deadlines', 0)['messageKey'] = v;
        return p;
      },
      [exact('PACK-DL-1', 'deadlines[0].messageKey')],
    );
    expectEach(
      'effectiveFrom',
      runDeadlines,
      [...BAD_VALUES, 'constructor'],
      (v) => {
        const p = pack();
        el(p, 'deadlines', 0)['effectiveFrom'] = v;
        return p;
      },
      [exact('PACK-DL-1', 'deadlines[0].effectiveFrom')],
    );
  });

  test('country-packs R4.1: contacts and deadlines that are empty or not a list', () => {
    const emptyContacts = pack();
    emptyContacts['contacts'] = [];
    expect(contract(runContacts, emptyContacts)).toEqual([]);
    const emptyDeadlines = pack();
    emptyDeadlines['deadlines'] = [];
    expect(contract(runDeadlines, emptyDeadlines)).toEqual([]);
    for (const [key, run, rule] of [
      ['contacts', runContacts, 'PACK-SHAPE-1'],
      ['deadlines', runDeadlines, 'PACK-SHAPE-1'],
    ] as const) {
      expectEach(
        `${key} value`,
        run,
        [...NUMBERS, '', LONG, {}],
        (v) => {
          const p = pack();
          p[key] = v;
          return p;
        },
        [exact(rule, key)],
      );
    }
  });

  test('country-packs R2.2 R4.1: a pack that is not a record gives one issue per section and never throws', () => {
    const inputs: readonly unknown[] = [
      ...NUMBERS,
      '',
      EMOJI,
      LONG,
      [],
      nested(200),
      null,
      undefined,
      {},
    ];
    for (const v of inputs) {
      expect(contract(runSteps, v), `steps ${show(v)}`).toEqual([exact('PACK-STEP-1', 'steps')]);
      expect(contract(runContacts, v), `contacts ${show(v)}`).toEqual([
        exact('PACK-SHAPE-1', 'contacts'),
      ]);
      expect(contract(runDeadlines, v), `deadlines ${show(v)}`).toEqual([
        exact('PACK-SHAPE-1', 'deadlines'),
      ]);
    }
  });

  test('country-packs R4.1: a holiday date that is empty, hostile, long, emoji, numeric or an array is PACK-HOL-1 at that date', () => {
    expectEach(
      'holiday date',
      runHolidays,
      [...BAD_VALUES, 'constructor', nested(200)],
      (v) => {
        const p = pack();
        p['holidays'] = { dates: [v], source: holidaySource() };
        return p;
      },
      [exact('PACK-HOL-1', 'holidays.dates[0]')],
    );
  });

  test('country-packs R4.1: holiday dates that are not a list, a source that is not a record, and hostile keys', () => {
    expectEach(
      'dates value',
      runHolidays,
      [...NUMBERS, '', LONG, {}],
      (v) => {
        const p = pack();
        p['holidays'] = { dates: v, source: holidaySource() };
        return p;
      },
      [exact('PACK-HOL-1', 'holidays.dates')],
    );
    expectEach(
      'holiday source',
      runHolidays,
      [...NUMBERS, '', LONG, [], nested(200), null],
      (v) => {
        const p = pack();
        p['holidays'] = { dates: [], source: v };
        return p;
      },
      [exact('PACK-SRC-1', 'holidays.source')],
    );
    for (const key of HOSTILE_KEYS) {
      const holidays = { dates: [] };
      setOwn(holidays, key, 'x');
      const p = pack();
      p['holidays'] = holidays;
      expect(contract(runHolidays, p), `holidays key ${key}`).toEqual([
        exact('PACK-HOL-1', 'holidays'),
      ]);
    }
    const noDates = pack();
    noDates['holidays'] = { dates: [] };
    expect(contract(runHolidays, noDates)).toEqual([]);
  });

  test('country-packs R4.1: a holidays section that is not a record is PACK-HOL-1, and a pack that is not a record too', () => {
    const inputs: readonly unknown[] = [...NUMBERS, '', LONG, [], nested(200), null, undefined];
    for (const v of inputs) {
      const p = pack();
      p['holidays'] = v;
      expect(contract(runHolidays, p), `section ${show(v)}`).toEqual([
        exact('PACK-HOL-1', 'holidays'),
      ]);
      expect(contract(runHolidays, v), `pack ${show(v)}`).toEqual([
        exact('PACK-HOL-1', 'holidays'),
      ]);
    }
  });
});
