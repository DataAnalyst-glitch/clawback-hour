// Properties of validateRef (country-packs R3.1, R3.2, R8.1; P7, P8).
// Expectations come from an independent matcher written in this file.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { validateRef, type RefFormat } from './validate-ref';

const LINE_BREAKS = ['\n', '\r', '\u2028', '\u2029', '\u0085'];

const HYPHEN_PIECE = { token: '-', chars: '-' };

// Class building blocks, in the grammar order of the design (hyphen last).
const PIECES: readonly { token: string; chars: string }[] = [
  { token: '0-9', chars: '0123456789' },
  { token: 'A-Z', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  { token: 'a-z', chars: 'abcdefghijklmnopqrstuvwxyz' },
  { token: ' ', chars: ' ' },
  HYPHEN_PIECE,
];

interface Spec {
  readonly pieces: readonly { token: string; chars: string }[];
  readonly min: number;
  readonly max: number;
  readonly exact: boolean;
}

const specArb: fc.Arbitrary<Spec> = fc
  .tuple(
    fc.subarray(PIECES.slice(0, 4), { minLength: 1 }),
    fc.boolean(),
    fc.boolean(),
    fc.integer({ min: 1, max: 12 }),
    fc.integer({ min: 0, max: 6 }),
  )
  .map(([base, withHyphen, exact, min, extra]) => {
    const pieces = withHyphen ? [...base, HYPHEN_PIECE] : base;
    return { pieces, min, max: exact ? min : min + extra, exact };
  });

function patternOf(s: Spec): string {
  const cls = s.pieces.map((p) => p.token).join('');
  const min = String(s.min);
  return s.exact ? `^[${cls}]{${min}}$` : `^[${cls}]{${min},${String(s.max)}}$`;
}
function formatOf(mode: string, s: Spec): RefFormat {
  return { mode, pattern: patternOf(s), minLen: s.min, maxLen: s.max };
}
function allowed(s: Spec): string {
  return s.pieces.map((p) => p.chars).join('');
}

/** Independent oracle for a single-line, non-empty input of at most 64 characters under a format. */
function oracle(s: Spec, input: string): 'valid' | 'length' | 'characters' {
  const chars = Array.from(input);
  if (chars.length < s.min || chars.length > s.max) return 'length';
  const ok = allowed(s);
  return chars.every((c) => ok.includes(c)) ? 'valid' : 'characters';
}

// Strings drawn from the class plus a few outside characters, never a line break.
const OUTSIDE = '!@#$%_é€';
function inputArb(s: Spec): fc.Arbitrary<string> {
  const pool = [...Array.from(allowed(s)), ...Array.from(OUTSIDE)];
  return fc.array(fc.constantFrom(...pool), { minLength: 1, maxLength: 20 }).map((a) => a.join(''));
}
const specAndInput = specArb.chain((s) => fc.tuple(fc.constant(s), inputArb(s)));

describe('validateRef: generated formats against an independent matcher (R3.1, P7)', () => {
  test('country-packs R3.1: with a format, status is decided by length then class', () => {
    fc.assert(
      fc.property(specAndInput, ([s, input]) => {
        const r = validateRef('upi', input, [formatOf('upi', s)]);
        const expected = oracle(s, input);
        if (expected === 'valid') expect(r).toEqual({ status: 'valid' });
        else expect(r).toEqual({ status: 'invalid', reason: expected });
      }),
      fcConfig(),
    );
  });

  test('country-packs R3.1: a string built from the class and sized inside the bounds is valid', () => {
    fc.assert(
      fc.property(
        specArb.chain((s) =>
          fc.tuple(
            fc.constant(s),
            fc.integer({ min: s.min, max: s.max }).chain((n) =>
              fc.array(fc.constantFrom(...Array.from(allowed(s))), {
                minLength: n,
                maxLength: n,
              }),
            ),
          ),
        ),
        ([s, chars]) => {
          expect(validateRef('m', chars.join(''), [formatOf('m', s)])).toEqual({ status: 'valid' });
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R3.1: only the format whose mode matches is used', () => {
    fc.assert(
      fc.property(specAndInput, specArb, ([s, input], other) => {
        const formats = [formatOf('other', other), formatOf('mine', s), formatOf('third', other)];
        expect(validateRef('mine', input, formats)).toEqual(
          validateRef('mine', input, [formatOf('mine', s)]),
        );
      }),
      fcConfig(),
    );
  });

  test('country-packs R3.1: a 12-digit UPI-style reference', () => {
    const fmt: RefFormat = { mode: 'upi', pattern: '^[0-9]{12}$', minLen: 12, maxLen: 12 };
    expect(validateRef('upi', '123456789012', [fmt])).toEqual({ status: 'valid' });
    expect(validateRef('upi', '12345678901', [fmt])).toEqual({
      status: 'invalid',
      reason: 'length',
    });
    expect(validateRef('upi', '1234567890123', [fmt])).toEqual({
      status: 'invalid',
      reason: 'length',
    });
    expect(validateRef('upi', '12345678901a', [fmt])).toEqual({
      status: 'invalid',
      reason: 'characters',
    });
  });
});

describe('validateRef: input limits (R3.2)', () => {
  const fmt: RefFormat = { mode: 'upi', pattern: '^[0-9]{12}$', minLen: 12, maxLen: 12 };

  test('country-packs R3.2: empty input is invalid with or without a format', () => {
    expect(validateRef('upi', '', [fmt])).toEqual({ status: 'invalid', reason: 'empty' });
    expect(validateRef('none', '', [fmt])).toEqual({ status: 'invalid', reason: 'empty' });
    expect(validateRef('none', '', [])).toEqual({ status: 'invalid', reason: 'empty' });
  });

  test('country-packs R3.2: more than 64 characters is too-long', () => {
    fc.assert(
      fc.property(fc.integer({ min: 65, max: 300 }), fc.constantFrom('0', 'a', 'Z'), (n, c) => {
        const input = c.repeat(n);
        expect(validateRef('upi', input, [fmt])).toEqual({ status: 'invalid', reason: 'too-long' });
        expect(validateRef('none', input, [fmt])).toEqual({
          status: 'invalid',
          reason: 'too-long',
        });
      }),
      fcConfig(),
    );
    expect(validateRef('upi', '1'.repeat(65), [fmt])).toEqual({
      status: 'invalid',
      reason: 'too-long',
    });
  });

  test('country-packs R3.2: exactly 64 characters is not too-long', () => {
    const wide: RefFormat = { mode: 'w', pattern: '^[0-9]{64}$', minLen: 64, maxLen: 64 };
    expect(validateRef('w', '7'.repeat(64), [wide])).toEqual({ status: 'valid' });
    expect(validateRef('none', '7'.repeat(64), [wide])).toEqual({ status: 'unverified-format' });
  });

  test('country-packs R3.2: any line break makes the input multi-line', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...LINE_BREAKS),
        fc.stringMatching(/^[0-9]{0,5}$/),
        fc.stringMatching(/^[0-9]{0,5}$/),
        (lb, a, b) => {
          const input = `${a}${lb}${b}`;
          // Short enough to avoid too-long; non-empty because lb is present.
          expect(validateRef('upi', input, [fmt])).toEqual({
            status: 'invalid',
            reason: 'multi-line',
          });
          expect(validateRef('none', input, [fmt])).toEqual({
            status: 'invalid',
            reason: 'multi-line',
          });
        },
      ),
      fcConfig(),
    );
    for (const lb of LINE_BREAKS) {
      expect(validateRef('upi', lb, [fmt])).toEqual({ status: 'invalid', reason: 'multi-line' });
    }
  });
});

