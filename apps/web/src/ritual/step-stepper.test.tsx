// ui-calm-polish task 1.8 (R9.2, R9.18): the stepper as markup. Expected RED until task 3.9 (step-stepper.tsx is missing).
// Contract (design.md Component 9; the property test step-view.prop.test.ts names the same props):
//   <StepStepper t states onOpen />: an ol with one li per state; done = button, current = span aria-current="step",
//   not-yet = span aria-disabled="true"; every dot has the text t('ritual.nav.step', { current, total, state }).
// The English wording is pinned in ui-calm-polish-nav-catalog.test.ts, so this file compares with the translator output.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator, type AppLocale } from '../i18n/translate';
import { StepStepper } from './step-stepper';
import type { StepState } from './step-view';

const STATES: readonly StepState[] = ['done', 'done', 'current', 'not-yet', 'not-yet', 'not-yet'];
const STATE_KEY: Readonly<Record<StepState, string>> = {
  done: 'ritual.nav.state.done',
  current: 'ritual.nav.state.current',
  'not-yet': 'ritual.nav.state.notYet',
};

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function render(states: readonly StepState[] = STATES, locale: AppLocale = 'en'): string {
  return renderToStaticMarkup(
    createElement(StepStepper, {
      t: createTranslator(CATALOGS, locale),
      states,
      onOpen: () => undefined,
    }),
  );
}

function items(markup: string): string[] {
  return [...markup.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1] ?? '');
}

for (const locale of ['en', 'te'] as const) {
  test(`ui-calm-polish R9.18: every dot has the name "Step i of n, state" in ${locale}`, () => {
    const t = createTranslator(CATALOGS, locale);
    const list = items(render(STATES, locale));
    expect(list).toHaveLength(STATES.length);
    list.forEach((html, i) => {
      const state = STATES[i] ?? 'not-yet';
      const name = t('ritual.nav.step', {
        current: i + 1,
        total: STATES.length,
        state: t(STATE_KEY[state]),
      });
      expect(html).toContain(esc(name));
    });
  });
}

test('ui-calm-polish R9.2: the list is an ol with the "Your steps" label and one aria-current="step"', () => {
  const markup = render();
  expect(markup).toMatch(/<ol\b[^>]*aria-label="/);
  expect(markup).toContain(esc(CATALOGS.en['ritual.nav.stepperLabel'] ?? '(missing)'));
  expect(markup.split('aria-current="step"').length - 1).toBe(1);
});

test('ui-calm-polish R9.2: only the done dots are buttons', () => {
  const markup = render();
  const buttons = [...markup.matchAll(/<button\b/g)];
  expect(buttons).toHaveLength(2);
  const list = items(markup);
  list.forEach((html, i) => {
    const hasButton = html.includes('<button');
    expect(hasButton).toBe(STATES[i] === 'done');
  });
});

test('ui-calm-polish R9.2: not-yet dots are not focusable and say they are disabled', () => {
  const list = items(render());
  list.forEach((html, i) => {
    if (STATES[i] !== 'not-yet') return;
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('<button');
    expect(html).not.toMatch(/tabindex="0"/i);
    expect(html).not.toContain('<a ');
  });
});

test('ui-calm-polish R9.2: the current dot is not a button and not disabled', () => {
  const html = items(render())[2] ?? '';
  expect(html).toContain('aria-current="step"');
  expect(html).not.toContain('<button');
  expect(html).not.toContain('aria-disabled');
});

test('ui-calm-polish R9.18: the item count follows the states (1 step and 9 steps)', () => {
  expect(items(render(['current']))).toHaveLength(1);
  const nine: StepState[] = [
    'done',
    'done',
    'done',
    'done',
    'current',
    'not-yet',
    'not-yet',
    'not-yet',
    'not-yet',
  ];
  expect(items(render(nine))).toHaveLength(9);
});

test('ui-calm-polish R9.2: no inline style, no raw colour in the markup', () => {
  const markup = render();
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
});
