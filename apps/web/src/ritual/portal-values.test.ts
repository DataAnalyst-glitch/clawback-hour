// golden-hour-ritual task 3.2 support (R7.2, P13): copy-ready portal values from confirmed details only.
import { getPack } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { portalFields } from './contact-action';
import { DETAIL_KEYS, type DetailField, type DetailKey, type Details } from './details';
import { portalValues } from './portal-values';

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('IN pack must load for these tests');
const FIELDS = loaded.value.packetFields;

const EDGE: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '\ud83d\ude00',
  '{x}',
  '$&',
  '5,000',
];

test('golden-hour-ritual R7.2: confirmed values and the number are copy-ready, exactly as entered', () => {
  const details: Details = {
    amount: { value: '5,000', status: 'confirmed' },
    bankOrApp: { value: 'Example Bank', status: 'confirmed' },
    reference: { value: '123456789012', status: 'confirmed' },
    incidentTime: { value: '12 Mar 2026 10:30', status: 'confirmed' },
    beneficiary: { value: 'Example Person', status: 'confirmed' },
  };
  const values = portalValues(details, 'ACK-77-AB');
  expect(values).toEqual({
    bankOrApp: 'Example Bank',
    transactionRef: '123456789012',
    transactionTime: '12 Mar 2026 10:30',
    amount: '5,000',
    beneficiary: 'Example Person',
    ackNumber: 'ACK-77-AB',
  });
  const shown = portalFields(FIELDS, values);
  expect(shown.map((f) => f.portalField)).toEqual(
    FIELDS.filter((f) => Object.hasOwn(values, f.caseField)).map((f) => f.portalField),
  );
});

test('golden-hour-ritual R7.2: proposed and edited values are never offered', () => {
  const details: Details = {
    amount: { value: '5,000', status: 'proposed' },
    bankOrApp: { value: 'Example Bank', status: 'edited' },
  };
  expect(portalValues(details, undefined)).toEqual({});
  expect(portalValues({}, '')).toEqual({});
});

test('golden-hour-ritual R7.2: any details give only confirmed values, each unchanged', () => {
  const field = fc.tuple(
    fc.oneof(fc.constantFrom(...EDGE), fc.string({ unit: 'binary', maxLength: 64 })),
    fc.constantFrom<DetailField['status']>('proposed', 'edited', 'confirmed'),
  );
  fc.assert(
    fc.property(
      fc.dictionary(fc.constantFrom(...DETAIL_KEYS), field),
      fc.option(fc.constantFrom(...EDGE), { nil: undefined }),
      (entries, ack) => {
        const details: { -readonly [K in DetailKey]?: DetailField } = {};
        for (const key of DETAIL_KEYS) {
          const row = entries[key];
          if (row !== undefined) details[key] = { value: row[0], status: row[1] };
        }
        const values = portalValues(details, ack);
        const confirmedCount = DETAIL_KEYS.filter(
          (k) => details[k]?.status === 'confirmed' && k !== 'paymentMode' && k !== 'scamType',
        ).length;
        const ackCount = ack !== undefined && ack !== '' ? 1 : 0;
        expect(Object.keys(values)).toHaveLength(confirmedCount + ackCount);
        for (const value of Object.values(values)) expect(typeof value).toBe('string');
        if (ackCount === 1) expect(values['ackNumber']).toBe(ack);
      },
    ),
    fcConfig(),
  );
});