describe('validateRef: unknown modes, bad patterns, no echo (R3.1, R8.1, P8)', () => {
  const lineBreakFree = fc
    .array(fc.constantFrom(...Array.from('abcXYZ0123456789-_ !@')), { minLength: 1, maxLength: 64 })
    .map((a) => a.join(''));

  test('country-packs R3.1: unknown mode with non-empty, single-line, short input is unverified-format', () => {
    fc.assert(
      fc.property(lineBreakFree, specArb, (input, s) => {
        expect(validateRef('missing', input, [formatOf('other', s)])).toEqual({
          status: 'unverified-format',
        });
        expect(validateRef('missing', input, [])).toEqual({ status: 'unverified-format' });
      }),
      fcConfig(),
    );
  });

  test('country-packs R3.1: a pattern outside the grammar counts as no format for the mode', () => {
    const bad = [
      '(a+)+$',
      '^[0-9]+$',
      '^[0-9]{3,}$',
      '^(?:[0-9]){12}$',
      '^[0-9]{12}',
      '[0-9]{12}$',
      '^[0-9]{x}$',
      '^[0-9-A-Z]{3}$'.replace('0-9-A-Z', '['),
      '^[^0-9]{12}$',
      '^[\\d]{12}$',
      '^[]{12}$',
      '',
      '^[0-9]{12}$|^x$',
    ];
    for (const pattern of bad) {
      const f: RefFormat = { mode: 'upi', pattern, minLen: 1, maxLen: 64 };
      expect(validateRef('upi', '123456789012', [f]), pattern).toEqual({
        status: 'unverified-format',
      });
      expect(validateRef('upi', '', [f]), pattern).toEqual({ status: 'invalid', reason: 'empty' });
    }
  });

  test('country-packs R3.1: arbitrary patterns and modes never throw', () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 30 }),
        fc.string({ maxLength: 80 }),
        fc.string({ maxLength: 12 }),
        fc.integer({ min: -5, max: 100 }),
        fc.integer({ min: -5, max: 100 }),
        (pattern, input, mode, minLen, maxLen) => {
          const r = validateRef(mode, input, [{ mode, pattern, minLen, maxLen }]);
          expect(['valid', 'unverified-format', 'invalid']).toContain(r.status);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R8.1: the result never contains the input text', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[A-Za-z0-9]{8,40}$/),
        fc.constantFrom('known', 'unknown'),
        specArb,
        (input, which, s) => {
          const r = validateRef(which, input, [formatOf('known', s)]);
          // Compare with the exact result from the independent oracle, not a substring search for the
          // input (D105): a result that equals a closed-set object cannot hold any part of the input.
          if (which === 'unknown') {
            expect(r).toEqual({ status: 'unverified-format' });
          } else {
            const verdict = oracle(s, input);
            expect(r).toEqual(
              verdict === 'valid' ? { status: 'valid' } : { status: 'invalid', reason: verdict },
            );
          }
        },
      ),
      fcConfig(),
    );
    // Also for the rejected classes: too long, multi-line.
    const long = 'Qx9'.repeat(30);
    expect(JSON.stringify(validateRef('upi', long, []))).not.toContain(long);
    const multi = 'Zk4Zk4Zk4\nZk4Zk4Zk4';
    expect(JSON.stringify(validateRef('upi', multi, []))).not.toContain('Zk4Zk4Zk4');
  });

  test('country-packs R8.1: the result has only the documented shape', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 80 }), (input) => {
        const r = validateRef('upi', input, []);
        expect(Object.keys(r).sort()).toEqual(
          r.status === 'invalid' ? ['reason', 'status'] : ['status'],
        );
      }),
      fcConfig(),
    );
  });
});

