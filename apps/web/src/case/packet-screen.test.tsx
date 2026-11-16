// hero-path R4.1 to R4.6, R6.4, R6.6 (task 7.2): the complaint packet screen as markup, with the India pack.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   <PacketScreen t pack helpline rows copied failed onCopy onBack />   (named export of ./packet-screen)
//   rows: readonly PacketEntry[] from packetRows (the screen does no filtering of its own);
//   copied / failed: the caseField whose copy just worked / just failed, or null;
//   onCopy(caseField): called by the copy button. The parent copies with copyText and the adapter clipboard.
// The state that holds copied and failed lives outside this file, so the markup test sets it directly.
import type { Helpline } from '@clawback/core';
import { getPack, type Pack } from '@clawback/packs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { reportOnline } from '../help/report-online';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import type { Details } from '../ritual/details';
import { packetRows, type PacketEntry } from './packet-rows';
import { PacketScreen } from './packet-screen';

const EN = CATALOGS.en;
const TE = CATALOGS.te;
const HELPLINE: Helpline = {
  label: 'National Cyber Crime Helpline',
  number: '1930',
  sourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441',
  asOf: '2026-02-11',
};

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const INDIA: Pack = loaded.value;

const DETAILS: Details = {
  bankOrApp: { value: 'Example Bank', status: 'confirmed' },
  reference: { value: '123456789012', status: 'confirmed' },
  amount: { value: '5,000', status: 'confirmed' },
};

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function render(
  rows: readonly PacketEntry[],
  over: { copied?: string | null; failed?: string | null; locale?: 'en' | 'te' } = {},
): string {
  return renderToStaticMarkup(
    createElement(PacketScreen, {
      t: createTranslator(CATALOGS, over.locale ?? 'en'),
      pack: INDIA,
      helpline: HELPLINE,
      rows,
      copied: over.copied ?? null,
      failed: over.failed ?? null,
      onCopy: () => undefined,
      onBack: () => undefined,
    }),
  );
}

function strip(html: string): string {
  return html.replace(/<[^>]*>/g, '').trim();
}

function buttons(markup: string): { attrs: string; text: string }[] {
  return [...markup.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map((m) => ({
    attrs: m[1] ?? '',
    text: strip(m[2] ?? ''),
  }));
}

// The packet section only. The shared help block (D116) sits outside it and has its own tests.
function packetSection(markup: string): string {
  const section = /<section\b[^>]*aria-labelledby="packet-title"[\s\S]*?<\/section>/;
  return section.exec(markup)?.[0] ?? '';
}

function copyButtons(markup: string) {
  return buttons(packetSection(markup)).filter((b) => b.text.startsWith('Copy '));
}

const ROWS = packetRows(INDIA, DETAILS, 'ACK-77-AB');
const WITH_VALUE = ROWS.filter((r) => r.value !== null);
const TO_FILL = ROWS.filter((r) => r.value === null);

test('hero-path R4.1: the screen has its title, the hint and one entry per packet field', () => {
  const markup = render(ROWS);
  expect(markup).toContain(esc(EN['packet.title'] ?? ''));
  expect(markup).toContain(esc(EN['packet.hint'] ?? ''));
  expect(EN['packet.hint']).toBe(
    'Copy each value into the official form yourself. We never send anything for you.',
  );
  for (const row of ROWS) expect(markup, row.portalField).toContain(esc(row.portalField));
});

test('hero-path R4.2: the fixture has both kinds of entry', () => {
  expect(WITH_VALUE.length).toBeGreaterThanOrEqual(3);
  expect(TO_FILL.length).toBeGreaterThanOrEqual(1);
});

test('hero-path R4.2: an entry with no value shows "To fill" and has no copy button', () => {
  const markup = render(ROWS);
  expect(EN['packet.toFill']).toBe('To fill');
  expect(markup.split(esc(EN['packet.toFill'] ?? '')).length - 1).toBe(TO_FILL.length);
  for (const row of TO_FILL) {
    const label = esc((EN['packet.copy'] ?? '').replace('{field}', row.portalField));
    expect(markup, row.portalField).not.toContain(label);
  }
});

test('hero-path R4.3: one copy button per entry that has a value, none for the others', () => {
  const markup = render(ROWS);
  expect(copyButtons(markup)).toHaveLength(WITH_VALUE.length);
  expect(EN['packet.copy']).toBe('Copy {field}');
});

test('hero-path R4.3: every copy button name starts with its visible text (label in name)', () => {
  const markup = render(ROWS);
  for (const row of WITH_VALUE) {
    const visible = (EN['packet.copy'] ?? '').replace('{field}', row.portalField);
    const button = copyButtons(markup).find((b) => b.text === esc(visible) || b.text === visible);
    expect(button, row.portalField).toBeDefined();
    const label = /\saria-label="([^"]*)"/.exec(button?.attrs ?? '');
    if (label !== null) expect(label[1]?.startsWith(esc(visible))).toBe(true);
    expect(button?.attrs).not.toMatch(/aria-labelledby/);
  }
});

test('hero-path R4.1: each value is visible as text next to its button', () => {
  const markup = render(ROWS);
  for (const row of WITH_VALUE) expect(markup).toContain(esc(row.value ?? ''));
});

