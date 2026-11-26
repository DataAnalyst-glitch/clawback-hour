// seal-crack R2.1 to R2.4, R3.1, R3.2 (task 3): the broken-seal rules in paper.css, read as text,
// and the contrast of --seal-red on the panel colour of each theme.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '');
const CSS = strip(readFileSync(join(HERE, 'paper.css'), 'utf8'));
const TOKENS = strip(
  readFileSync(
    join(HERE, '..', '..', '..', '..', 'packages', 'ui-kit', 'src', 'tokens.css'),
    'utf8',
  ),
);

function blockAt(text: string, open: number): string {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    if (text[i] === '}') {
      depth -= 1;
      if (depth === 0) return text.slice(open + 1, i);
    }
  }
  return text.slice(open + 1);
}

/** Bodies of every rule whose selector list names `selector` exactly, at any depth. */
function ruleBodies(text: string, selector: string): string[] {
  const bodies: string[] = [];
  const re = /([^{}]+)\{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const names = (m[1] ?? '').split(',').map((s) => s.trim());
    if (names.includes(selector)) bodies.push(blockAt(text, m.index + m[0].length - 1));
  }
  return bodies;
}

function mediaBlock(text: string, query: RegExp): string {
  const at = text.search(query);
  return at < 0 ? '' : blockAt(text, text.indexOf('{', at));
}

const STAMP = ruleBodies(CSS, '.seal-broken-stamp').join(';');
const KEYFRAMES = (() => {
  const at = CSS.search(/@keyframes\s+seal-stamp\s*\{/);
  return at < 0 ? '' : blockAt(CSS, CSS.indexOf('{', at));
})();
const REDUCED = mediaBlock(CSS, /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{/);

describe('seal-crack R2.1, R2.2: stamp tilt and animation', () => {
  test('seal-crack R2.2: the stamp tilt is a fixed 2 to 8 degrees, the same in the keyframes', () => {
    expect(STAMP).not.toBe('');
    const tilts = [...(STAMP + KEYFRAMES).matchAll(/rotate\(\s*(-?\d+(?:\.\d+)?)deg\s*\)/g)].map(
      (m) => Number(m[1]),
    );
    expect(tilts.length).toBeGreaterThanOrEqual(1);
    for (const tilt of tilts) {
      expect(Math.abs(tilt)).toBeGreaterThanOrEqual(2);
      expect(Math.abs(tilt)).toBeLessThanOrEqual(8);
    }
    expect(new Set(tilts).size).toBe(1);
    // Only the transform declaration must be a fixed value. The stamp colour may use var(--seal-red).
    const transform = /(?:^|[\s;])transform\s*:\s*([^;]+)/.exec(STAMP)?.[1] ?? '';
    expect(transform).not.toBe('');
    expect(transform).not.toMatch(/var\(|calc\(|random/);
  });

  test('seal-crack R2.1: the stamp animation is seal-stamp for 0.6 s', () => {
    const animation = /animation\s*:\s*([^;]+)/.exec(STAMP)?.[1] ?? '';
    expect(animation).toMatch(/\bseal-stamp\b/);
    expect(animation).toMatch(/(^|\s)0?\.6s(\s|$)/);
    expect(KEYFRAMES).not.toBe('');
  });
});

describe('seal-crack R3.1, R3.2: reduced motion', () => {
  test('seal-crack R3: prefers-reduced-motion: reduce sets animation: none for stamp and crack', () => {
    expect(REDUCED).not.toBe('');
    for (const selector of ['.seal-broken-stamp', '.seal-crack']) {
      const bodies = ruleBodies(REDUCED, selector).join(';');
      expect(bodies, selector).toMatch(/animation\s*:\s*none/);
    }
  });

  test('seal-crack R3.1: the reduced-motion rule keeps the stamp tilt (final position)', () => {
    expect(REDUCED).not.toMatch(/transform\s*:\s*none/);
    expect(REDUCED).not.toMatch(/opacity\s*:\s*0\b/);
  });
});

describe('seal-crack R2.3: one new colour', () => {
  test('seal-crack R2.3: paper.css defines no custom property; tokens.css defines --seal-red in both themes', () => {
    expect([...CSS.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1])).toEqual([]);
    expect(declared(ruleBodies(TOKENS, ':root').join(';'), '--seal-red')).not.toBe('');
    expect(declared(ruleBodies(TOKENS, "[data-theme='night']").join(';'), '--seal-red')).not.toBe(
      '',
    );
  });

  test('seal-crack R2.3: paper.css has no raw hex colour and no colour function value', () => {
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(CSS).not.toMatch(/\b(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|color)\s*\(/i);
  });

  test('seal-crack R2.3: stamp and crack use --seal-red and tokens for colour', () => {
    expect(STAMP).toMatch(/var\(--seal-red\)/);
    const crack = ruleBodies(CSS, '.seal-crack').join(';');
    expect(crack).not.toBe('');
    for (const value of [
      ...(STAMP + crack).matchAll(/(?:color|background|stroke|fill)\s*:\s*([^;]+)/g),
    ].map((m) => m[1] ?? '')) {
      expect(value.trim()).toMatch(/^(var\(--[a-z-]+\)|none|currentColor|transparent)$/);
    }
  });
});

// Contrast (WCAG 2.x relative luminance).
function parseColour(value: string): [number, number, number] {
  const hex = /^#([0-9a-f]{6})$/i.exec(value.trim());
  if (hex) {
    const n = parseInt(hex[1] ?? '', 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(value.trim());
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  throw new Error(`unsupported colour: ${value}`);
}
function luminance([r, g, b]: [number, number, number]): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function contrast(a: [number, number, number], b: [number, number, number]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
function declared(text: string, name: string): string {
  const m = new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(text);
  if (!m) throw new Error(`${name} not found`);
  return m[1] ?? '';
}

describe('seal-crack R2.4: contrast of --seal-red on the panel colour is at least 4.5:1', () => {
  const lightPanel = declared(ruleBodies(TOKENS, ':root').join(';'), '--color-panel');
  const nightPanel = declared(
    ruleBodies(TOKENS, "[data-theme='night']").join(';'),
    '--color-panel',
  );
  const lightRed = declared(ruleBodies(TOKENS, ':root').join(';'), '--seal-red');
  const nightRules = ruleBodies(TOKENS, "[data-theme='night']").join(';');

  test('seal-crack R2.4: light theme', () => {
    expect(contrast(parseColour(lightRed), parseColour(lightPanel))).toBeGreaterThanOrEqual(4.5);
  });

  test('seal-crack R2.4: night theme (the /judge screen)', () => {
    const red = declared(nightRules, '--seal-red');
    expect(contrast(parseColour(red), parseColour(nightPanel))).toBeGreaterThanOrEqual(4.5);
  });

  test('seal-crack R2.4: the stamp sits on the panel colour', () => {
    expect(STAMP).toMatch(/background(-color)?\s*:\s*var\(--color-panel\)/);
  });
});