// ---- Edge values (D105, factory-line gate 2) ----
describe('validateRef: edge values (R3.1, R3.2, R8.1)', () => {
  const digits12: RefFormat = { mode: 'upi', pattern: '^[0-9]{12}$', minLen: 12, maxLen: 12 };
  const EMOJI = '\u{1F600}';
  // Fixed examples: empty, prototype names, emoji, unicode digits, line separators, very long.
  const EDGE_INPUTS: readonly string[] = [
    '',
    '__proto__',
    'constructor',
    EMOJI.repeat(12),
    EMOJI.repeat(65),
    '\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669\u0660\u0661\u0662', // Arabic-Indic digits
    '\uFF11\uFF12\uFF13\uFF14\uFF15\uFF16\uFF17\uFF18\uFF19\uFF10\uFF11\uFF12', // full-width digits
    '12345678901\u0000',
    '1'.repeat(100_000),
  ];

  test('country-packs R3.1: no fixed edge input is ever valid for a 12-digit ASCII format', () => {
    for (const input of EDGE_INPUTS) {
      const r = validateRef('upi', input, [digits12]);
      expect(r.status, JSON.stringify(input.slice(0, 20))).not.toBe('valid');
    }
  });

  test('country-packs R3.2: empty, over-long and emoji inputs get the documented reason', () => {
    expect(validateRef('upi', '', [digits12])).toEqual({ status: 'invalid', reason: 'empty' });
    expect(validateRef('upi', '1'.repeat(100_000), [digits12])).toEqual({
      status: 'invalid',
      reason: 'too-long',
    });
    expect(validateRef('none', EMOJI.repeat(65), [])).toEqual({
      status: 'invalid',
      reason: 'too-long',
    });
    expect(validateRef('none', EMOJI.repeat(12), [])).toEqual({ status: 'unverified-format' });
  });

  test('country-packs R3.1: prototype names as mode or input are plain text, never a format', () => {
    for (const name of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      expect(validateRef(name, '123456', [])).toEqual({ status: 'unverified-format' });
      expect(validateRef('upi', name, [digits12]).status).toBe('invalid');
      expect(validateRef(name, '123456789012', [{ ...digits12, mode: name }])).toEqual({
        status: 'valid',
      });
    }
  });

  test('country-packs R3.1: a format whose lengths are NaN or infinite never makes an input valid', () => {
    const lengths = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (const n of lengths) {
      for (const f of [
        { ...digits12, minLen: n },
        { ...digits12, maxLen: n },
      ]) {
        expect(validateRef('upi', '123456789012', [f]).status, String(n)).not.toBe('valid');
      }
    }
  });

  test('country-packs R3.1: a minLen of negative zero behaves exactly like zero', () => {
    const wide = (minLen: number): RefFormat => ({
      mode: 'w',
      pattern: '^[0-9]{0,12}$',
      minLen,
      maxLen: 12,
    });
    for (const input of ['1', '123456789012', '1234567890123', 'abc']) {
      const withNegativeZero = validateRef('w', input, [wide(-0)]);
      expect(withNegativeZero, input).toEqual(validateRef('w', input, [wide(0)]));
    }
  });

  test('country-packs R3.1, R8.1: for any unicode input and mode the result has the documented shape and never throws', () => {
    fc.assert(
      fc.property(
        fc.string({ unit: 'binary', maxLength: 100 }),
        fc.string({ unit: 'binary', maxLength: 12 }),
        fc.constantFrom<readonly RefFormat[]>([], [digits12]),
        (input, mode, formats) => {
          const r = validateRef(mode, input, formats);
          expect(Object.keys(r).sort()).toEqual(
            r.status === 'invalid' ? ['reason', 'status'] : ['status'],
          );
          if (input.length === 0) expect(r).toEqual({ status: 'invalid', reason: 'empty' });
        },
      ),
      fcConfig(),
    );
  });
});
