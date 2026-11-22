// ui-calm-polish R1.1, R1.4 (task 1.1): themeFor picks the night theme only for the judge board path, and App
// sets and clears data-theme on html. Assumed: ./theme exports themeFor(pathname): 'light' | 'night'; App sets the
// attribute with setAttribute in a useLayoutEffect and removes it on cleanup (design Component 1).
// No DOM library exists in this project, so React's useLayoutEffect is replaced by a small recorder and document
// by a fake html element; App itself renders for real.
import fc from 'fast-check';
import { createElement, type EffectCallback } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { App } from './app';
import { themeFor } from './theme';

const layout = vi.hoisted(() => ({
  cleanups: [] as Array<() => void>,
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useLayoutEffect: (effect: EffectCallback) => {
      const cleanup = effect();
      if (typeof cleanup === 'function') layout.cleanups.push(cleanup);
    },
  };
});

// The reference is written here, not copied from the code.
const reference = (path: string): 'light' | 'night' =>
  path === '/judge' || path === '/judge/' ? 'night' : 'light';

const EDGE: readonly string[] = [
  '',
  '/',
  '/judge',
  '/judge/',
  '/Judge',
  '/judge//',
  '/judge/x',
  ' /judge',
  '/judge\u200B',
  '__proto__',
  'constructor',
  '/__proto__',
  '-0',
  'NaN',
  'Infinity',
  '\u{1F383}',
  '/judge'.repeat(10_000),
];

const paths = fc.oneof(
  fc.constantFrom(...EDGE),
  fc.string(),
  fc.string({ unit: 'binary' }),
  fc.tuple(fc.string(), fc.constantFrom('/judge', '/judge/')).map(([a, b]) => a + b),
  fc.tuple(fc.constantFrom('/judge', '/judge/'), fc.string()).map(([a, b]) => a + b),
);

test('ui-calm-polish R1.4: themeFor("/judge") is night and themeFor("/") is light', () => {
  expect(themeFor('/judge')).toBe('night');
  expect(themeFor('/judge/')).toBe('night');
  expect(themeFor('/')).toBe('light');
});

test('ui-calm-polish R1.1 R1.4: Feature: ui-calm-polish, Property 1 (theme choice): themeFor agrees with the reference for any string', () => {
  fc.assert(
    fc.property(paths, (path) => {
      expect(themeFor(path)).toBe(reference(path));
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R1.4: fixed examples keep their answer', () => {
  for (const path of EDGE)
    expect(themeFor(path), JSON.stringify(path.slice(0, 20))).toBe(reference(path));
}, 60_000);

interface FakeHtml {
  readonly attrs: Map<string, string>;
  lang: string;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  getAttribute(name: string): string | null;
}

function makeHtml(): FakeHtml {
  const attrs = new Map<string, string>();
  return {
    attrs,
    lang: 'en',
    setAttribute: (n, v) => void attrs.set(n, v),
    removeAttribute: (n) => void attrs.delete(n),
    getAttribute: (n) => attrs.get(n) ?? null,
  };
}

let html: FakeHtml;

beforeEach(() => {
  layout.cleanups.length = 0;
  html = makeHtml();
  // useInputFocusFlag (task 3.4) adds and removes focus listeners on document; no-ops are enough here.
  vi.stubGlobal('document', {
    documentElement: html,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('ui-calm-polish R1.4: App on /judge sets data-theme="night" on html and removes it on cleanup', () => {
  renderToStaticMarkup(createElement(App, { pathname: '/judge' }));
  expect(html.getAttribute('data-theme')).toBe('night');
  for (const cleanup of layout.cleanups) cleanup();
  expect(html.getAttribute('data-theme')).toBeNull();
});

test('ui-calm-polish R1.1: App on the victim path leaves html without the night theme', () => {
  renderToStaticMarkup(createElement(App, { pathname: '/' }));
  expect(html.getAttribute('data-theme')).not.toBe('night');
  for (const cleanup of layout.cleanups) cleanup();
  expect(html.getAttribute('data-theme')).not.toBe('night');
});

test('ui-calm-polish R1.1 R1.4: leaving /judge for a victim path removes the attribute', () => {
  renderToStaticMarkup(createElement(App, { pathname: '/judge' }));
  for (const cleanup of layout.cleanups) cleanup();
  layout.cleanups.length = 0;
  renderToStaticMarkup(createElement(App, { pathname: '/' }));
  expect(html.getAttribute('data-theme')).not.toBe('night');
});
