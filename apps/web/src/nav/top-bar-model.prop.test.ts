// ui-final-polish task 1.1 (R1.1 to R1.3, R1.6): Property 1 and the model part of Property 2.
// Expected RED until task 3.1 (./top-bar-model does not exist yet).
// Contract (design.md C1): barModel(screen) is total. showBack is false exactly for `gate` and `resume`. For a step,
// current and total are integers with 1 <= current <= total; a non-finite or negative index or total gives 1 of 1.
// homePlan(saved) is 'resume' iff saved, else 'start'.
import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import { barModel, homePlan, type BarScreen } from './top-bar-model';

const KINDS = [
  'gate',
  'resume',
  'step',
  'finale',
  'card',
  'packet',
  'seal',
  'check',
  'preview',
] as const;
type Kind = (typeof KINDS)[number];

// Factory-line edge values: negative zero, NaN, both infinities, fractions, negatives, very large numbers.
const EDGE_NUMBERS = [
  0,
  -0,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  -1,
  0.5,
  1,
  2.7,
  5,
  6,
  1e308,
  Number.MAX_SAFE_INTEGER,
  Number.MIN_VALUE,
];
const numberArb = fc.oneof(
  fc.constantFrom(...EDGE_NUMBERS),
  fc.integer({ min: -3, max: 20 }),
  fc.double({ noDefaultInfinity: false, noNaN: false }),
);

function screenOf(kind: Kind, index: number, total: number): BarScreen {
  if (kind === 'step') return { kind: 'step', index, total };
  return { kind };
}

const screenArb: fc.Arbitrary<BarScreen> = fc
  .tuple(fc.constantFrom(...KINDS), numberArb, numberArb)
  .map(([kind, index, total]) => screenOf(kind, index, total));

/** Reference for the step rule, written from design C1 (not copied from the implementation). */
function stepReference(index: number, total: number): { current: number; total: number } {
  if (!Number.isFinite(index) || !Number.isFinite(total) || index < 0 || total < 0) {
    return { current: 1, total: 1 };
  }
  const t = Math.max(Math.floor(total), 1);
  const c = Math.min(Math.max(Math.floor(index) + 1, 1), t);
  return { current: c, total: t };
}

test('ui-final-polish R1.2: Feature: ui-final-polish, Property 1: Back is hidden exactly on the two start screens', () => {
  fc.assert(
    fc.property(screenArb, (screen) => {
      const model = barModel(screen);
      expect(model.showBack).toBe(screen.kind !== 'gate' && screen.kind !== 'resume');
    }),
    fcConfig(),
  );
});

test('ui-final-polish R1.6: Property 1: the label key exists in en and te for every screen kind', () => {
  fc.assert(
    fc.property(screenArb, (screen) => {
      const model = barModel(screen);
      expect(typeof model.labelKey).toBe('string');
      for (const locale of ['en', 'te'] as const) {
        const value = CATALOGS[locale][model.labelKey];
        expect(value, `${locale} ${model.labelKey}`).toBeDefined();
        expect((value ?? '').trim(), `${locale} ${model.labelKey}`).not.toBe('');
      }
    }),
    fcConfig(),
  );
});

test('ui-final-polish R1.2: Property 1: a step label has integers with 1 <= current <= total, even for edge values', () => {
  fc.assert(
    fc.property(numberArb, numberArb, (index, total) => {
      const model = barModel({ kind: 'step', index, total });
      const { current, total: shownTotal } = model.labelValues;
      expect(Number.isInteger(current)).toBe(true);
      expect(Number.isInteger(shownTotal)).toBe(true);
      expect(current).toBeGreaterThanOrEqual(1);
      expect(shownTotal).toBeGreaterThanOrEqual(current as number);
    }),
    fcConfig<[number, number]>({
      examples: [
        [Number.NaN, Number.NaN],
        [-0, -0],
        [Number.POSITIVE_INFINITY, 6],
        [2, Number.POSITIVE_INFINITY],
        [-1, 6],
        [0, 0],
        [9, 3],
        [1e308, 1e308],
      ],
    }),
  );
});

test('ui-final-polish R1.2: Property 1: a step label equals the reference rule of design C1', () => {
  fc.assert(
    fc.property(numberArb, numberArb, (index, total) => {
      const model = barModel({ kind: 'step', index, total });
      expect(model.labelValues).toEqual(stepReference(index, total));
    }),
    fcConfig<[number, number]>({
      examples: [
        [0, 6],
        [5, 6],
        [6, 6],
        [2.9, 6],
        [Number.NaN, 6],
        [-0, 6],
      ],
    }),
  );
});

test('ui-final-polish R1.2: Property 1: barModel never throws for any screen value, including odd extra keys', () => {
  const odd = JSON.parse(
    '{"kind":"step","index":1,"total":3,"__proto__":{"kind":"gate"},"constructor":1}',
  ) as unknown;
  expect(() => barModel(odd as BarScreen)).not.toThrow();
  expect(barModel(odd as BarScreen).showBack).toBe(true);
  fc.assert(
    fc.property(screenArb, (screen) => {
      expect(() => barModel(screen)).not.toThrow();
    }),
    fcConfig(),
  );
});

test('ui-final-polish R1.1: the check and preview kinds show Back and use their own label keys', () => {
  const check = barModel({ kind: 'check' });
  const preview = barModel({ kind: 'preview' });
  expect(check.showBack).toBe(true);
  expect(preview.showBack).toBe(true);
  expect(check.labelKey).toBe('nav.bar.check');
  expect(preview.labelKey).toBe('nav.bar.preview');
  for (const key of ['nav.bar.check', 'nav.bar.preview']) {
    expect(CATALOGS.en[key], `en ${key}`).toBeDefined();
    expect(CATALOGS.te[key], `te ${key}`).toBeDefined();
  }
});

test('ui-final-polish R1.2: the gate and resume kinds hide Back and keep a label', () => {
  for (const kind of ['gate', 'resume'] as const) {
    const model = barModel({ kind });
    expect(model.showBack).toBe(false);
    expect(model.labelKey.length).toBeGreaterThan(0);
  }
});

test('ui-final-polish R1.3: Feature: ui-final-polish, Property 2: homePlan(saved) is resume iff a case is saved', () => {
  fc.assert(
    fc.property(fc.boolean(), (saved) => {
      expect(homePlan(saved)).toBe(saved ? 'resume' : 'start');
    }),
    fcConfig<[boolean]>({ examples: [[true], [false]] }),
  );
});
