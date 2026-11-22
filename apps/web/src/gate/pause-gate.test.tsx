// hero-path R1.1, R1.6, R1.8, R2.1 (task 1.2): the Pause Gate as markup. Text comes from the English catalog.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import type { CountryOption } from '../country/country-list';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { PauseGate } from './pause-gate';

const EN = CATALOGS.en;
const OPTIONS: readonly CountryOption[] = [
  { code: 'IN', full: true },
  { code: 'GB', full: false },
  { code: 'US', full: false },
];

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function render(locale: 'en' | 'te' = 'en', country: 'IN' | 'GB' | 'US' = 'IN'): string {
  return renderToStaticMarkup(
    createElement(PauseGate, {
      t: createTranslator(CATALOGS, locale),
      country,
      options: OPTIONS,
      onCountry: () => undefined,
      onYes: () => undefined,
      onNo: () => undefined,
    }),
  );
}

function buttonTags(markup: string): string[] {
  return [...markup.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map((m) => m[0]);
}

// ui-final-polish R2.2 (task 1.2): a country is a radio card; the checked card is the chosen country.
function checkedCards(markup: string): string[] {
  return [...markup.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/g)]
    .map((m) => m[0])
    .filter((card) => /<input\b[^>]*type="radio"[^>]*\schecked(=""|\s|\/|>)/.test(card));
}

test('hero-path R1.1: the question and the two answers are shown', () => {
  const markup = render();
  expect(EN['gate.question.title']).toBe('Have you already sent money, an OTP or a code?');
  expect(markup).toContain(esc(EN['gate.question.title'] ?? ''));
  expect(markup).toContain(esc(EN['gate.answer.yes'] ?? ''));
  expect(markup).toContain(esc(EN['gate.answer.no'] ?? ''));
  expect(EN['gate.answer.yes']).toBe('Yes, I have');
  expect(EN['gate.answer.no']).toBe('No, not yet');
});

test('hero-path R1.1: the yes and no answers are buttons', () => {
  const tags = buttonTags(render());
  const yes = esc(EN['gate.answer.yes'] ?? '');
  const no = esc(EN['gate.answer.no'] ?? '');
  expect(tags.some((b) => b.includes(yes) && b.includes('type="button"'))).toBe(true);
  expect(tags.some((b) => b.includes(no) && b.includes('type="button"'))).toBe(true);
});

test('hero-path R1.2: the OTP notice is shown, word for word', () => {
  const markup = render();
  expect(markup).toContain('We never ask for your OTP, PIN or password.');
  expect(markup).toContain(esc(EN['ritual.notice.otp'] ?? ''));
});

test('hero-path R2.1: the picker is on the Gate with India pressed first', () => {
  const markup = render();
  expect(markup).toContain(esc(EN['picker.label'] ?? ''));
  for (const code of ['IN', 'GB', 'US'] as const) {
    expect(markup).toContain(esc(EN[`picker.country.${code}`] ?? ''));
  }
  const checked = checkedCards(markup);
  expect(checked).toHaveLength(1);
  expect(checked[0]).toContain(esc(EN['picker.country.IN'] ?? ''));
});

test('hero-path R2.1: the selected country is the one radio that is checked', () => {
  const checked = checkedCards(render('en', 'GB'));
  expect(checked).toHaveLength(1);
  expect(checked[0]).toContain(esc(EN['picker.country.GB'] ?? ''));
});

test('hero-path R1.6: the Gate English text has no "safe", no form, no inline style', () => {
  const markup = render();
  expect(markup).not.toMatch(/\bsafe\b/i);
  expect(markup).not.toContain('<form');
  expect(markup).not.toMatch(/\sstyle=/);
});

test('hero-path R6.4: the Gate has at most one primary button and no h1', () => {
  const markup = render();
  expect(markup.match(/button-primary/g)?.length ?? 0).toBeLessThanOrEqual(1);
  expect(markup).not.toContain('<h1');
});

test('hero-path R1.1: the Telugu Gate shows the Telugu question', () => {
  const markup = render('te');
  expect(markup).toContain(esc(CATALOGS.te['gate.question.title'] ?? ''));
  expect(markup).toContain(esc(CATALOGS.te['gate.answer.yes'] ?? ''));
});

test('hero-path R1.1: the Gate does not show the ritual start button or any step', () => {
  const markup = render();
  expect(markup).not.toContain(esc(EN['ritual.start.cta'] ?? ''));
  expect(markup).not.toContain('ritual-progress');
});
