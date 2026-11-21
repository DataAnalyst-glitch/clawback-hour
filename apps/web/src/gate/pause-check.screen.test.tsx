// hero-path R1.3, R1.5, R1.6, R1.9 (task 1.2): the Check screen as markup. Text comes from the English catalog.
// The component lives in gate/pause-check-screen.tsx, beside the pure gate/pause-check.ts.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import type { PauseVerdict } from './pause-check';
import { PauseCheck } from './pause-check-screen';

const EN = CATALOGS.en;
const RULES = ['PG-1', 'PG-2', 'PG-3', 'PG-4', 'PG-5'] as const;

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function render(
  ticked: readonly string[],
  result: PauseVerdict | null,
  locale: 'en' | 'te' = 'en',
): string {
  return renderToStaticMarkup(
    createElement(PauseCheck, {
      t: createTranslator(CATALOGS, locale),
      ticked,
      onToggle: () => undefined,
      result,
      onCheck: () => undefined,
      onBack: () => undefined,
    }),
  );
}

function checkboxes(markup: string): string[] {
  return [...markup.matchAll(/<input\b[^>]*>/g)]
    .map((m) => m[0])
    .filter((tag) => tag.includes('type="checkbox"'));
}

test('hero-path R1.3: five checkboxes show, in rule order, each with its rule text', () => {
  const markup = render([], null);
  expect(checkboxes(markup)).toHaveLength(5);
  const positions = RULES.map((id) => markup.indexOf(esc(EN[`gate.rule.${id}`] ?? '')));
  for (const p of positions) expect(p).toBeGreaterThanOrEqual(0);
  expect([...positions].sort((a, b) => a - b)).toEqual(positions);
});

test('hero-path R1.3: each checkbox is tied to its text by a label', () => {
  const markup = render([], null);
  const boxes = checkboxes(markup);
  RULES.forEach((id, index) => {
    const text = esc(EN[`gate.rule.${id}`] ?? '');
    const label = [...markup.matchAll(/<label\b([^>]*)>([\s\S]*?)<\/label>/g)].find((m) =>
      (m[2] ?? '').includes(text),
    );
    expect(label, id).toBeDefined();
    const wraps = (label?.[2] ?? '').includes('type="checkbox"');
    const forId = /\sfor="([^"]*)"/.exec(label?.[1] ?? '')?.[1];
    const linked = forId !== undefined && (boxes[index] ?? '').includes(`id="${forId}"`);
    expect(wraps || linked, id).toBe(true);
  });
});

test('hero-path R1.3: with nothing ticked, no box is checked', () => {
  expect(checkboxes(render([], null)).filter((t) => /\schecked(=|\s|>)/.test(t))).toHaveLength(0);
});

test('hero-path R1.9: the ticked boxes stay checked, in the same positions', () => {
  const boxes = checkboxes(render(['PG-2', 'PG-5'], null));
  const checked = boxes.map((t) => /\schecked(=|\s|>)/.test(t));
  expect(checked).toEqual([false, true, false, false, true]);
});

test('hero-path R1.9: ticks stay checked when the result is shown, and in Telugu', () => {
  const stop: PauseVerdict = { kind: 'stop', ids: ['PG-3'] };
  const en = checkboxes(render(['PG-3'], stop)).map((t) => /\schecked(=|\s|>)/.test(t));
  const te = checkboxes(render(['PG-3'], stop, 'te')).map((t) => /\schecked(=|\s|>)/.test(t));
  expect(en).toEqual([false, false, true, false, false]);
  expect(te).toEqual(en);
});

test('hero-path R1.3: unknown ticked ids do not check any box', () => {
  const boxes = checkboxes(render(['__proto__', 'constructor', 'PG-9', ''], null));
  expect(boxes.filter((t) => /\schecked(=|\s|>)/.test(t))).toHaveLength(0);
});

// ui-final-polish task 1.9 (R1.1, design C1): the one Back of the Check screen is in the top bar, so the screen
// itself draws no Back button. The Check button is still shown and is not a submit button.
test('hero-path R1.3: the Check button is shown, with no in-screen Back, and is not a submit button', () => {
  const markup = render([], null);
  expect(markup).toContain(esc(EN['gate.check.cta'] ?? ''));
  expect(markup).not.toContain(`>${esc(EN['gate.check.back'] ?? '')}<`);
  expect(markup).not.toContain('type="submit"');
  expect(markup).not.toContain('<form');
});

test('hero-path R1.5: with no result, neither verdict text shows', () => {
  const markup = render(['PG-1'], null);
  expect(markup).not.toContain(esc(EN['gate.stop.title'] ?? ''));
  expect(markup).not.toContain(esc(EN['gate.none.title'] ?? ''));
});

test('hero-path R1.5: a stop result shows the stop title, body and call-back sentence', () => {
  const markup = render(['PG-1'], { kind: 'stop', ids: ['PG-1'] });
  expect(markup).toContain('Stop. Call the official number yourself.');
  expect(markup).toContain(esc(EN['gate.stop.title'] ?? ''));
  expect(markup).toContain(esc(EN['gate.stop.body'] ?? ''));
  expect(markup).toContain(esc(EN['gate.stop.callback'] ?? ''));
  expect(markup).not.toContain(esc(EN['gate.none.title'] ?? ''));
});

test('hero-path R1.5: a no-pattern result shows the plain no-pattern text and nothing more', () => {
  const markup = render([], { kind: 'no-pattern' });
  expect(markup).toContain('No known scam pattern found.');
  expect(markup).toContain(esc(EN['gate.none.title'] ?? ''));
  expect(markup).toContain(esc(EN['gate.none.body'] ?? ''));
  expect(markup).toContain('That does not mean it is genuine.');
  expect(markup).not.toContain(esc(EN['gate.stop.title'] ?? ''));
});

test('hero-path R1.6: no screen state uses the word "safe", and nothing sets a style', () => {
  const states: readonly (readonly [readonly string[], PauseVerdict | null])[] = [
    [[], null],
    [['PG-1'], { kind: 'stop', ids: ['PG-1'] }],
    [[], { kind: 'no-pattern' }],
  ];
  for (const [ticked, result] of states) {
    const markup = render(ticked, result);
    expect(markup).not.toMatch(/\bsafe\b/i);
    expect(markup).not.toMatch(/\sstyle=/);
  }
});

test('hero-path R6.4: the Check screen has at most one primary button and no h1', () => {
  for (const result of [null, { kind: 'no-pattern' } as const]) {
    const markup = render([], result);
    expect(markup.match(/button-primary/g)?.length ?? 0).toBeLessThanOrEqual(1);
    expect(markup).not.toContain('<h1');
  }
});

test('hero-path R1.5: the Telugu stop result shows the Telugu stop title', () => {
  const markup = render(['PG-1'], { kind: 'stop', ids: ['PG-1'] }, 'te');
  expect(markup).toContain(esc(CATALOGS.te['gate.stop.title'] ?? ''));
});
