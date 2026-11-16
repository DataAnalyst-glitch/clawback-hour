// golden-hour-ritual repair wave (owner decision D-4; requirements R3.2, R3.4, R6.4): isCardLike(value) from './card-like'.
// Rule source: design.md "Persisted facts". Remove the separator characters of V2 (space, tab, new line, no-break
// space, hyphen, dot, slash, U+2010 to U+2015, U+2212, U+200B to U+200F, U+202A to U+202E, U+2060, U+FEFF). What is
// left must be only decimal digits (Unicode category Nd) and 13 to 19 of them. For ASCII digits (after NFKC) the Luhn
// sum must be valid. For any other script every 13 to 19 digit string is card-like.
// The Luhn oracle and the full reference rule are written in this file, not taken from the code.
// Assumptions (design is silent):
//  - Separators are removed BEFORE the digit check; NFKC is used only to read full-width digits as ASCII for Luhn.
//    So a full-width hyphen or a U+3000 space is not a separator and the value is not card-like.
//  - Carriage return, vertical tab, form feed and U+2028 are not in the separator list, so they are not asserted
//    in any fixed example and are kept out of the generated strings.
//  - A string that mixes ASCII digits and another script is not asserted; each generated string uses one script.
//  - A comma, an underscore, a plus sign and brackets are not separators.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { isCardLike } from './card-like';

const SEPARATORS: readonly string[] = [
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
];
const SEPARATOR_SET: ReadonlySet<string> = new Set(SEPARATORS);

// Zero code points of other decimal digit scripts.
const TELUGU_ZERO = 0x0c66;
const ARABIC_INDIC_ZERO = 0x0660;
const EASTERN_ARABIC_ZERO = 0x06f0;
const DEVANAGARI_ZERO = 0x0966;
const FULLWIDTH_ZERO = 0xff10;
const OTHER_SCRIPT_ZEROS: readonly number[] = [
  TELUGU_ZERO,
  ARABIC_INDIC_ZERO,
  EASTERN_ARABIC_ZERO,
  DEVANAGARI_ZERO,
];

function inScript(asciiDigits: string, zero: number): string {
  return Array.from(asciiDigits, (d) => String.fromCodePoint(zero + Number(d))).join('');
}

function luhnValid(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}
function withCheckDigit(body: string): string {
  for (let c = 0; c <= 9; c += 1) if (luhnValid(body + String(c))) return body + String(c);
  throw new Error('a Luhn check digit always exists');
}
// A Luhn-valid ASCII digit string of exactly `length` digits.
const luhnOfLength = (length: number): string => withCheckDigit('4'.repeat(length - 1));
// The same string with the last digit changed: never Luhn-valid.
function breakLuhn(digits: string): string {
  const last = Number(digits.charAt(digits.length - 1));
  return digits.slice(0, -1) + String((last + 1) % 10);
}

// Full reference rule, written from design.md.
function oracle(value: string): boolean {
  const kept = Array.from(value).filter((ch) => !SEPARATOR_SET.has(ch));
  if (kept.length < 13 || kept.length > 19) return false;
  if (!kept.every((ch) => /^\p{Nd}$/u.test(ch))) return false;
  const normalised = kept.join('').normalize('NFKC');
  return /^[0-9]+$/.test(normalised) ? luhnValid(normalised) : true;
}

const CARD = '4111111111111111'; // well-known test number, not a real card
const groups = (digits: string, sep: string): string => digits.match(/.{1,4}/g)?.join(sep) ?? '';

test('golden-hour-ritual R3.2: the Luhn oracle accepts the well-known test number and rejects a changed last digit', () => {
  expect(luhnValid(CARD)).toBe(true);
  expect(luhnValid(breakLuhn(CARD))).toBe(false);
  expect(luhnValid('12345678901234')).toBe(false);
});

