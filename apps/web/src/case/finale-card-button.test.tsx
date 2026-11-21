// hero-path R3.1 (task 6.2): the ritual finale offers "See your case card" only when the case is bound.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   RitualApp gets one optional prop `onOpenCard?: () => void`. The button shows only when view.bound is true
//   and the prop is given. Its text is the catalog key card.open.cta. Nothing else in RitualApp changes.
// The sessions are real: they are driven with the session reducer, not mocked.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { RitualApp } from '../ritual/ritual-app';
import { buildContext } from '../ritual/ritual-context';
import { sessionView, startSession, step, type Session } from '../ritual/session';
import type { RitualController } from '../ritual/use-session';

const EN = CATALOGS.en;
const built = buildContext();
if (!built.ok) throw new Error('the bundled India pack did not load');
const CONTEXT = built.value;

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function opened(): Session {
  return step(startSession(CONTEXT.init), { type: 'open' }, 1000);
}

function bound(): Session {
  let session = opened();
  for (let i = 0; i < 20 && !sessionView(session).bound; i += 1) {
    const next = sessionView(session).next;
    if (next === null) break;
    session = step(session, { type: 'completeStep', stepId: next.id }, 2000 + i);
  }
  if (!sessionView(session).bound) throw new Error('the fixture session did not become bound');
  return session;
}

function controller(session: Session): RitualController {
  return {
    session,
    view: sessionView(session),
    storageIssue: false,
    restoreFailed: false,
    restored: false,
    send: () => undefined,
    startNew: () => undefined,
  };
}

function render(
  session: Session,
  withHandler: boolean,
  withStartNew = false,
  locale: 'en' | 'te' = 'en',
): string {
  return renderToStaticMarkup(
    createElement(RitualApp, {
      t: createTranslator(CATALOGS, locale),
      locale,
      context: CONTEXT,
      controller: controller(session),
      preOpen: () => null,
      ...(withHandler ? { onOpenCard: () => undefined } : {}),
      ...(withStartNew ? { onStartNew: () => undefined } : {}),
    }),
  );
}

function buttonTexts(markup: string): string[] {
  return [...markup.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((m) =>
    (m[1] ?? '').replace(/<[^>]*>/g, '').trim(),
  );
}

test('hero-path R3.1: the fixture session is bound and still has the optional step', () => {
  const view = sessionView(bound());
  expect(view.bound).toBe(true);
  expect(view.opened).toBe(true);
});

test('hero-path R3.1: when the case is bound the finale shows the "See your case card" button', () => {
  const markup = render(bound(), true);
  expect(EN['card.open.cta']).toBe('See your case card');
  expect(buttonTexts(markup)).toContain(esc(EN['card.open.cta'] ?? ''));
  expect(markup).toContain(esc(EN['ritual.finale.title'] ?? ''));
});

test('hero-path R3.1: when the case is opened but not bound there is no case card button', () => {
  const markup = render(opened(), true);
  expect(markup).not.toContain(esc(EN['card.open.cta'] ?? ''));
  expect(markup).not.toContain(esc(EN['ritual.finale.title'] ?? ''));
});

test('hero-path R3.1: when the case is not opened there is no case card button', () => {
  expect(render(startSession(CONTEXT.init), true)).not.toContain(esc(EN['card.open.cta'] ?? ''));
});

test('hero-path R3.1: without the handler a bound finale is exactly as before', () => {
  const markup = render(bound(), false);
  expect(markup).not.toContain(esc(EN['card.open.cta'] ?? ''));
  expect(markup).toContain(esc(EN['ritual.finale.title'] ?? ''));
});

test('hero-path R3.1: the finale keeps one helpline bar and adds no form or inline style', () => {
  const markup = render(bound(), true);
  expect(markup.split('data-testid="helpline"').length - 1).toBe(1);
  expect(markup).not.toContain('<form');
  expect(markup).not.toMatch(/\sstyle=/);
});

test('hero-path R3.1: the button text exists in the Telugu catalog too', () => {
  expect((CATALOGS.te['card.open.cta'] ?? '').trim().length).toBeGreaterThan(0);
});

// ui-calm-polish task 1.3 (R3.1): the finale also offers "Start a new case". Contract (design.md Component 3):
// RitualApp gets one optional prop `onStartNew?: () => void`; with it, the bound finale shows NewCaseControl, whose
// closed state is one button with the catalog key ritual.newCase.cta. Expected RED until task 3.3.
test('ui-calm-polish R3.1: when the case is bound the finale shows the "Start a new case" button', () => {
  const cta = EN['ritual.newCase.cta'];
  expect(cta).toBeTruthy();
  expect(buttonTexts(render(bound(), true, true))).toContain(esc(cta ?? ''));
  expect(buttonTexts(render(bound(), false, true))).toContain(esc(cta ?? ''));
});

test('ui-calm-polish R3.1: the finale button also shows in Telugu', () => {
  const cta = CATALOGS.te['ritual.newCase.cta'];
  expect((cta ?? '').trim().length).toBeGreaterThan(0);
  expect(buttonTexts(render(bound(), true, true, 'te'))).toContain(esc(cta ?? ''));
});

test('ui-calm-polish R3.1: without the handler, or before the case is bound, there is no "Start a new case" button', () => {
  const cta = esc(EN['ritual.newCase.cta'] ?? '(missing)');
  expect(buttonTexts(render(bound(), true))).not.toContain(cta);
  expect(buttonTexts(render(opened(), true, true))).not.toContain(cta);
  expect(buttonTexts(render(startSession(CONTEXT.init), true, true))).not.toContain(cta);
});

test('ui-calm-polish R3.1: the finale with the new button keeps one helpline bar, no form and no inline style', () => {
  const markup = render(bound(), true, true);
  expect(markup.split('data-testid="helpline"').length - 1).toBe(1);
  expect(markup).not.toContain('<form');
  expect(markup).not.toMatch(/\sstyle=/);
  expect(buttonTexts(markup)).toContain(esc(EN['card.open.cta'] ?? ''));
});
