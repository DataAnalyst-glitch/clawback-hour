// smoke-fixes R3.2 (D144 b): property 4. For any details, the description is built only from confirmed, non-sensitive
// values. The expected text is rebuilt here from a reference list of the five fields the script says, in script order,
// not by searching the output for short strings.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import { DETAIL_KEYS, type DetailField, type DetailKey, type Details } from '../ritual/details';
import { isSensitiveValue } from '../ritual/sensitive-value';
import { incidentDescription } from './incident-description';

const STATUSES = ['proposed', 'edited', 'confirmed'] as const;

const EDGE: readonly string[] = [
  '',
  ' ',
  '0',
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '__proto__',
  'constructor',
  'toString',
  '{amount}',
  '$&',
  '4111 1111 1111 1111',
  '123456789012',
  '\ud83d\udcb8\ud83d\ude80',
  '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
  'x'.repeat(10_000),
];

const value = fc
  .oneof(fc.string({ unit: 'grapheme', maxLength: 20 }), fc.constantFrom(...EDGE))
  .filter((s) => !/[\n\r\u2028\u2029]/.test(s));

const field: fc.Arbitrary<DetailField | undefined> = fc.option(
  fc.record({ value, status: fc.constantFrom(...STATUSES) }),
  { nil: undefined },
);

const detailsArb: fc.Arbitrary<Details> = fc
  .record(
    Object.fromEntries(DETAIL_KEYS.map((key) => [key, field])) as Record<DetailKey, typeof field>,
  )
  .map((record) => {
    const out: Partial<Record<DetailKey, DetailField>> = {};
    for (const key of DETAIL_KEYS) {
      const item = record[key];
      if (item !== undefined) out[key] = item;
    }
    return out;
  });

/** What the description must hold, from the rules in the requirements, in the order the script says it. */
function expected(details: Details): string | null {
  const ok = (key: DetailKey): string | undefined => {
    const item = details[key];
    return item !== undefined && item.status === 'confirmed' && !isSensitiveValue(item.value)
      ? item.value
      : undefined;
  };
  const sentences: string[] = [];
  const amount = ok('amount');
  if (amount !== undefined) {
    const digits = amount.replaceAll(',', '').replaceAll(' ', '');
    const rupees = /^\d{1,15}(\.\d{1,2})?$/.test(digits)
      ? new Intl.NumberFormat('en-IN', {
          style: 'currency',
          currency: 'INR',
          maximumFractionDigits: 0,
        }).format(Number(digits))
      : amount;
    sentences.push(`I sent ${rupees}.`);
  }
  const when = ok('incidentTime');
  if (when !== undefined) sentences.push(`It happened on ${when}.`);
  const reference = ok('reference');
  if (reference !== undefined) sentences.push(`The payment reference is ${reference}.`);
  const methodRaw = ok('paymentMode')?.trim() ?? '';
  const method =
    methodRaw === '' ? undefined : methodRaw.toLowerCase() === 'upi' ? 'UPI' : methodRaw;
  const bank = ok('bankOrApp');
  if (method !== undefined && bank !== undefined)
    sentences.push(`I paid by ${method} from ${bank}.`);
  else if (method !== undefined) sentences.push(`I paid by ${method}.`);
  else if (bank !== undefined) sentences.push(`I paid through ${bank}.`);
  const who = ok('beneficiary');
  if (who !== undefined) sentences.push(`The money went to ${who}.`);
  return sentences.length === 0
    ? null
    : ['I was targeted by an online scam.', ...sentences].join(' ');
}

test('smoke-fixes R3.2: for any details the description equals the rebuild from confirmed, non-sensitive values only', () => {
  fc.assert(
    fc.property(detailsArb, (details) => {
      const snapshot = structuredClone(details);
      expect(incidentDescription({ catalog: CATALOGS.en, locale: 'en', details })).toBe(
        expected(details),
      );
      expect(details).toEqual(snapshot);
    }),
    fcConfig(),
  );
});

test('smoke-fixes R3.2: pinned examples: object-key values and a fully unconfirmed set', () => {
  const pinned: Details[] = [
    {},
    { amount: { value: '__proto__', status: 'confirmed' } },
    { beneficiary: { value: 'constructor', status: 'confirmed' } },
    { amount: { value: '25000', status: 'proposed' }, bankOrApp: { value: 'x', status: 'edited' } },
  ];
  for (const details of pinned) {
    expect(incidentDescription({ catalog: CATALOGS.en, locale: 'en', details })).toBe(
      expected(details),
    );
  }
});