test('golden-hour-ritual R3.2: the test card number is card-like with every separator, alone or repeated', () => {
  expect(isCardLike(CARD)).toBe(true);
  for (const sep of SEPARATORS) {
    expect(isCardLike(groups(CARD, sep))).toBe(true);
    expect(isCardLike(groups(CARD, sep + sep))).toBe(true);
    expect(isCardLike(sep + groups(CARD, sep) + sep)).toBe(true);
  }
  for (const form of [
    '4111 1111 1111 1111',
    '4111-1111-1111-1111',
    '4111.1111.1111.1111',
    '4111/1111/1111/1111',
    '4111\t1111\t1111\t1111',
    '4111\n1111\n1111\n1111',
    '4111\u00a01111\u00a01111\u00a01111',
    '4111  1111  1111  1111',
    ' 4111 1111 1111 1111 ',
    '4111 - 1111 - 1111 - 1111',
    '4111\u200b1111\u200b1111\u200b1111',
    '4111\u2212 1111\u2212 1111\u2212 1111',
  ]) {
    expect(isCardLike(form)).toBe(true);
  }
});

test('golden-hour-ritual R3.2: a 12-digit UTR and a 14-digit non-Luhn number are not card-like', () => {
  expect(isCardLike('123456789012')).toBe(false);
  expect(isCardLike('1234 5678 9012')).toBe(false);
  expect(isCardLike('12345678901234')).toBe(false);
  expect(isCardLike('1234 5678 9012 34')).toBe(false);
  expect(isCardLike(breakLuhn(CARD))).toBe(false);
  expect(isCardLike(groups(breakLuhn(CARD), ' '))).toBe(false);
  expect(isCardLike('41111111111111111111')).toBe(false);
});

test('golden-hour-ritual R3.2: the 13 and 19 digit limits are inclusive and 12 and 20 are outside', () => {
  for (let length = 13; length <= 19; length += 1) {
    const valid = luhnOfLength(length);
    expect(valid).toHaveLength(length);
    expect(isCardLike(valid)).toBe(true);
    expect(isCardLike(breakLuhn(valid))).toBe(false);
  }
  expect(isCardLike(luhnOfLength(12))).toBe(false);
  expect(isCardLike(luhnOfLength(20))).toBe(false);
  expect(isCardLike(luhnOfLength(21))).toBe(false);
});

test('golden-hour-ritual R3.2: for other scripts any 13 to 19 digit string is card-like, whatever the Luhn sum', () => {
  const sixteen = '1234567890123456';
  expect(luhnValid(sixteen)).toBe(false);
  for (const zero of OTHER_SCRIPT_ZEROS) {
    const sixteenDigits = inScript(sixteen, zero);
    expect(isCardLike(sixteenDigits)).toBe(true);
    expect(isCardLike(groups(sixteenDigits, ' '))).toBe(true);
    expect(isCardLike(groups(sixteenDigits, '-'))).toBe(true);
    expect(isCardLike(inScript('1'.repeat(13), zero))).toBe(true);
    expect(isCardLike(inScript('1'.repeat(19), zero))).toBe(true);
    expect(isCardLike(inScript('1'.repeat(12), zero))).toBe(false);
    expect(isCardLike(inScript('1'.repeat(20), zero))).toBe(false);
  }
});

test('golden-hour-ritual R3.2: full-width digits are read as ASCII, so the Luhn sum decides', () => {
  expect(isCardLike(inScript(CARD, FULLWIDTH_ZERO))).toBe(true);
  expect(isCardLike(groups(inScript(CARD, FULLWIDTH_ZERO), ' '))).toBe(true);
  expect(isCardLike(inScript(breakLuhn(CARD), FULLWIDTH_ZERO))).toBe(false);
  expect(isCardLike(inScript('1234567890123456', FULLWIDTH_ZERO))).toBe(false);
  expect(isCardLike(inScript('123456789012', FULLWIDTH_ZERO))).toBe(false);
});

