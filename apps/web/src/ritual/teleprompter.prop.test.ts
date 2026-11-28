// smoke-fixes R2.1, R2.2, R2.3 (D144 b): properties of the call script with the real English catalog.
// Property 3: for any confirmed amount the amount line says the rupee text when the text is a plain number and the
// text as entered otherwise. The payment line follows the same rule for any method and bank. The expected text is
// built here from the rules, not copied from the code.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import type { DetailField, DetailKey, Details } from './details';
import { buildTeleprompter } from './teleprompter';

const confirmed = (value: string): DetailField => ({ value, status: 'confirmed' });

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
  '{amount}',
  '{method}',
  '$&',
  '\ud83d\udcb8\ud83d\ude80',
  '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
  'x'.repeat(10_000),
  '1'.repeat(15),
  '1'.repeat(16),
  '25,000',
  'upi',
  'UPI',
  ' uPi ',
];

const text = fc
  .oneof(fc.string({ unit: 'grapheme', maxLength: 20 }), fc.constantFrom(...EDGE))
  .filter((s) => !/[\n\r\u2028\u2029]/.test(s));

function detailsOf(values: Partial<Record<DetailKey, string>>): Details {
  const out: Partial<Record<DetailKey, DetailField>> = {};
  for (const [key, value] of Object.entries(values)) out[key as DetailKey] = confirmed(value);
  return out;
}

function lineOf(values: Partial<Record<DetailKey, string>>, id: string): string | undefined {
  const built = buildTeleprompter({
    catalog: CATALOGS.en,
    details: detailsOf(values),
    locale: 'en',
  });
  if (!built.ok) throw new Error(`expected ok, got ${built.error.code}`);
  return built.value.find((line) => line.id === id)?.text;
}

function rupees(value: string): string | null {
  const digits = value.replaceAll(',', '').replaceAll(' ', '');
  if (!/^\d{1,15}(\.\d{1,2})?$/.test(digits)) return null;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(digits));
}

test('smoke-fixes R2.1 R2.2: the amount line is the rupee text for a plain number and the text as entered otherwise', () => {
  fc.assert(
    fc.property(text, (amount) => {
      expect(lineOf({ amount }, 'amount')).toBe(`I sent ${rupees(amount) ?? amount}.`);
    }),
    fcConfig(),
  );
});

test('smoke-fixes R2.3 R2.4: the payment line follows the method and bank rules for any values', () => {
  fc.assert(
    fc.property(
      fc.option(text, { nil: undefined }),
      fc.option(text, { nil: undefined }),
      (method, bank) => {
        const values: Partial<Record<DetailKey, string>> = {};
        if (method !== undefined) values.paymentMode = method;
        if (bank !== undefined) values.bankOrApp = bank;
        const shown =
          method === undefined || method.trim() === ''
            ? undefined
            : method.trim().toLowerCase() === 'upi'
              ? 'UPI'
              : method.trim();
        const expected =
          shown !== undefined && bank !== undefined
            ? `I paid by ${shown} from ${bank}.`
            : shown !== undefined
              ? `I paid by ${shown}.`
              : bank !== undefined
                ? `I paid through ${bank}.`
                : undefined;
        expect(lineOf(values, 'bank')).toBe(expected);
      },
    ),
    fcConfig(),
  );
});

test('smoke-fixes R2.1: pinned examples keep their text', () => {
  expect(lineOf({ amount: '25000' }, 'amount')).toBe('I sent \u20b925,000.');
  expect(lineOf({ amount: '__proto__' }, 'amount')).toBe('I sent __proto__.');
  expect(lineOf({ amount: '1'.repeat(16) }, 'amount')).toBe(`I sent ${'1'.repeat(16)}.`);
  expect(lineOf({ paymentMode: 'upi', bankOrApp: 'Test Bank' }, 'bank')).toBe(
    'I paid by UPI from Test Bank.',
  );
});
