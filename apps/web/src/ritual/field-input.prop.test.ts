// ui-calm-polish task 1.6 (R6.1, R6.3, R6.4, R8.2): referenceHint and inputModeOf (design.md Components 6 and 8).
// Contract followed: apps/web/src/ritual/field-input.ts exports
//   referenceHint(mode, value, formats): { kind: 'none' } | { kind: 'format'; digits: number }
//   inputModeOf(key, paymentMode, formats): 'numeric' | 'text'
// Expected RED until task 3.x: field-input.ts does not exist yet.
// The oracle below is written from the rule in the design (a fixed-length, digits-only pack format), not copied
// from the code. Formats come from the real IN pack, plus a synthetic non-digit format and a variable-length one.
import { validateRef, type RefFormat } from '@clawback/core';
import { getPack, toMachineConfig } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { DETAIL_KEYS, type DetailKey } from './details';
import { inputModeOf, referenceHint } from './field-input';
import { startSession, step, type Session, type SessionInit } from './session';

const pack = getPack('IN');
if (!pack.ok) throw new Error('IN pack must load for these tests');
const machine = toMachineConfig(pack.value);
if (!machine.ok) throw new Error('IN machine config must build for these tests');

const SYNTHETIC: RefFormat = { mode: 'synth', pattern: '^[A-Z0-9]{8}$', minLen: 8, maxLen: 8 };
const RANGE: RefFormat = { mode: 'range', pattern: '^[0-9]{10,12}$', minLen: 10, maxLen: 12 };
const ALL_FORMATS: readonly RefFormat[] = [...pack.value.refFormats, SYNTHETIC, RANGE];

/** Oracle: the digits expected for this mode, or null when it has no fixed-length digits-only format. */
function expectedDigits(mode: string, formats: readonly RefFormat[]): number | null {
  const format = formats.find((f) => f.mode === mode);
  if (format === undefined) return null;
  if (!/^\^\[0-9\]\{\d{1,4}\}\$$/.test(format.pattern)) return null;
  return format.minLen === format.maxLen ? format.maxLen : null;
}

const EDGE_STRINGS = [
  '',
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '__proto__',
  'constructor',
  '1'.repeat(5000),
  '\u{1F600}',
  '\u0c30\u0c35\u0c3f',
  '123456789012',
  '12345678901',
  '1234567890123',
  '12345678901a',
  '1234 5678 9012',
  '\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669\u0661\u0662\u0663',
  'AB12CD34',
  'ab12cd34',
];

const valueArb = fc.oneof(
  fc.constantFrom(...EDGE_STRINGS),
  fc.string({ maxLength: 20 }),
  fc.stringMatching(/^[0-9]{0,16}$/),
  fc.stringMatching(/^[A-Z0-9]{0,10}$/),
);
const modeArb = fc.constantFrom(
  'upi',
  'imps',
  'synth',
  'range',
  'cash',
  '',
  '__proto__',
  'constructor',
);
const formatsArb = fc.oneof(
  fc.constant(ALL_FORMATS),
  fc.constant(pack.value.refFormats),
  fc.constant([] as readonly RefFormat[]),
  fc.subarray([...ALL_FORMATS]),
);

