// inclusive-ui R5.2, R5.8, R3.5, P7 (task 1.2): every listed token pair meets its minimum, and tokens.css and the
// pair list cannot drift. Assumptions about token-pairs.ts (design 1 names the file only), reported to the owner:
//   export interface TokenPair { foreground: string; background: string; minimum: number; use: string }
//   export const TOKEN_PAIRS: readonly TokenPair[];      // pairs that must pass
//   export const FORBIDDEN_PAIRS: readonly TokenPair[];  // pairs that must fail their minimum (Mist on Flame)
// Hex values are `#RRGGBB`. This test reads tokens.css with fs (read only).
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { contrastRatio } from './contrast';
import {
  FORBIDDEN_PAIRS,
  LIGHT_FORBIDDEN_PAIRS,
  LIGHT_TOKEN_PAIRS,
  TOKEN_PAIRS,
} from './token-pairs';

const CSS = readFileSync(fileURLToPath(new URL('./tokens.css', import.meta.url)), 'utf8');

const PALETTE: Readonly<Record<string, string>> = {
  '--color-ink': '#0E1021',
  '--color-panel': '#1A1D36',
  '--color-moon': '#E8E6F2',
  '--color-flame': '#F2B84B',
  '--color-ember': '#E07A3F',
  '--color-mist': '#8C90B3',
  '--color-calm': '#6FCF97',
};

const INK = PALETTE['--color-ink'] ?? '';
const PANEL = PALETTE['--color-panel'] ?? '';
const MOON = PALETTE['--color-moon'] ?? '';
const FLAME = PALETTE['--color-flame'] ?? '';
const EMBER = PALETTE['--color-ember'] ?? '';
const MIST = PALETTE['--color-mist'] ?? '';
const CALM = PALETTE['--color-calm'] ?? '';

const norm = (hex: string): string => hex.toUpperCase();

function has(fg: string, bg: string, minimum: number): boolean {
  return TOKEN_PAIRS.some(
    (p) => norm(p.foreground) === fg && norm(p.background) === bg && p.minimum === minimum,
  );
}

