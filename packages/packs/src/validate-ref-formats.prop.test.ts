// country-packs 4.5 (part C): reference formats. PACK-REF-1 to PACK-REF-3 (P12).
// Oracles are written here from the design grammar, not copied from the validator.
// Assumption: validateRefFormats receives the `refFormats` array of a pack.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { cloneJson, validPack } from '../test/pack-fixtures';
import { validateRefFormats } from './validate-text';

const RANGES = ['0-9', 'A-Z', 'a-z'] as const;

interface Fmt {
  mode: string;
  label: string;
  pattern: string;
  minLen: number;
  maxLen: number;
}

function rulesOf(issues: readonly { rule: string }[]): string[] {
  return issues.map((i) => i.rule);
}

function expectShape(issues: readonly object[]): void {
  for (const i of issues) {
    expect(Object.keys(i).sort()).toEqual(['code', 'path', 'rule']);
    expect((i as { code: string }).code).toBe('GATE-PACK');
    expect(typeof (i as { path: string }).path).toBe('string');
  }
}

interface Spec {
  ranges: string[];
  space: boolean;
  hyphen: boolean;
  min: number;
  max: number;
  exact: boolean;
}

const specArb: fc.Arbitrary<Spec> = fc
  .record({
    ranges: fc.shuffledSubarray([...RANGES], { minLength: 1, maxLength: 3 }),
    space: fc.boolean(),
    hyphen: fc.boolean(),
    min: fc.integer({ min: 1, max: 30 }),
    extra: fc.integer({ min: 0, max: 15 }),
    exact: fc.boolean(),
  })
  .map(({ extra, ...r }) => ({ ...r, max: r.exact ? r.min : r.min + extra }));

function fmtOf(s: Spec, mode = 'm1'): Fmt {
  const cls = s.ranges.join('') + (s.space ? ' ' : '') + (s.hyphen ? '-' : '');
  const min = String(s.min);
  const q = s.exact ? `{${min}}` : `{${min},${String(s.max)}}`;
  return { mode, label: 'Label', pattern: `^[${cls}]${q}$`, minLen: s.min, maxLen: s.max };
}

/** Independent oracle for PACK-REF-3: digits in the class and length range overlaps 13..19. */
function overlapsCardLength(s: Spec): boolean {
  return s.ranges.includes('0-9') && s.min <= 19 && s.max >= 13;
}

