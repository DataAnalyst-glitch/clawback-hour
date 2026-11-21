// ui-final-polish task 1.3 (R3.3): the secondary button is the Outline_Button. Its rule keeps a border of at least
// 2px, a transparent background, and a visible focus ring rule exists. Reads the real app.css as text.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const CSS = readFileSync(fileURLToPath(new URL('./app.css', import.meta.url)), 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The declarations of every rule whose selector list is exactly `selector`, joined. Empty when none. */
function declarationsOf(selector: string): string {
  const pattern = new RegExp(`(?:^|[}\\s])${escapeRegExp(selector)}\\s*\\{([^}]*)\\}`, 'g');
  return [...CSS.matchAll(pattern)].map((m) => m[1] ?? '').join('\n');
}

function declaration(block: string, property: string): string | null {
  const pattern = new RegExp(`(?:^|[;\\s])${escapeRegExp(property)}\\s*:\\s*([^;]+)`, 'g');
  const all = [...block.matchAll(pattern)];
  const last = all[all.length - 1];
  return last?.[1]?.trim() ?? null;
}

function borderWidthPx(block: string): number | null {
  const width = declaration(block, 'border-width');
  if (width !== null) {
    const m = /^([\d.]+)px/.exec(width);
    if (m?.[1] !== undefined) return Number(m[1]);
  }
  const shorthand = declaration(block, 'border');
  if (shorthand !== null) {
    const m = /([\d.]+)px/.exec(shorthand);
    if (m?.[1] !== undefined) return Number(m[1]);
    if (/^(none|0)\b/.test(shorthand)) return 0;
  }
  return null;
}

test('ui-final-polish R3.3: the secondary button has a border of at least 2px', () => {
  const secondary = declarationsOf('.button-secondary');
  expect(secondary, 'a .button-secondary rule exists').not.toBe('');
  // The variant may inherit the border from the shared .button rule.
  const own = borderWidthPx(secondary);
  const width = own ?? borderWidthPx(declarationsOf('.button'));
  expect(width).not.toBeNull();
  expect(width ?? 0).toBeGreaterThanOrEqual(2);
});

test('ui-final-polish R3.3: the secondary button has a transparent background', () => {
  const secondary = declarationsOf('.button-secondary');
  const background =
    declaration(secondary, 'background') ?? declaration(secondary, 'background-color');
  expect(background).toBe('transparent');
});

test('ui-final-polish R3.3: the secondary button text and border use the accent token, not a raw colour', () => {
  const secondary = declarationsOf('.button-secondary');
  expect(secondary).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  expect(declaration(secondary, 'color')).toBe('var(--color-flame)');
});

test('ui-final-polish R3.3: a visible focus ring rule exists', () => {
  const ring = declarationsOf(':focus-visible');
  expect(ring, 'a :focus-visible rule exists').not.toBe('');
  const outline = declaration(ring, 'outline');
  expect(outline).not.toBeNull();
  expect(outline).not.toMatch(/^(none|0)\b/);
});
