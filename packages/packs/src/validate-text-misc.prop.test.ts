// country-packs 4.5 (part C): PACK-PII-1 (P12), PACK-SCAM-1, PACK-PKT-1.
// Assumptions: validateScamScripts and validatePacketFields receive a whole pack
// (scripts need messages and meta.country; packet fields need packetFieldsSource).
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { must } from '../test/must';
import { cloneJson, validPack } from '../test/pack-fixtures';
import { scanForDigitRuns, validatePacketFields, validateScamScripts } from './validate-text';

/** A mutable, loosely typed view of a pack for tests that edit single fields. */
interface Script {
  id: string;
  redFlags: Record<string, string[]>;
  factCardKey: string;
  source?: unknown;
}
interface Loose {
  meta: { note?: string; country: string; locales: string[] };
  contacts: { name: string }[];
  scamScripts: Script[];
  packetFields: { portalField: string; caseField: string }[];
  packetFieldsSource?: unknown;
  refFormats: { label: string }[];
  messages: Record<string, Record<string, string>>;
}

function expectShape(issues: readonly object[], rule: string): void {
  for (const i of issues) {
    expect(Object.keys(i).sort()).toEqual(['code', 'path', 'rule']);
    expect((i as { code: string }).code).toBe('GATE-PACK');
    expect((i as { rule: string }).rule).toBe(rule);
    expect(typeof (i as { path: string }).path).toBe('string');
  }
}

const fresh = (): Loose => cloneJson(validPack()) as unknown as Loose;
/** The first scam script; the test knows it exists. */
const script0 = (p: Loose): Script => must(p.scamScripts[0]);

// ---------- PACK-PII-1 ----------

/** Independent oracle: drop spaces and hyphens, then look for 13 or more digits in a row. */
function hasLongDigitRun(s: string): boolean {
  return /[0-9]{13,}/.test(s.replace(/[ -]/g, ''));
}