describe('validateRefFormats', () => {
  test('country-packs R3.1: the fixture formats pass with no issues', () => {
    expect(validateRefFormats(validPack().refFormats)).toEqual([]);
  });

  test('country-packs R7.2: a grammar-conforming format is rejected exactly when it can accept 13 to 19 digits (P12)', () => {
    fc.assert(
      fc.property(specArb, (s) => {
        const issues = validateRefFormats([fmtOf(s)]);
        expectShape(issues);
        const rules = rulesOf(issues);
        expect(rules.includes('PACK-REF-3')).toBe(overlapsCardLength(s));
        expect(rules.includes('PACK-REF-1')).toBe(false);
        expect(rules.includes('PACK-REF-2')).toBe(false);
        if (!overlapsCardLength(s)) expect(issues).toEqual([]);
      }),
      fcConfig(),
    );
  });

  test('country-packs R7.2: named card-length examples', () => {
    const mk = (pattern: string, minLen: number, maxLen: number): Fmt[] => [
      { mode: 'x', label: 'L', pattern, minLen, maxLen },
    ];
    expect(rulesOf(validateRefFormats(mk('^[A-Za-z0-9]{6,24}$', 6, 24)))).toContain('PACK-REF-3');
    expect(rulesOf(validateRefFormats(mk('^[0-9]{16}$', 16, 16)))).toContain('PACK-REF-3');
    expect(validateRefFormats(mk('^[0-9]{12}$', 12, 12))).toEqual([]);
    expect(validateRefFormats(mk('^[A-Za-z0-9]{6,12}$', 6, 12))).toEqual([]);
    expect(rulesOf(validateRefFormats(mk('^[A-Za-z]{6,24}$', 6, 24)))).not.toContain('PACK-REF-3');
  });

  test('country-packs R3.1: minLen and maxLen must equal the pattern bounds', () => {
    fc.assert(
      fc.property(
        specArb.filter((s) => !overlapsCardLength(s)),
        fc.integer({ min: 1, max: 40 }),
        fc.integer({ min: 1, max: 40 }),
        (s, minLen, maxLen) => {
          const f = { ...fmtOf(s), minLen, maxLen };
          const matches = minLen === s.min && maxLen === s.max;
          const rules = rulesOf(validateRefFormats([f]));
          expect(rules.includes('PACK-REF-1')).toBe(!matches);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R3.1: minLen greater than maxLen is rejected', () => {
    const f: Fmt = { mode: 'x', label: 'L', pattern: '^[A-Z]{5,3}$', minLen: 5, maxLen: 3 };
    expect(rulesOf(validateRefFormats([f]))).toContain('PACK-REF-1');
    const g: Fmt = { mode: 'x', label: 'L', pattern: '^[A-Z]{3,5}$', minLen: 5, maxLen: 3 };
    expect(rulesOf(validateRefFormats([g]))).toContain('PACK-REF-1');
  });

  const BAD_PATTERNS = [
    '^[0-9]+$',
    '^[A-Z]*$',
    '^.*$',
    '^.{5}$',
    '^[A-Z]{3}|[a-z]{3}$',
    '^([A-Z]{3})$',
    '^\\d{5}$',
    '^[\\w]{5}$',
    '^(?=[A-Z])[A-Z]{5}$',
    '^(?![0-9])[A-Z]{5}$',
    '[A-Z]{5}$',
    '^[A-Z]{5}',
    '[A-Z]{5}',
    '^[A-Z]{5}$$',
    '^[A-Z]{5,}$',
    '^[A-Z]{,5}$',
    '^[A-Z]{0}$',
    '^[A-Z-a]{5}$',
    '^[A-Z_]{5}$',
    '^[^A-Z]{5}$',
    '^[A-Z]{5}?$',
    '^[A-Z]{5,7}{2}$',
    '',
    '^[]{5}$',
    '^[Q]{5}$',
    '^[A-Za-z0-9.]{5}$',
  ];

  test.each(BAD_PATTERNS)(
    'country-packs R3.1: pattern %j is rejected with PACK-REF-1 and never echoed',
    (pattern) => {
      const f: Fmt = {
        mode: 'canary-mode-77',
        label: 'canary-label-77',
        pattern,
        minLen: 5,
        maxLen: 5,
      };
      const issues = validateRefFormats([f]);
      expect(rulesOf(issues)).toContain('PACK-REF-1');
      expectShape(issues);
      const text = JSON.stringify(issues);
      expect(text).not.toContain('canary-mode-77');
      expect(text).not.toContain('canary-label-77');
      if (pattern.length >= 5) expect(text).not.toContain(pattern);
    },
  );

  test('country-packs R3.1: hyphen must be last in the class', () => {
    const f: Fmt = { mode: 'x', label: 'L', pattern: '^[A-Z-a-z]{5}$', minLen: 5, maxLen: 5 };
    expect(rulesOf(validateRefFormats([f]))).toContain('PACK-REF-1');
    const ok: Fmt = { mode: 'x', label: 'L', pattern: '^[A-Za-z -]{5}$', minLen: 5, maxLen: 5 };
    expect(validateRefFormats([ok])).toEqual([]);
  });

  test('country-packs R3.1: wrong field types are rejected without throwing', () => {
    fc.assert(
      fc.property(fc.anything(), (v) => {
        const issues = validateRefFormats([
          { mode: v, label: v, pattern: v, minLen: v, maxLen: v },
        ]);
        expectShape(issues);
        expect(issues.length).toBeGreaterThan(0);
      }),
      fcConfig(),
    );
  });

  test('country-packs R3.1: any non-array input gives an issue, not a throw', () => {
    for (const v of [null, undefined, 5, 'x', {}]) {
      const issues = validateRefFormats(v);
      expect(issues.length).toBeGreaterThan(0);
      expectShape(issues);
    }
  });

  test('country-packs R3.1: an empty list of formats is fine', () => {
    expect(validateRefFormats([])).toEqual([]);
  });

  test('country-packs R3.1: modes must be unique, so one mode picks one format (PACK-REF-2)', () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom('a', 'b', 'c'), { minLength: 1, maxLength: 6 }),
        (modes) => {
          const formats: Fmt[] = modes.map((mode) => ({
            mode,
            label: 'L',
            pattern: '^[A-Z]{5}$',
            minLen: 5,
            maxLen: 5,
          }));
          const dup = new Set(modes).size !== modes.length;
          const issues = validateRefFormats(formats);
          expectShape(issues);
          expect(rulesOf(issues).includes('PACK-REF-2')).toBe(dup);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R7.2: the validator does not mutate its input', () => {
    const input = cloneJson(validPack().refFormats);
    const copy = cloneJson(input);
    validateRefFormats(input);
    expect(input).toEqual(copy);
  });
});

// ---------- Edge values (D105, factory-line gate 2) ----------
describe('validateRefFormats: edge values (fixed examples)', () => {
  const CANARY = 'ZQCANARYREF';
  const LONG = `${'Lng\u{1F383}'.repeat(25_000)}${CANARY}`;
  const nested = (depth: number): unknown => {
    let v: unknown = [];
    for (let i = 0; i < depth; i++) v = [v];
    return v;
  };
  const base = (): Record<string, unknown> => ({
    mode: 'm',
    label: 'L',
    pattern: '^[A-Z]{5}$',
    minLen: 5,
    maxLen: 5,
  });
  const NUMBERS: readonly number[] = [
    -0,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];

  /** The contract: no throw, no mutation, same result twice, exact issue shape, no echo. */
  function expectContract(input: unknown): string[] {
    const copy = structuredClone(input);
    const a = validateRefFormats(input);
    const b = validateRefFormats(input);
    expect(input).toEqual(copy);
    expect(a).toEqual(b);
    expectShape(a);
    expect(JSON.stringify(a)).not.toContain(CANARY);
    return rulesOf(a);
  }

  test('country-packs R3.1, R9.3: edge values as the whole input give PACK-REF-1, never a throw', () => {
    const inputs: readonly unknown[] = [
      ...NUMBERS,
      '',
      LONG,
      {},
      { '': 1 },
      nested(200),
      [nested(200)],
      [{}],
      [{ '': 1 }],
    ];
    for (const v of inputs)
      expect(expectContract(v), String(v).slice(0, 12)).toContain('PACK-REF-1');
    expect(expectContract([])).toEqual([]);
  });

  test('country-packs R3.1: negative zero, NaN and infinite lengths are rejected with PACK-REF-1', () => {
    for (const n of NUMBERS) {
      for (const field of ['minLen', 'maxLen']) {
        const f = { ...base(), [field]: n };
        expect(expectContract([f]), `${field} ${String(n)}`).toContain('PACK-REF-1');
      }
    }
    expect(expectContract([base()])).toEqual([]);
  });

  test('country-packs R3.1, R9.3: long, emoji and empty strings in each field keep the contract and never echo', () => {
    for (const field of ['mode', 'label', 'pattern']) {
      for (const s of [LONG, '\u{1F383}\u{1F987}', '', '^[\u{1F383}]{5}$']) {
        const f = { ...base(), [field]: s };
        const rules = expectContract([f]);
        if (field === 'pattern' || s === '') expect(rules, field).toContain('PACK-REF-1');
      }
    }
  });

  test('country-packs R3.1: __proto__ and constructor keys on a format are unknown keys (PACK-REF-1)', () => {
    for (const k of ['__proto__', 'constructor', '']) {
      const f = base();
      Object.defineProperty(f, k, {
        value: 'x',
        enumerable: true,
        writable: true,
        configurable: true,
      });
      expect(expectContract([f]), k).toContain('PACK-REF-1');
    }
  });
});
