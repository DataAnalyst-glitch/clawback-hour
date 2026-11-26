// ui-calm-polish R1.2, R1.3, R1.5 (task 1.1): both themes meet contrast, and tokens.css matches the palettes.
// Assumed exports of token-pairs.ts (design Component 1), reported to the owner:
//   interface Palette { ink; panel; moon; flame; ember; mist; calm }  (hex strings)
//   NIGHT_PALETTE, LIGHT_PALETTE, pairsFor(palette), forbiddenFor(palette),
//   TOKEN_PAIRS, FORBIDDEN_PAIRS (night, unchanged), LIGHT_TOKEN_PAIRS, LIGHT_FORBIDDEN_PAIRS.
// The :root block of tokens.css holds the light values; the [data-theme='night'] block holds the night values.
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { contrastRatio } from './contrast';
import {
  FORBIDDEN_PAIRS,
  forbiddenFor,
  LIGHT_FORBIDDEN_PAIRS,
  LIGHT_PALETTE,
  LIGHT_TOKEN_PAIRS,
  NIGHT_PALETTE,
  pairsFor,
  TOKEN_PAIRS,
  type Palette,
} from './token-pairs';

const CSS = readFileSync(fileURLToPath(new URL('./tokens.css', import.meta.url)), 'utf8');

const NAMES = ['ink', 'panel', 'moon', 'flame', 'ember', 'mist', 'calm'] as const;
const norm = (hex: string): string => hex.toUpperCase();

/** The declarations of the top-level `:root {` block (the reduced-motion one is indented, so it does not match). */
function rootBlock(): string {
  return /^:root\s*\{([^}]*)\}/m.exec(CSS)?.[1] ?? '';
}

function nightBlock(): string {
  return /\[data-theme=['"]night['"]\]\s*\{([^}]*)\}/.exec(CSS)?.[1] ?? '';
}

function hexIn(block: string, name: string): string {
  return norm(new RegExp(`--color-${name}\\s*:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(block)?.[1] ?? '');
}

const SETS = [
  ['light', LIGHT_TOKEN_PAIRS, LIGHT_FORBIDDEN_PAIRS],
  ['night', TOKEN_PAIRS, FORBIDDEN_PAIRS],
] as const;

for (const [theme, allowed, forbidden] of SETS) {
  test(`ui-calm-polish R1.5: Feature: ui-calm-polish, Property 1: every ${theme} pair meets its minimum`, () => {
    expect(allowed.length).toBeGreaterThanOrEqual(15);
    fc.assert(
      fc.property(fc.constantFrom(...allowed), (pair) => {
        expect(contrastRatio(pair.foreground, pair.background), pair.use).toBeGreaterThanOrEqual(
          pair.minimum,
        );
        expect([4.5, 3]).toContain(pair.minimum);
      }),
      fcConfig(),
    );
  });

  test(`ui-calm-polish R1.5: Feature: ui-calm-polish, Property 1: every ${theme} forbidden pair is below 4.5`, () => {
    expect(forbidden.length).toBeGreaterThanOrEqual(1);
    fc.assert(
      fc.property(fc.constantFrom(...forbidden), (pair) => {
        expect(contrastRatio(pair.foreground, pair.background)).toBeLessThan(4.5);
      }),
      fcConfig(),
    );
  });
}

test('ui-calm-polish R1.2 R1.3: Feature: ui-calm-polish, Property 1: :root holds LIGHT_PALETTE and the night block holds NIGHT_PALETTE', () => {
  const root = rootBlock();
  const night = nightBlock();
  expect(root.length, ':root block').toBeGreaterThan(0);
  expect(night.length, "[data-theme='night'] block").toBeGreaterThan(0);
  fc.assert(
    fc.property(fc.constantFrom(...NAMES), (name) => {
      expect(hexIn(root, name), `light ${name}`).toBe(norm(LIGHT_PALETTE[name]));
      expect(hexIn(night, name), `night ${name}`).toBe(norm(NIGHT_PALETTE[name]));
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R1.2: the night block comes after :root so it wins on html', () => {
  expect(CSS.search(/^:root\s*\{/m)).toBeGreaterThanOrEqual(0);
  expect(CSS.search(/\[data-theme=['"]night['"]\]\s*\{/)).toBeGreaterThan(
    CSS.search(/^:root\s*\{/m),
  );
});

test('ui-calm-polish R1.5: the light palette is really light and the night palette is unchanged', () => {
  expect(contrastRatio(LIGHT_PALETTE.moon, LIGHT_PALETTE.ink)).toBeGreaterThanOrEqual(7);
  expect(norm(NIGHT_PALETTE.ink)).toBe('#0E1021');
  expect(norm(NIGHT_PALETTE.flame)).toBe('#F2B84B');
  expect(LIGHT_PALETTE).not.toEqual(NIGHT_PALETTE);
});

// Edge values of factory-line gate 2 for palette strings. pairsFor and forbiddenFor only arrange roles.
const EDGE = [
  '',
  '__proto__',
  'constructor',
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '\u{1F383}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  'x'.repeat(10_000),
];
const value = fc.oneof(fc.constantFrom(...EDGE), fc.string(), fc.stringMatching(/^#[0-9A-F]{6}$/));
const palettes: fc.Arbitrary<Palette> = fc.record({
  ink: value,
  panel: value,
  moon: value,
  flame: value,
  ember: value,
  mist: value,
  calm: value,
  seal: value,
});

test('ui-calm-polish R1.3: Feature: ui-calm-polish, Property 1: pairsFor uses only colours of its palette, by role', () => {
  fc.assert(
    fc.property(palettes, (palette) => {
      const own = new Set<string>([...NAMES, 'seal' as const].map((n) => palette[n]));
      const pairs = pairsFor(palette);
      expect(pairs.length).toBe(16);
      for (const p of pairs) {
        expect(own.has(p.foreground), p.use).toBe(true);
        expect(own.has(p.background), p.use).toBe(true);
      }
      const forbidden = forbiddenFor(palette);
      expect(forbidden).toHaveLength(1);
      expect(forbidden[0]?.foreground).toBe(palette.mist);
      expect(forbidden[0]?.background).toBe(palette.flame);
      // Body text is moon on ink in every palette.
      expect(
        pairs.some(
          (p) => p.foreground === palette.moon && p.background === palette.ink && p.minimum === 4.5,
        ),
      ).toBe(true);
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R1.5: pairsFor(NIGHT_PALETTE) equals the unchanged TOKEN_PAIRS export', () => {
  expect(pairsFor(NIGHT_PALETTE)).toEqual(TOKEN_PAIRS);
  expect(forbiddenFor(NIGHT_PALETTE)).toEqual(FORBIDDEN_PAIRS);
  expect(pairsFor(LIGHT_PALETTE)).toEqual(LIGHT_TOKEN_PAIRS);
  expect(forbiddenFor(LIGHT_PALETTE)).toEqual(LIGHT_FORBIDDEN_PAIRS);
});

test('ui-calm-polish R1.5: every light pair hex is in the :root block, and every hex in :root is in a light pair', () => {
  const inRoot = new Set([...rootBlock().matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => norm(m[0])));
  const inPairs = new Set(
    [...LIGHT_TOKEN_PAIRS, ...LIGHT_FORBIDDEN_PAIRS].flatMap((p) => [
      norm(p.foreground),
      norm(p.background),
    ]),
  );
  for (const hex of inPairs) expect(inRoot.has(hex), `pair ${hex} is not in :root`).toBe(true);
  for (const hex of inRoot) expect(inPairs.has(hex), `:root ${hex} is not in a pair`).toBe(true);
});
