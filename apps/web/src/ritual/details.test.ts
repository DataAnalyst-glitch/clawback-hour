// golden-hour-ritual task 2.2 (P2, R2.2, R3.3): details lifecycle tests.
// API followed: proposeFields, editField, confirmedValue from './details'.
// Assumptions (design is silent):
//  - proposeFields keeps any string value, including '' and very long ones; confirmField judges them later.
//  - editField on a known key that is not present yet adds it with status 'edited'.
//  - an edited field is exactly { value, status: 'edited' }: it drops `unverified` and any earlier confirmation.
//  - the hostile keys are built with Object.fromEntries so '__proto__' is an OWN key of the input.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { confirmedValue, editField, proposeFields, type DetailKey, type Details } from './details';

const KEYS: readonly DetailKey[] = [
  'amount',
  'incidentTime',
  'paymentMode',
  'bankOrApp',
  'beneficiary',
  'scamType',
  'reference',
];
const HOSTILE_KEYS = [
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'hasOwnProperty',
  '',
  ' ',
];
const EDGE_STRINGS = [
  '',
  ' ',
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '__proto__',
  'constructor',
  'x'.repeat(10_000),
  '\ud83d\udcb8\ud83d\ude80',
  '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
  'a\nb',
];

type Raw = Parameters<typeof proposeFields>[0];
const asRaw = (entries: readonly (readonly [string, unknown])[]): Raw =>
  Object.fromEntries(entries);
const asKey = (k: string): DetailKey => k as DetailKey;

const isKnown = (k: string): boolean => (KEYS as readonly string[]).includes(k);

// Reference (oracle): known key and string value only.
// Duplicate keys: the last entry wins, as in the input object itself.
function oracleProposed(entries: readonly (readonly [string, unknown])[]): Record<string, unknown> {
  const input = Object.fromEntries(entries) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(input)) {
    const v = input[k];
    if (isKnown(k) && typeof v === 'string') out[k] = { value: v, status: 'proposed' };
  }
  return out;
}

const anyValue = fc.oneof(
  fc.string({ unit: 'binary', maxLength: 30 }),
  fc.constantFrom(...EDGE_STRINGS),
  fc.constantFrom(-0, Number.NaN, Infinity, -Infinity, 0, 7),
  fc.constantFrom(null, undefined, true, false),
  fc.constantFrom([], [[]], [[[]]], {}, { a: { b: {} } }),
);
const anyKey = fc.oneof(
  fc.constantFrom(...KEYS),
  fc.constantFrom(...HOSTILE_KEYS),
  fc.string({ maxLength: 8 }),
);
const entriesArb = fc.array(fc.tuple(anyKey, anyValue), { maxLength: 10 });

function fieldKeys(d: Details): string[] {
  return Object.keys(d).sort();
}

test('golden-hour-ritual R2.2: proposeFields marks every known string field proposed (fixed examples)', () => {
  const raw: Raw = { amount: '5,000', reference: '123456789012', scamType: '' };
  expect(proposeFields(raw)).toEqual({
    amount: { value: '5,000', status: 'proposed' },
    reference: { value: '123456789012', status: 'proposed' },
    scamType: { value: '', status: 'proposed' },
  });
  expect(proposeFields({})).toEqual({});
});

test('golden-hour-ritual R2.2: proposeFields ignores unknown keys and non-string values (fixed examples)', () => {
  const raw = asRaw([
    ['__proto__', 'x'],
    ['constructor', 'y'],
    ['toString', 'z'],
    ['', 'empty-key'],
    ['amount', 500],
    ['reference', null],
    ['bankOrApp', ['a']],
    ['beneficiary', 'ok'],
  ]);
  const before = structuredClone(raw);
  expect(proposeFields(raw)).toEqual({ beneficiary: { value: 'ok', status: 'proposed' } });
  expect(raw).toEqual(before);
});