test('hero-path R4.3: when copying failed the code and the calm text show, and the value stays', () => {
  const markup = render(ROWS, { failed: 'amount' });
  expect(markup).toContain(esc(EN['packet.error.E-COPY-FAILED'] ?? ''));
  expect(markup).toContain('E-COPY-FAILED');
  expect(markup).toContain('5,000');
  expect(EN['packet.error.E-COPY-FAILED']).toBe(
    'Copying did not work. Select the text and copy it yourself.',
  );
  expect(render(ROWS)).not.toContain('E-COPY-FAILED');
  expect(render(ROWS)).not.toContain(esc(EN['packet.error.E-COPY-FAILED'] ?? ''));
});

test('hero-path R4.3: the failure text is the same in Telugu and keeps the code', () => {
  const markup = render(ROWS, { failed: 'amount', locale: 'te' });
  expect(TE['packet.error.E-COPY-FAILED']).toBeDefined();
  expect(markup).toContain(esc(TE['packet.error.E-COPY-FAILED'] ?? ''));
  expect(markup).toContain('E-COPY-FAILED');
});

test('hero-path R4.3: after a copy the "Copied" text shows, and not before', () => {
  expect(EN['packet.copied']).toBe('Copied');
  expect(render(ROWS, { copied: 'amount' })).toContain(esc(EN['packet.copied'] ?? ''));
  expect(render(ROWS)).not.toContain(esc(EN['packet.copied'] ?? ''));
});

test('hero-path R4.5: the portal link is a plain link to the official portal and not a button', () => {
  const markup = render(ROWS);
  const report = reportOnline(INDIA);
  expect(report).not.toBeNull();
  const url = report?.url ?? '';
  const portal = [...markup.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].find(
    (m) => strip(m[2] ?? '') === esc(EN['packet.portal.link'] ?? ''),
  );
  expect(portal).toBeDefined();
  expect(portal?.[1]).toContain(`href="${esc(url)}"`);
  expect(portal?.[1]).not.toMatch(/onclick|role="button"|download/);
  if (/target="_blank"/.test(portal?.[1] ?? '')) expect(portal?.[1]).toMatch(/rel="[^"]*noopener/);
  expect(EN['packet.portal.link']).toBe('Open the official portal');
});

test('hero-path R4.5: nothing on the screen submits, posts or sends', () => {
  const markup = render(ROWS, { failed: 'amount' });
  expect(markup).not.toContain('<form');
  expect(markup).not.toMatch(/type="submit"/);
  expect(markup).not.toMatch(/<input/);
  expect(packetSection(markup)).not.toBe('');
  expect(packetSection(markup)).not.toMatch(/\bsubmit\b|\bfile now\b|\bsend it\b/i);
  const help = /<details\b[^>]*help-details[\s\S]*?<\/details>/.exec(markup)?.[0] ?? '';
  expect(help).toContain('never send');
});

test('hero-path R4.6: the packet has no share button', () => {
  const names = buttons(render(ROWS)).map((b) => b.text.toLowerCase());
  for (const name of names) expect(name).not.toMatch(/share|whatsapp|email|upload/);
});

test('hero-path R4.4: a value that was withheld by packetRows never shows', () => {
  const rows = packetRows(
    INDIA,
    { beneficiary: { value: '4111 1111 1111 1111', status: 'confirmed' } },
    undefined,
  );
  expect(render(rows)).not.toContain('4111');
});

test('hero-path R6.4: the screen has the helpline bar, "Cannot call? Report online" and Read aloud', () => {
  const markup = render(ROWS);
  expect(markup.split('data-testid="helpline"').length - 1).toBe(1);
  expect(markup).toContain('href="tel:1930"');
  expect(markup).toContain(esc(EN['help.noCall.title'] ?? ''));
  expect(markup).toContain(esc(EN['read.button'] ?? ''));
  expect(markup.split('button-primary').length - 1).toBeLessThanOrEqual(1);
});

test('hero-path R6.4: there is a way back to the case card', () => {
  expect(EN['card.back']).toBe('Back to your case card');
  expect(buttons(render(ROWS)).some((b) => b.text === esc(EN['card.back'] ?? ''))).toBe(true);
});

test('hero-path R6.5 R6.6: no h1, no main, no inline style, no script', () => {
  const markup = render(ROWS);
  expect(markup).not.toContain('<h1');
  expect(markup).not.toContain('<main');
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toMatch(/<script/i);
});

test('hero-path R4.1: a value with markup characters is escaped and never injected', () => {
  const rows: readonly PacketEntry[] = [
    { portalField: 'Field <b>', caseField: 'amount', value: '<img src=x onerror=alert(1)>' },
  ];
  const markup = render(rows);
  expect(markup).not.toContain('<img');
  expect(markup).not.toContain('<b>');
  expect(markup).toContain('&lt;img');
});

test('hero-path R4.1: an empty packet shows no copy button and does not fail', () => {
  const markup = render([]);
  expect(copyButtons(markup)).toHaveLength(0);
  expect(markup).toContain(esc(EN['packet.title'] ?? ''));
});

test('hero-path R4.1: the packet never says "safe" and never promises a result', () => {
  const markup = render(ROWS);
  expect(markup).not.toMatch(/\bsafe\b/i);
  expect(markup).not.toMatch(/guarantee|money back|you must/i);
});
