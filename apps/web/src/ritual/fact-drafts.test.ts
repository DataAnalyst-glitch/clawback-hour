// golden-hour-ritual task 2.3 (P8, P12, R3.3, R3.4, R6.4) and repair wave (owner decisions D-4 and D-6): factDrafts tests.
// API followed: factDrafts(details, ackRef, counter): Result<readonly EventDraft[], ValidationError> from './fact-drafts'.
// D-6: draft ids are `fact-<counter>`, `fact-<counter + 1>` ... in draft order (utr, incident_date, amount_range, ack_ref).
// No hash and no key in any id. A counter that is not a safe integer >= 0 gives E-VALIDATION with field 'counter' and
// no drafts; the counter is checked first. -0 is accepted as 0.
// D-4: reference, incidentTime and ackRef are refused (field 'reference', 'incidentTime', 'ackRef') when isCardLike(value),
// or when the value holds a character that is not a digit or a separator and maskSensitive(value).maskedCount > 0.
// Oracles written here: the Luhn check, the refusal rule, the expected draft list, and the amount band by digit count.
// Assumptions (design and task text are not fully clear):
//  - "in draft order" means consecutive numbers over the drafts that are produced: with no incident time the amount
//    draft gets counter + 1, not counter + 2.
//  - The ack draft payload key stays 'ack_ref'; the ack draft takes the next number like the other drafts.
//  - An ackRef of '' is an error (1 to 64 characters), not "absent".
//  - The Luhn oracle for generated ackRef values below uses spaces, hyphens and no separator; isCardLike itself is
//    tested for all separators in card-like.test.ts.
import { maskSensitive, validateDraft, type EventDraft } from '@clawback/core';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { isCardLike } from './card-like';
import type { DetailField, Details } from './details';
import { factDrafts } from './fact-drafts';
import type { ValidationError } from './ritual-error';

const LINE_BREAK = /[\n\r\u2028\u2029\u0085\v\f]/;
type FactName = 'utr' | 'incident_date' | 'amount_range' | 'ack_ref';