describe('scanForDigitRuns (PACK-PII-1)', () => {
  test('country-packs R7.1: the fixture has no long digit run', () => {
    expect(scanForDigitRuns(validPack())).toEqual([]);
  });

  test('country-packs R7.1: named examples', () => {
    const hit = (s: string) => scanForDigitRuns({ field: s }).length > 0;
    expect(hit('1234 5678 9012 3456')).toBe(true);
    expect(hit('1234-5678-9012-345')).toBe(true);
    expect(hit('1234567890123')).toBe(true);
    expect(hit('123456789012')).toBe(false);
    expect(hit('1234567abc123456')).toBe(false);
    expect(hit('1234567 abc 123456')).toBe(false);
    expect(hit('')).toBe(false);
  });

  test('country-packs R7.1: detection equals the oracle for any string of digits, spaces, hyphens and letters (P12)', () => {
    fc.assert(
      fc.property(
        fc
          .array(fc.constantFrom('0', '1', '7', '9', ' ', '-', 'a', 'Z'), { maxLength: 40 })
          .map((a) => a.join('')),
        (s) => {
          const issues = scanForDigitRuns({ field: s });
          expectShape(issues, 'PACK-PII-1');
          expect(issues.length > 0).toBe(hasLongDigitRun(s));
        },
      ),
      fcConfig(),
    );
  });

  const digitRunArb = fc
    .integer({ min: 13, max: 19 })
    .chain((n) =>
      fc.tuple(
        fc.array(fc.integer({ min: 0, max: 9 }), { minLength: n, maxLength: n }),
        fc.array(fc.constantFrom('', '', ' ', '-'), { minLength: n, maxLength: n }),
      ),
    )
    .map(([digits, seps]) =>
      digits.map((d, i) => `${String(d)}${i < digits.length - 1 ? (seps[i] ?? '') : ''}`).join(''),
    );

  const PLACES: { name: string; set: (p: Loose, v: string) => void; key: string }[] = [
    {
      name: 'meta.note',
      key: 'note',
      set: (p, v) => {
        p.meta.note = v;
      },
    },
    {
      name: 'contact name',
      key: 'name',
      set: (p, v) => {
        must(p.contacts[0]).name = v;
      },
    },
    {
      name: 'message',
      key: 'step.tell-bank.title',
      set: (p, v) => {
        must(p.messages['en'])['step.tell-bank.title'] = v;
      },
    },
    {
      name: 'red flag',
      key: 'redFlags',
      set: (p, v) => {
        must(script0(p).redFlags['en'])[0] = v;
      },
    },
    {
      name: 'packet field',
      key: 'portalField',
      set: (p, v) => {
        must(p.packetFields[0]).portalField = v;
      },
    },
    {
      name: 'ref label',
      key: 'label',
      set: (p, v) => {
        must(p.refFormats[0]).label = v;
      },
    },
  ];

  test('country-packs R7.1: a 13 to 19 digit run, with optional spaces or hyphens, in any string field is rejected (P12)', () => {
    fc.assert(
      fc.property(
        digitRunArb,
        fc.constantFrom(...PLACES),
        fc.constantFrom('', 'Ref '),
        fc.constantFrom('', ' ok'),
        (run, place, pre, post) => {
          const p = fresh();
          const value = `${pre}${run}${post}`;
          place.set(p, value);
          const issues = scanForDigitRuns(p);
          expectShape(issues, 'PACK-PII-1');
          expect(issues.length).toBeGreaterThan(0);
          expect(issues.some((i) => i.path.includes(place.key))).toBe(true);
          // Reference, not a substring search (D105): the same place holding a fixed 13-digit run must give
          // the very same issues, so no part of the generated digits can have reached an issue.
          const reference = fresh();
          place.set(reference, `${pre}${'7'.repeat(13)}${post}`);
          expect(issues).toEqual(scanForDigitRuns(reference));
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R7.1: a run of 12 digits or fewer, in any place, passes', () => {
    fc.assert(
      fc.property(
        fc
          .integer({ min: 1, max: 12 })
          .chain((n) => fc.stringMatching(new RegExp(`^[0-9]{${String(n)}}$`))),
        fc.constantFrom(...PLACES),
        (run, place) => {
          const p = fresh();
          place.set(p, `Ref ${run}`);
          expect(scanForDigitRuns(p)).toEqual([]);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R7.1: strings in nested arrays and objects and object keys values are scanned', () => {
    const issues = scanForDigitRuns({ a: { b: [{ c: ['x', '1234 5678 9012 3456'] }] } });
    expect(issues.length).toBe(1);
    expectShape(issues, 'PACK-PII-1');
    expect(issues[0]?.path).toContain('c');
  });

  /**
   * The snapshot must keep every value exactly. A JSON round trip turns -0 into 0, and toEqual
   * tells -0 from 0, so a harmless input holding -0 would look "mutated". structuredClone keeps -0.
   */
  function expectScanIsPure(v: unknown): void {
    const copy = structuredClone(v);
    const a = scanForDigitRuns(v);
    const b = scanForDigitRuns(v);
    expect(a).toEqual(b);
    expect(v).toEqual(copy);
    expectShape(a, 'PACK-PII-1');
  }

  test('country-packs R7.1: never throws, never mutates, and is deterministic for arbitrary JSON', () => {
    fc.assert(
      fc.property(fc.jsonValue(), (v) => {
        expectScanIsPure(v);
      }),
      fcConfig(),
    );
  });

  test('country-packs R7.1: regression, negative zero is read without change (shrunk example [{"":-0}])', () => {
    const v: unknown = [{ '': -0 }];
    expectScanIsPure(v);
    // The snapshot itself must keep -0, otherwise the comparison above proves nothing for it.
    const copy = structuredClone(v) as { '': number }[];
    expect(Object.is(copy[0]?.[''], -0)).toBe(true);
    expect(scanForDigitRuns(v)).toEqual([]);
    expect(Object.is((v as { '': number }[])[0]?.[''], -0)).toBe(true);
  });
});

// ---------- PACK-SCAM-1 ----------

describe('validateScamScripts (PACK-SCAM-1)', () => {
  test('country-packs R5.1: the fixture passes', () => {
    expect(validateScamScripts(validPack())).toEqual([]);
  });

  test('country-packs R5.1: ids must be slug-shaped [a-z0-9.-]{1,48}', () => {
    const ch = ['a', 'z', '0', '9', '.', '-', 'A', ' ', '_', 'é', '/'];
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom(...ch), { minLength: 0, maxLength: 52 }).map((a) => a.join('')),
        (id) => {
          const p = fresh();
          script0(p).id = id;
          const issues = validateScamScripts(p);
          expectShape(issues, 'PACK-SCAM-1');
          expect(issues.length > 0).toBe(!/^[a-z0-9.-]{1,48}$/.test(id));
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R5.1: ids must be unique', () => {
    const p = fresh();
    p.scamScripts.push(cloneJson(script0(p)));
    const issues = validateScamScripts(p);
    expect(issues.length).toBeGreaterThan(0);
    expectShape(issues, 'PACK-SCAM-1');
    must(p.scamScripts[1]).id = 'another-trick';
    expect(validateScamScripts(p)).toEqual([]);
  });

  test('country-packs R5.1: at least one red flag in each required locale', () => {
    fc.assert(
      fc.property(fc.constantFrom('en', 'te'), fc.boolean(), (locale, asEmpty) => {
        const p = fresh();
        if (asEmpty) script0(p).redFlags[locale] = [];
        else Reflect.deleteProperty(script0(p).redFlags, locale);
        const issues = validateScamScripts(p);
        expect(issues.length).toBeGreaterThan(0);
        expectShape(issues, 'PACK-SCAM-1');
      }),
      fcConfig(),
    );
  });

  test('country-packs R5.1: GB needs red flags in en only', () => {
    const p = fresh();
    p.meta.country = 'GB';
    p.meta.locales = ['en'];
    Reflect.deleteProperty(p.messages, 'te');
    Reflect.deleteProperty(script0(p).redFlags, 'te');
    expect(validateScamScripts(p)).toEqual([]);
    script0(p).redFlags['en'] = [];
    expect(validateScamScripts(p).length).toBeGreaterThan(0);
  });

  test('country-packs R5.1: factCardKey must exist in messages', () => {
    const p = fresh();
    script0(p).factCardKey = 'fact.missing.card';
    const issues = validateScamScripts(p);
    expect(issues.length).toBeGreaterThan(0);
    expectShape(issues, 'PACK-SCAM-1');
    expect(JSON.stringify(issues)).not.toContain('fact.missing.card');
  });

  test('country-packs R1.1: each script needs a source (shape only)', () => {
    const p = fresh();
    Reflect.deleteProperty(script0(p), 'source');
    expect(validateScamScripts(p).length).toBeGreaterThan(0);
    const q = fresh();
    script0(q).source = 'https://example.org/';
    expect(validateScamScripts(q).length).toBeGreaterThan(0);
    const r = fresh();
    script0(r).source = { status: 'needs-official-url', asOf: '2026-11-13' };
    expect(validateScamScripts(r)).toEqual([]);
  });

  test('country-packs R5.1: red flag text never leaks into issues', () => {
    const p = fresh();
    script0(p).redFlags['en'] = [];
    script0(p).redFlags['te'] = ['CANARYFLAG'];
    script0(p).id = 'Bad Id CANARYID';
    const text = JSON.stringify(validateScamScripts(p));
    expect(text).not.toContain('CANARYFLAG');
    expect(text).not.toContain('CANARYID');
  });

  test('country-packs R5.1: never throws on arbitrary input', () => {
    fc.assert(
      fc.property(fc.anything(), (v) => {
        expectShape(validateScamScripts(v), 'PACK-SCAM-1');
      }),
      fcConfig(),
    );
  });
});

// ---------- PACK-PKT-1 ----------

describe('validatePacketFields (PACK-PKT-1)', () => {
  test('country-packs R5.1: the fixture passes, including the needs-official-url marker', () => {
    expect(validatePacketFields(validPack())).toEqual([]);
  });

  test('country-packs R5.1: portalField and caseField must be non-empty and caseField unique (oracle)', () => {
    const word = fc.constantFrom('', 'a', 'b', 'c');
    fc.assert(
      fc.property(
        fc.array(fc.record({ portalField: word, caseField: word }), { maxLength: 6 }),
        (fields) => {
          const p = fresh();
          p.packetFields = fields;
          const cases = fields.map((f) => f.caseField);
          const bad =
            fields.some((f) => f.portalField === '' || f.caseField === '') ||
            new Set(cases).size !== cases.length;
          const issues = validatePacketFields(p);
          expectShape(issues, 'PACK-PKT-1');
          expect(issues.length > 0).toBe(bad);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R5.1: packetFieldsSource must be present as a Source', () => {
    const missing = fresh();
    Reflect.deleteProperty(missing, 'packetFieldsSource');
    expect(validatePacketFields(missing).length).toBeGreaterThan(0);
    for (const bad of [null, 'https://example.org/', 5, [], {}]) {
      const p = fresh();
      p.packetFieldsSource = bad;
      const issues = validatePacketFields(p);
      expect(issues.length, JSON.stringify(bad)).toBeGreaterThan(0);
      expectShape(issues, 'PACK-PKT-1');
    }
  });

  test('country-packs R5.1: a real source url is accepted in place of the marker', () => {
    const p = fresh();
    p.packetFieldsSource = { url: 'https://www.pib.gov.in/', asOf: '2026-11-13' };
    expect(validatePacketFields(p)).toEqual([]);
  });

  test('country-packs R5.1: field text never leaks into issues', () => {
    const p = fresh();
    p.packetFields = [
      { portalField: 'CANARYPORTAL', caseField: 'CANARYCASE' },
      { portalField: '', caseField: 'CANARYCASE' },
    ];
    const text = JSON.stringify(validatePacketFields(p));
    expect(text).not.toContain('CANARYPORTAL');
    expect(text).not.toContain('CANARYCASE');
  });

  test('country-packs R5.1: never throws on arbitrary input', () => {
    fc.assert(
      fc.property(fc.anything(), (v) => {
        expectShape(validatePacketFields(v), 'PACK-PKT-1');
      }),
      fcConfig(),
    );
  });
});

// ---------- Edge values (D105, factory-line gate 2) ----------
// Fixed examples. Expected issue lists are read from validate-text.ts: a value that fails a check gives
// exactly the issue at that path. No test searches issue text for a value.
describe('country-packs edge values: text checks (fixed examples)', () => {
  type Issue = { code: string; rule: string; path: string };
  const LONG = 'Lng\u{1F383}'.repeat(25_000);
  const EMOJI = '\u{1F383}\u{1F987}';
  const NUMBERS: readonly number[] = [
    -0,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];
  const HOSTILE_KEYS = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', ''] as const;
  const RUN = '1234567890123';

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
  /** The contract: no throw, input unchanged, same result twice, exact issue shape. */
  function contract(run: (input: unknown) => readonly Issue[], input: unknown): readonly Issue[] {
    const copy = structuredClone(input);
    const a = run(input);
    const b = run(input);
    expect(input).toEqual(copy);
    expect(a).toEqual(b);
    for (const i of a) {
      expect(Object.keys(i).sort()).toEqual(['code', 'path', 'rule']);
      expect(i.code).toBe('GATE-PACK');
    }
    return a;
  }
  const scan = (input: unknown): readonly Issue[] => contract(scanForDigitRuns, input);
  const scam = (input: unknown): readonly Issue[] => contract(validateScamScripts, input);
  const packet = (input: unknown): readonly Issue[] => contract(validatePacketFields, input);

  /** A fresh fixture with one change made by `mutate`. */
  function changed(mutate: (p: Loose) => void): Loose {
    const p = fresh();
    mutate(p);
    return p;
  }

  // ---- PACK-PII-1 ----
  test('country-packs R7.1: values with no 13-digit run (numbers, empty, emoji, long, non-ASCII digits, lists, null) give no issue', () => {
    const inputs: readonly unknown[] = [
      ...NUMBERS,
      '',
      EMOJI,
      LONG,
      [],
      {},
      nested(200),
      null,
      undefined,
      true,
      '\u0661'.repeat(13), // Arabic-Indic digits
      '\uFF11'.repeat(13), // full-width digits
      `${'1'.repeat(12)}${EMOJI}${'1'.repeat(12)}`,
    ];
    for (const v of inputs) expect(scan(v), show(v)).toEqual([]);
  });

  test('country-packs R7.1: a 13-digit run after a very long emoji string, or split by spaces and hyphens, is PACK-PII-1 at the root', () => {
    for (const v of [`${LONG}${RUN}`, `${EMOJI}${RUN}${EMOJI}`, '1234 5678-9012 3']) {
      expect(scan(v), show(v)).toEqual([exact('PACK-PII-1', '')]);
    }
  });

  test('country-packs R7.1: a run under an own __proto__, constructor, toString, hasOwnProperty or empty key is reported at that key', () => {
    for (const key of HOSTILE_KEYS) {
      const root = {};
      setOwn(root, key, RUN);
      expect(scan(root), key).toEqual([exact('PACK-PII-1', key)]);
    }
    const inner = {};
    setOwn(inner, '__proto__', RUN);
    expect(scan({ a: inner })).toEqual([exact('PACK-PII-1', 'a.__proto__')]);
  });

  test('country-packs R7.1: a run inside a list is reported at its index, and a cyclic value is read once', () => {
    expect(scan([RUN])).toEqual([exact('PACK-PII-1', '[0]')]);
    expect(scan([[RUN]])).toEqual([exact('PACK-PII-1', '[0][0]')]);
    const cyclic: Record<string, unknown> = { s: RUN };
    cyclic['self'] = cyclic;
    expect(scan(cyclic)).toEqual([exact('PACK-PII-1', 's')]);
  });

  // ---- PACK-SCAM-1 ----
  test('country-packs R5.1: a pack that is not a record, or has no list of scripts, is PACK-SCAM-1 at scamScripts', () => {
    for (const v of [...NUMBERS, '', EMOJI, LONG, [], nested(200), null, undefined]) {
      expect(scam(v), show(v)).toEqual([exact('PACK-SCAM-1', 'scamScripts')]);
    }
    for (const v of [...NUMBERS, '', EMOJI, LONG, {}]) {
      const p = changed((q) => {
        Reflect.set(q, 'scamScripts', v);
      });
      expect(scam(p), show(v)).toEqual([exact('PACK-SCAM-1', 'scamScripts')]);
    }
    const missing = changed((q) => {
      Reflect.deleteProperty(q, 'scamScripts');
    });
    expect(scam(missing)).toEqual([exact('PACK-SCAM-1', 'scamScripts')]);
  });

  test('country-packs R5.1: no scripts is fine; a script that is not a record is PACK-SCAM-1 at the script', () => {
    expect(
      scam(
        changed((q) => {
          q.scamScripts = [];
        }),
      ),
    ).toEqual([]);
    for (const v of [...NUMBERS, '', LONG, null, undefined, [], nested(200)]) {
      const p = changed((q) => {
        Reflect.set(q, 'scamScripts', [v]);
      });
      expect(scam(p), show(v)).toEqual([exact('PACK-SCAM-1', 'scamScripts[0]')]);
    }
  });

  test('country-packs R5.1: a script id that is empty, emoji, long, __proto__ or a number is PACK-SCAM-1 at the id; "constructor" is a valid slug', () => {
    for (const v of ['', EMOJI, LONG, '__proto__', ...NUMBERS]) {
      const p = changed((q) => {
        Reflect.set(script0(q), 'id', v);
      });
      expect(scam(p), show(v)).toEqual([exact('PACK-SCAM-1', 'scamScripts[0].id')]);
    }
    const ok = changed((q) => {
      script0(q).id = 'constructor';
    });
    expect(scam(ok)).toEqual([]);
  });

  test('country-packs R5.1: hostile keys on a script, its red flags or its source are unknown keys', () => {
    for (const key of HOSTILE_KEYS) {
      const onScript = changed((q) => {
        setOwn(script0(q), key, 'x');
      });
      expect(scam(onScript), `script ${key}`).toEqual([exact('PACK-SCAM-1', 'scamScripts[0]')]);
      const onFlags = changed((q) => {
        setOwn(script0(q).redFlags, key, ['x']);
      });
      expect(scam(onFlags), `redFlags ${key}`).toEqual([
        exact('PACK-SCAM-1', 'scamScripts[0].redFlags'),
      ]);
      const onSource = changed((q) => {
        const src = { url: 'https://www.pib.gov.in/', asOf: '2026-11-13' };
        setOwn(src, key, 'x');
        script0(q).source = src;
      });
      expect(scam(onSource), `source ${key}`).toEqual([
        exact('PACK-SCAM-1', 'scamScripts[0].source'),
      ]);
    }
  });

  test('country-packs R5.1: red flags that are not a record, or a locale list that is bad, are PACK-SCAM-1 at that place', () => {
    for (const v of [...NUMBERS, '', LONG, [], null]) {
      const p = changed((q) => {
        Reflect.set(script0(q), 'redFlags', v);
      });
      expect(scam(p), show(v)).toEqual([exact('PACK-SCAM-1', 'scamScripts[0].redFlags')]);
    }
    for (const v of [...NUMBERS, '', {}]) {
      const p = changed((q) => {
        Reflect.set(script0(q).redFlags, 'en', v);
      });
      expect(scam(p), `list ${show(v)}`).toEqual([
        exact('PACK-SCAM-1', 'scamScripts[0].redFlags.en'),
      ]);
    }
    for (const v of ['', ...NUMBERS, null, nested(200)]) {
      const p = changed((q) => {
        Reflect.set(script0(q).redFlags, 'en', [v]);
      });
      expect(scam(p), `entry ${show(v)}`).toEqual([
        exact('PACK-SCAM-1', 'scamScripts[0].redFlags.en'),
      ]);
    }
    for (const ok of [EMOJI, LONG]) {
      const p = changed((q) => {
        Reflect.set(script0(q).redFlags, 'en', [ok]);
      });
      expect(scam(p), show(ok)).toEqual([]);
    }
  });

  test('country-packs R5.1: a factCardKey that is empty or a number is one issue; a key that no catalog owns is one issue per required locale', () => {
    for (const v of ['', ...NUMBERS]) {
      const p = changed((q) => {
        Reflect.set(script0(q), 'factCardKey', v);
      });
      expect(scam(p), show(v)).toEqual([exact('PACK-SCAM-1', 'scamScripts[0].factCardKey')]);
    }
    for (const v of ['__proto__', 'constructor', 'toString', EMOJI, LONG]) {
      const p = changed((q) => {
        script0(q).factCardKey = v;
      });
      expect(scam(p), show(v)).toEqual([
        exact('PACK-SCAM-1', 'scamScripts[0].factCardKey'),
        exact('PACK-SCAM-1', 'scamScripts[0].factCardKey'),
      ]);
    }
    const owned = changed((q) => {
      script0(q).factCardKey = '__proto__';
      for (const locale of ['en', 'te']) setOwn(must(q.messages[locale]), '__proto__', 'Plain.');
    });
    expect(scam(owned)).toEqual([]);
  });

  test('country-packs R5.1: a script source that is not a record is PACK-SCAM-1 at the source', () => {
    for (const v of [...NUMBERS, '', LONG, [], nested(200), null]) {
      const p = changed((q) => {
        Reflect.set(script0(q), 'source', v);
      });
      expect(scam(p), show(v)).toEqual([exact('PACK-SCAM-1', 'scamScripts[0].source')]);
    }
  });

  // ---- PACK-PKT-1 ----
  test('country-packs R5.1: packet fields on a pack that is not a record, or that are not a list, are PACK-PKT-1 at packetFields', () => {
    for (const v of [...NUMBERS, '', EMOJI, LONG, [], nested(200), null, undefined]) {
      expect(packet(v), show(v)).toEqual([exact('PACK-PKT-1', 'packetFields')]);
    }
    for (const v of [...NUMBERS, '', EMOJI, LONG, {}]) {
      const p = changed((q) => {
        Reflect.set(q, 'packetFields', v);
      });
      expect(packet(p), show(v)).toEqual([exact('PACK-PKT-1', 'packetFields')]);
    }
  });

  test('country-packs R5.1: no packet fields is fine; a field that is not a record is PACK-PKT-1 at the field', () => {
    expect(
      packet(
        changed((q) => {
          q.packetFields = [];
        }),
      ),
    ).toEqual([]);
    for (const v of [...NUMBERS, '', LONG, null, undefined, [], nested(200)]) {
      const p = changed((q) => {
        Reflect.set(q, 'packetFields', [v]);
      });
      expect(packet(p), show(v)).toEqual([exact('PACK-PKT-1', 'packetFields[0]')]);
    }
  });

  test('country-packs R5.1: a portalField or caseField that is empty or a number is PACK-PKT-1 at that field; emoji and very long text are accepted', () => {
    for (const field of ['portalField', 'caseField']) {
      for (const v of ['', ...NUMBERS]) {
        const p = changed((q) => {
          Reflect.set(must(q.packetFields[0]), field, v);
        });
        expect(packet(p), `${field} ${show(v)}`).toEqual([
          exact('PACK-PKT-1', `packetFields[0].${field}`),
        ]);
      }
      for (const ok of [EMOJI, LONG, '__proto__', 'constructor']) {
        const p = changed((q) => {
          Reflect.set(must(q.packetFields[0]), field, ok);
        });
        expect(packet(p), `${field} ${show(ok)}`).toEqual([]);
      }
    }
  });

  test('country-packs R5.1: a repeated caseField is PACK-PKT-1 at the second field, even when it is __proto__; hostile keys on a field are unknown keys', () => {
    for (const dup of ['__proto__', 'constructor', EMOJI]) {
      const p = changed((q) => {
        for (const f of q.packetFields) f.caseField = dup;
      });
      expect(packet(p), show(dup)).toEqual([exact('PACK-PKT-1', 'packetFields[1].caseField')]);
    }
    for (const key of HOSTILE_KEYS) {
      const p = changed((q) => {
        setOwn(must(q.packetFields[0]), key, 'x');
      });
      expect(packet(p), key).toEqual([exact('PACK-PKT-1', 'packetFields[0]')]);
    }
  });

  test('country-packs R5.1: a packetFieldsSource that is missing or not a record is PACK-PKT-1 at the source; an empty record lacks asOf and url', () => {
    for (const v of [...NUMBERS, '', LONG, [], nested(200), null]) {
      const p = changed((q) => {
        q.packetFieldsSource = v;
      });
      expect(packet(p), show(v)).toEqual([exact('PACK-PKT-1', 'packetFieldsSource')]);
    }
    const missing = changed((q) => {
      Reflect.deleteProperty(q, 'packetFieldsSource');
    });
    expect(packet(missing)).toEqual([exact('PACK-PKT-1', 'packetFieldsSource')]);
    const empty = changed((q) => {
      q.packetFieldsSource = {};
    });
    expect(packet(empty)).toEqual([
      exact('PACK-PKT-1', 'packetFieldsSource.asOf'),
      exact('PACK-PKT-1', 'packetFieldsSource.url'),
    ]);
  });
});
