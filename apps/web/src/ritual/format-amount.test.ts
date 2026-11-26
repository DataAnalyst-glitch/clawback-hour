// smoke-fixes R2.1, R2.2 (D144 b): the rupee text for a typed amount.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { formatRupees } from './format-amount';

test('smoke-fixes R2.1: a plain number is said with the rupee sign and Indian grouping', () => {
  expect(formatRupees('25000', 'en')).toBe('\u20b925,000');
  expect(formatRupees('25,000', 'en')).toBe('\u20b925,000');
  expect(formatRupees('25 000', 'en')).toBe('\u20b925,000');
  expect(formatRupees('250000', 'en')).toBe('\u20b92,50,000');
  expect(formatRupees('4500.50', 'en')).toBe(formatRupees('4500.5', 'en'));
});

test('smoke-fixes R2.1: keeps paise', () => {
  expect(formatRupees('25000.50', 'en')).toBe('\u20b925,000.50');
  expect(formatRupees('25000', 'en')).toBe('\u20b925,000');
});

test('smoke-fixes R2.1: the Telugu locale gives the same text as the formatter it names', () => {
  const reference = new Intl.NumberFormat('te-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(25000);
  expect(formatRupees('25000', 'te')).toBe(reference);
});

test('smoke-fixes R2.2: text that is not a plain number gives null', () => {
  const notNumbers = [
    '',
    ' ',
    'abc',
    'Rs 25000',
    '\u20b925,000',
    '-1',
    '1e5',
    'NaN',
    'Infinity',
    '-Infinity',
    '-0',
    '1.234',
    '__proto__',
    'constructor',
    '\ud83d\udcb8',
    '9'.repeat(16),
    '1'.repeat(10_000),
  ];
  for (const text of notNumbers) expect(formatRupees(text, 'en'), text).toBeNull();
  expect(formatRupees(undefined, 'en')).toBeNull();
});

test('smoke-fixes R2.1: any plain digits (1 to 15) give text that holds the rupee sign, and the same digits with commas give the same text', () => {
  fc.assert(
    fc.property(fc.stringMatching(/^[1-9][0-9]{0,14}$/), (digits) => {
      const text = formatRupees(digits, 'en');
      expect(text).not.toBeNull();
      expect(text?.startsWith('\u20b9')).toBe(true);
      const expected = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(Number(digits));
      expect(text).toBe(expected);
      const withCommas = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      expect(formatRupees(withCommas, 'en')).toBe(text);
    }),
    fcConfig(),
  );
});
