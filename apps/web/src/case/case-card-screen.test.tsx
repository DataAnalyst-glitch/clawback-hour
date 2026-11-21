// hero-path R3.1, R3.4, R3.5, R3.6, R6.4, R6.6 (task 6.2): the case card as markup, with the bundled India pack.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   <CaseCard t locale pack helpline nextStepId incidentDate onOpenPacket onOpenSeal />   (named export of ./case-card)
//   The screen draws its own helpline bar (ritual/helpline-bar.tsx) and its own Read aloud.
import type { Helpline } from '@clawback/core';
import { getPack, type Pack, type PackDeadline } from '@clawback/packs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { CaseCard } from './case-card';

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

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function render(
  over: {
    pack?: Pack;
    nextStepId?: string | null;
    incidentDate?: string | null;
    locale?: 'en' | 'te';
    withoutStartNew?: boolean;
  } = {},
): string {
  const locale = over.locale ?? 'en';
  return renderToStaticMarkup(
    createElement(CaseCard, {
      t: createTranslator(CATALOGS, locale),
      locale,
      pack: over.pack ?? INDIA,
      helpline: HELPLINE,
      nextStepId: over.nextStepId === undefined ? 'portal-complaint' : over.nextStepId,
      incidentDate: over.incidentDate === undefined ? null : over.incidentDate,
      onOpenPacket: () => undefined,
      onOpenSeal: () => undefined,
      ...(over.withoutStartNew === true ? {} : { onStartNew: () => undefined }),
    }),
  );
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

const WITH_DATE: PackDeadline = {
  id: 'wd-card',
  rule: { workingDays: 3 },
  anchor: 'incident',
  messageKey: 'deadline.bankZeroLiability',
  source: { url: 'https://www.rbi.org.in/example', asOf: '2026-11-01' },
};

test('hero-path R3.1: the card has its title, the next step title and the dates title', () => {
  const markup = render();
  expect(markup).toContain(esc(EN['card.title'] ?? ''));
  expect(markup).toContain(esc(EN['card.next.title'] ?? ''));
  expect(markup).toContain(esc(EN['card.dates.title'] ?? ''));
  expect(markup).toContain(esc(INDIA.messages.en?.['ritual.step.portal.title'] ?? '(missing)'));
  expect(EN['card.title']).toBe('Your case card');
});

test('hero-path R3.2: with no next step the card says no more steps are needed', () => {
  const markup = render({ nextStepId: null });
  expect(markup).toContain(esc(EN['card.next.none'] ?? ''));
  expect(EN['card.next.none']).toBe('No more steps are needed right now.');
  expect(render()).not.toContain(esc(EN['card.next.none'] ?? ''));
});

test('hero-path R3.3: an unknown incident date shows "Not known yet." on the bank-notice row', () => {
  const markup = render({ incidentDate: null });
  expect(markup).toContain(esc(EN['card.date.unknown'] ?? ''));
  expect(EN['card.date.unknown']).toBe('Not known yet.');
  expect(markup).not.toContain('Around ');
});

test('hero-path R3.3 R3.6: a computed date shows the Around wording with the Intl date text', () => {
  const pack: Pack = { ...INDIA, deadlines: [WITH_DATE], holidays: { dates: [] } };
  const expectedDate = new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC' }).format(
    new Date(Date.UTC(2026, 10, 11)),
  );
  const markup = render({ pack, incidentDate: '2026-11-06' });
  expect(markup).toContain(esc((EN['card.date.due'] ?? '').replace('{date}', expectedDate)));
  expect(EN['card.date.due']).toBe('Around {date}');
});

test('hero-path R3.4: the check sentence is beside EVERY date row', () => {
  const sentence = esc(EN['card.date.check'] ?? '');
  expect(EN['card.date.check']).toBe('Check with your bank or the official page.');
  // Bundled pack: two rows (bank-zero-liability, report-1930).
  expect(count(render({ incidentDate: '2026-11-06' }), sentence)).toBe(2);
  expect(count(render({ incidentDate: null }), sentence)).toBe(2);
  const three: Pack = {
    ...INDIA,
    deadlines: [WITH_DATE, { ...WITH_DATE, id: 'b' }, { ...WITH_DATE, id: 'c' }],
    holidays: { dates: [] },
  };
  expect(count(render({ pack: three, incidentDate: '2026-11-06' }), sentence)).toBe(3);
  expect(count(render({ pack: three, incidentDate: null }), sentence)).toBe(3);
});

