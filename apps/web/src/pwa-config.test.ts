// smoke-fixes R4.1 (D144 c): the service worker keeps the "prompt" update style, so a new version waits until the person
// taps "Reload". The three settings are read from vite.config.ts, so they cannot drift without a test failing.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Only whole-line // comments are removed. A block-comment pattern must not be used here: the globs in vite.config.ts
// ('icons/*.png' ... '**/*.{js}') hold "/*" and "*/", so it would delete the workbox settings from the text.
const raw = readFileSync(new URL('../vite.config.ts', import.meta.url), 'utf8');
const source = raw.replace(/^\s*\/\/.*$/gm, '');

test("smoke-fixes R4.1: the PWA registerType is 'prompt'", () => {
  expect(source).toMatch(/registerType:\s*'prompt'/);
  expect(source).not.toMatch(/registerType:\s*'autoUpdate'/);
});

test('smoke-fixes R4.1: neither skipWaiting nor clientsClaim is set to true', () => {
  expect(source).toMatch(/workbox:\s*\{/);
  expect(source).not.toMatch(/skipWaiting:\s*true/);
  expect(source).not.toMatch(/clientsClaim:\s*true/);
});

test('smoke-fixes R4.1: the page never reloads on its own: no reload call outside the banner handler', () => {
  const banner = readFileSync(new URL('./update-banner.tsx', import.meta.url), 'utf8');
  expect(banner.match(/location\.reload\(/g)).toHaveLength(1);
  for (const file of ['./update-ready.ts', './register-worker.ts', './main.tsx']) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/^\s*\/\/.*$/gm, '');
    expect(text, file).not.toMatch(/location\.reload|location\.href\s*=|\.reload\(\)/);
  }
});
