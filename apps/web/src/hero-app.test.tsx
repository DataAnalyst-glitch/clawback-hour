// hero-path R1.1, R1.8, R2.1 (task 3.2): HeroApp rendered statically before any click.
// Start state: country India, route gate, no opened session.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { HeroApp } from './hero-app';
import { CATALOGS } from './i18n/catalogs';
import { createTranslator } from './i18n/translate';
import { buildContext } from './ritual/ritual-context';

const EN = CATALOGS.en;

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function render(locale: 'en' | 'te'): string {
  const built = buildContext();
  if (!built.ok) throw new Error('the bundled India pack did not load');
  return renderToStaticMarkup(
    createElement(HeroApp, {
      t: createTranslator(CATALOGS, locale),
      locale,
      context: built.value,
    }),
  );
}

const markup = render('en');

test('hero-path R1.1: the first screen is the Gate, not the ritual start screen', () => {
  expect(markup).toContain(esc(EN['gate.question.title'] ?? ''));
  expect(markup).toContain(esc(EN['gate.answer.yes'] ?? ''));
  expect(markup).toContain(esc(EN['gate.answer.no'] ?? ''));
  expect(markup).not.toContain(esc(EN['ritual.start.cta'] ?? ''));
  expect(markup).not.toContain('ritual-progress');
});

test('hero-path R1.8: the India helpline bar is on the Gate, with the 1930 link', () => {
  expect(markup.match(/data-testid="helpline"/g)).toHaveLength(1);
  expect(markup).toContain('href="tel:1930"');
});

test('hero-path R2.1: the country picker is on the Gate with India checked', () => {
  expect(markup).toContain(esc(EN['picker.label'] ?? ''));
  const checked = [...markup.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/g)].filter((m) =>
    /<input\b[^>]*type="radio"[^>]*\schecked(=""|\s|\/|>)/.test(m[0]),
  );
  expect(checked).toHaveLength(1);
  expect(checked[0]?.[0]).toContain(esc(EN['picker.country.IN'] ?? ''));
});

test('hero-path R1.2: the OTP notice is on the first screen', () => {
  expect(markup).toContain(esc(EN['ritual.notice.otp'] ?? ''));
});

test('hero-path R6.6: the first screen has no form, no inline style and no script', () => {
  expect(markup).not.toContain('<form');
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toMatch(/<script/i);
});

test('hero-path R6.5: the app screen adds no main and no h1 of its own', () => {
  expect(markup).not.toContain('<main');
  expect(markup).not.toContain('<h1');
});

test('hero-path R1.8: the Telugu first screen also shows the Gate and the helpline', () => {
  const te = render('te');
  expect(te).toContain(esc(CATALOGS.te['gate.question.title'] ?? ''));
  expect(te).toContain('href="tel:1930"');
});