test('hero-path R3.4: a deadline with a verified URL has a source link, a marked one has none', () => {
  const markup = render({ incidentDate: '2026-11-06' });
  const url = 'https://www.rbi.org.in/Scripts/BS_ViewMasCirculardetails.aspx?id=11040';
  expect(markup).toContain(`href="${esc(url)}"`);
  const list = /<ul\b[^>]*class="card-list"[\s\S]*?<\/ul>/.exec(markup)?.[0] ?? '';
  expect(list).not.toBe('');
  const links = [...list.matchAll(/<a\b[^>]*href="https?:\/\/[^"]*"[^>]*>([^<]*)<\/a>/g)];
  const sourceLinks = links.filter((m) => m[1] === esc(EN['card.source.link'] ?? ''));
  expect(sourceLinks).toHaveLength(1);
  expect(EN['card.source.link']).toBe('Source');
});

test('hero-path R3.3: the asap row shows the pack message and the bank row shows its count', () => {
  const markup = render({ incidentDate: '2026-11-06' });
  expect(markup).toContain(esc(INDIA.messages.en?.['deadline.report1930'] ?? '(missing)'));
  expect(markup).toContain('within 3 working days');
});

test('hero-path R3.5: no countdown, no overdue, no missed, no met-or-missed sentence', () => {
  for (const markup of [render({ incidentDate: null }), render({ incidentDate: '2026-11-06' })]) {
    expect(markup).not.toMatch(/countdown|overdue|missed|expired|days left|time left|\blate\b/i);
    expect(markup).not.toMatch(/\bcandle\b|\bdiya\b/i);
    expect(markup).not.toMatch(/<progress|role="timer"|aria-live="off" data-timer/);
  }
});

test('hero-path R3.1: there are buttons to open the packet and the seal; the packet button is the one content primary', () => {
  const markup = render();
  expect(markup).toContain(esc(EN['card.packet.cta'] ?? ''));
  expect(markup).toContain(esc(EN['card.seal.cta'] ?? ''));
  expect(EN['card.packet.cta']).toBe('Open the complaint packet');
  expect(EN['card.seal.cta']).toBe('Open the case seal');
  // Owner decision: the one-primary rule counts screen content only. The helpline bar (its call link is also
  // button-primary, hero-path R6.4) is excluded. 'Open the complaint packet' is the card's one content primary.
  const barStart = markup.indexOf('<div class="helpline"');
  expect(barStart).toBeGreaterThan(-1);
  const content = markup.slice(0, barStart);
  expect(count(content, 'button-primary')).toBe(1);
  const packetButton =
    /<button\b[^>]*button-primary[^>]*>[\s\S]*?<\/button>/.exec(content)?.[0] ?? '';
  expect(packetButton).toContain(esc(EN['card.packet.cta'] ?? ''));
});

test('hero-path R6.4: the helpline bar is on the card, with "Cannot call? Report online"', () => {
  const markup = render();
  expect(count(markup, 'data-testid="helpline"')).toBe(1);
  expect(markup).toContain('href="tel:1930"');
  expect(markup).toContain(esc(EN['help.noCall.title'] ?? ''));
  expect(EN['help.noCall.title']).toBe('Cannot call? Report online');
});

test('hero-path R3.1: the card has Read aloud', () => {
  expect(render()).toContain(esc(EN['read.button'] ?? ''));
});

test('hero-path R6.5 R6.6: the card has no h1, no main, no form, no inline style, no script', () => {
  const markup = render();
  expect(markup).not.toContain('<h1');
  expect(markup).not.toContain('<main');
  expect(markup).not.toContain('<form');
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toMatch(/<script/i);
});

test('hero-path R3.4: the card never says "safe" or promises a result', () => {
  const markup = render({ incidentDate: '2026-11-06' });
  expect(markup).not.toMatch(/\bsafe\b/i);
  expect(markup).not.toMatch(/guarantee|money back|you must/i);
});

test('hero-path R3.1: in Telugu the card shows the Telugu title and keeps the helpline', () => {
  const markup = render({ locale: 'te' });
  expect(TE['card.title']).toBeDefined();
  expect(markup).toContain(esc(TE['card.title'] ?? ''));
  expect(markup).toContain(esc(TE['card.date.check'] ?? ''));
  expect(markup).toContain('href="tel:1930"');
});

test('hero-path R3.1: a pack text with markup characters is escaped, never injected', () => {
  const evil: Pack = {
    ...INDIA,
    messages: {
      ...INDIA.messages,
      en: { ...INDIA.messages.en, 'ritual.step.portal.title': '<img src=x onerror=alert(1)>' },
    },
  };
  const markup = render({ pack: evil });
  expect(markup).not.toContain('<img');
  expect(markup).toContain('&lt;img');
});

// ui-calm-polish task 1.3 (R3.1): the case card shows "Start a new case" after the seal button.
// Contract (design.md Component 3): CaseCard gets the prop `onStartNew: () => void`; with it the screen shows
// NewCaseControl, whose closed state is one button with the catalog key ritual.newCase.cta. Expected RED until task 3.3.
function buttonLabels(markup: string): string[] {
  return [...markup.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((m) =>
    (m[1] ?? '').replace(/<[^>]*>/g, '').trim(),
  );
}

test('ui-calm-polish R3.1: the case card shows the "Start a new case" button, once, after the seal button', () => {
  const cta = EN['ritual.newCase.cta'];
  expect(cta).toBeTruthy();
  const labels = buttonLabels(render());
  expect(labels.filter((l) => l === esc(cta ?? ''))).toHaveLength(1);
  const sealAt = labels.indexOf(esc(EN['card.seal.cta'] ?? '(missing seal key)'));
  const newAt = labels.indexOf(esc(cta ?? ''));
  expect(sealAt).toBeGreaterThanOrEqual(0);
  expect(newAt).toBeGreaterThan(sealAt);
});

test('ui-calm-polish R3.1: the card button also shows in Telugu', () => {
  const cta = TE['ritual.newCase.cta'];
  expect((cta ?? '').trim().length).toBeGreaterThan(0);
  expect(buttonLabels(render({ locale: 'te' }))).toContain(esc(cta ?? ''));
});

test('ui-calm-polish R3.1: the card shows no new-case button when no handler is given, and keeps its helpline', () => {
  expect(buttonLabels(render({ withoutStartNew: true }))).not.toContain(
    esc(EN['ritual.newCase.cta'] ?? '(missing)'),
  );
  expect(count(render(), 'data-testid="helpline"')).toBe(1);
});
