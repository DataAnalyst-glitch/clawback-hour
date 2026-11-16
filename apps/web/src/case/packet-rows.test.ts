// hero-path R4.1, R4.2, R4.4 (task 7.1): packetRows as examples, with the bundled India pack.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   packetRows(pack: Pack, details: Details, ackRef: string | undefined): readonly PacketEntry[]
//   PacketEntry { portalField: string; caseField: string; value: string | null }   (null = "To fill")
import { getPack, type Pack } from '@clawback/packs';
import { expect, test } from 'vitest';
import type { Details } from '../ritual/details';
import { packetRows } from './packet-rows';

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const INDIA: Pack = loaded.value;

const CONFIRMED: Details = {
  bankOrApp: { value: 'Example Bank', status: 'confirmed' },
  reference: { value: '123456789012', status: 'confirmed' },
  incidentTime: { value: '2026-11-06', status: 'confirmed' },
  amount: { value: '5,000', status: 'confirmed' },
  beneficiary: { value: 'Example Payee', status: 'confirmed' },
};

function valueOf(
  rows: ReturnType<typeof packetRows>,
  caseField: string,
): string | null | undefined {
  return rows.find((r) => r.caseField === caseField)?.value;
}

test('hero-path R4.1: there is one entry per pack packet field, in pack order', () => {
  const rows = packetRows(INDIA, CONFIRMED, 'ACK-77-AB');
  expect(rows).toHaveLength(INDIA.packetFields.length);
  expect(rows.map((r) => [r.portalField, r.caseField])).toEqual(
    INDIA.packetFields.map((f) => [f.portalField, f.caseField]),
  );
});

test('hero-path R4.1: confirmed details and the saved acknowledgement number fill their entries', () => {
  const rows = packetRows(INDIA, CONFIRMED, 'ACK-77-AB');
  expect(valueOf(rows, 'bankOrApp')).toBe('Example Bank');
  expect(valueOf(rows, 'transactionRef')).toBe('123456789012');
  expect(valueOf(rows, 'transactionTime')).toBe('2026-11-06');
  expect(valueOf(rows, 'amount')).toBe('5,000');
  expect(valueOf(rows, 'beneficiary')).toBe('Example Payee');
  expect(valueOf(rows, 'ackNumber')).toBe('ACK-77-AB');
});

test('hero-path R4.2: with nothing confirmed every entry is "to fill" (null)', () => {
  const rows = packetRows(INDIA, {}, undefined);
  expect(rows).toHaveLength(INDIA.packetFields.length);
  for (const row of rows) expect(row.value, row.caseField).toBeNull();
});

test('hero-path R4.2: a proposed or edited value is never used, only a confirmed one', () => {
  const details: Details = {
    amount: { value: '9,999', status: 'proposed' },
    reference: { value: '123456789012', status: 'edited' },
    bankOrApp: { value: 'Example Bank', status: 'confirmed' },
  };
  const rows = packetRows(INDIA, details, undefined);
  expect(valueOf(rows, 'amount')).toBeNull();
  expect(valueOf(rows, 'transactionRef')).toBeNull();
  expect(valueOf(rows, 'bankOrApp')).toBe('Example Bank');
});

test('hero-path R4.2: an empty acknowledgement number leaves that entry to fill', () => {
  expect(valueOf(packetRows(INDIA, CONFIRMED, ''), 'ackNumber')).toBeNull();
  expect(valueOf(packetRows(INDIA, CONFIRMED, undefined), 'ackNumber')).toBeNull();
});

test('hero-path R4.4: a card-like confirmed value is never shown', () => {
  const details: Details = {
    ...CONFIRMED,
    beneficiary: { value: '4111 1111 1111 1111', status: 'confirmed' },
  };
  const rows = packetRows(INDIA, details, undefined);
  expect(valueOf(rows, 'beneficiary')).toBeNull();
  expect(JSON.stringify(rows)).not.toContain('4111');
});

test('hero-path R4.4: a card-like acknowledgement number is never shown', () => {
  const rows = packetRows(INDIA, CONFIRMED, '4111111111111111');
  expect(valueOf(rows, 'ackNumber')).toBeNull();
  expect(JSON.stringify(rows)).not.toContain('4111111111111111');
});

test('hero-path R4.2: case fields named like object keys never pick up an inherited value', () => {
  const pack: Pack = {
    ...INDIA,
    packetFields: [
      { portalField: 'Proto', caseField: '__proto__' },
      { portalField: 'Ctor', caseField: 'constructor' },
      { portalField: 'Empty', caseField: '' },
      { portalField: 'ToString', caseField: 'toString' },
      { portalField: 'Amount', caseField: 'amount' },
    ],
  };
  const rows = packetRows(pack, CONFIRMED, 'ACK-77-AB');
  expect(rows.map((r) => r.value)).toEqual([null, null, null, null, '5,000']);
});

test('hero-path R4.1: a pack with no packet fields gives no entries', () => {
  expect(packetRows({ ...INDIA, packetFields: [] }, CONFIRMED, 'ACK-77-AB')).toEqual([]);
});

test('hero-path R4.1: the inputs are not changed and the result repeats', () => {
  const before = structuredClone({ pack: INDIA, details: CONFIRMED });
  const first = packetRows(INDIA, CONFIRMED, 'ACK-77-AB');
  expect(packetRows(INDIA, CONFIRMED, 'ACK-77-AB')).toEqual(first);
  expect({ pack: INDIA, details: CONFIRMED }).toEqual(before);
});
