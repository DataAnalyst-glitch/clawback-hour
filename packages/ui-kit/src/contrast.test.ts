// inclusive-ui R5.8 (task 1.2): contrastRatio against an independent WCAG 2.x reference written in this file.
// Assumption (design 1): `contrastRatio(hexA, hexB)` takes two `#RRGGBB` strings and returns a number >= 1.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { contrastRatio } from './contrast';

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.floor(n / 65536) % 256;
  const g = Math.floor(n / 256) % 256;
  const b = n % 256;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function reference(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const hexOf = (n: number, upper: boolean): string => {
  const body = n.toString(16).padStart(6, '0');
  return `#${upper ? body.toUpperCase() : body}`;
};

const colour = fc
  .tuple(
    fc.oneof(
      fc.integer({ min: 0, max: 0xffffff }),
      fc.constantFrom(0, 0xffffff, 0x0e1021, 0xf2b84b, 0x8c90b3, 0x808080),
    ),
    fc.boolean(),
  )
  .map(([n, upper]) => hexOf(n, upper));

test('inclusive-ui R5.8: black on white is 21 and a colour on itself is 1', () => {
  expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
  expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
  expect(contrastRatio('#8C90B3', '#8C90B3')).toBeCloseTo(1, 9);
});

test('inclusive-ui R5.8: hex letters may be upper or lower case', () => {
  expect(contrastRatio('#e8e6f2', '#0e1021')).toBeCloseTo(contrastRatio('#E8E6F2', '#0E1021'), 9);
});

test('inclusive-ui R5.2: the design pairs have the ratios computed in design 2.2', () => {
  expect(contrastRatio('#E8E6F2', '#0E1021')).toBeGreaterThan(15.0);
  expect(contrastRatio('#E8E6F2', '#0E1021')).toBeLessThan(15.6);
  expect(contrastRatio('#8C90B3', '#0E1021')).toBeGreaterThan(5.9);
  expect(contrastRatio('#8C90B3', '#0E1021')).toBeLessThan(6.3);
});

test('inclusive-ui R5.2: Mist on Flame is far below 4.5 (the forbidden pair)', () => {
  const ratio = contrastRatio('#8C90B3', '#F2B84B');
  expect(ratio).toBeGreaterThan(1.5);
  expect(ratio).toBeLessThan(2.0);
});

test('inclusive-ui R5.8: the ratio equals the WCAG reference for any two colours', () => {
  fc.assert(
    fc.property(colour, colour, (a, b) => {
      expect(contrastRatio(a, b)).toBeCloseTo(reference(a, b), 9);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R5.8: the ratio is symmetric, at least 1 and at most 21', () => {
  fc.assert(
    fc.property(colour, colour, (a, b) => {
      const ratio = contrastRatio(a, b);
      expect(contrastRatio(b, a)).toBeCloseTo(ratio, 9);
      expect(ratio).toBeGreaterThanOrEqual(1);
      expect(ratio).toBeLessThanOrEqual(21 + 1e-9);
      expect(Number.isNaN(ratio)).toBe(false);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R5.8: a colour on itself is always 1', () => {
  fc.assert(
    fc.property(colour, (a) => {
      expect(contrastRatio(a, a)).toBeCloseTo(1, 9);
    }),
    fcConfig(),
  );
});
