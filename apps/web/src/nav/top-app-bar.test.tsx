// ui-final-polish task 1.1 (R1.1, R1.2, R1.4, R1.6): the TopAppBar component, as static markup (no DOM library here).
// Expected RED until task 3.1 (./top-app-bar and ./top-bar-model do not exist yet).
// Contract (design.md C1): <nav class="top-bar" aria-label={t('nav.bar.region')}> holds a Back button (icon plus the
// text ritual.nav.back), a <p class="top-bar-label"> (not a heading) and a Home button (icon plus nav.bar.home).
// When showBack is false the Back slot is an empty spacer, so the label stays centred.
import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { TopAppBar } from './top-app-bar';
import type { BarModel } from './top-bar-model';

const EN = createTranslator(CATALOGS, 'en');
// With empty catalogs the translator returns the key itself, so any text that is not a key is hard-coded.
const KEYS_ONLY = createTranslator({ en: {}, te: {} }, 'en');

const WITH_BACK: BarModel = { labelKey: 'nav.bar.card', labelValues: {}, showBack: true };
const NO_BACK: BarModel = { labelKey: 'nav.bar.start', labelValues: {}, showBack: false };
const STEP: BarModel = {
  labelKey: 'nav.bar.step',
  labelValues: { current: 2, total: 6 },
  showBack: true,
};

function render(model: BarModel, t = EN): string {
  return renderToStaticMarkup(
    createElement(TopAppBar, { t, model, onBack: () => undefined, onHome: () => undefined }),
  );
}

function inner(markup: string): string {
  const match = /<nav\b[^>]*>([\s\S]*)<\/nav>/.exec(markup);
  if (match === null) throw new Error('no <nav> in the top bar markup');
  return match[1] ?? '';
}

function buttonLabels(markup: string): string[] {
  return [...markup.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((m) =>
    (m[1] ?? '').replace(/<[^>]*>/g, '').trim(),
  );
}

test('ui-final-polish R1.1: the bar is one nav with the class top-bar and a region name from the catalog', () => {
  const markup = render(WITH_BACK);
  expect(markup).toMatch(/<nav\b[^>]*class="[^"]*\btop-bar\b[^"]*"/);
  expect(markup).toContain(`aria-label="${EN('nav.bar.region')}"`);
});

test('ui-final-polish R1.4: Back and Home are buttons with a visible text name and an icon', () => {
  const markup = render(WITH_BACK);
  expect(buttonLabels(markup)).toEqual([EN('ritual.nav.back'), EN('nav.bar.home')]);
  expect((markup.match(/<svg\b/g) ?? []).length).toBeGreaterThanOrEqual(2);
});

test('ui-final-polish R1.2: when showBack is false there is no Back button, only Home', () => {
  const markup = render(NO_BACK);
  expect(buttonLabels(markup)).toEqual([EN('nav.bar.home')]);
  expect(markup).not.toContain(EN('ritual.nav.back'));
});

test('ui-final-polish R1.2: a spacer takes the Back slot so the label stays centred', () => {
  const hidden = inner(render(NO_BACK));
  const shown = inner(render(WITH_BACK));
  const labelAt = (html: string): number => html.lastIndexOf('<p', html.indexOf('top-bar-label'));
  const beforeHidden = hidden.slice(0, labelAt(hidden));
  const beforeShown = shown.slice(0, labelAt(shown));
  expect(hidden).toContain('top-bar-label');
  expect(beforeHidden.length).toBeGreaterThan(0);
  expect(beforeHidden).not.toContain('<button');
  expect(beforeShown).toContain('<button');
});

test('ui-final-polish R1.2: the label is a paragraph and not a heading, so screen heading order is unchanged', () => {
  for (const model of [WITH_BACK, NO_BACK, STEP]) {
    const markup = render(model);
    expect(markup).toMatch(/<p\b[^>]*class="[^"]*\btop-bar-label\b/);
    expect(markup).not.toMatch(/<h[1-6]\b/);
  }
});

test('ui-final-polish R1.2: the label shows the catalog text with the step numbers filled in', () => {
  const markup = render(STEP);
  expect(markup).toContain(EN('nav.bar.step', { current: 2, total: 6 }));
  expect(markup).toContain('2');
  expect(markup).not.toContain('{current}');
});

test('ui-final-polish R1.6: no hard-coded text; every visible string and aria-label is a catalog key', () => {
  for (const model of [WITH_BACK, NO_BACK, STEP]) {
    const markup = render(model, KEYS_ONLY);
    const texts = markup
      .replace(/<svg[\s\S]*?<\/svg>/g, '')
      .split(/<[^>]*>/)
      .map((s) => s.trim())
      .filter((s) => s !== '');
    expect(texts.length).toBeGreaterThan(0);
    for (const text of texts) expect(text, text).toMatch(/^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)+$/);
    for (const m of markup.matchAll(/aria-label="([^"]*)"/g)) {
      expect(m[1] ?? '', m[1]).toMatch(/^[a-zA-Z0-9]+(\.[a-zA-Z0-9]+)+$/);
    }
  }
});

function clickHandlers(node: ReactNode): (() => void)[] {
  const found: (() => void)[] = [];
  const walk = (item: ReactNode): void => {
    if (Array.isArray(item)) {
      item.forEach(walk);
      return;
    }
    if (!isValidElement(item)) return;
    const props = (item as ReactElement<Record<string, unknown>>).props;
    if (typeof props['onClick'] === 'function') found.push(props['onClick'] as () => void);
    walk(props['children'] as ReactNode);
  };
  walk(node);
  return found;
}

test('ui-final-polish R1.5: Back calls onBack and Home calls onHome, each once per tap', () => {
  const calls: string[] = [];
  const tree = TopAppBar({
    t: EN,
    model: WITH_BACK,
    onBack: () => calls.push('back'),
    onHome: () => calls.push('home'),
  });
  const handlers = clickHandlers(tree);
  expect(handlers).toHaveLength(2);
  handlers[0]?.();
  handlers[1]?.();
  expect(calls).toEqual(['back', 'home']);
});

test('ui-final-polish R1.2: with Back hidden only the Home handler exists', () => {
  const calls: string[] = [];
  const tree = TopAppBar({
    t: EN,
    model: NO_BACK,
    onBack: () => calls.push('back'),
    onHome: () => calls.push('home'),
  });
  const handlers = clickHandlers(tree);
  expect(handlers).toHaveLength(1);
  handlers[0]?.();
  expect(calls).toEqual(['home']);
});
