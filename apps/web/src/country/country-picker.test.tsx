// hero-path R2.1, R2.2 (task 3.1): the country picker as markup (the web test project has no DOM).
// Expected text is read from the English catalog, not typed here.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import type { CountryOption } from './country-list';
import { CountryPicker } from './country-picker';

const EN = CATALOGS.en;
const t = createTranslator(CATALOGS, 'en');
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

function render(value: 'IN' | 'GB' | 'US', options: readonly CountryOption[] = OPTIONS): string {
  return renderToStaticMarkup(
    createElement(CountryPicker, { t, value, options, onChange: () => undefined }),
  );
}

// ui-final-polish R2.2 (task 1.2): a country is now a radio card, a label that holds an input[type=radio].
// `attrs` are the attributes of that radio input, `inner` is the text of the card.
interface ButtonInfo {
  readonly attrs: string;
  readonly inner: string;
}

function buttons(markup: string): ButtonInfo[] {
  return [...markup.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/g)].flatMap((m) => {
    const inner = m[1] ?? '';
    const input = /<input\b([^>]*type="radio"[^>]*)\/?>/.exec(inner);
    return input === null ? [] : [{ attrs: input[1] ?? '', inner }];
  });
}

function buttonFor(markup: string, code: 'IN' | 'GB' | 'US'): ButtonInfo {
  const label = esc(EN[`picker.country.${code}`] ?? '');
  const found = buttons(markup).find((b) => b.inner.includes(label));
  expect(found, code).toBeDefined();
  return found ?? { attrs: '', inner: '' };
}

test('hero-path R2.1: three buttons are labelled India, United Kingdom and United States', () => {
  const markup = render('IN');
  expect(buttons(markup)).toHaveLength(3);
  for (const code of ['IN', 'GB', 'US'] as const) buttonFor(markup, code);
  expect(EN['picker.country.IN']).toBe('India');
  expect(EN['picker.country.GB']).toBe('United Kingdom');
  expect(EN['picker.country.US']).toBe('United States');
});

test('hero-path R2.1: the buttons are in the order India, United Kingdom, United States', () => {
  const markup = render('IN');
  const at = (code: 'IN' | 'GB' | 'US') => markup.indexOf(esc(EN[`picker.country.${code}`] ?? ''));
  expect(at('IN')).toBeGreaterThanOrEqual(0);
  expect(at('IN')).toBeLessThan(at('GB'));
  expect(at('GB')).toBeLessThan(at('US'));
});

test('hero-path R2.1: the buttons sit in a group labelled by picker.label', () => {
  const markup = render('IN');
  expect(markup).toContain(esc(EN['picker.label'] ?? ''));
  expect(markup).toMatch(/role="radiogroup"/);
});

test.each(['IN', 'GB', 'US'] as const)(
  'hero-path R2.1: only %s is checked when it is selected',
  (value) => {
    const markup = render(value);
    expect(markup).not.toContain('aria-pressed');
    for (const code of ['IN', 'GB', 'US'] as const) {
      const attrs = buttonFor(markup, code).attrs;
      expect(/\schecked(=""|\s|$)/.test(` ${attrs}`), `${code} checked`).toBe(code === value);
      expect(attrs.includes(`value="${code}"`), `${code} value`).toBe(true);
    }
  },
);

test('hero-path R2.2: the preview label shows for GB and US, and not for IN', () => {
  const markup = render('IN');
  const preview = esc(EN['picker.preview.label'] ?? '');
  expect(markup.split(preview).length - 1).toBe(2);
  expect(markup.split(esc(EN['picker.full.label'] ?? '')).length - 1).toBe(1);
});

test('hero-path R2.2: the labels follow the full flag, not the country code', () => {
  const options: readonly CountryOption[] = [
    { code: 'IN', full: false },
    { code: 'GB', full: true },
    { code: 'US', full: false },
  ];
  const markup = render('GB', options);
  expect(markup.split(esc(EN['picker.preview.label'] ?? '')).length - 1).toBe(2);
  expect(markup.split(esc(EN['picker.full.label'] ?? '')).length - 1).toBe(1);
});

test('hero-path R6.4: the picker has no form, no inline style and one h1 at most', () => {
  const markup = render('GB');
  expect(markup).not.toContain('<form');
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toContain('<h1');
  expect(markup.match(/button-primary/g)?.length ?? 0).toBeLessThanOrEqual(1);
});

test('hero-path R2.2: the Telugu picker uses the Telugu labels', () => {
  const te = createTranslator(CATALOGS, 'te');
  const markup = renderToStaticMarkup(
    createElement(CountryPicker, {
      t: te,
      value: 'IN',
      options: OPTIONS,
      onChange: () => undefined,
    }),
  );
  expect(markup).toContain(esc(CATALOGS.te['picker.country.IN'] ?? ''));
  expect(markup).toContain(esc(CATALOGS.te['picker.preview.label'] ?? ''));
});
