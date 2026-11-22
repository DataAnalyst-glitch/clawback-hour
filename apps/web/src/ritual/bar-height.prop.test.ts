// ui-calm-polish R4.1 (task 1.4): barHeightValue turns a measured bar height into a safe CSS pixel length.
// Assumption, reported to the owner: ./bar-height exports barHeightValue(px: number): string | null.
// Values at or above 1e21 are left out of the generator: String(Math.ceil(1e21)) is "1e+21", which cannot match
// /^\d+px$/. A bar that tall cannot exist; the design (Component 4) should say so or clamp.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { barHeightValue } from './bar-height';

const EDGE_VALUES = [
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  -0,
  0,
  -1,
  -0.5,
  Number.MIN_VALUE,
  0.0001,
  0.5,
  1,
  47.2,
  48,
  96.01,
  360,
  1e6,
  Number.MAX_SAFE_INTEGER,
  -Number.MAX_VALUE,
];

const finiteSmall = fc.double({ noNaN: true, noDefaultInfinity: true, min: -1e9, max: 1e20 });
const anyNumber = fc.oneof(fc.constantFrom(...EDGE_VALUES), fc.double(), finiteSmall);
// Capped at Number.MAX_SAFE_INTEGER: above 2^53 two neighbouring doubles are more than 1 apart, so `n - 1`
// rounds back to `n` (x - 1 === x) and the "less than px + 1" check below cannot hold in floating point.
// The test above still covers values up to 1e21.
const usable = fc.oneof(
  fc.constantFrom(...EDGE_VALUES.filter((n) => Number.isFinite(n) && n > 0)),
  fc.double({
    noNaN: true,
    noDefaultInfinity: true,
    min: Number.MIN_VALUE,
    max: Number.MAX_SAFE_INTEGER,
  }),
);

function pixels(value: string): number {
  return Number(value.slice(0, -2));
}

test('ui-calm-polish R4.1: Feature: ui-calm-polish, Property 5: a bar height is null or a safe pixel length', () => {
  fc.assert(
    fc.property(anyNumber, (px) => {
      const value = barHeightValue(px);
      if (!Number.isFinite(px) || px <= 0) {
        expect(value).toBeNull();
        return;
      }
      if (px >= 1e21) return;
      expect(value).not.toBeNull();
      expect(value).toMatch(/^\d+px$/);
      const n = pixels(value as string);
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(px);
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R4.1: Feature: ui-calm-polish, Property 5: a usable height is never rounded down', () => {
  fc.assert(
    fc.property(usable, (px) => {
      const value = barHeightValue(px);
      expect(value).toMatch(/^\d+px$/);
      const n = pixels(value as string);
      expect(n).toBeGreaterThanOrEqual(px);
      // n < px + 1, written as n - 1 < px: `n - px` rounds to exactly 1 when px is 5e-324.
      expect(n - 1).toBeLessThan(px);
    }),
    fcConfig(),
  );
});

// Fixed examples, so a past counterexample cannot silently return.
test.each([
  [Number.NaN, null],
  [Number.POSITIVE_INFINITY, null],
  [Number.NEGATIVE_INFINITY, null],
  [-0, null],
  [0, null],
  [-12, null],
  [0.2, '1px'],
  [Number.MIN_VALUE, '1px'], // 5e-324: pinned, a float subtraction once hid the correct ceil
  [48, '48px'],
  [96.01, '97px'],
])('ui-calm-polish R4.1: barHeightValue(%s) is %s', (px, expected) => {
  expect(barHeightValue(px)).toBe(expected);
});
