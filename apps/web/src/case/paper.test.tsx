// ui-final-polish R6.1 to R6.3 (task 1.6): the Paper_Card class on the Case_Card and the Packet,
// and the Seal_Stamp on the Seal screen. Markup tests, same pattern as the neighbouring case screen tests.
import { appendEvent, type CaseLog, type EventDraft, type Helpline } from '@clawback/core';
import { getPack, type Pack } from '@clawback/packs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import type { Details } from '../ritual/details';
import { CaseCard } from './case-card';
import { packetRows } from './packet-rows';
import { PacketScreen } from './packet-screen';
import { SealScreen } from './seal-screen';
import { sealView, type SealView } from './seal-view';
import { runTamperDemo } from './tamper-copy';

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

const DRAFTS: readonly EventDraft[] = [
  { id: 'open-1', type: 'CASE_OPENED', payload: { country: 'IN', packVersion: '1.0.0' } },
  { id: 'step-tell', type: 'STEP_COMPLETED', payload: { stepId: 'tell' } },
];

function build(): CaseLog {
  let log: CaseLog = [];
  DRAFTS.forEach((draft, index) => {
    const next = appendEvent(log, draft, 1000 + index);
    if (!next.ok) throw new Error('fixture refused');
    log = next.value;
  });
  return log;
}

const LOG = build();
const GOOD: SealView = sealView(LOG);
const BAD: SealView = sealView(LOG.map((e, i) => (i === 1 ? { ...e, at: e.at + 1 } : e)));

function renderCard(locale: 'en' | 'te' = 'en'): string {
  return renderToStaticMarkup(
    createElement(CaseCard, {
      t: createTranslator(CATALOGS, locale),
      locale,
      pack: INDIA,
      helpline: HELPLINE,
      nextStepId: 'portal-complaint',
      incidentDate: null,
      onOpenPacket: () => undefined,
      onOpenSeal: () => undefined,
      onStartNew: () => undefined,
    }),
  );
}

function renderPacket(): string {
  return renderToStaticMarkup(
    createElement(PacketScreen, {
      t: createTranslator(CATALOGS, 'en'),
      pack: INDIA,
      helpline: HELPLINE,
      rows: packetRows(INDIA, DETAILS, 'ACK-77-AB'),
      copied: null,
      failed: null,
      onCopy: () => undefined,
      onBack: () => undefined,
    }),
  );
}

function renderSeal(
  view: SealView,
  over: { checked?: boolean; demo?: boolean; locale?: 'en' | 'te' } = {},
): string {
  return renderToStaticMarkup(
    createElement(SealScreen, {
      t: createTranslator(CATALOGS, over.locale ?? 'en'),
      pack: INDIA,
      helpline: HELPLINE,
      view,
      checked: over.checked ?? false,
      demo: over.demo === true ? runTamperDemo(LOG) : null,
      onCheck: () => undefined,
      onDemo: () => undefined,
      onBack: () => undefined,
    }),
  );
}

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

/** Opening tags whose class list holds the exact class name. */
function tagsWithClass(markup: string, name: string): string[] {
  return [...markup.matchAll(/<[a-z][^>]*\sclass="([^"]*)"[^>]*>/g)]
    .filter((m) => (m[1] ?? '').split(/\s+/).includes(name))
    .map((m) => m[0]);
}

test('ui-final-polish R6.1: the Case_Card carries the paper class', () => {
  expect(tagsWithClass(renderCard(), 'paper').length).toBeGreaterThanOrEqual(1);
});

test('ui-final-polish R6.1: the Packet carries the paper class', () => {
  expect(tagsWithClass(renderPacket(), 'paper').length).toBeGreaterThanOrEqual(1);
});

test('ui-final-polish R6.2: a valid seal shows one stamp with the seal.stamp.label text', () => {
  expect(EN['seal.stamp.label']).toBe('Sealed');
  expect(TE['seal.stamp.label']).toBeDefined();
  expect(TE['seal.stamp.label']).not.toBe('');
  for (const locale of ['en', 'te'] as const) {
    const catalog = CATALOGS[locale];
    for (const checked of [false, true]) {
      const markup = renderSeal(GOOD, { checked, locale });
      const stamps = tagsWithClass(markup, 'seal-stamp');
      expect(stamps).toHaveLength(1);
      const body = new RegExp(`class="[^"]*\\bseal-stamp\\b[^"]*"[^>]*>([\\s\\S]*?)</`).exec(
        markup,
      );
      expect(body?.[1]).toContain(esc(catalog['seal.stamp.label'] ?? '(missing)'));
    }
  }
});

test('ui-final-polish R6.2: the tamper demo mismatch shows no stamp', () => {
  expect(BAD.code).toBe('E-CHAIN-BROKEN');
  for (const checked of [false, true]) {
    const markup = renderSeal(BAD, { checked, demo: true });
    expect(tagsWithClass(markup, 'seal-stamp')).toHaveLength(0);
    expect(markup).not.toContain(esc(EN['seal.stamp.label'] ?? '(missing)'));
  }
});

test('ui-final-polish R6.2: the stamp has no interactive role', () => {
  const [stamp] = tagsWithClass(renderSeal(GOOD, { checked: true }), 'seal-stamp');
  expect(stamp).toBeDefined();
  expect(stamp).not.toMatch(/^<(button|a|input|select|textarea|summary)\b/);
  expect(stamp).not.toMatch(/\s(role|tabindex|onclick|href)=/i);
});
