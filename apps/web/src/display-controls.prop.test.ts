// seal-crack task 6 (R7.1, R7.2, R7.3, R7.4): the text size and language controls show on the start screen only.
// The web test project has no DOM, so the rule is a pure function that the shell calls, tested over any screen id
// and path. Edge values (empty, __proto__, unicode, long strings) are in the arbitraries and the examples list.
import fc from 'fast-check';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { expect, test } from 'vitest';
import { App, showDisplayControls } from './app';

const EDGE = [
  '',
  '__proto__',
  'constructor',
  'gate ',
  'GATE',
  'gate\u0000',
  '\u{1f383}',
  '/judge',
  'x'.repeat(5000),
];

const SCREEN_IDS = [
  'gate',
  'triage',
  'ritual',
  'check',
  'preview',
  'card',
  'packet',
  'seal',
  'finale',
  'board',
];

const idArb = fc.oneof(
  fc.constantFrom(...SCREEN_IDS),
  fc.constantFrom(...EDGE),
  fc.string({ unit: 'binary' }),
);
const pathArb = fc.oneof(
  fc.constantFrom('/', '/judge', '/judge/', '/index.html', ...EDGE),
  fc.string({ unit: 'binary' }),
);

// A reference written from the requirement, not copied from the implementation: the controls show for the start
// screen id and for the empty id before HeroApp reports (first paint), on a path that is not the judge page (the
// judge page is the path /judge, with or without a trailing slash).
const isJudge = (path: string): boolean => path === '/judge' || path === '/judge/';

test('seal-crack R7.1 R7.2: controls render iff the screen is gate or not yet reported, and the path is not /judge', () => {
  fc.assert(
    fc.property(idArb, pathArb, (id, path) => {
      expect(showDisplayControls(id, path)).toBe((id === 'gate' || id === '') && !isJudge(path));
    }),
  );
});

test('seal-crack R7.1 R7.2: fixed examples', () => {
  expect(showDisplayControls('gate', '/')).toBe(true);
  expect(showDisplayControls('gate', '/judge')).toBe(false);
  expect(showDisplayControls('', '/')).toBe(true);
  expect(showDisplayControls('seal', '/')).toBe(false);
  expect(showDisplayControls('', '/judge')).toBe(false);
  expect(showDisplayControls('__proto__', '/')).toBe(false);
});

test('seal-crack R7.2: on the first paint of "/" the controls are in the markup, and on /judge none are', () => {
  const home = renderToStaticMarkup(createElement(App, { pathname: '/' }));
  expect(home).toContain('class="lang"');
  const judge = renderToStaticMarkup(createElement(App, { pathname: '/judge' }));
  expect(judge).not.toContain('class="lang"');
  expect(judge).not.toContain('class="text-size');
  expect(judge).not.toContain('aria-pressed');
});

test('seal-crack R7.4: Home stays on every screen, so the shell does not tie it to the display controls', () => {
  // Home lives in HeroApp, which the shell renders whatever showDisplayControls says.
  const markup = renderToStaticMarkup(createElement(App, { pathname: '/' }));
  expect(markup).toContain('data-testid="helpline"');
});