test('ui-calm-polish R6.1 R6.4: Feature: ui-calm-polish, Property 7: the format message appears exactly for a wrong fixed-length digit reference', () => {
  fc.assert(
    fc.property(modeArb, valueArb, formatsArb, (mode, value, formats) => {
      const digits = expectedDigits(mode, formats);
      const check = validateRef(mode, value, formats);
      const failsFormat =
        check.status === 'invalid' && (check.reason === 'length' || check.reason === 'characters');
      const hint = referenceHint(mode, value, formats);
      if (value !== '' && digits !== null && failsFormat) {
        expect(hint).toEqual({ kind: 'format', digits });
      } else {
        expect(hint).toEqual({ kind: 'none' });
      }
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R6.1 R6.4: fixed examples for the format message', () => {
  const f = ALL_FORMATS;
  expect(referenceHint('upi', '', f)).toEqual({ kind: 'none' });
  expect(referenceHint('upi', '123456789012', f)).toEqual({ kind: 'none' });
  expect(referenceHint('upi', '12345', f)).toEqual({ kind: 'format', digits: 12 });
  expect(referenceHint('upi', '12345678901a', f)).toEqual({ kind: 'format', digits: 12 });
  expect(referenceHint('imps', '1'.repeat(13), f)).toEqual({ kind: 'format', digits: 12 });
  expect(referenceHint('synth', 'abc', f)).toEqual({ kind: 'none' });
  expect(referenceHint('range', '123', f)).toEqual({ kind: 'none' });
  expect(referenceHint('cash', '123', f)).toEqual({ kind: 'none' });
  expect(referenceHint('upi', '1'.repeat(5000), f)).toEqual({ kind: 'none' });
});

// ---- Property 8 ----
const INIT: SessionInit = {
  config: machine.value,
  formats: pack.value.refFormats,
  country: 'IN',
  packVersion: pack.value.meta.version,
};
const T0 = 1_700_000_000_000;

function readyUpiSession(): Session {
  let s = step(startSession(INIT), { type: 'open' }, T0);
  s = step(s, { type: 'enterField', key: 'paymentMode', value: 'upi' }, T0 + 10);
  s = step(s, { type: 'enterField', key: 'bankOrApp', value: 'Sample Bank' }, T0 + 20);
  s = step(s, { type: 'enterField', key: 'beneficiary', value: 'Sample Name' }, T0 + 30);
  return s;
}

function snapshotWithout(session: Session, skip: DetailKey): unknown {
  return DETAIL_KEYS.filter((k) => k !== skip).map((k) => structuredClone(session.details[k]));
}

test('ui-calm-polish R6.3: Feature: ui-calm-polish, Property 8: a reference that fails its check is kept as typed', () => {
  const base = readyUpiSession();
  fc.assert(
    fc.property(valueArb, (value) => {
      // What the session keeps for an edit (cut and masked as editField defines).
      const edited = step(base, { type: 'editField', key: 'reference', value }, T0 + 40);
      const kept = edited.details.reference?.value ?? '';
      const check = validateRef('upi', kept, INIT.formats);
      fc.pre(
        check.status === 'invalid' && (check.reason === 'length' || check.reason === 'characters'),
      );

      const entered = step(base, { type: 'enterField', key: 'reference', value }, T0 + 40);
      expect(entered.details.reference?.value).toBe(kept);
      expect(entered.details.reference?.status).not.toBe('confirmed');
      expect(snapshotWithout(entered, 'reference')).toEqual(snapshotWithout(base, 'reference'));
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R6.3: fixed example: a short reference is kept and not confirmed', () => {
  const base = readyUpiSession();
  const entered = step(base, { type: 'enterField', key: 'reference', value: '12345' }, T0 + 40);
  expect(entered.details.reference).toEqual({ value: '12345', status: 'edited' });
  expect(entered.details.bankOrApp?.value).toBe('Sample Bank');
});

// ---- Property 9 ----
test('ui-calm-polish R8.2: Feature: ui-calm-polish, Property 9: every field has exactly one allowed input mode', () => {
  const keyArb = fc.constantFrom<DetailKey>(...DETAIL_KEYS);
  fc.assert(
    fc.property(keyArb, modeArb, formatsArb, (key, mode, formats) => {
      const result = inputModeOf(key, mode, formats);
      expect(['numeric', 'text']).toContain(result);
      if (key === 'amount') expect(result).toBe('numeric');
      else if (key === 'reference') {
        expect(result).toBe(expectedDigits(mode, formats) !== null ? 'numeric' : 'text');
      } else expect(result).toBe('text');
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R8.2: fixed examples for the input mode', () => {
  expect(inputModeOf('amount', '', [])).toBe('numeric');
  expect(inputModeOf('reference', 'upi', ALL_FORMATS)).toBe('numeric');
  expect(inputModeOf('reference', 'synth', ALL_FORMATS)).toBe('text');
  expect(inputModeOf('reference', 'range', ALL_FORMATS)).toBe('text');
  expect(inputModeOf('reference', 'cash', ALL_FORMATS)).toBe('text');
  expect(inputModeOf('incidentTime', 'upi', ALL_FORMATS)).toBe('text');
  expect(inputModeOf('paymentMode', 'upi', ALL_FORMATS)).toBe('text');
});