function fact(n: number, key: FactName, value: string): EventDraft {
  return { id: `fact-${String(n)}`, type: 'FACT_CONFIRMED', payload: { key, value } };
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
function oracleBand(intDigits: string): string {
  const len = intDigits.replace(/^0+/, '').length;
  if (len <= 3) return '0-999';
  if (len === 4) return '1000-9999';
  if (len === 5) return '10000-99999';
  if (len === 6) return '100000-999999';
  return '1000000+';
}

// D-4 refusal oracle, written from the design text. The separator list is the V2 list.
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

const CARD = '4111111111111111'; // well-known test number, not a real card
const TELUGU_SIXTEEN = Array.from('1234567890123456', (d) =>
  String.fromCodePoint(0x0c66 + Number(d)),
).join('');

const confirmed = (value: string, unverified?: true): DetailField =>
  unverified === true ? { value, status: 'confirmed', unverified } : { value, status: 'confirmed' };

function okDrafts(r: ReturnType<typeof factDrafts>): readonly EventDraft[] {
  if (!r.ok) throw new Error(`expected ok, got ${r.error.code} ${r.error.field}`);
  return r.value;
}
function errorOf(r: ReturnType<typeof factDrafts>): ValidationError {
  if (r.ok) throw new Error('expected an error');
  return r.error;
}

const oneLineValue = fc
  .oneof(
    fc.string({ unit: 'grapheme', minLength: 1, maxLength: 20 }),
    fc.constantFrom(
      'x',
      '-0',
      'NaN',
      'Infinity',
      '__proto__',
      'constructor',
      '\ud83d\udcb8',
      '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
      'x'.repeat(64),
    ),
  )
  .filter((s) => s.length >= 1 && s.length <= 64 && !LINE_BREAK.test(s));
// Values the D-4 rule lets through.
const acceptedValue = oneLineValue.filter((s) => !refusedByD4(s));
const amountDigits = fc.stringMatching(/^[1-9][0-9]{0,9}$/);
// Counters that leave room for four drafts without leaving the safe integer range.
const counterArb = fc.oneof(
  fc.nat({ max: 1_000_000 }),
  fc.constantFrom(0, -0, 1, Number.MAX_SAFE_INTEGER - 3),
);

// The number the first id must carry: -0 is accepted as 0.
const startOf = (counter: number): number => (Object.is(counter, -0) ? 0 : counter);

const INVALID_COUNTERS: readonly number[] = [
  Number.NaN,
  Infinity,
  -Infinity,
  -1,
  -2,
  1.5,
  0.1,
  -0.5,
  2 ** 53,
  2 ** 53 + 2,
  -(2 ** 53),
  Number.MAX_VALUE,
  -Number.MAX_VALUE,
  Number.MIN_VALUE,
  -Number.MIN_VALUE,
];
const COUNTER_ERROR = { code: 'E-VALIDATION', field: 'counter' };

test('golden-hour-ritual R3.4: fixed example gives the four drafts in order with consecutive counter ids', () => {
  const details: Details = {
    reference: confirmed('123456789012'),
    incidentTime: confirmed('2026-11-16'),
    amount: confirmed('5,000'),
  };
  const snapshot = structuredClone(details);
  const drafts = okDrafts(factDrafts(details, '1930-ACK-77', 7));
  expect(drafts).toEqual([
    fact(7, 'utr', '123456789012'),
    fact(8, 'incident_date', '2026-11-16'),
    fact(9, 'amount_range', '1000-9999'),
    fact(10, 'ack_ref', '1930-ACK-77'),
  ]);
  expect(drafts.map((d) => d.id)).toEqual(['fact-7', 'fact-8', 'fact-9', 'fact-10']);
  expect(details).toEqual(snapshot);
});

test('golden-hour-ritual R3.4: ids are consecutive over the drafts that exist', () => {
  const details: Details = { amount: confirmed('50'), reference: confirmed('123456789012') };
  expect(okDrafts(factDrafts(details, 'A-1', 3))).toEqual([
    fact(3, 'utr', '123456789012'),
    fact(4, 'amount_range', '0-999'),
    fact(5, 'ack_ref', 'A-1'),
  ]);
});

test('golden-hour-ritual R3.4: counter 0, -0 and the largest safe start give clean ids', () => {
  const details: Details = { reference: confirmed('123456789012') };
  expect(okDrafts(factDrafts(details, undefined, 0)).map((d) => d.id)).toEqual(['fact-0']);
  expect(okDrafts(factDrafts(details, undefined, -0)).map((d) => d.id)).toEqual(['fact-0']);
  const atLimit = okDrafts(factDrafts(details, undefined, Number.MAX_SAFE_INTEGER));
  expect(atLimit.map((d) => d.id)).toEqual(['fact-9007199254740991']);
});

test('golden-hour-ritual R3.4: a counter that is not a safe integer >= 0 gives E-VALIDATION with field counter and no drafts', () => {
  const details: Details = { reference: confirmed('123456789012') };
  for (const counter of INVALID_COUNTERS) {
    const r = factDrafts(details, 'ACK-1', counter);
    expect(r.ok).toBe(false);
    expect(errorOf(r)).toEqual(COUNTER_ERROR);
    expect('value' in r).toBe(false);
  }
});

test('golden-hour-ritual R3.4: the counter is checked first, before any detail or the ackRef', () => {
  const badDetails: Details = {
    reference: confirmed(CARD),
    incidentTime: confirmed('OTP 123456'),
    amount: confirmed('abc'),
  };
  for (const counter of INVALID_COUNTERS) {
    expect(errorOf(factDrafts(badDetails, CARD, counter))).toEqual(COUNTER_ERROR);
    expect(errorOf(factDrafts({}, '', counter))).toEqual(COUNTER_ERROR);
  }
  // With a good counter the first bad field in draft order is named.
  expect(errorOf(factDrafts(badDetails, CARD, 0))).toEqual({
    code: 'E-VALIDATION',
    field: 'reference',
  });
});

test('golden-hour-ritual R3.4: any number that is not a safe integer >= 0 is refused, any other is accepted', () => {
  fc.assert(
    fc.property(fc.double(), (counter) => {
      const valid = Number.isSafeInteger(counter) && counter >= 0;
      const r = factDrafts({ reference: confirmed('123456789012') }, undefined, counter);
      if (valid) {
        expect(r.ok).toBe(true);
      } else {
        expect(errorOf(r)).toEqual(COUNTER_ERROR);
      }
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: only confirmed fields produce drafts', () => {
  const unconfirmed: Details = {
    reference: { value: '123456789012', status: 'proposed' },
    incidentTime: { value: '2026-11-16', status: 'edited' },
    amount: { value: '5000', status: 'proposed' },
    bankOrApp: confirmed('Example Bank'),
    beneficiary: confirmed('someone@example'),
    scamType: confirmed('fake-apk'),
    paymentMode: confirmed('upi'),
  };
  const snapshot = structuredClone(unconfirmed);
  // bankOrApp, beneficiary, scamType and paymentMode have no fact key, so they never become drafts.
  expect(okDrafts(factDrafts(unconfirmed, undefined, 0))).toEqual([]);
  expect(unconfirmed).toEqual(snapshot);
  expect(okDrafts(factDrafts({}, undefined, 0))).toEqual([]);
});

test('golden-hour-ritual R3.4: each confirmed field alone gives exactly its draft', () => {
  expect(okDrafts(factDrafts({ reference: confirmed('123456789012') }, undefined, 5))).toEqual([
    fact(5, 'utr', '123456789012'),
  ]);
  expect(okDrafts(factDrafts({ incidentTime: confirmed('2026-11-16') }, undefined, 5))).toEqual([
    fact(5, 'incident_date', '2026-11-16'),
  ]);
  expect(okDrafts(factDrafts({ amount: confirmed('1,00,000') }, undefined, 5))).toEqual([
    fact(5, 'amount_range', '100000-999999'),
  ]);
  expect(okDrafts(factDrafts({}, 'ACK 42', 5))).toEqual([fact(5, 'ack_ref', 'ACK 42')]);
  expect(okDrafts(factDrafts({ reference: confirmed('abc', true) }, undefined, 5))).toEqual([
    fact(5, 'utr', 'abc'),
  ]);
});

test('golden-hour-ritual R3.4: the amount is stored as a band, never as the typed amount', () => {
  fc.assert(
    fc.property(amountDigits, counterArb, (digits, counter) => {
      const drafts = okDrafts(factDrafts({ amount: confirmed(digits) }, undefined, counter));
      expect(drafts).toEqual([fact(startOf(counter), 'amount_range', oracleBand(digits))]);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: a confirmed amount that is not a valid amount gives E-VALIDATION with field amount', () => {
  const bad = [
    '',
    'abc',
    '-0',
    '-5',
    'NaN',
    'Infinity',
    '-Infinity',
    '1.2.3',
    '12a',
    '\ud83d\udcb8',
  ];
  for (const amount of bad) {
    expect(errorOf(factDrafts({ amount: confirmed(amount) }, undefined, 0))).toEqual({
      code: 'E-VALIDATION',
      field: 'amount',
    });
  }
});

test('golden-hour-ritual R3.4: drafts equal the reference list for any confirmed values, in the fixed order', () => {
  fc.assert(
    fc.property(
      fc.option(acceptedValue, { nil: undefined }),
      fc.option(acceptedValue, { nil: undefined }),
      fc.option(amountDigits, { nil: undefined }),
      fc.option(acceptedValue, { nil: undefined }),
      counterArb,
      (utr, date, amount, ackRef, counter) => {
        const details: Record<string, DetailField> = {};
        if (utr !== undefined) details['reference'] = confirmed(utr);
        if (date !== undefined) details['incidentTime'] = confirmed(date);
        if (amount !== undefined) details['amount'] = confirmed(amount);
        const snapshot = structuredClone(details);
        const parts: (readonly [FactName, string])[] = [];
        if (utr !== undefined) parts.push(['utr', utr]);
        if (date !== undefined) parts.push(['incident_date', date]);
        if (amount !== undefined) parts.push(['amount_range', oracleBand(amount)]);
        if (ackRef !== undefined) parts.push(['ack_ref', ackRef]);
        const expected = parts.map(([key, value], i) => fact(startOf(counter) + i, key, value));
        const result = okDrafts(factDrafts(details, ackRef, counter));
        expect(result).toEqual(expected);
        expect(details).toEqual(snapshot);
        // Same input twice gives equal drafts.
        expect(factDrafts(details as Details, ackRef, counter)).toEqual(
          factDrafts(structuredClone(details) as Details, ackRef, counter),
        );
        // Every draft passes the core validator and survives it unchanged.
        for (const draft of result) {
          const checked = validateDraft(draft);
          expect(checked.ok).toBe(true);
          if (checked.ok) expect(checked.value).toEqual(draft);
          expect(draft.id).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
        }
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: ids carry no key and no hash; the same counter gives the same id for any value', () => {
  fc.assert(
    fc.property(acceptedValue, acceptedValue, counterArb, (a, b, counter) => {
      const first = okDrafts(factDrafts({ reference: confirmed(a) }, undefined, counter));
      const second = okDrafts(factDrafts({ reference: confirmed(b) }, undefined, counter));
      expect(first.map((d) => d.id)).toEqual(second.map((d) => d.id));
      const asDate = okDrafts(factDrafts({ incidentTime: confirmed(a) }, undefined, counter));
      expect(first[0]?.id).toBe(asDate[0]?.id);
      expect(first[0]?.payload).not.toEqual(asDate[0]?.payload);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: different counters give different ids', () => {
  fc.assert(
    fc.property(fc.nat({ max: 1_000_000 }), fc.nat({ max: 1_000_000 }), (x, y) => {
      fc.pre(x !== y);
      const details: Details = { reference: confirmed('123456789012') };
      const a = okDrafts(factDrafts(details, undefined, x));
      const b = okDrafts(factDrafts(details, undefined, y));
      expect(a[0]?.id).not.toBe(b[0]?.id);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.4: an id is fact- and digits only, and holds no character of the value', () => {
  // The value alphabet has no letter of "fact", no digit and no hyphen, so no id character can come from a value.
  const valueOnly = fc.stringMatching(/^[GHJKLMQRSUVWXYZ]{1,30}$/);
  fc.assert(
    fc.property(valueOnly, valueOnly, valueOnly, counterArb, (utr, date, ackRef, counter) => {
      const drafts = okDrafts(
        factDrafts({ reference: confirmed(utr), incidentTime: confirmed(date) }, ackRef, counter),
      );
      expect(drafts).toHaveLength(3);
      for (const draft of drafts) {
        expect(draft.id).toMatch(/^fact-[0-9]+$/);
        for (const value of [utr, date, ackRef]) {
          for (const ch of Array.from(value)) expect(draft.id.includes(ch)).toBe(false);
        }
      }
    }),
    fcConfig(),
  );
});

// ---------- D-4: reference, incidentTime and ackRef ----------

test('golden-hour-ritual R3.4: a card-like reference or incidentTime is refused with its own field name', () => {
  const cardLike = [
    CARD,
    '4111 1111 1111 1111',
    '4111-1111-1111-1111',
    '4111\u00a01111\u00a01111\u00a01111',
    '4222222222222',
    TELUGU_SIXTEEN,
  ];
  for (const value of cardLike) {
    const r1 = factDrafts({ reference: confirmed(value) }, undefined, 0);
    expect(errorOf(r1)).toEqual({ code: 'E-VALIDATION', field: 'reference' });
    expect('value' in r1).toBe(false);
    const r2 = factDrafts({ incidentTime: confirmed(value) }, undefined, 0);
    expect(errorOf(r2)).toEqual({ code: 'E-VALIDATION', field: 'incidentTime' });
    const r3 = factDrafts({}, value, 0);
    expect(errorOf(r3)).toEqual({ code: 'E-VALIDATION', field: 'ackRef' });
  }
});

test('golden-hour-ritual R2.4: a confirmed reference, date or ackRef that holds a secret phrase is refused', () => {
  const secrets = [
    'OTP 123456',
    'password hunter2',
    'card 4111 1111 1111 1111 ok',
    'my pin is 4821',
  ];
  for (const value of secrets) {
    expect(maskSensitive(value).maskedCount).toBeGreaterThan(0); // precondition from the masking rules
    expect(errorOf(factDrafts({ reference: confirmed(value) }, undefined, 0))).toEqual({
      code: 'E-VALIDATION',
      field: 'reference',
    });
    expect(errorOf(factDrafts({ incidentTime: confirmed(value) }, undefined, 0))).toEqual({
      code: 'E-VALIDATION',
      field: 'incidentTime',
    });
    expect(errorOf(factDrafts({}, value, 0))).toEqual({ code: 'E-VALIDATION', field: 'ackRef' });
  }
});

test('golden-hour-ritual R3.4: the first refused field in draft order is named and no partial drafts are returned', () => {
  const details: Details = {
    reference: confirmed('123456789012'),
    incidentTime: confirmed('OTP 123456'),
    amount: confirmed('5000'),
  };
  const r = factDrafts(details, 'ACK-1', 0);
  expect(errorOf(r)).toEqual({ code: 'E-VALIDATION', field: 'incidentTime' });
  expect('value' in r).toBe(false);
});

test('golden-hour-ritual R6.4: fixed ackRef values are accepted exactly as entered', () => {
  const accepted = [
    '123456789012',
    'AB-1234',
    ' leading space',
    'trailing space ',
    '  both  ',
    'ack\u0020with\u0020spaces',
    '4111 1111 1111 1112',
    '1234567890123',
    '12345678901234', // 14 digits, not Luhn-valid, so not card-like
    '1234 5678 9012 34',
    'x'.repeat(64),
    '\ud83d\udcb8',
    '\u0c05\u0c15\u0c4d\u0c28\u0c4b\u0c32\u0c46\u0c21\u0c4d\u0c1c\u0c4d',
    '__proto__',
    'constructor',
    'NaN',
    '-0',
  ];
  for (const value of accepted) {
    expect(refusedByD4(value)).toBe(false);
    expect(okDrafts(factDrafts({}, value, 2))).toEqual([fact(2, 'ack_ref', value)]);
  }
});

test('golden-hour-ritual R6.4: a 14-digit non-Luhn ackRef is stored exactly as entered', () => {
  expect(luhnValid('12345678901234')).toBe(false);
  const drafts = okDrafts(factDrafts({}, '12345678901234', 0));
  expect(drafts).toEqual([fact(0, 'ack_ref', '12345678901234')]);
});

test('golden-hour-ritual R6.4: any ackRef that the D-4 rule lets through is stored exactly as entered', () => {
  const candidate = fc.oneof(
    oneLineValue,
    fc.stringMatching(/^[0-9]{12}$/),
    fc.stringMatching(/^[0-9]{13,19}$/),
    fc.stringMatching(/^[0-9 -]{1,40}$/),
  );
  fc.assert(
    fc.property(candidate, counterArb, (value, counter) => {
      fc.pre(!refusedByD4(value));
      expect(okDrafts(factDrafts({}, value, counter))).toEqual([
        fact(startOf(counter), 'ack_ref', value),
      ]);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R6.4: a Luhn-valid 13 to 19 digit run, with spaces or hyphens between digits, is refused', () => {
  const luhnNumber = fc
    .stringMatching(/^[0-9]{12,18}$/)
    .map(withCheckDigit)
    .chain((digits) =>
      fc
        .array(fc.constantFrom('', '', ' ', '-'), {
          minLength: digits.length,
          maxLength: digits.length,
        })
        .map((seps) =>
          digits
            .split('')
            .map((d, i) => (i < digits.length - 1 ? d + (seps[i] ?? '') : d))
            .join(''),
        ),
    )
    .filter((s) => s.length <= 64);
  fc.assert(
    fc.property(luhnNumber, (value) => {
      expect(errorOf(factDrafts({}, value, 0))).toEqual({ code: 'E-VALIDATION', field: 'ackRef' });
    }),
    fcConfig(),
  );
  // Fixed examples: a well-known test card number written three ways (not a real card).
  for (const value of ['4111111111111111', '4111 1111 1111 1111', '4111-1111-1111-1111']) {
    expect(errorOf(factDrafts({}, value, 0))).toEqual({ code: 'E-VALIDATION', field: 'ackRef' });
  }
});

test('golden-hour-ritual R6.4: an ackRef that is empty, longer than 64, or has a line break is refused', () => {
  const bad = [
    '',
    'x'.repeat(65),
    'x'.repeat(100_000),
    'a\nb',
    'a\rb',
    'a\u2028b',
    'a\u2029b',
    'a\r\nb',
    '\n',
  ];
  for (const value of bad) {
    expect(errorOf(factDrafts({ reference: confirmed('123456789012') }, value, 0))).toEqual({
      code: 'E-VALIDATION',
      field: 'ackRef',
    });
  }
});

test('golden-hour-ritual R6.4: a refused ackRef gives no partial drafts', () => {
  const details: Details = {
    reference: confirmed('123456789012'),
    incidentTime: confirmed('2026-11-16'),
  };
  const r = factDrafts(details, '4111111111111111', 0);
  expect(r.ok).toBe(false);
  expect('value' in r).toBe(false);
});

test('golden-hour-ritual R3.4: an absent ackRef gives no ack draft', () => {
  const drafts = okDrafts(factDrafts({ reference: confirmed('123456789012') }, undefined, 0));
  expect(drafts.some((d) => d.type === 'FACT_CONFIRMED' && d.payload.key === 'ack_ref')).toBe(
    false,
  );
});