test('inclusive-ui R5.8: P7 every listed pair meets its stated minimum', () => {
  expect(TOKEN_PAIRS.length).toBeGreaterThanOrEqual(15);
  fc.assert(
    fc.property(fc.constantFrom(...TOKEN_PAIRS), (pair) => {
      expect(contrastRatio(pair.foreground, pair.background)).toBeGreaterThanOrEqual(pair.minimum);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R5.2: every minimum is 4.5 (text) or 3 (non-text), nothing weaker', () => {
  for (const pair of TOKEN_PAIRS) expect([4.5, 3], pair.use).toContain(pair.minimum);
});

test.each([
  [MOON, INK, 4.5, 'body text'],
  [MOON, PANEL, 4.5, 'input text'],
  [FLAME, INK, 4.5, 'secondary button and links'],
  [FLAME, PANEL, 4.5, 'links in cards'],
  [INK, FLAME, 4.5, 'primary button text'],
  [MIST, INK, 4.5, 'hint text'],
  [MIST, PANEL, 4.5, 'hint inside input area'],
  [CALM, INK, 4.5, 'confirmed text'],
  [CALM, PANEL, 4.5, 'confirmed text in card'],
  [INK, MOON, 4.5, 'pressed chip'],
  [MOON, INK, 3, 'focus ring'],
  [MOON, PANEL, 3, 'focus ring inside inputs'],
  [MIST, INK, 3, 'input border'],
  [EMBER, INK, 3, 'notice border'],
  [CALM, INK, 3, 'finale border'],
])('inclusive-ui R5.2 R3.5: the pair list has %s on %s at %s (%s)', (fg, bg, minimum) => {
  expect(has(fg, bg, minimum)).toBe(true);
});

test('inclusive-ui R5.2: Mist on Flame is listed as forbidden and does fail 4.5', () => {
  const forbidden = FORBIDDEN_PAIRS.filter(
    (p) => norm(p.foreground) === MIST && norm(p.background) === FLAME,
  );
  expect(forbidden.length).toBeGreaterThanOrEqual(1);
  for (const pair of FORBIDDEN_PAIRS) {
    expect(contrastRatio(pair.foreground, pair.background)).toBeLessThan(4.5);
  }
});

test('inclusive-ui R5.2: no forbidden pair is also in the allowed list', () => {
  for (const bad of FORBIDDEN_PAIRS) {
    const clash = TOKEN_PAIRS.some(
      (p) =>
        norm(p.foreground) === norm(bad.foreground) && norm(p.background) === norm(bad.background),
    );
    expect(clash, `${bad.foreground} on ${bad.background}`).toBe(false);
  }
});

// ui-calm-polish R1.2: the night palette now sits in the [data-theme='night'] block; :root holds the light one.
const NIGHT_CSS = /\[data-theme=['"]night['"]\]\s*\{([^}]*)\}/.exec(CSS)?.[1] ?? '';

test("inclusive-ui R5.1 ui-calm-polish R1.2: the [data-theme='night'] block declares the seven palette values of design 2.1", () => {
  expect(NIGHT_CSS.length, "[data-theme='night'] block").toBeGreaterThan(0);
  for (const [name, hex] of Object.entries(PALETTE)) {
    const m = new RegExp(`${name}\\s*:\\s*(#[0-9a-fA-F]{6})\\s*;`).exec(NIGHT_CSS);
    expect(m, name).not.toBeNull();
    expect(norm(m?.[1] ?? ''), name).toBe(hex);
  }
});

test('inclusive-ui R5.8 ui-calm-polish R1.2: every hex in tokens.css is in a pair list (either theme), and every pair hex is in tokens.css', () => {
  const inCss = new Set([...CSS.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => norm(m[0])));
  const inPairs = new Set(
    [...TOKEN_PAIRS, ...FORBIDDEN_PAIRS, ...LIGHT_TOKEN_PAIRS, ...LIGHT_FORBIDDEN_PAIRS].flatMap(
      (p) => [norm(p.foreground), norm(p.background)],
    ),
  );
  for (const hex of inCss)
    expect(inPairs.has(hex), `css ${hex} is not in the pair list`).toBe(true);
  for (const hex of inPairs) expect(inCss.has(hex), `pair ${hex} is not in tokens.css`).toBe(true);
});

const REQUIRED_PROPERTIES: readonly string[] = [
  '--font-body',
  '--font-small',
  '--font-h1',
  '--font-h2',
  '--font-h3',
  '--line-body',
  '--space-1',
  '--space-2',
  '--space-3',
  '--space-4',
  '--space-5',
  '--space-6',
  '--radius-1',
  '--radius-2',
  '--tap-min',
  '--focus-width',
  '--focus-color',
  '--focus-offset',
  '--motion-fast',
];

test('inclusive-ui R5.1: tokens.css declares the type, spacing, radius, tap, focus and motion tokens', () => {
  for (const name of REQUIRED_PROPERTIES) {
    expect(new RegExp(`${name}\\s*:`).test(CSS), name).toBe(true);
  }
});

test('inclusive-ui R5.3 R5.4: the body size is rem based and the tap target has a 48 px floor', () => {
  expect(/--font-body\s*:\s*1rem\s*;/.test(CSS)).toBe(true);
  expect(/--font-small\s*:\s*1rem\s*;/.test(CSS)).toBe(true);
  expect(/--tap-min\s*:\s*max\(\s*48px\s*,\s*3rem\s*\)\s*;/.test(CSS)).toBe(true);
  expect(/--focus-width\s*:\s*3px\s*;/.test(CSS)).toBe(true);
});

test('inclusive-ui R5.7: the motion token is at most 150 ms and reduced motion switches it off', () => {
  expect(/--motion-fast\s*:\s*150ms\s*;/.test(CSS)).toBe(true);
  expect(/prefers-reduced-motion\s*:\s*reduce/.test(CSS)).toBe(true);
});
