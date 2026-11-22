// hero-path R2.4, R2.5, R2.6, R2.9, R2.10 (task 3.1): the data-only Preview as markup, with the bundled GB and US packs.
// Text comes from the English catalog and the packs. The date wording is checked by its fixed words only,
// because the date format is the screen's choice.
import { getPack, type Pack } from '@clawback/packs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import type { CountryOption } from './country-list';
import { CountryPreview } from './country-preview';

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

function pack(code: 'IN' | 'GB' | 'US'): Pack {
  const r = getPack(code);
  if (!r.ok) throw new Error(`pack ${code} did not load`);
  return r.value;
}

function render(p: Pack, country: 'GB' | 'US', locale: 'en' | 'te' = 'en'): string {
  return renderToStaticMarkup(
    createElement(CountryPreview, {
      t: createTranslator(CATALOGS, locale),
      locale,
      pack: p,
      country,
      options: OPTIONS,
      onCountry: () => undefined,
      onBack: () => undefined,
    }),
  );
}

/** The fixed words around a {date} placeholder, so the date format stays the screen's choice. */
function around(template: string | undefined): readonly [string, string] {
  const [before = '', after = ''] = (template ?? '').split('{date}');
  return [before, after];
}

const GB = render(pack('GB'), 'GB');
const US = render(pack('US'), 'US');

test('hero-path R2.4: the GB preview shows the label and the explanation', () => {
  expect(GB).toContain(esc(EN['picker.preview.label'] ?? ''));
  expect(GB).toContain(esc(EN['preview.body'] ?? ''));
  expect(EN['picker.preview.label']).toBe('Official sources, data-only preview');
});

test('hero-path R2.5: the GB preview links each verified contact to its source', () => {
  expect(GB).toContain('href="https://www.reportfraud.police.uk/contact-us"');
  expect(
    GB.split('href="https://www.reportfraud.police.uk/contact-us"').length - 1,
  ).toBeGreaterThanOrEqual(2);
  expect(GB).toContain('Report Fraud phone line');
  expect(GB).toContain(esc('Report Fraud (replaced Action Fraud)'));
});

test('hero-path R2.5: the GB preview shows the as-of wording for its items', () => {
  const [before] = around(EN['preview.asOf']);
  expect(before.length).toBeGreaterThan(0);
  expect(GB.split(esc(before)).length - 1).toBeGreaterThanOrEqual(3);
});

test('hero-path R2.5: the GB deadline shows its message, its source link and its effective wording', () => {
  expect(GB).toContain('within 13 months');
  expect(GB).toContain(
    'href="https://www.psr.org.uk/information-for-consumers/app-fraud-reimbursement-protections"',
  );
  const [before, after] = around(EN['preview.effective']);
  expect(GB).toContain(esc(before));
  expect(GB).toContain(esc(after));
  expect(GB).toContain(esc(EN['preview.deadlines.title'] ?? ''));
});

test('hero-path R2.5: the GB preview never shows an item that has no official URL', () => {
  for (const hidden of [
    'connects to your bank',
    'Police Scotland',
    'Forward scam texts',
    'stopscamsuk',
  ]) {
    expect(GB, hidden).not.toContain(hidden);
  }
  expect(GB).not.toContain('Call your bank as soon as you can');
});

test('hero-path R2.10: the GB verified phone helpline is in the helpline bar, with a tel link', () => {
  expect(GB.match(/data-testid="helpline"/g)).toHaveLength(1);
  expect(GB).toContain('href="tel:03001232040"');
  expect(GB).not.toContain('tel:1930');
});

test('hero-path R2.4: the GB preview has no 1930, no ritual step, no progress, no start button', () => {
  expect(GB).not.toContain('1930');
  expect(GB).not.toContain('Call 1930');
  expect(GB).not.toContain('ritual-progress');
  expect(GB).not.toContain(esc(EN['ritual.start.cta'] ?? ''));
  for (const key of [
    'ritual.step.tell.title',
    'ritual.step.callBank.title',
    'ritual.step.saveAck.title',
  ]) {
    const title = pack('GB').messages.en?.[key] ?? pack('US').messages.en?.[key];
    if (title !== undefined) expect(GB, key).not.toContain(esc(title));
  }
});

