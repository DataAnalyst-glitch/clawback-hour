// golden-hour-ritual task 2.1 (P11, R2.2, R3.4): amount band tests.
// API followed: AMOUNT_BANDS, toAmountRange(text): Result<string, ValidationError> with field 'amount'.
// Oracle written here: band by the length of the integer part after leading zeros are removed.
// Assumptions (design is silent): separators (comma, space) are generated only between digits;
// a trailing or leading decimal point ("12." or ".5") is not asserted either way.
import { type Result } from '@clawback/core';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { AMOUNT_BANDS, toAmountRange } from './amount-range';
import type { ValidationError } from './ritual-error';

const BANDS = ['0-999', '1000-9999', '10000-99999', '100000-999999', '1000000+'] as const;
const AMOUNT_ERROR: ValidationError = { code: 'E-VALIDATION', field: 'amount' };

function oracleBand(intDigits: string): string {
  const len = intDigits.replace(/^0+/, '').length;
  if (len <= 3) return BANDS[0];
  if (len === 4) return BANDS[1];
  if (len === 5) return BANDS[2];
  if (len === 6) return BANDS[3];
  return BANDS[4];
}

function okValue(r: Result<string, ValidationError>): string {
  if (!r.ok) throw new Error(`expected ok, got ${r.error.code} ${r.error.field}`);
  return r.value;
}

function expectAmountError(r: Result<string, ValidationError>): void {
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.error).toEqual(AMOUNT_ERROR);
}

// Builds "1,00,000" style text from digits and one separator choice per gap.
function interleave(digits: string, seps: readonly string[]): string {
  let out = '';
  for (let i = 0; i < digits.length; i += 1) {
    out += digits.charAt(i);
    if (i < digits.length - 1) out += seps[i] ?? '';
  }
  return out;
}

const validText = fc
  .tuple(
    fc.stringMatching(/^[0-9]{1,12}$/),
    fc.array(fc.constantFrom('', '', ',', ' '), { minLength: 12, maxLength: 12 }),
    fc.option(fc.stringMatching(/^[0-9]{1,3}$/), { nil: undefined }),
  )
  .map(([digits, seps, decimals]) => ({
    digits,
    text: interleave(digits, seps) + (decimals === undefined ? '' : `.${decimals}`),
  }));

const BAD_CHARS = ['-', 'a', 'Z', 'e', '+', '/', '\u20b9', '\ud83d\udcb8', '\u0c25', '\u0000'];
const allowedText = fc
  .array(fc.constantFrom(...Array.from('0123456789,. ')), { maxLength: 12 })
  .map((a) => a.join(''));

test('golden-hour-ritual R3.4: AMOUNT_BANDS lists the five bands in order', () => {
  expect([...AMOUNT_BANDS]).toEqual([...BANDS]);
});

test('golden-hour-ritual R3.4: fixed examples give the expected band', () => {
  const examples: readonly (readonly [string, string])[] = [
    ['0', '0-999'],
    ['999', '0-999'],
    ['999.99', '0-999'],
    ['0.5', '0-999'],
    ['1000', '1000-9999'],
    ['1,000', '1000-9999'],
    ['9,999', '1000-9999'],
    ['10,000', '10000-99999'],
    ['99999', '10000-99999'],
    ['1,00,000', '100000-999999'],
    ['100 000', '100000-999999'],
    ['999,999.99', '100000-999999'],
    ['10,00,000', '1000000+'],
    ['1,000,000', '1000000+'],
    ['000999', '0-999'],
    ['0001000', '1000-9999'],
    ['00000000000000000000', '0-999'],
    ['1 00 000', '100000-999999'],
  ];
  for (const [text, band] of examples) expect(okValue(toAmountRange(text))).toBe(band);
});

test('golden-hour-ritual R3.4: a 100,000-digit string is the top band', () => {
  expect(okValue(toAmountRange('9'.repeat(100_000)))).toBe('1000000+');
  expect(okValue(toAmountRange('1' + '0'.repeat(99_999)))).toBe('1000000+');
  expect(okValue(toAmountRange('0'.repeat(100_000)))).toBe('0-999');
  expect(okValue(toAmountRange('0'.repeat(100_000) + '5000'))).toBe('1000-9999');
});

test('golden-hour-ritual R3.4: fixed bad inputs give E-VALIDATION with field amount', () => {
  const bad: readonly string[] = [
    '',
    ' ',
    '   ',
    ',',
    '.',
    '-0',
    '-5',
    '-1,000',
    'NaN',
    'Infinity',
    '-Infinity',
    '+Infinity',
    'abc',
    '12a',
    'a12',
    '1.2.3',
    '1..2',
    '1e5',
    '\u20b9500',
    '500 rupees',
    '\ud83d\udcb8',
    '\u0c2e\u0c42\u0c21\u0c41 \u0c35\u0c47\u0c32\u0c41',
    '__proto__',
    'constructor',
    '12\n34',
    '0x10',
  ];
  for (const text of bad) expectAmountError(toAmountRange(text));
});

test('golden-hour-ritual R3.4: any generated valid text gives the oracle band', () => {
  fc.assert(
    fc.property(validText, ({ digits, text }) => {
      expect(okValue(toAmountRange(text))).toBe(oracleBand(digits));
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: any text with one disallowed character gives E-VALIDATION', () => {
  fc.assert(
    fc.property(allowedText, fc.constantFrom(...BAD_CHARS), allowedText, (a, bad, b) => {
      expectAmountError(toAmountRange(a + bad + b));
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: two decimal points give E-VALIDATION', () => {
  fc.assert(
    fc.property(
      fc.stringMatching(/^[0-9]{1,6}$/),
      fc.stringMatching(/^[0-9]{1,6}$/),
      fc.stringMatching(/^[0-9]{0,6}$/),
      (a, b, c) => {
        expectAmountError(toAmountRange(`${a}.${b}.${c}`));
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: a minus sign anywhere gives E-VALIDATION', () => {
  fc.assert(
    fc.property(fc.stringMatching(/^[0-9]{0,8}$/), fc.stringMatching(/^[0-9]{0,8}$/), (a, b) => {
      expectAmountError(toAmountRange(`${a}-${b}`));
      expectAmountError(toAmountRange(`-${a}${b}`));
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: any arbitrary string either gives a listed band or the amount error', () => {
  fc.assert(
    fc.property(fc.string({ unit: 'binary', maxLength: 80 }), (text) => {
      const r = toAmountRange(text);
      if (r.ok) {
        expect(BANDS as readonly string[]).toContain(r.value);
        expect(r.value.length).toBeLessThanOrEqual(64);
      } else {
        expect(r.error).toEqual(AMOUNT_ERROR);
      }
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: band index never decreases as the integer grows', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 9_999_999_999 }),
      fc.integer({ min: 0, max: 9_999_999_999 }),
      (x, y) => {
        const lo = Math.min(x, y);
        const hi = Math.max(x, y);
        const iLo = AMOUNT_BANDS.indexOf(okValue(toAmountRange(String(lo))));
        const iHi = AMOUNT_BANDS.indexOf(okValue(toAmountRange(String(hi))));
        expect(iLo).toBeGreaterThanOrEqual(0);
        expect(iHi).toBeGreaterThanOrEqual(iLo);
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: the result is the same when called twice and the band list is not changed', () => {
  const before = structuredClone([...AMOUNT_BANDS]);
  fc.assert(
    fc.property(validText, ({ text }) => {
      expect(toAmountRange(text)).toEqual(toAmountRange(text));
    }),
    fcConfig(),
  );
  expect([...AMOUNT_BANDS]).toEqual(before);
});
