// Properties of deadline rule validation (country-packs R4.4, R9.2).
// The accept/reject oracle below is written in this file, not taken from the code under test.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { validateDeadlineRule } from './deadline-rule';

function intInRange(n: unknown): boolean {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 60;
}

/** Independent statement of the rule shape from the design. */
function oracleAccepts(x: unknown): boolean {
  if (x === 'asap') return true;
  if (typeof x !== 'object' || x === null || Array.isArray(x)) return false;
  const keys = Object.keys(x);
  if (keys.length !== 1) return false;
  const k = keys[0];
  const v = (x as Record<string, unknown>)[k as string];
  return (k === 'workingDays' || k === 'months') && intInRange(v);
}

function expectInvalid(input: unknown, label: string): void {
  const r = validateDeadlineRule(input);
  expect(r.ok, label).toBe(false);
  if (!r.ok) expect(r.error.code, label).toBe('E-CONFIG-INVALID');
}

describe('deadline-rule: validateDeadlineRule (R4.4, R9.2)', () => {
  test('country-packs R9.2: workingDays with an integer from 1 to 60 is accepted unchanged', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 60 }), (n) => {
        const r = validateDeadlineRule({ workingDays: n });
        expect(r.ok).toBe(true);
        if (r.ok) expect(r.value).toEqual({ workingDays: n });
      }),
      fcConfig(),
    );
  });

  test('country-packs R9.2: months with an integer from 1 to 60 is accepted unchanged', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 60 }), (n) => {
        const r = validateDeadlineRule({ months: n });
        expect(r.ok).toBe(true);
        if (r.ok) expect(r.value).toEqual({ months: n });
      }),
      fcConfig(),
    );
  });

  test('country-packs R9.2: the exact string asap is accepted', () => {
    const r = validateDeadlineRule('asap');
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value).toBe('asap');
  });

  test('country-packs R9.2: integers outside 1 to 60 are rejected for both keys', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.integer({ min: -1000, max: 0 }), fc.integer({ min: 61, max: 100000 })),
        (n) => {
          expectInvalid({ workingDays: n }, `workingDays ${String(n)}`);
          expectInvalid({ months: n }, `months ${String(n)}`);
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R9.2: invalid input table gives E-CONFIG-INVALID', () => {
    const table: [string, unknown][] = [
      ['workingDays 0', { workingDays: 0 }],
      ['workingDays 61', { workingDays: 61 }],
      ['workingDays 1.5', { workingDays: 1.5 }],
      ['workingDays -1', { workingDays: -1 }],
      ['workingDays "3"', { workingDays: '3' }],
      ['workingDays NaN', { workingDays: Number.NaN }],
      ['workingDays Infinity', { workingDays: Number.POSITIVE_INFINITY }],
      ['workingDays null', { workingDays: null }],
      ['workingDays undefined', { workingDays: undefined }],
      ['months 0', { months: 0 }],
      ['months 61', { months: 61 }],
      ['months 1.5', { months: 1.5 }],
      ['months -1', { months: -1 }],
      ['months "3"', { months: '3' }],
      ['months NaN', { months: Number.NaN }],
      ['extra key', { workingDays: 3, extra: 1 }],
      ['extra key with months', { months: 3, note: 'x' }],
      ['both keys', { workingDays: 3, months: 3 }],
      ['unknown key only', { days: 3 }],
      ['empty object', {}],
      ['string ASAP', 'ASAP'],
      ['string asap with space', 'asap '],
      ['string soon', 'soon'],
      ['empty string', ''],
      ['string number', '3'],
      ['null', null],
      ['undefined', undefined],
      ['number', 3],
      ['boolean', true],
      ['empty array', []],
      ['array of rule', [{ workingDays: 3 }]],
      ['array of number', [3]],
      ['array asap', ['asap']],
    ];
    for (const [label, input] of table) expectInvalid(input, label);
  });

  test('country-packs R9.2: for any value the result agrees with an independent rule oracle and never throws', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.anything(),
          fc.record({ workingDays: fc.anything() }),
          fc.record({ months: fc.anything() }),
          fc.record({
            workingDays: fc.integer({ min: -5, max: 70 }),
            months: fc.integer({ min: -5, max: 70 }),
          }),
          fc.constantFrom('asap', 'ASAP', 'now'),
        ),
        (x) => {
          const r = validateDeadlineRule(x);
          expect(r.ok).toBe(oracleAccepts(x));
          if (!r.ok) expect(r.error.code).toBe('E-CONFIG-INVALID');
        },
      ),
      fcConfig(),
    );
  });

  test('country-packs R9.2: validation does not mutate its input', () => {
    fc.assert(
      fc.property(fc.integer({ min: -3, max: 70 }), (n) => {
        const input = { workingDays: n };
        validateDeadlineRule(input);
        expect(input).toEqual({ workingDays: n });
      }),
      fcConfig(),
    );
  });
});
