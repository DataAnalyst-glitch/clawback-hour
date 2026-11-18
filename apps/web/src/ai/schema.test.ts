// evidence-extractor R6.2, R7.4 (example tests): the allowed keys, the response schema and the key map.
import { expect, test } from 'vitest';
import { DETAIL_KEYS } from '../ritual/details';
import { ALLOWED_KEYS, KEY_TO_DETAIL, RESPONSE_SCHEMA } from './schema';

test('evidence-extractor R6.2: the allowed keys are the six keys in the agreed order', () => {
  expect([...ALLOWED_KEYS]).toEqual([
    'amount',
    'currency',
    'reference',
    'incidentTime',
    'bankOrApp',
    'beneficiary',
  ]);
});

test('evidence-extractor R6.2: paymentMode and scamType stay manual (not allowed keys)', () => {
  const keys: readonly string[] = ALLOWED_KEYS;
  expect(keys.includes('paymentMode')).toBe(false);
  expect(keys.includes('scamType')).toBe(false);
});

test('evidence-extractor R6.1: the response schema is a closed object of six string properties', () => {
  expect(RESPONSE_SCHEMA).toEqual({
    type: 'object',
    properties: {
      amount: { type: 'string' },
      currency: { type: 'string' },
      reference: { type: 'string' },
      incidentTime: { type: 'string' },
      bankOrApp: { type: 'string' },
      beneficiary: { type: 'string' },
    },
    additionalProperties: false,
  });
});

test('evidence-extractor R6.1: the response schema is plain data that survives structuredClone', () => {
  expect(structuredClone(RESPONSE_SCHEMA)).toEqual(RESPONSE_SCHEMA);
  expect(Object.keys(RESPONSE_SCHEMA.properties).sort()).toEqual([...ALLOWED_KEYS].sort());
});

test('evidence-extractor R7.4: five keys map to the detail key of the same name', () => {
  for (const key of ALLOWED_KEYS) {
    if (key === 'currency') continue;
    expect([key, Object.hasOwn(KEY_TO_DETAIL, key)]).toEqual([key, true]);
    expect([key, KEY_TO_DETAIL[key]]).toEqual([key, key]);
  }
});

test('evidence-extractor R7.4: currency has no own entry in the key map', () => {
  expect(Object.hasOwn(KEY_TO_DETAIL, 'currency')).toBe(false);
  expect(KEY_TO_DETAIL.currency).toBeUndefined();
});

test('evidence-extractor R7.4: every mapped value is a ritual detail key', () => {
  const details: readonly string[] = DETAIL_KEYS;
  for (const value of Object.values(KEY_TO_DETAIL)) {
    expect(details.includes(value)).toBe(true);
  }
});

test('evidence-extractor R8.2: __proto__ and constructor are not own keys of the key map', () => {
  expect(Object.hasOwn(KEY_TO_DETAIL, '__proto__')).toBe(false);
  expect(Object.hasOwn(KEY_TO_DETAIL, 'constructor')).toBe(false);
  expect(Object.hasOwn(KEY_TO_DETAIL, 'toString')).toBe(false);
  expect(Object.keys(KEY_TO_DETAIL).sort()).toEqual(
    ['amount', 'bankOrApp', 'beneficiary', 'incidentTime', 'reference'].sort(),
  );
});
