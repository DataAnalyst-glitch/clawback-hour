// golden-hour-ritual task 2.2 (P2, P3, R3.2, R3.3) and repair wave D-4: confirmField tests.
// API followed: confirmField(details, key, value, ctx): Result<Details, ValidationError> from './confirm-field'.
// The IN pack refFormats are read from getPack('IN') and never changed.
// D-4 rule (design.md "Persisted facts"): for 'reference' and 'incidentTime' the value is refused (E-VALIDATION with that
// field, details unchanged) when isCardLike(value), or when it holds a character that is not a digit or a separator
// and maskSensitive(value).maskedCount > 0. A value of digits and separators only is judged by isCardLike alone.
// Assumptions (design is silent):
//  - the error field for a known key is that key; for an unknown key only the code is asserted.
//  - length of 64 is counted in UTF-16 units in these tests, which only use ASCII for the length checks.
//  - a value that is only spaces is not "empty" and is not asserted either way.
import { maskSensitive, type RefFormat, type Result } from '@clawback/core';
import { getPack } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { isCardLike } from './card-like';
import { confirmField } from './confirm-field';
import { confirmedValue, proposeFields, type DetailKey, type Details } from './details';
import type { ValidationError } from './ritual-error';

const pack = getPack('IN');
if (!pack.ok) throw new Error('IN pack must load for these tests');
const FORMATS: readonly RefFormat[] = pack.value.refFormats;

const KEYS: readonly DetailKey[] = [
  'amount',
  'incidentTime',
  'paymentMode',
  'bankOrApp',
  'beneficiary',
  'scamType',
  'reference',
];
const UNKNOWN_KEYS = [
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  '',
  ' ',
  'Amount',
  'ack',
];
const LINE_BREAKS = ['\n', '\r', '\u2028', '\u2029', '\r\n'];
const ctxFor = (paymentMode: string): { paymentMode: string; formats: readonly RefFormat[] } => ({
  paymentMode,
  formats: FORMATS,
});

function okDetails(r: Result<Details, ValidationError>): Details {
  if (!r.ok) throw new Error(`expected ok, got ${r.error.code} ${r.error.field}`);
  return r.value;
}
function errorOf(r: Result<Details, ValidationError>): ValidationError {
  if (r.ok) throw new Error('expected an error');
  return r.error;
}

const twelveDigits = fc.stringMatching(/^[0-9]{12}$/);
const oneLine = fc.stringMatching(/^[A-Za-z0-9]{1,64}$/);

// D-4 oracle, written from the design text. The separator list is the V2 list.
const SEPARATOR_CHARS: ReadonlySet<string> = new Set([
  ' ',
  '\t',
  '\n',
  '\u00a0',
  '-',
  '.',
  '/',
  '\u2010',
  '\u2011',
  '\u2012',
  '\u2013',
  '\u2014',
  '\u2015',
  '\u2212',
  '\u200b',
  '\u200c',
  '\u200d',
  '\u200e',
  '\u200f',
  '\u202a',
  '\u202b',
  '\u202c',
  '\u202d',
  '\u202e',
  '\u2060',
  '\ufeff',
]);
function holdsOtherCharacter(value: string): boolean {
  return Array.from(value).some((ch) => !SEPARATOR_CHARS.has(ch) && !/^\p{Nd}$/u.test(ch));
}
function refusedByD4(value: string): boolean {
  return isCardLike(value) || (holdsOtherCharacter(value) && maskSensitive(value).maskedCount > 0);
}
const D4_KEYS = ['reference', 'incidentTime'] as const;
const CARD = '4111111111111111'; // well-known test number, not a real card
const TELUGU_SIXTEEN = Array.from('1234567890123456', (d) =>
  String.fromCodePoint(0x0c66 + Number(d)),
).join('');
const FULLWIDTH_CARD = Array.from(CARD, (d) => String.fromCodePoint(0xff10 + Number(d))).join('');

const startDetails = (): Details =>
  proposeFields({ amount: '5000', reference: '123456789012', bankOrApp: 'Example Bank' });

test('golden-hour-ritual R3.3: a valid UPI reference is confirmed, with no unverified flag', () => {
  const start = startDetails();
  const snapshot = structuredClone(start);
  const next = okDetails(confirmField(start, 'reference', '123456789012', ctxFor('upi')));
  expect(next.reference).toEqual({ value: '123456789012', status: 'confirmed' });
  expect(next.reference?.unverified).toBeUndefined();
  expect(next.amount).toEqual({ value: '5000', status: 'proposed' });
  expect(next.bankOrApp).toEqual({ value: 'Example Bank', status: 'proposed' });
  expect(confirmedValue(next, 'reference')).toBe('123456789012');
  expect(start).toEqual(snapshot);
});