test('golden-hour-ritual R3.2: edge strings are not card-like', () => {
  const edge: readonly string[] = [
    '',
    ' ',
    '---',
    '\u200b\u200b\u200b',
    'abc',
    'abcd efgh ijkl mnop',
    '4111 1111 1111 111a',
    '4111 1111 1111 1111 x',
    'x4111111111111111',
    '+4111111111111111',
    '4111,1111,1111,1111',
    '4111_1111_1111_1111',
    '(4111)1111111111111',
    '-0',
    'NaN',
    'Infinity',
    '-Infinity',
    '__proto__',
    'constructor',
    '\ud83d\udcb8'.repeat(16),
    '\ud83d\udcb8',
    '4111\u30001111\u30001111\u30001111',
    '4111\uff0d1111\uff0d1111\uff0d1111',
    '1'.repeat(100_000),
    '4'.repeat(100_000),
    inScript('1'.repeat(100_000), TELUGU_ZERO),
    ' '.repeat(100_000),
  ];
  for (const value of edge) {
    expect(isCardLike(value)).toBe(false);
    expect(oracle(value)).toBe(false);
  }
});

test('golden-hour-ritual R3.2: an ASCII digit string with any separators equals the Luhn reference', () => {
  const digitsArb = fc.oneof(
    fc.stringMatching(/^[0-9]{1,24}$/),
    fc.stringMatching(/^[0-9]{12,19}$/).map(withCheckDigit),
  );
  fc.assert(
    fc.property(
      digitsArb,
      fc.array(fc.constantFrom('', '', ...SEPARATORS), { minLength: 26, maxLength: 26 }),
      (digits, seps) => {
        const text = Array.from(digits, (d, i) => (seps[i] ?? '') + d).join('') + (seps[25] ?? '');
        const expected = digits.length >= 13 && digits.length <= 19 && luhnValid(digits);
        expect(isCardLike(text)).toBe(expected);
        expect(isCardLike(text)).toBe(oracle(text));
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.2: for other scripts and any separators the result depends on the digit count only', () => {
  fc.assert(
    fc.property(
      fc.stringMatching(/^[0-9]{1,24}$/),
      fc.constantFrom(...OTHER_SCRIPT_ZEROS),
      fc.array(fc.constantFrom('', '', ...SEPARATORS), { minLength: 24, maxLength: 24 }),
      (digits, zero, seps) => {
        const text = Array.from(inScript(digits, zero), (d, i) => d + (seps[i] ?? '')).join('');
        expect(isCardLike(text)).toBe(digits.length >= 13 && digits.length <= 19);
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.2: one character that is not a digit or a separator makes the value not card-like', () => {
  const OTHER = [
    'a',
    'Z',
    'x',
    'e',
    '+',
    ',',
    '(',
    ')',
    '_',
    ':',
    '\u066b',
    '\ud83d\ude00',
    '\u0000',
    '\u0c05',
  ];
  fc.assert(
    fc.property(
      fc.stringMatching(/^[0-9]{12,18}$/).map(withCheckDigit),
      fc.constantFrom(...OTHER),
      fc.nat({ max: 100 }),
      (digits, bad, position) => {
        const at = position % (digits.length + 1);
        const text = digits.slice(0, at) + bad + digits.slice(at);
        expect(isCardLike(digits)).toBe(true);
        expect(isCardLike(text)).toBe(false);
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.2: any string from a mixed pool equals the reference rule', () => {
  const pool: readonly string[] = [
    ...Array.from('0123456789'),
    ...SEPARATORS,
    'a',
    ',',
    '+',
    '\ud83d\udcb8',
  ];
  const mixed = fc
    .array(fc.constantFrom(...pool), { maxLength: 40 })
    .map((chars) => chars.join(''));
  fc.assert(
    fc.property(
      fc.oneof(
        mixed,
        fc.string({ unit: 'binary', maxLength: 30 }),
        fc.constantFrom('', '-0', 'NaN', '__proto__', 'constructor'),
      ),
      (value) => {
        expect(isCardLike(value)).toBe(oracle(value));
        expect(isCardLike(value)).toBe(isCardLike(structuredClone(value)));
      },
    ),
    fcConfig(),
  );
});
