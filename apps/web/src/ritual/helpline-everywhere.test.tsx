// ui-calm-polish task 1.8 (R9.8): the Helpline_Controls are on every screen kind. Mostly green today; RED only for the
// /judge page until task 3.12 (the board has no helpline bar yet). The screens are rendered as markup, one by one.
// Coverage map (the owner reads this): gate, check and start screen = the pre-open branch of RitualApp (the bar is drawn
// by RitualApp itself, not by the screen inside it); step and finale = RitualApp opened; card, packet, seal = their own
// screens; GB and US previews = CountryPreview; /judge = App at "/judge" (task 3.12, owner confirmed in design Open point
// R9-a). The Resume_Choice bar is asserted in hero-app.resume.test.tsx (it is drawn by HeroApp, needs the stand-in
// renderer). The preview error screen is asserted in preview-error.test.tsx (it needs that file's pack seam).
// The US preview shows the bank text instead of a phone (its pack has no verified phone), so for US the test asserts that
// text and that no wrong number appears, as country-preview.test.tsx does.
import type { Helpline } from '@clawback/core';
import { getPack, type Pack } from '@clawback/packs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App } from '../app';
import { CaseCard } from '../case/case-card-screen';
import { PacketScreen } from '../case/packet-screen';
import { SealScreen } from '../case/seal-screen';
import { sealView } from '../case/seal-view';
import type { CountryOption } from '../country/country-list';
import { CountryPreview } from '../country/country-preview';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { RitualApp } from './ritual-app';
import { buildContext } from './ritual-context';
import { sessionView, startSession, step, type Session } from './session';
import { StepScreen } from './step-screen';
import type { RitualController } from './use-session';

const EN = CATALOGS.en;
const T = createTranslator(CATALOGS, 'en');
const HELPLINE: Helpline = {
  label: 'National Cyber Crime Helpline',
  number: '1930',
  sourceUrl: 'https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441',
  asOf: '2026-02-11',
};
const built = buildContext();
if (!built.ok) throw new Error('the bundled India pack did not load');
const CONTEXT = built.value;
const OPTIONS: readonly CountryOption[] = [
  { code: 'IN', full: true },
  { code: 'GB', full: false },
  { code: 'US', full: false },
];

function pack(code: 'IN' | 'GB' | 'US'): Pack {
  const r = getPack(code);
  if (!r.ok) throw new Error(`pack ${code} did not load`);
  return r.value;
}
function bars(markup: string): number {
  return markup.split('data-testid="helpline"').length - 1;
}
const noop = (): void => undefined;

function sessionAt(k: number | 'all'): Session {
  let session = step(startSession(CONTEXT.init), { type: 'open' }, 1000);
  for (let i = 0; k === 'all' || i < k; i += 1) {
    const next = sessionView(session).next;
    if (next === null) break;
    session = step(session, { type: 'completeStep', stepId: next.id }, 2000 + i);
  }
  return session;
}

function ritual(session: Session, withStep: boolean): string {
  const controller: RitualController = {
    session,
    view: sessionView(session),
    storageIssue: false,
    restoreFailed: false,
    restored: false,
    send: noop,
    startNew: noop,
  };
  return renderToStaticMarkup(
    createElement(RitualApp, {
      t: T,
      locale: 'en',
      context: CONTEXT,
      controller,
      preOpen: () => createElement('p', null, 'before the ritual'),
      onOpenCard: noop,
      ...(withStep ? { StepView: StepScreen } : {}),
    }),
  );
}

test('ui-calm-polish R9.8: the pre-open screens (gate, check, start) carry the helpline bar with the 1930 link', () => {
  const markup = ritual(startSession(CONTEXT.init), true);
  expect(markup).toContain('before the ritual');
  expect(bars(markup)).toBe(1);
  expect(markup).toContain('href="tel:1930"');
});

test('ui-calm-polish R9.8: every ritual step screen carries the helpline bar', () => {
  const total = CONTEXT.init.config.steps.length;
  for (let k = 0; k < total; k += 1) {
    const markup = ritual(sessionAt(k), true);
    expect(bars(markup), `step ${String(k + 1)}`).toBe(1);
    expect(markup).toContain('href="tel:1930"');
  }
});

test('ui-calm-polish R9.8: the finale carries the helpline bar', () => {
  const markup = ritual(sessionAt('all'), true);
  expect(markup).toContain(EN['ritual.finale.title'] ?? '#');
  expect(bars(markup)).toBe(1);
});

test('ui-calm-polish R9.8: the case card, the packet and the seal each carry the helpline bar', () => {
  const card = renderToStaticMarkup(
    createElement(CaseCard, {
      t: T,
      locale: 'en',
      pack: pack('IN'),
      helpline: HELPLINE,
      nextStepId: null,
      incidentDate: null,
      onOpenPacket: noop,
      onOpenSeal: noop,
    }),
  );
  const packet = renderToStaticMarkup(
    createElement(PacketScreen, {
      t: T,
      pack: pack('IN'),
      helpline: HELPLINE,
      rows: [],
      copied: null,
      failed: null,
      onCopy: noop,
      onBack: noop,
    }),
  );
  const seal = renderToStaticMarkup(
    createElement(SealScreen, {
      t: T,
      pack: pack('IN'),
      helpline: HELPLINE,
      view: sealView([]),
      checked: false,
      demo: null,
      onCheck: noop,
      onDemo: noop,
      onBack: noop,
    }),
  );
  for (const markup of [card, packet, seal]) {
    expect(bars(markup)).toBe(1);
    expect(markup).toContain('href="tel:1930"');
  }
});

function preview(code: 'GB' | 'US'): string {
  return renderToStaticMarkup(
    createElement(CountryPreview, {
      t: T,
      locale: 'en',
      pack: pack(code),
      country: code,
      options: OPTIONS,
      onCountry: noop,
      onBack: noop,
    }),
  );
}

test('ui-calm-polish R9.8: the GB preview shows its verified phone in the helpline bar, never the Indian number', () => {
  const markup = preview('GB');
  expect(bars(markup)).toBe(1);
  expect(markup).toContain('href="tel:03001232040"');
  expect(markup).not.toContain('tel:1930');
});

test('ui-calm-polish R9.8: the US preview shows the bank text and no wrong number', () => {
  const markup = preview('US');
  expect(markup).toContain(EN['preview.bank.text'] ?? '#');
  expect(markup).not.toContain('tel:1930');
});

test('ui-calm-polish R9.8: the /judge page carries the helpline bar with the India 1930 link (owner decision, Open point R9-a)', () => {
  const markup = renderToStaticMarkup(createElement(App, { pathname: '/judge' }));
  expect(bars(markup)).toBe(1);
  expect(markup).toContain('href="tel:1930"');
});