test('golden-hour-ritual R3.2: fixed bad references are refused and details stay unchanged', () => {
  const bad = [
    '',
    ' ',
    '12345678901',
    '1234567890123',
    '12345678901a',
    'abcdefghijkl',
    '1234 5678 901',
    '-12345678901',
    'NaN',
    'Infinity',
    '__proto__',
    'constructor',
    '1'.repeat(65),
    '1'.repeat(100_000),
    '\ud83d\udcb8\ud83d\udcb8\ud83d\udcb8\ud83d\udcb8\ud83d\udcb8\ud83d\udcb8\ud83d\udcb8\ud83d\udcb8\ud83d\udcb8\ud83d\udcb8\ud83d\udcb8\ud83d\udcb8',
    '123456789012\n',
    '123456\n789012',
  ];
  for (const value of bad) {
    const start = startDetails();
    const snapshot = structuredClone(start);
    const error = errorOf(confirmField(start, 'reference', value, ctxFor('upi')));
    expect(error).toEqual({ code: 'E-VALIDATION', field: 'reference' });
    expect(start).toEqual(snapshot);
  }
});

test('golden-hour-ritual R3.2: any string that fails the IN pack format cannot be confirmed as a reference', () => {
  const failing = fc
    .oneof(
      fc.string({ unit: 'binary', maxLength: 80 }),
      fc.stringMatching(/^[0-9]{0,11}$/),
      fc.stringMatching(/^[0-9]{13,70}$/),
      fc.stringMatching(/^[0-9]{6}[a-z -][0-9]{5}$/),
      fc.constantFrom('', '-0', 'NaN', 'Infinity', '-Infinity', '__proto__', 'constructor'),
    )
    .filter((s) => !/^[0-9]{12}$/.test(s));
  fc.assert(
    fc.property(failing, fc.constantFrom('upi', 'imps'), (value, mode) => {
      const start = startDetails();
      const snapshot = structuredClone(start);
      const error = errorOf(confirmField(start, 'reference', value, ctxFor(mode)));
      expect(error).toEqual({ code: 'E-VALIDATION', field: 'reference' });
      expect(start).toEqual(snapshot);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.2: any 12-digit string with mode upi or imps is confirmed', () => {
  fc.assert(
    fc.property(twelveDigits, fc.constantFrom('upi', 'imps'), (value, mode) => {
      const start = startDetails();
      const snapshot = structuredClone(start);
      const next = okDetails(confirmField(start, 'reference', value, ctxFor(mode)));
      expect(next.reference).toEqual({ value, status: 'confirmed' });
      expect(confirmedValue(next, 'reference')).toBe(value);
      expect(start).toEqual(snapshot);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.3: a mode with no pack format confirms with unverified true', () => {
  fc.assert(
    fc.property(
      oneLine,
      fc.constantFrom('cheque', 'card', '', '__proto__', 'constructor', 'UPI', '\ud83d\udcb8'),
      (value, mode) => {
        fc.pre(!refusedByD4(value)); // owner decision D-4: a card-like or maskable value is refused
        const next = okDetails(confirmField(startDetails(), 'reference', value, ctxFor(mode)));
        expect(next.reference).toEqual({ value, status: 'confirmed', unverified: true });
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.3: with no formats at all every single-line reference confirms as unverified', () => {
  fc.assert(
    fc.property(oneLine, (value) => {
      fc.pre(!refusedByD4(value)); // owner decision D-4
      const next = okDetails(
        confirmField(startDetails(), 'reference', value, { paymentMode: 'upi', formats: [] }),
      );
      expect(next.reference).toEqual({ value, status: 'confirmed', unverified: true });
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.3: other keys are confirmed as entered, with no trim and no flag', () => {
  const values = [
    ' leading',
    'trailing ',
    'Example Bank',
    '5,000',
    '\ud83d\udcb8',
    '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
    '__proto__',
    'x'.repeat(64),
  ];
  for (const key of KEYS.filter((k) => k !== 'reference')) {
    for (const value of values) {
      const start = startDetails();
      const snapshot = structuredClone(start);
      const next = okDetails(confirmField(start, key, value, ctxFor('upi')));
      expect(next[key]).toEqual({ value, status: 'confirmed' });
      expect(confirmedValue(next, key)).toBe(value);
      expect(start).toEqual(snapshot);
    }
  }
});

test('golden-hour-ritual R3.3: confirming a non-reference key keeps every other field exactly', () => {
  fc.assert(
    fc.property(
      fc.constantFrom(...KEYS.filter((k) => k !== 'reference')),
      oneLine,
      (key, value) => {
        fc.pre(key !== 'incidentTime' || !refusedByD4(value)); // owner decision D-4
        const start = startDetails();
        const snapshot = structuredClone(start);
        const next = okDetails(confirmField(start, key, value, ctxFor('upi')));
        const expected = structuredClone(snapshot) as Record<string, unknown>;
        expected[key] = { value, status: 'confirmed' };
        expect(next).toEqual(expected);
        expect(start).toEqual(snapshot);
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.3: an empty value, a value over 64 characters or a line break gives E-VALIDATION', () => {
  for (const key of KEYS) {
    const bad = ['', 'x'.repeat(65), 'x'.repeat(100_000), ...LINE_BREAKS.map((b) => `a${b}b`)];
    for (const value of bad) {
      const start = startDetails();
      const snapshot = structuredClone(start);
      const error = errorOf(confirmField(start, key, value, ctxFor('cheque')));
      expect(error).toEqual({ code: 'E-VALIDATION', field: key });
      expect(start).toEqual(snapshot);
    }
  }
});

test('golden-hour-ritual R3.3: a value of exactly 64 characters is accepted for a non-reference key', () => {
  const value = 'y'.repeat(64);
  const next = okDetails(confirmField(startDetails(), 'beneficiary', value, ctxFor('upi')));
  expect(next.beneficiary).toEqual({ value, status: 'confirmed' });
});

test('golden-hour-ritual R3.3: a key that is not a DetailKey gives E-VALIDATION and changes nothing', () => {
  for (const key of UNKNOWN_KEYS) {
    const start = startDetails();
    const snapshot = structuredClone(start);
    const error = errorOf(confirmField(start, key, 'value', ctxFor('upi')));
    expect(error.code).toBe('E-VALIDATION');
    expect(typeof error.field).toBe('string');
    expect(start).toEqual(snapshot);
  }
  expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
});

test('golden-hour-ritual R3.3: confirmField never mutates its input for any key, value and mode', () => {
  fc.assert(
    fc.property(
      fc.oneof(
        fc.constantFrom(...KEYS),
        fc.constantFrom(...UNKNOWN_KEYS),
        fc.string({ maxLength: 6 }),
      ),
      fc.oneof(
        fc.string({ unit: 'binary', maxLength: 80 }),
        twelveDigits,
        fc.constantFrom('', 'NaN', '-0'),
      ),
      fc.constantFrom('upi', 'imps', 'cheque', '__proto__', ''),
      (key, value, mode) => {
        const start = startDetails();
        const snapshot = structuredClone(start);
        const first = confirmField(start, key, value, ctxFor(mode));
        expect(start).toEqual(snapshot);
        // Same call twice gives an equal result.
        expect(confirmField(start, key, value, ctxFor(mode))).toEqual(first);
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.3: confirming an already confirmed value again gives equal details', () => {
  fc.assert(
    fc.property(twelveDigits, (value) => {
      const once = okDetails(confirmField(startDetails(), 'reference', value, ctxFor('upi')));
      const twice = okDetails(confirmField(once, 'reference', value, ctxFor('upi')));
      expect(twice).toEqual(once);
    }),
    fcConfig(),
  );
});

// ---------- D-4: card-like and maskable values are refused for reference and incidentTime ----------

test('golden-hour-ritual R3.2: a card-like value is refused for reference and incidentTime, details unchanged', () => {
  const cardLike = [
    CARD,
    '4111 1111 1111 1111',
    '4111-1111-1111-1111',
    '4111.1111.1111.1111',
    '4111/1111/1111/1111',
    '4111\u00a01111\u00a01111\u00a01111',
    '4111\u200b1111\u200b1111\u200b1111',
    '4222222222222', // 13 digits, Luhn-valid
    TELUGU_SIXTEEN, // other script: any 13 to 19 digits
    FULLWIDTH_CARD,
  ];
  for (const key of D4_KEYS) {
    for (const value of cardLike) {
      const start = startDetails();
      const snapshot = structuredClone(start);
      const error = errorOf(confirmField(start, key, value, ctxFor('cheque')));
      expect(error).toEqual({ code: 'E-VALIDATION', field: key });
      expect(start).toEqual(snapshot);
    }
  }
});

test('golden-hour-ritual R2.4: a value with a secret phrase or a masked card is refused for reference and incidentTime', () => {
  const secrets = [
    'OTP 123456',
    'password hunter2',
    'my pin is 4821',
    'card 4111 1111 1111 1111 ok',
    '4111 1111 1111 1111 card',
    'ref4111111111111111x',
  ];
  for (const value of secrets) {
    // Precondition from the masking rules, so a failure here points at maskSensitive and not at confirmField.
    expect(maskSensitive(value).maskedCount).toBeGreaterThan(0);
    for (const key of D4_KEYS) {
      const start = startDetails();
      const snapshot = structuredClone(start);
      const error = errorOf(confirmField(start, key, value, ctxFor('cheque')));
      expect(error).toEqual({ code: 'E-VALIDATION', field: key });
      expect(start).toEqual(snapshot);
    }
  }
});

test('golden-hour-ritual R3.2: digits and separators only are judged by isCardLike alone', () => {
  // A 14-digit number that is not Luhn-valid is accepted when the payment mode has no format.
  for (const value of ['12345678901234', '1234 5678 9012 34', '1234-5678-9012-34']) {
    expect(isCardLike(value)).toBe(false);
    const next = okDetails(confirmField(startDetails(), 'reference', value, ctxFor('cheque')));
    expect(next.reference).toEqual({ value, status: 'confirmed', unverified: true });
    const when = okDetails(confirmField(startDetails(), 'incidentTime', value, ctxFor('cheque')));
    expect(when.incidentTime).toEqual({ value, status: 'confirmed' });
  }
});

test('golden-hour-ritual R3.3: ordinary incident times and words are still confirmed', () => {
  for (const value of [
    '2026-11-16',
    '16/11/2026 10:30',
    '2026-11-16 10:30',
    'yesterday evening',
    '\u0c28\u0c3f\u0c28\u0c4d\u0c28 \u0c38\u0c3e\u0c2f\u0c02\u0c24\u0c4d\u0c30\u0c02',
  ]) {
    const next = okDetails(confirmField(startDetails(), 'incidentTime', value, ctxFor('upi')));
    expect(next.incidentTime).toEqual({ value, status: 'confirmed' });
  }
});

test('golden-hour-ritual R3.2: for any single-line value the D-4 rule decides reference and incidentTime', () => {
  const pool: readonly string[] = [
    ...Array.from('0123456789'),
    ' ',
    '-',
    '.',
    '/',
    '\u00a0',
    '\u200b',
    'a',
    'Z',
    ',',
    ':',
    '+',
  ];
  const poolString = fc
    .array(fc.constantFrom(...pool), { minLength: 1, maxLength: 30 })
    .map((chars) => chars.join(''));
  const secretish = fc
    .tuple(
      fc.constantFrom('OTP', 'otp', 'PIN', 'cvv', 'password', 'passcode', 'card', 'ref', ''),
      fc.constantFrom(' ', ': ', ' is ', '', '-'),
      fc.stringMatching(/^[0-9 -]{0,24}$/),
    )
    .map(([word, glue, digits]) => word + glue + digits)
    .filter((s) => s.length >= 1);
  const singleLine = fc
    .oneof(
      poolString,
      secretish,
      fc.string({ unit: 'binary', minLength: 1, maxLength: 30 }),
      fc.constantFrom(CARD, '-0', 'NaN', '__proto__', 'constructor', '\ud83d\udcb8'),
    )
    .filter((s) => s.length >= 1 && s.length <= 64 && !/[\n\r\u2028\u2029\u0085\v\f]/.test(s));
  fc.assert(
    fc.property(fc.constantFrom(...D4_KEYS), singleLine, (key, value) => {
      const start = startDetails();
      const snapshot = structuredClone(start);
      const result = confirmField(start, key, value, ctxFor('cheque'));
      if (refusedByD4(value)) {
        expect(errorOf(result)).toEqual({ code: 'E-VALIDATION', field: key });
      } else {
        const expected =
          key === 'reference'
            ? { value, status: 'confirmed', unverified: true }
            : { value, status: 'confirmed' };
        expect(okDetails(result)[key]).toEqual(expected);
      }
      expect(start).toEqual(snapshot);
    }),
    fcConfig(),
  );
});
