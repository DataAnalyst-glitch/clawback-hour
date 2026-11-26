// seal-crack R7.1 (CI fix, Lighthouse CLS): the screen id is reported before paint, so the first paint already
// shows the start-screen controls. The stand-in renderer runs layout effects like effects, so the order is also
// pinned by reading the source (the id must come from useLayoutEffect, with the cleanup that sets '').
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { showDisplayControls } from './app';
import { HeroApp } from './hero-app';
import { CATALOGS } from './i18n/catalogs';
import { createTranslator } from './i18n/translate';
import { MiniRoot } from './ritual/mini-render.testkit';
import { buildContext } from './ritual/ritual-context';
import { getScreenId, setScreenId } from './screen-context';

vi.mock('react', async (importOriginal) => {
  const kit = await import('./ritual/mini-render.testkit');
  return kit.withMiniHooks(await importOriginal<typeof import('react')>());
});

const built = buildContext();
if (!built.ok) throw new Error('the bundled India pack did not load');

afterEach(() => {
  vi.unstubAllGlobals();
  setScreenId('');
});

test('seal-crack R7.1: first render on "/" with no saved case reports gate, and the controls show', () => {
  const storage = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
  vi.stubGlobal('window', {
    localStorage: storage,
    history: { back: () => undefined, pushState: () => undefined, replaceState: () => undefined },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.stubGlobal('document', {
    visibilityState: 'visible',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    documentElement: { setAttribute: () => undefined },
  });
  const root = new MiniRoot(
    () =>
      createElement(HeroApp, {
        t: createTranslator(CATALOGS, 'en'),
        locale: 'en',
        context: built.value,
      }),
    { effectsFor: (name) => name === 'HeroApp' },
  );
  root.mount();
  expect(getScreenId()).toBe('gate');
  expect(showDisplayControls(getScreenId(), '/')).toBe(true);
  expect(showDisplayControls(getScreenId(), '/judge')).toBe(false);
});

test('seal-crack R7.1: hero-app reports the screen id in a layout effect, with the cleanup', () => {
  const source = readFileSync(new URL('./hero-app.tsx', import.meta.url), 'utf8');
  expect(source).toMatch(
    /useLayoutEffect\(\(\) => \{\s*setScreenId\(screenId\);\s*return \(\) => \{\s*setScreenId\(''\);/,
  );
});
