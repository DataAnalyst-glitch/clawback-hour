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
          const text = JSON.stringify(issues);
          expect(text).not.toContain(run.replace(/[ -]/g, '').slice(0, 6));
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
