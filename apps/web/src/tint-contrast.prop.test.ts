// ui-final-polish R4.2 (task 1.2): body text on the Tint of a selected country card meets 4.5:1.
// Feature: ui-final-polish, Property 4: Text on the Tint meets contrast.
// The percentage is read from app.css. The mix (Flame over Panel, sRGB) is computed here from the light
// tokens in tokens.css, so the test does not copy the implementation's number.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { contrastRatio } from '../../../packages/ui-kit/src/contrast';

const SRC = fileURLToPath(new URL('.', import.meta.url));
const APP_CSS = readFileSync(join(SRC, 'app.css'), 'utf8');
const TOKENS_CSS = readFileSync(
  join(SRC, '..', '..', '..', 'packages', 'ui-kit', 'src', 'tokens.css'),
  'utf8',
);

const TINT_RE =
  /color-mix\(\s*in\s+srgb\s*,\s*var\(--color-flame\)\s+(\d+(?:\.\d+)?)%\s*,\s*var\(--color-panel\)\s*\)/g;

/** Every Tint percentage written in the CSS text. */
function tintPercentages(css: string): number[] {
  return [...css.matchAll(TINT_RE)].map((m) => Number(m[1]));
}

function rootToken(name: string): string {
  const root = /:root\s*\{([^}]*)\}/.exec(TOKENS_CSS)?.[1] ?? '';
  const found = new RegExp(`${name}\\s*:\\s*(#[0-9a-fA-F]{6})`).exec(root)?.[1];
  if (found === undefined) throw new Error(`token ${name} not found in :root`);
  return found;
}

/** sRGB blend: `pct` percent of `top` over `bottom`, each channel rounded. */
function mix(top: string, bottom: string, pct: number): string {
  const channels = (hex: string): number[] =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = channels(top);
  const b = channels(bottom);
  const out = a.map((v, i) => Math.round((v * pct) / 100 + (b[i] ?? 0) * (1 - pct / 100)));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

const PANEL = rootToken('--color-panel');
const FLAME = rootToken('--color-flame');
const TEXT_TOKENS: readonly string[] = ['--color-moon', '--color-flame', '--color-mist'];

// Edge text wrapped around the CSS (factory-line): the reader must still find the same percentages.
const NOISE: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '🕯️ తెలుగు',
  'x'.repeat(10000),
  '-0 NaN Infinity',
  '{}[]',
];

test('ui-final-polish R4.2: app.css has a Tint rule made from Flame over Panel', () => {
  expect(tintPercentages(APP_CSS).length).toBeGreaterThanOrEqual(1);
});

test('ui-final-polish R4.2: the Tint rule uses token names only, no hex and no rgb()', () => {
  const at = APP_CSS.search(TINT_RE);
  expect(at).toBeGreaterThanOrEqual(0);
  const open = APP_CSS.lastIndexOf('{', at);
  const close = APP_CSS.indexOf('}', at);
  const block = APP_CSS.slice(open, close);
  expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  expect(block).not.toMatch(/\brgba?\(|\bhsla?\(/);
  expect(block).toMatch(/var\(--color-flame\)/);
  expect(block).toMatch(/var\(--color-panel\)/);
});

test('ui-final-polish R4.2: the mix helper returns each end colour at 0 and 100 percent', () => {
  expect(mix(FLAME, PANEL, 0)).toBe(PANEL.toLowerCase());
  expect(mix(FLAME, PANEL, 100)).toBe(FLAME.toLowerCase());
});

test('ui-final-polish R4.2: a 10 percent Tint is a pale blue, near #e8eef5', () => {
  // The design says "about #E8EEF5". A channel that lands on .5 (green: 238.5) rounds up to 239, so each channel is
  // compared within 1 of the design colour instead of the whole string.
  const got = mix('#1a5a9e', '#ffffff', 10);
  expect(got).toMatch(/^#[0-9a-f]{6}$/);
  const want = [0xe8, 0xee, 0xf5];
  [1, 3, 5].forEach((at, i) => {
    expect(Math.abs(parseInt(got.slice(at, at + 2), 16) - (want[i] ?? 0))).toBeLessThanOrEqual(1);
  });
});

test('ui-final-polish R4.2: Property 4, Moon, Flame and Mist text on the Tint is at least 4.5:1', () => {
  fc.assert(
    fc.property(
      fc.constantFrom(...NOISE),
      fc.constantFrom(...NOISE),
      fc.constantFrom(...TEXT_TOKENS),
      (before, after, token) => {
        const found = tintPercentages(`${before}\n${APP_CSS}\n${after}`);
        expect(found).toEqual(tintPercentages(APP_CSS));
        expect(found.length).toBeGreaterThanOrEqual(1);
        for (const pct of found) {
          expect(Number.isFinite(pct)).toBe(true);
          expect(pct).toBeGreaterThan(0);
          expect(pct).toBeLessThanOrEqual(100);
          const tint = mix(FLAME, PANEL, pct);
          const text = rootToken(token);
          expect(
            contrastRatio(text, tint),
            `${token} on ${tint} at ${String(pct)}%`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      },
    ),
    fcConfig(),
  );
});
