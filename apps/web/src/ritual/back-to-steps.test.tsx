// ui-calm-polish task 1.8 (R9.5): "Back to your steps" on the case card, the packet, the seal and the finale.
// Expected RED until tasks 3.13 and 3.14. Prop names (design.md Component 9, "Back to your steps"):
//   CaseCard, PacketScreen, SealScreen: optional prop onBackToSteps?: () => void. When it is given, a secondary button
//   with the text ritual.nav.backToSteps shows; when it is missing, no such button.
//   RitualApp: optional prop onBackToSteps?: () => void. The finale shows the button only when view.next === null (all
//   steps done). While a step is still under the finale (view.next !== null) it is not repeated.
//   The existing "back to your case card" button (card.back) on the packet and the seal stays.
// The markup is rendered with renderToStaticMarkup; the click wiring is checked by finding the props in the e2e test.
import type { Helpline } from '@clawback/core';
import { getPack } from '@clawback/packs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CaseCard } from '../case/case-card-screen';
import { PacketScreen } from '../case/packet-screen';
import { SealScreen } from '../case/seal-screen';
import { sealView } from '../case/seal-view';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { RitualApp } from './ritual-app';
import { buildContext } from './ritual-context';
import { sessionView, startSession, step, type Session } from './session';
import type { RitualController } from './use-session';

const EN = CATALOGS.en;
const T = createTranslator(CATALOGS, 'en');
const HELPLINE: Helpline = {
  label: 'National Cyber Crime Helpline',
  number: '1930',
  sourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441',
  asOf: '2026-02-11',
};
const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const INDIA = loaded.value;
const built = buildContext();
if (!built.ok) throw new Error('the bundled India pack did not load');
const CONTEXT = built.value;

function label(): string {
  const value = EN['ritual.nav.backToSteps'];
  if (value === undefined || value.trim() === '')
    throw new Error('missing catalog key ritual.nav.backToSteps');
  return value;
}

function buttonTexts(markup: string): string[] {
  return [...markup.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((m) =>
    (m[1] ?? '').replace(/<[^>]*>/g, '').trim(),
  );
}
function count(markup: string): number {
  return buttonTexts(markup).filter((text) => text === label()).length;
}

const handler = (): void => undefined;

function card(withBack: boolean): string {
  return renderToStaticMarkup(
    createElement(CaseCard, {
      t: T,
      locale: 'en',
      pack: INDIA,
      helpline: HELPLINE,
      nextStepId: null,
      incidentDate: null,
      onOpenPacket: handler,
      onOpenSeal: handler,
      ...(withBack ? { onBackToSteps: handler } : {}),
    }),
  );
}
function packet(withBack: boolean): string {
  return renderToStaticMarkup(
    createElement(PacketScreen, {
      t: T,
      pack: INDIA,
      helpline: HELPLINE,
      rows: [],
      copied: null,
      failed: null,
      onCopy: handler,
      onBack: handler,
      ...(withBack ? { onBackToSteps: handler } : {}),
    }),
  );
}
function seal(withBack: boolean): string {
  return renderToStaticMarkup(
    createElement(SealScreen, {
      t: T,
      pack: INDIA,
      helpline: HELPLINE,
      view: sealView([]),
      checked: false,
      demo: null,
      onCheck: handler,
      onDemo: handler,
      onBack: handler,
      ...(withBack ? { onBackToSteps: handler } : {}),
    }),
  );
}

function sessionWith(allSteps: boolean): Session {
  let session = step(startSession(CONTEXT.init), { type: 'open' }, 1000);
  for (let i = 0; i < 20; i += 1) {
    const view = sessionView(session);
    if (view.next === null) break;
    if (!allSteps && view.bound) break;
    session = step(session, { type: 'completeStep', stepId: view.next.id }, 2000 + i);
  }
  return session;
}

function finale(session: Session, withBack: boolean): string {
  const controller: RitualController = {
    session,
    view: sessionView(session),
    storageIssue: false,
    restoreFailed: false,
    restored: false,
    send: () => undefined,
    startNew: () => undefined,
  };
  return renderToStaticMarkup(
    createElement(RitualApp, {
      t: T,
      locale: 'en',
      context: CONTEXT,
      controller,
      preOpen: () => null,
      onOpenCard: handler,
      ...(withBack ? { onBackToSteps: handler } : {}),
    }),
  );
}

test('ui-calm-polish R9.5: the case card has one "Back to your steps" button when the handler is given', () => {
  expect(count(card(true))).toBe(1);
  expect(count(card(false))).toBe(0);
});

test('ui-calm-polish R9.5: the packet has "Back to your steps" and keeps "Back to your case card"', () => {
  expect(count(packet(true))).toBe(1);
  expect(buttonTexts(packet(true))).toContain(EN['card.back']);
  expect(count(packet(false))).toBe(0);
});

test('ui-calm-polish R9.5: the seal has "Back to your steps" and keeps "Back to your case card"', () => {
  expect(count(seal(true))).toBe(1);
  expect(buttonTexts(seal(true))).toContain(EN['card.back']);
  expect(count(seal(false))).toBe(0);
});

test('ui-calm-polish R9.5: the finale shows "Back to your steps" only when every step is done', () => {
  const all = sessionWith(true);
  expect(sessionView(all).next).toBeNull();
  expect(count(finale(all, true))).toBe(1);
  expect(buttonTexts(finale(all, true))).toContain(EN['card.open.cta']);
  expect(count(finale(all, false))).toBe(0);
});

test('ui-calm-polish R9.5: while the optional step is still on the finale screen the button is not repeated', () => {
  const partial = sessionWith(false);
  expect(sessionView(partial).bound).toBe(true);
  expect(sessionView(partial).next).not.toBeNull();
  expect(count(finale(partial, true))).toBe(0);
});
