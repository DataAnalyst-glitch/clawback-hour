// ui-calm-polish R1.2, R1.3 (task 1.1): the two build constants that repeat the page background equal the light
// `ink` of tokens.css, and no raw colour value sits outside tokens.css (token-pairs.ts is the pair data and holds
// the palettes by design; test files are skipped). Files are read with fs only.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { LIGHT_PALETTE } from '../../../packages/ui-kit/src/token-pairs';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..', '..');
const read = (...parts: string[]): string => readFileSync(join(ROOT, ...parts), 'utf8');

const TOKENS = read('packages', 'ui-kit', 'src', 'tokens.css');
const LIGHT_INK = (/^:root\s*\{([^}]*)\}/m.exec(TOKENS)?.[1] ?? '').match(
  /--color-ink\s*:\s*(#[0-9a-fA-F]{6})\s*;/,
)?.[1];

test('ui-calm-polish R1.2: the :root ink in tokens.css is LIGHT_PALETTE.ink', () => {
  expect(LIGHT_INK?.toUpperCase()).toBe(LIGHT_PALETTE.ink.toUpperCase());
});

test('ui-calm-polish R1.2: index.html theme-color equals the light ink', () => {
  const html = read('apps', 'web', 'index.html');
  const m = /<meta\s+name="theme-color"\s+content="(#[0-9a-fA-F]{6})"/.exec(html);
  expect(m, 'theme-color meta').not.toBeNull();
  expect(m?.[1]?.toUpperCase()).toBe(LIGHT_PALETTE.ink.toUpperCase());
});

test('ui-calm-polish R1.2: vite.config.ts INK equals the light ink (manifest theme_color and background_color)', () => {
  const config = read('apps', 'web', 'vite.config.ts');
  const m = /const\s+INK\s*=\s*'(#[0-9a-fA-F]{6})'/.exec(config);
  expect(m, 'INK constant').not.toBeNull();
  expect(m?.[1]?.toUpperCase()).toBe(LIGHT_PALETTE.ink.toUpperCase());
});

function files(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...files(full));
    else if (/\.(css|ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
}

const RAW_COLOUR =
  /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|\b(?:rgb|rgba|hsl|hsla)\(/;

test('ui-calm-polish R1.2 R1.3: no raw colour value in app.css, apps/web/src or packages/ui-kit/src outside tokens.css', () => {
  const skip = (path: string): boolean =>
    /\.(test|prop\.test|spec)\.(ts|tsx)$/.test(path) ||
    path.endsWith('tokens.css') ||
    path.endsWith('token-pairs.ts');
  const offenders: string[] = [];
  for (const dir of [join(ROOT, 'apps', 'web', 'src'), join(ROOT, 'packages', 'ui-kit', 'src')]) {
    for (const path of files(dir)) {
      if (skip(path)) continue;
      readFileSync(path, 'utf8')
        .split(/\r?\n/)
        .forEach((line, i) => {
          if (RAW_COLOUR.test(line))
            offenders.push(`${path.slice(ROOT.length + 1)}:${String(i + 1)}`);
        });
    }
  }
  expect(offenders).toEqual([]);
});

test('ui-calm-polish R1.3: app.css uses design-system colour tokens (var(--color-...)) for colours', () => {
  const css = read('apps', 'web', 'src', 'app.css');
  expect(css).toMatch(/var\(--color-/);
  expect(RAW_COLOUR.test(css)).toBe(false);
});
