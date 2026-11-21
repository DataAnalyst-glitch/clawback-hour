// ui-final-polish task 1.7 (R8.3, R8.4, R8.5): the Install app button. Expected RED until task 3.8
// (./install-button does not exist yet).
// Contract (design.md C8, assumptions flagged in the task note): `InstallButton({ t, canInstall, standalone, onInstall })`
// renders nothing when canInstall is false or standalone is true; otherwise an Outline_Button (class button-secondary,
// never button-primary) with the text install.cta and the hint install.hint. The shell (app.tsx) draws it in the
// footer area, after the footer notice. The Gate, the ritual steps and HeroApp never import or draw it.
// There is no DOM library, so the component is checked as static markup and by reading source files.
// **Validates: Requirements 8.3, 8.4, 8.5**
import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { App } from './app';
import { CATALOGS } from './i18n/catalogs';
import { createTranslator } from './i18n/translate';
import { InstallButton } from './install-button';

const EN = createTranslator(CATALOGS, 'en');
const SRC = fileURLToPath(new URL('.', import.meta.url));

function render(props: { canInstall: boolean; standalone?: boolean }): string {
  return renderToStaticMarkup(
    createElement(InstallButton, { t: EN, onInstall: () => undefined, ...props }),
  );
}

test('ui-final-polish R8.3: with an offer the button "Install app" shows, as an Outline_Button', () => {
  const markup = render({ canInstall: true });
  expect(markup).toContain(EN('install.cta'));
  expect(EN('install.cta')).toBe('Install app');
  expect(markup).toMatch(/<button\b[^>]*class="[^"]*\bbutton-secondary\b/);
  expect(markup).not.toContain('button-primary');
  expect(markup).toContain(EN('install.hint'));
});

test('ui-final-polish R8.3: with no offer, nothing is drawn', () => {
  expect(render({ canInstall: false })).toBe('');
});

test('ui-final-polish R8.3: in standalone mode (already installed) nothing is drawn even with an offer', () => {
  expect(render({ canInstall: true, standalone: true })).toBe('');
});

function clickHandlers(node: ReactNode): (() => void)[] {
  const found: (() => void)[] = [];
  const walk = (item: ReactNode): void => {
    if (Array.isArray(item)) {
      item.forEach(walk);
      return;
    }
    if (!isValidElement(item)) return;
    const props = (item as ReactElement<Record<string, unknown>>).props;
    if (typeof props['onClick'] === 'function') found.push(props['onClick'] as () => void);
    walk(props['children'] as ReactNode);
  };
  walk(node);
  return found;
}

test('ui-final-polish R8.4: one tap calls onInstall once', () => {
  let calls = 0;
  const tree = InstallButton({
    t: EN,
    canInstall: true,
    onInstall: () => {
      calls += 1;
    },
  });
  const handlers = clickHandlers(tree);
  expect(handlers).toHaveLength(1);
  handlers[0]?.();
  expect(calls).toBe(1);
});

test('ui-final-polish R8.3: the Install app text is a catalog key in en and te, with no hard-coded string', () => {
  const keysOnly = createTranslator({ en: {}, te: {} }, 'en');
  const markup = renderToStaticMarkup(
    createElement(InstallButton, { t: keysOnly, canInstall: true, onInstall: () => undefined }),
  );
  const texts = markup
    .replace(/<svg[\s\S]*?<\/svg>/g, '')
    .split(/<[^>]*>/)
    .map((s) => s.trim())
    .filter((s) => s !== '');
  expect(texts.length).toBeGreaterThan(0);
  for (const text of texts) expect(text, text).toMatch(/^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)+$/);
  expect(CATALOGS.te['install.cta']).toBeTruthy();
});

/** Non-test .ts and .tsx files under a folder of src, or the one file when given a file path. */
function sources(rel: string): string[] {
  const full = join(SRC, rel);
  if (statSync(full).isFile()) return [full];
  return readdirSync(full, { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && !/testkit/.test(f))
    .map((f) => join(full, f));
}

test('ui-final-polish R8.5: the Gate, the ritual steps and HeroApp never import or use the Install button', () => {
  const files = [...sources('hero-app.tsx'), ...sources('gate'), ...sources('ritual')];
  expect(files.length).toBeGreaterThan(3);
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    expect(text, file).not.toMatch(
      /install-button|use-install-prompt|install-capture|install\.cta|InstallButton/,
    );
  }
});

test('ui-final-polish R8.5: the first screen (the Gate) shows no Install app button', () => {
  const markup = renderToStaticMarkup(createElement(App));
  expect(markup).not.toContain(EN('install.cta'));
});

test('ui-final-polish R8.3: the shell footer draws the button, after the footer notice and before nothing in a screen', () => {
  const shell = readFileSync(join(SRC, 'app.tsx'), 'utf8');
  expect(shell).toMatch(/from '\.\/install-button'/);
  const notice = shell.indexOf('footer-notice');
  const button = shell.indexOf('<InstallButton');
  expect(notice).toBeGreaterThan(-1);
  expect(button).toBeGreaterThan(notice);
});

test('ui-final-polish R8.3: main.tsx imports install-capture first, so an early offer is not missed', () => {
  const main = readFileSync(join(SRC, 'main.tsx'), 'utf8');
  const firstImport = /^\s*import\s[^;]*?from\s+'([^']+)'|^\s*import\s+'([^']+)'/m.exec(main);
  const target = firstImport?.[1] ?? firstImport?.[2];
  expect(target).toBe('./install-capture');
});