test('hero-path R2.10: the US preview shows the IC3 link and the bank-card text, and no helpline bar', () => {
  expect(US).toContain('href="https://www.ic3.gov/"');
  expect(US).toContain('Call your bank on the number printed on your card');
  expect(US).toContain(esc(EN['preview.bank.text'] ?? ''));
  expect(US).not.toContain('data-testid="helpline"');
  expect(US).not.toContain('href="tel:');
});

test('hero-path R2.4: the US preview has no 1930, no ritual step and no start button', () => {
  expect(US).not.toContain('1930');
  expect(US).not.toContain('ritual-progress');
  expect(US).not.toContain(esc(EN['ritual.start.cta'] ?? ''));
  expect(US).toContain(esc(EN['picker.preview.label'] ?? ''));
});

test('hero-path R2.5: the US preview does not show the own-bank item, which has no official URL', () => {
  expect(US).not.toContain('Use the number on your card, statement');
});

test('hero-path R2.6: a pack with no verified fact shows the empty text and the Back button', () => {
  const empty: Pack = { ...pack('GB'), contacts: [], deadlines: [] };
  const markup = render(empty, 'GB');
  expect(markup).toContain(esc(EN['preview.empty'] ?? ''));
  expect(markup).toContain(esc(EN['preview.back'] ?? ''));
  expect(markup).not.toContain('data-testid="helpline"');
});

test('hero-path R2.6: facts present means the empty text is not shown', () => {
  expect(GB).not.toContain(esc(EN['preview.empty'] ?? ''));
  expect(US).not.toContain(esc(EN['preview.empty'] ?? ''));
});

test('hero-path R2.5: a pack with a needs-official-url item never shows that item', () => {
  const base = pack('GB');
  const marked: Pack = {
    ...base,
    contacts: [
      ...base.contacts,
      {
        id: 'marker-zed',
        name: 'Marker Contact Zed',
        value: '0000 000 0000',
        type: 'phone',
        purposeKey: 'contact.reportFraudPhone.purpose',
        source: { asOf: '2026-11-15', status: 'needs-official-url' },
      },
    ],
  };
  const markup = render(marked, 'GB');
  expect(markup).not.toContain('Marker Contact Zed');
  expect(markup).not.toContain('0000 000 0000');
  expect(markup).toContain('Report Fraud phone line');
});

test('hero-path R2.4: the Back button and the picker are on the preview, with the country checked', () => {
  expect(GB).toContain(esc(EN['preview.back'] ?? ''));
  expect(GB).toContain(esc(EN['picker.label'] ?? ''));
  const checked = [...GB.matchAll(/<label\b[^>]*>[\s\S]*?<\/label>/g)].filter((m) =>
    /<input\b[^>]*type="radio"[^>]*\schecked(=""|\s|\/|>)/.test(m[0]),
  );
  expect(checked).toHaveLength(1);
  expect(checked[0]?.[0]).toContain(esc(EN['picker.country.GB'] ?? ''));
});

test('hero-path R2.9: in Telugu the English-only GB text has lang="en" and the English-only label', () => {
  const markup = render(pack('GB'), 'GB', 'te');
  expect(markup).toMatch(/lang="en"[^>]*>[^<]*Report to the national fraud service/);
  expect(markup).toContain(esc(CATALOGS.te['preview.englishOnly'] ?? ''));
  expect(CATALOGS.te['preview.englishOnly']).toBeDefined();
});

test('hero-path R2.9: in English there is no English-only label', () => {
  expect(EN['preview.englishOnly']).toBeDefined();
  expect(GB).not.toContain(esc(EN['preview.englishOnly'] ?? ''));
});

test('hero-path R6.6: the preview has no form, no inline style, no script', () => {
  for (const markup of [GB, US]) {
    expect(markup).not.toContain('<form');
    expect(markup).not.toMatch(/\sstyle=/);
    expect(markup).not.toMatch(/<script/i);
    expect(markup).not.toContain('<h1');
    expect(markup.match(/button-primary/g)?.length ?? 0).toBeLessThanOrEqual(1);
  }
});

test('hero-path R2.4: the preview text does not say "safe" and does not promise anything', () => {
  for (const markup of [GB, US]) {
    expect(markup).not.toMatch(/\bsafe\b/i);
    expect(markup).not.toMatch(/guarantee|money back/i);
  }
});
