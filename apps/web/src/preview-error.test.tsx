// inclusive-ui R6.1 to R6.4 (tasks 6.2, 7.4): the country preview error screen keeps the India helpline in reach.
// Written as a component test, not in e2e: the packs are bundled, and no existing e2e step or test hook can make a
// pack fail to load in the browser. Two test seams, neither mocks the unit under test (HeroApp and App):
//  - getPack from @clawback/packs fails for GB (and for IN when `failIndia` is set); every other call is real;
//  - React's useState starts the HeroApp country at GB instead of IN, because static markup cannot click the picker.
import { err } from '@clawback/core';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { App } from './app';
import { HeroApp } from './hero-app';
import { CATALOGS } from './i18n/catalogs';
import { createTranslator, type AppLocale } from './i18n/translate';
import { buildContext } from './ritual/ritual-context';

const seam = vi.hoisted(() => ({ failIndia: false }));

vi.mock('@clawback/packs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@clawback/packs')>();
  return {
    ...actual,
    getPack: (code: Parameters<typeof actual.getPack>[0]) =>
      code === 'GB' || (code === 'IN' && seam.failIndia)
        ? err([{ code: 'GATE-PACK', rule: 'PACK-SHAPE-1', path: '' }])
        : actual.getPack(code),
    listCountries: () => (seam.failIndia ? [] : actual.listCountries()),
  };
});

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    useState: (initial: unknown) => actual.useState(initial === 'IN' ? 'GB' : initial),
  };
});

afterEach(() => {
  seam.failIndia = false;
});

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function renderPreviewError(locale: AppLocale): string {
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

const EN = CATALOGS.en;

test('inclusive-ui R6.1: the preview error screen shows the India helpline bar with 1930', () => {
  const markup = renderPreviewError('en');
  expect(markup.match(/data-testid="helpline"/g)).toHaveLength(1);
  expect(markup).toContain('href="tel:1930"');
  expect(markup).not.toContain('href="tel:03001232040"');
});

test('inclusive-ui R6.2: a calm heading, the next step and one Back to India action', () => {
  const markup = renderPreviewError('en');
  expect(markup).toMatch(new RegExp(`<h2\\b[^>]*>${esc(EN['preview.error.title'] ?? '#')}</h2>`));
  expect(markup).toContain(esc(EN['preview.error.next'] ?? '#'));
  const back = [...markup.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].filter((m) =>
    (m[1] ?? '').includes(esc(EN['preview.back'] ?? '#')),
  );
  expect(back).toHaveLength(1);
});

test('inclusive-ui R6.2: no raw error text: no code, no rule id, no stack', () => {
  const markup = renderPreviewError('en');
  expect(markup).not.toMatch(/GATE-PACK|PACK-SHAPE|E-CONFIG|Error:|undefined|\[object/);
});

test('inclusive-ui R6.4: the error screen has the Read aloud button and the report-online link', () => {
  const markup = renderPreviewError('en');
  expect(markup).toContain(esc(EN['read.button'] ?? '#'));
  expect(markup).toContain('href="https://cybercrime.gov.in"');
  expect(markup).toContain(esc(EN['help.reportOnline'] ?? '#'));
});

test('inclusive-ui R6.1: the Telugu error screen also shows the 1930 bar and the Telugu title', () => {
  const markup = renderPreviewError('te');
  expect(markup).toContain('href="tel:1930"');
  expect(markup).toContain(esc(CATALOGS.te['preview.error.title'] ?? '#'));
});

test('inclusive-ui R6.3: if the India pack does not load, the shell shows a calm message and the offline 1930 link', () => {
  seam.failIndia = true;
  expect(buildContext().ok).toBe(false);
  const markup = renderToStaticMarkup(createElement(App));
  expect(markup).toContain(esc(EN['ritual.error.generic'] ?? '#'));
  expect(markup).toContain('href="tel:1930"');
  expect(markup).toContain('<h1');
  expect(markup).not.toMatch(/E-CONFIG|GATE-PACK|undefined/);
});
