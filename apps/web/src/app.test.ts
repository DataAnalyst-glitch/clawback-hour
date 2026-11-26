// golden-hour-ritual tasks 3.2 and 3.3 (R1.1, R1.3, R1.4): the app rendered statically, before any click.
// The web test project has no DOM, so this checks the first screen as markup. The shell keeps one main and one h1.
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { expect, test } from 'vitest';
import { App, PRODUCT_NAME } from './app';
import { CATALOGS } from './i18n/catalogs';

const markup = renderToStaticMarkup(createElement(App));

test('foundation R13.1: one main and one h1 with the product name', () => {
  expect(markup.match(/<main[ >]/g)).toHaveLength(1);
  expect(markup.match(/<h1[ >]/g)).toHaveLength(1);
  expect(markup).toContain(`<h1>${PRODUCT_NAME}</h1>`);
});

test('golden-hour-ritual R1.3: the first screen has a one-tap helpline link to 1930, from the pack', () => {
  expect(markup).toContain('href="tel:1930"');
  expect(markup).toContain('data-testid="helpline"');
});

// Flagged change, not a weakening (hero-path owner decision 5): the first screen is now the Pause Gate, so the
// expectation for the ritual start button moves to the Gate's yes button. The OTP and footer expectations stay.
test('hero-path R1.1: the first screen is the Pause Gate with its yes button, the OTP notice and the footer notice', () => {
  expect(markup).toContain(CATALOGS.en['gate.answer.yes']);
  expect(markup).toContain(CATALOGS.en['ritual.notice.otp']);
  expect(markup).toContain(CATALOGS.en['ritual.notice.footer']);
});

test('hero-path R1.1: the first screen shows the Gate question and not the ritual start button', () => {
  expect(markup).toContain(CATALOGS.en['gate.question.title']);
  expect(markup).not.toContain(CATALOGS.en['ritual.start.cta']);
});

test('golden-hour-ritual R1.4: the first screen has no progress counter, timer, candle or countdown', () => {
  expect(markup).not.toContain('ritual-progress');
  expect(markup).not.toMatch(/timer|countdown|candle/i);
});

// seal-crack R7.1 R7.2: the controls show from the first paint on the start screen (an empty screen id counts, see
// showDisplayControls), so the static render of "/" includes the language buttons, and /judge has none.
test('seal-crack R7.2: the static first render of "/" shows the language buttons', () => {
  expect(markup).toContain('lang="te"');
  expect(markup).toContain('aria-pressed');
});

test('seal-crack R7.2: the static first render of /judge shows no language buttons', () => {
  const judgeMarkup = renderToStaticMarkup(createElement(App, { pathname: '/judge' }));
  expect(judgeMarkup).not.toContain('lang="te"');
  expect(judgeMarkup).not.toContain('aria-pressed');
});

test('foundation R13.1: the markup holds no inline style and no script', () => {
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toMatch(/<script/i);
});
