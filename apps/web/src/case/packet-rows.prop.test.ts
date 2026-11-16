// hero-path R4.1, R4.2, R4.4 (P4, task 7.1): property tests for packetRows against an oracle written here.
// The oracle has its own table of case fields to detail keys and shares no code with the implementation.
// isSensitiveValue is the rule of record for "sensitive" (hero-path R4.4), so it is used as the judge.
// Edge values from the factory-line D105 list are mixed into every value.
import { getPack, type Pack } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { DETAIL_KEYS, type DetailKey, type Details, type MutableDetails } from '../ritual/details';
import { isSensitiveValue } from '../ritual/sensitive-value';
import { packetRows } from './packet-rows';

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const INDIA: Pack = loaded.value;

const TABLE: Readonly<Record<string, DetailKey | 'ack'>> = {
  bankOrApp: 'bankOrApp',
  transactionRef: 'reference',
  transactionTime: 'incidentTime',
  amount: 'amount',
  beneficiary: 'beneficiary',
  ackNumber: 'ack',
};

function oracle(
  pack: Pack,
  details: Details,
  ackRef: string | undefined,
): readonly (string | null)[] {
  return pack.packetFields.map((field) => {
    if (!Object.hasOwn(TABLE, field.caseField)) return null;
    const source = TABLE[field.caseField];
    let value: string | undefined;
    if (source === 'ack') {
      value = ackRef !== undefined && ackRef !== '' ? ackRef : undefined;
    } else if (source !== undefined && Object.hasOwn(details, source)) {
      const f = details[source];
      value = f !== undefined && f.status === 'confirmed' ? f.value : undefined;
    }
    if (value === undefined || isSensitiveValue(value)) return null;
    return value;
  });
}

const longText = 'x'.repeat(100_000);
const EDGE_TEXT: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '\u{1F680}\u{1F47B}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  longText,
  '4111 1111 1111 1111',
  '4111111111111111',
  '<img src=x onerror=1>',
  '   ',
];

const text = fc.oneof(fc.constantFrom(...EDGE_TEXT), fc.string({ maxLength: 40 }));
// Confirmed values are never empty in a real case (the session refuses an empty confirm), so the empty string
// is mixed in only for the other statuses and for the acknowledgement number.
const status = fc.constantFrom('proposed', 'edited', 'confirmed');

const entry = fc.tuple(fc.constantFrom(...DETAIL_KEYS), text, status);
const details: fc.Arbitrary<Details> = fc.array(entry, { maxLength: 12 }).map((list) => {
  const out: MutableDetails = {};
  for (const [key, value, st] of list) {
    if (st === 'confirmed' && value === '') continue;
    out[key] = { value, status: st };
  }
  return out;
});

const ackRef = fc.option(text, { nil: undefined });

test('hero-path R4.1 R4.2: P4 entries match the oracle, in pack order, one per packet field', () => {
  fc.assert(
    fc.property(details, ackRef, (d, ack) => {
      const rows = packetRows(INDIA, d, ack);
      expect(rows).toHaveLength(INDIA.packetFields.length);
      expect(rows.map((r) => r.caseField)).toEqual(INDIA.packetFields.map((f) => f.caseField));
      expect(rows.map((r) => r.portalField)).toEqual(INDIA.packetFields.map((f) => f.portalField));
      expect(rows.map((r) => r.value)).toEqual(oracle(INDIA, d, ack));
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R4.4: P4 no entry value is ever sensitive', () => {
  fc.assert(
    fc.property(details, ackRef, (d, ack) => {
      for (const row of packetRows(INDIA, d, ack)) {
        if (row.value !== null) expect(isSensitiveValue(row.value)).toBe(false);
      }
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R4.1: P4 no value in the packet is a text that was not confirmed or saved', () => {
  fc.assert(
    fc.property(details, ackRef, (d, ack) => {
      const allowed = new Set<string>();
      for (const key of DETAIL_KEYS) {
        const f = Object.hasOwn(d, key) ? d[key] : undefined;
        if (f !== undefined && f.status === 'confirmed') allowed.add(f.value);
      }
      if (ack !== undefined && ack !== '') allowed.add(ack);
      for (const row of packetRows(INDIA, d, ack)) {
        if (row.value !== null) expect(allowed.has(row.value)).toBe(true);
      }
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R4.2: entries whose case field is an object-key name stay to fill', () => {
  const keyNames = fc.constantFrom('__proto__', 'constructor', 'toString', 'hasOwnProperty', '');
  fc.assert(
    fc.property(
      fc.array(keyNames, { minLength: 1, maxLength: 6 }),
      details,
      ackRef,
      (names, d, ack) => {
        const pack: Pack = {
          ...INDIA,
          packetFields: names.map((caseField, i) => ({ portalField: `F${String(i)}`, caseField })),
        };
        const rows = packetRows(pack, d, ack);
        expect(rows).toHaveLength(names.length);
        for (const row of rows) expect(row.value).toBeNull();
      },
    ),
    fcConfig(),
  );
});

test('hero-path R4.1: inputs are not changed and the same inputs give the same rows', () => {
  fc.assert(
    fc.property(details, ackRef, (d, ack) => {
      const before = structuredClone({ d, ack });
      const first = packetRows(INDIA, d, ack);
      expect({ d, ack }).toEqual(before);
      expect(packetRows(INDIA, d, ack)).toEqual(first);
    }),
    fcConfig(),
  );
}, 60_000);

// Fixed examples: a past counterexample cannot silently return (D105). No seed is hard-coded.
test.each([
  [
    'card-like beneficiary',
    { beneficiary: { value: '4111 1111 1111 1111', status: 'confirmed' } },
    undefined,
  ],
  ['emoji bank', { bankOrApp: { value: '\u{1F680}\u{1F47B}', status: 'confirmed' } }, 'ACK-1'],
  ['long amount', { amount: { value: longText, status: 'confirmed' } }, longText],
  ['proto-named ack', {}, '__proto__'],
  ['empty ack', {}, ''],
] as const)(
  'hero-path R4.1: fixed example %s',
  (_name, d, ack) => {
    const details = d as unknown as Details;
    expect(packetRows(INDIA, details, ack).map((r) => r.value)).toEqual(
      oracle(INDIA, details, ack),
    );
  },
  60_000,
);
