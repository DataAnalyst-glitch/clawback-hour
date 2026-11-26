// smoke-fixes R3.1 to R3.5 (D144 b): the packet "Incident description" comes from confirmed fields only.
// Fictional data only ("Test Bank", made-up numbers).
import { getPack } from '@clawback/packs';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import type { DetailField, DetailKey, Details } from '../ritual/details';
import { incidentDescription } from './incident-description';
import { packetRows } from './packet-rows';

const confirmed = (value: string): DetailField => ({ value, status: 'confirmed' });
const pack = getPack('IN');
if (!pack.ok) throw new Error('IN pack must load for these tests');
const INDIA = pack.value;

function detailsOf(values: Partial<Record<DetailKey, string>>): Details {
  const out: Partial<Record<DetailKey, DetailField>> = {};
  for (const [key, value] of Object.entries(values)) out[key as DetailKey] = confirmed(value);
  return out;
}

const describe = (details: Details, locale: 'en' | 'te' = 'en'): string | null =>
  incidentDescription({ catalog: CATALOGS[locale], locale, details });

test('smoke-fixes R3.1: the description is the opening sentence and the confirmed script sentences', () => {
  const text = describe(
    detailsOf({
      amount: '25000',
      incidentTime: '26 Nov 2026, 10:30',
      paymentMode: 'upi',
      bankOrApp: 'Test Bank',
      reference: '123456789012',
      beneficiary: 'Test Person',
    }),
  );
  expect(text).toBe(
    [
      'I was targeted by an online scam.',
      'I sent \u20b925,000.',
      'It happened on 26 Nov 2026, 10:30.',
      'The payment reference is 123456789012.',
      'I paid by UPI from Test Bank.',
      'The money went to Test Person.',
    ].join(' '),
  );
});

test('smoke-fixes R3.1: no greeting and no acknowledgement line', () => {
  const text = describe(detailsOf({ amount: '25000' })) ?? '';
  expect(text.includes('Hello')).toBe(false);
  expect(text.includes('acknowledgement')).toBe(false);
});

test('smoke-fixes R3.1: the Telugu description starts with the Telugu opening sentence', () => {
  const text = describe(detailsOf({ amount: '25000' }), 'te');
  expect(text?.startsWith(CATALOGS.te['packet.description.intro'] ?? '\u0000')).toBe(true);
});

test('smoke-fixes R3.3: with no confirmed field that feeds it, the description is null', () => {
  expect(describe({})).toBeNull();
  expect(describe(detailsOf({ scamType: 'fake courier' }))).toBeNull();
  const unconfirmed: Details = {
    amount: { value: '25000', status: 'proposed' },
    paymentMode: { value: 'upi', status: 'edited' },
  };
  expect(describe(unconfirmed)).toBeNull();
});

test('smoke-fixes R3.2: a proposed or edited value never appears next to confirmed ones', () => {
  const details: Details = {
    amount: { value: 'PROPOSED-AMOUNT', status: 'proposed' },
    incidentTime: { value: 'EDITED-TIME', status: 'edited' },
    beneficiary: confirmed('Test Person'),
  };
  const text = describe(details) ?? '';
  expect(text.includes('PROPOSED-AMOUNT')).toBe(false);
  expect(text.includes('EDITED-TIME')).toBe(false);
  expect(text.includes('Test Person')).toBe(true);
});

test('smoke-fixes R3.2: a card-like or masked value is left out', () => {
  const text =
    describe(
      detailsOf({
        beneficiary: '4111 1111 1111 1111',
        reference: '123456789012',
      }),
    ) ?? '';
  expect(text.includes('4111')).toBe(false);
  expect(text.includes('123456789012')).toBe(true);
  expect(describe(detailsOf({ beneficiary: '4111 1111 1111 1111' }))).toBeNull();
});

test('smoke-fixes R3.2: pasted text cannot reach the description, because only field values are read', () => {
  const pasted = 'You sent 9999 to a stranger, OTP 481516, call 9876500000';
  const details: Details = { amount: confirmed('25000') };
  // The pasted message is never part of Details: even a stray key holding it is ignored.
  const withStray = { ...details, pasted: confirmed(pasted) } as unknown as Details;
  const text = describe(withStray) ?? '';
  expect(text.includes('481516')).toBe(false);
  expect(text.includes('9876500000')).toBe(false);
  expect(text).toBe(describe(details));
});

test('smoke-fixes R3.4: the description holds only the confirmed values and the fixed sentences', () => {
  const text = describe(detailsOf({ amount: '25000', paymentMode: 'upi' })) ?? '';
  expect(text).toBe('I was targeted by an online scam. I sent \u20b925,000. I paid by UPI.');
});

test('smoke-fixes R3.1 R3.4: the packet shows the description in the Incident description entry, ready to copy', () => {
  const details = detailsOf({ amount: '25000', bankOrApp: 'Test Bank' });
  const description = describe(details);
  const rows = packetRows(INDIA, details, undefined, { description });
  const row = rows.find((entry) => entry.caseField === 'description');
  expect(row?.portalField).toBe('Incident description');
  expect(row?.value).toBe(description);
  expect(row?.value).not.toBeNull();
});

test('smoke-fixes R3.3: with nothing confirmed the Incident description entry stays to fill', () => {
  const rows = packetRows(INDIA, {}, undefined, { description: describe({}) });
  expect(rows.find((entry) => entry.caseField === 'description')?.value).toBeNull();
});

test('smoke-fixes R3.5: packetRows with three arguments gives the same entries as before (description to fill)', () => {
  const details = detailsOf({ amount: '25000' });
  const three = packetRows(INDIA, details, 'ACK-1');
  expect(three.find((entry) => entry.caseField === 'description')?.value).toBeNull();
  expect(packetRows(INDIA, details, 'ACK-1', {})).toEqual(three);
  expect(packetRows(INDIA, details, 'ACK-1', { description: null })).toEqual(three);
  expect(packetRows(INDIA, details, 'ACK-1', { description: '' })).toEqual(three);
});

test('smoke-fixes R3.1: a description that is sensitive-looking is not shown as a packet value', () => {
  const rows = packetRows(INDIA, {}, undefined, { description: '4111 1111 1111 1111' });
  expect(rows.find((entry) => entry.caseField === 'description')?.value).toBeNull();
});

test('smoke-fixes R3.1: a missing opening sentence in the catalog gives null, never a half description', () => {
  const catalog = Object.fromEntries(
    Object.entries(CATALOGS.en).filter(([key]) => key !== 'packet.description.intro'),
  );
  expect(
    incidentDescription({ catalog, locale: 'en', details: detailsOf({ amount: '25000' }) }),
  ).toBeNull();
});
