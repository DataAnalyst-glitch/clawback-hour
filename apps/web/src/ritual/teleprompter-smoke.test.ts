// smoke-fixes R2.1 to R2.6 (D144 b): the call script says the amount in rupees and says how the person paid.
// The real en and te catalogs are used. Fictional data only ("Test Bank", never a real bank name).
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import type { DetailField, DetailKey, Details } from './details';
import { buildTeleprompter, methodText, plainTeleprompterLines } from './teleprompter';

const confirmed = (value: string): DetailField => ({ value, status: 'confirmed' });

function detailsOf(values: Partial<Record<DetailKey, string>>): Details {
  const out: Partial<Record<DetailKey, DetailField>> = {};
  for (const [key, value] of Object.entries(values)) out[key as DetailKey] = confirmed(value);
  return out;
}

function textOf(
  values: Partial<Record<DetailKey, string>>,
  id: string,
  locale: 'en' | 'te' = 'en',
): string | undefined {
  const built = buildTeleprompter({
    catalog: CATALOGS[locale],
    details: detailsOf(values),
    locale,
  });
  if (!built.ok) throw new Error(`expected ok, got ${built.error.code}`);
  return built.value.find((line) => line.id === id)?.text;
}

test('smoke-fixes R2.1: "25000" is said as "I sent ₹25,000."', () => {
  expect(textOf({ amount: '25000' }, 'amount')).toBe('I sent \u20b925,000.');
  expect(textOf({ amount: '25,000' }, 'amount')).toBe('I sent \u20b925,000.');
});

test('smoke-fixes R2.1: the Telugu script uses the same rupee text as the formatter for te-IN', () => {
  const rupees = new Intl.NumberFormat('te-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(25000);
  const line = textOf({ amount: '25000' }, 'amount', 'te');
  expect(line).toBeDefined();
  expect(line?.includes(rupees)).toBe(true);
});

test('smoke-fixes R2.2: an amount that is not a plain number is said exactly as entered', () => {
  for (const raw of [
    'about 25000',
    'Rs 25000',
    '\u20b925,000',
    '__proto__',
    '\ud83d\udcb8',
    '-0',
  ]) {
    expect(textOf({ amount: raw }, 'amount'), raw).toBe(`I sent ${raw}.`);
  }
});

test('smoke-fixes R2.3: method and bank give one line "I paid by UPI from <bank>."', () => {
  expect(textOf({ paymentMode: 'upi', bankOrApp: 'Test Bank' }, 'bank')).toBe(
    'I paid by UPI from Test Bank.',
  );
  expect(textOf({ paymentMode: 'UPI', bankOrApp: 'Test Bank' }, 'bank')).toBe(
    'I paid by UPI from Test Bank.',
  );
  expect(textOf({ paymentMode: ' Upi ', bankOrApp: 'Test Bank' }, 'bank')).toBe(
    'I paid by UPI from Test Bank.',
  );
  expect(textOf({ paymentMode: 'net banking', bankOrApp: 'Test Bank' }, 'bank')).toBe(
    'I paid by net banking from Test Bank.',
  );
});

test('smoke-fixes R2.3: only "upi" in any case becomes "UPI"; other text is kept as entered', () => {
  expect(methodText('upi')).toBe('UPI');
  expect(methodText('uPi')).toBe('UPI');
  expect(methodText('  Card  ')).toBe('Card');
  expect(methodText('upi app')).toBe('upi app');
  expect(methodText('')).toBeUndefined();
  expect(methodText('   ')).toBeUndefined();
  expect(methodText(undefined)).toBeUndefined();
});

test('smoke-fixes R2.4: with one of the two the line holds just that value, and with neither there is no line', () => {
  expect(textOf({ paymentMode: 'upi' }, 'bank')).toBe('I paid by UPI.');
  expect(textOf({ bankOrApp: 'Test Bank' }, 'bank')).toBe('I paid through Test Bank.');
  expect(textOf({}, 'bank')).toBeUndefined();
  expect(textOf({ paymentMode: '   ' }, 'bank')).toBeUndefined();
});

test('smoke-fixes R2.5: proposed and edited payment values are never said', () => {
  const details: Details = {
    paymentMode: { value: 'upi', status: 'proposed' },
    bankOrApp: { value: 'Test Bank', status: 'edited' },
  };
  const built = buildTeleprompter({ catalog: CATALOGS.en, details, locale: 'en' });
  if (!built.ok) throw new Error('expected ok');
  expect(built.value.map((line) => line.id)).toEqual(['intro']);
});

test('smoke-fixes R2.5: line ids and order are unchanged, and the plain fallback still gives the raw bank', () => {
  const values = {
    amount: '25000',
    incidentTime: 'today',
    reference: '123456789012',
    paymentMode: 'upi',
    bankOrApp: 'Test Bank',
    beneficiary: 'Test Person',
  };
  const built = buildTeleprompter({
    catalog: CATALOGS.en,
    details: detailsOf(values),
    ackRef: 'ACK-1',
    locale: 'en',
  });
  if (!built.ok) throw new Error('expected ok');
  expect(built.value.map((line) => line.id)).toEqual([
    'intro',
    'amount',
    'when',
    'reference',
    'bank',
    'beneficiary',
    'ack',
  ]);
  const plain = plainTeleprompterLines({ details: detailsOf(values), ackRef: 'ACK-1' });
  expect(plain.find((line) => line.id === 'bank')?.text).toBe('Test Bank');
  expect(plain.find((line) => line.id === 'amount')?.text).toBe('25000');
});

test('smoke-fixes R2.6: the new keys exist in en and te, with the method and bank as placeholders', () => {
  for (const locale of ['en', 'te'] as const) {
    const method = CATALOGS[locale]['ritual.teleprompter.method'];
    const methodBank = CATALOGS[locale]['ritual.teleprompter.methodBank'];
    expect(method, locale).toBeDefined();
    expect(methodBank, locale).toBeDefined();
    expect(method).toContain('{method}');
    expect(methodBank).toContain('{method}');
    expect(methodBank).toContain('{bank}');
  }
  expect(CATALOGS.te['ritual.teleprompter.methodBank']).not.toBe(
    CATALOGS.en['ritual.teleprompter.methodBank'],
  );
});

test('smoke-fixes R2.6: a method or bank that looks like a placeholder is said as text, in both locales', () => {
  for (const locale of ['en', 'te'] as const) {
    const line = textOf({ paymentMode: '{bank}', bankOrApp: '{method}' }, 'bank', locale);
    expect(line?.includes('{bank}')).toBe(true);
    expect(line?.includes('{method}')).toBe(true);
  }
});
