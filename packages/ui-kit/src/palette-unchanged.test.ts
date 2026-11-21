import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';

// Feature: ui-final-polish, Property 5: palette unchanged (guard)
// Literals are copied from .kiro/steering/design-system.md, not from tokens.css.

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, 'tokens.css'), 'utf8');

const NAMES = ['ink', 'panel', 'moon', 'flame', 'ember', 'mist', 'calm'] as const;

const LIGHT = ['#f3f8fd', '#ffffff', '#14283c', '#1a5a9e', '#b4531a', '#4a5d70', '#1e6b3a'];
const NIGHT = ['#0E1021', '#1A1D36', '#E8E6F2', '#F2B84B', '#E07A3F', '#8C90B3', '#6FCF97'];

/** The literal at `index`, lower case. A missing entry is a bug in this file, so it throws. */
function expected(list: readonly string[], index: number): string {
  const value = list[index];
  if (value === undefined) throw new Error(`no palette literal at ${String(index)}`);
  return value.toLowerCase();
}

function blockOf(selector: string): string {
  const start = css.indexOf(selector);
  expect(start, `${selector} block must exist in tokens.css`).toBeGreaterThanOrEqual(0);
  const open = css.indexOf('{', start);
  const close = css.indexOf('}', open);
  return css.slice(open + 1, close);
}

function tokenValue(block: string, name: string): string | undefined {
  const m = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{3,8})\\s*;`).exec(block);
  return m?.[1]?.toLowerCase();
}

describe('ui-final-polish R4.1: palette tokens are unchanged', () => {
  const light = blockOf(':root');
  NAMES.forEach((name, i) => {
    test(`ui-final-polish R4.1: light --color-${name} equals ${expected(LIGHT, i)}`, () => {
      expect(tokenValue(light, name)).toBe(expected(LIGHT, i));
    });
  });

  test("ui-final-polish R4.4: [data-theme='night'] block still exists", () => {
    expect(css).toContain("[data-theme='night']");
  });

  const night = blockOf("[data-theme='night']");
  NAMES.forEach((name, i) => {
    test(`ui-final-polish R4.1: night --color-${name} equals ${expected(NIGHT, i)}`, () => {
      expect(tokenValue(night, name)).toBe(expected(NIGHT, i));
    });
  });
});