test('golden-hour-ritual R2.2: proposeFields equals the oracle for any keys and values', () => {
  fc.assert(
    fc.property(entriesArb, (entries) => {
      const raw = asRaw(entries);
      const snapshot = structuredClone(raw);
      const result = proposeFields(raw);
      expect(result).toEqual(oracleProposed(entries));
      expect(fieldKeys(result)).toEqual(Object.keys(oracleProposed(entries)).sort());
      expect(raw).toEqual(snapshot);
      expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R2.2: every field from proposeFields has status proposed, never confirmed', () => {
  fc.assert(
    fc.property(entriesArb, (entries) => {
      const result = proposeFields(asRaw(entries));
      for (const key of Object.keys(result)) {
        const field = result[asKey(key)];
        expect(field?.status).toBe('proposed');
        expect(confirmedValue(result, asKey(key))).toBeUndefined();
      }
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R2.2: editField sets status edited and leaves other fields alone', () => {
  const start = proposeFields({ amount: '5000', reference: '123456789012' });
  const snapshot = structuredClone(start);
  const next = editField(start, 'amount', '6000');
  expect(next).toEqual({
    amount: { value: '6000', status: 'edited' },
    reference: { value: '123456789012', status: 'proposed' },
  });
  expect(start).toEqual(snapshot);
});

test('golden-hour-ritual R2.2: editField on a missing known key adds an edited field', () => {
  expect(editField({}, 'bankOrApp', 'Example Bank')).toEqual({
    bankOrApp: { value: 'Example Bank', status: 'edited' },
  });
});

test('golden-hour-ritual R3.3: editField on a confirmed field makes it edited, so it is no longer confirmed', () => {
  const confirmed: Details = {
    reference: { value: '123456789012', status: 'confirmed', unverified: true },
  };
  const next = editField(confirmed, 'reference', '999999999999');
  expect(next).toEqual({ reference: { value: '999999999999', status: 'edited' } });
  expect(confirmedValue(next, 'reference')).toBeUndefined();
});

test('golden-hour-ritual R2.2: editField with an unknown key returns the details unchanged', () => {
  const start = proposeFields({ amount: '5000' });
  const snapshot = structuredClone(start);
  for (const key of HOSTILE_KEYS) {
    const next = editField(start, asKey(key), 'v');
    expect(next).toEqual(snapshot);
    expect(start).toEqual(snapshot);
  }
  expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
});

test('golden-hour-ritual R2.2: editField for any key and value never mutates its input and matches the oracle', () => {
  fc.assert(
    fc.property(
      entriesArb,
      anyKey,
      fc.oneof(fc.string({ unit: 'binary', maxLength: 30 }), fc.constantFrom(...EDGE_STRINGS)),
      (entries, key, value) => {
        const start = proposeFields(asRaw(entries));
        const snapshot = structuredClone(start);
        const next = editField(start, asKey(key), value);
        expect(start).toEqual(snapshot);
        const expected = structuredClone(snapshot) as Record<string, unknown>;
        if (isKnown(key)) expected[key] = { value, status: 'edited' };
        expect(next).toEqual(expected);
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R3.3: confirmedValue gives the value only for a confirmed field', () => {
  const details: Details = {
    amount: { value: '5000', status: 'proposed' },
    bankOrApp: { value: 'Example Bank', status: 'edited' },
    reference: { value: '123456789012', status: 'confirmed' },
    scamType: { value: '', status: 'confirmed' },
  };
  const snapshot = structuredClone(details);
  expect(confirmedValue(details, 'reference')).toBe('123456789012');
  expect(confirmedValue(details, 'scamType')).toBe('');
  expect(confirmedValue(details, 'amount')).toBeUndefined();
  expect(confirmedValue(details, 'bankOrApp')).toBeUndefined();
  expect(confirmedValue(details, 'beneficiary')).toBeUndefined();
  expect(details).toEqual(snapshot);
});

test('golden-hour-ritual R3.3: confirmedValue never reads the prototype for hostile keys', () => {
  for (const key of HOSTILE_KEYS) {
    expect(confirmedValue({}, asKey(key))).toBeUndefined();
    expect(confirmedValue(proposeFields({ amount: '1' }), asKey(key))).toBeUndefined();
  }
});

test('golden-hour-ritual R3.3: confirmedValue equals the reference rule for any details', () => {
  const statusArb = fc.constantFrom<'proposed' | 'edited' | 'confirmed'>(
    'proposed',
    'edited',
    'confirmed',
  );
  const fieldArb = fc.record({
    value: fc.oneof(fc.string({ unit: 'binary', maxLength: 20 }), fc.constantFrom(...EDGE_STRINGS)),
    status: statusArb,
  });
  fc.assert(
    fc.property(
      fc.array(fc.tuple(fc.constantFrom(...KEYS), fieldArb), { maxLength: 7 }),
      fc.oneof(fc.constantFrom(...KEYS), fc.constantFrom(...HOSTILE_KEYS)),
      (entries, key) => {
        const details = Object.fromEntries(entries) as Details;
        const snapshot = structuredClone(details);
        const found = entries.filter(([k]) => k === key).at(-1);
        const expected =
          found !== undefined && found[1].status === 'confirmed' ? found[1].value : undefined;
        expect(confirmedValue(details, asKey(key))).toBe(expected);
        expect(details).toEqual(snapshot);
      },
    ),
    fcConfig(),
  );
});
