// judge-board R1.1 to R1.4: the App shell chooses the board or the hero path by the page path.
// Contract assumed: App takes an optional `pathname?: string` (default: window.location.pathname when there is a
// window, else "/"). Rendered statically like app.test.ts.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { App, PRODUCT_NAME } from '../app';
import { CATALOGS } from '../i18n/catalogs';

const EN = CATALOGS.en;

const TITLE_KEYS: readonly string[] = [
  'judge.lab.title',
  'judge.seal.title',
  'judge.ledger.title',
  'judge.drill.title',
  'judge.coven.title',
];

const HALLOWEEN: readonly string[] = [
  'coven',
  'ghost',
  'witch',
  'spooky',
  'haunt',
  'trick',
  'treat',
  'pumpkin',
  'spell',
  'curse',
];

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function strip(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ');
}

const judge = renderToStaticMarkup(createElement(App, { pathname: '/judge' }));
const judgeSlash = renderToStaticMarkup(createElement(App, { pathname: '/judge/' }));
const hero = renderToStaticMarkup(createElement(App, { pathname: '/' }));

test('judge-board R1.1: at "/judge" there is one main and one h1 with the product name', () => {
  expect(judge.match(/<main[ >]/g)).toHaveLength(1);
  expect(judge.match(/<h1[ >]/g)).toHaveLength(1);
  expect(judge).toContain(`<h1>${PRODUCT_NAME}</h1>`);
});

test('judge-board R1.1: at "/judge" the five section titles are on the page', () => {
  const text = strip(judge);
  for (const key of TITLE_KEYS) expect(text, key).toContain(esc(EN[key] ?? ''));
});

test('judge-board R1.1: "/judge/" shows the same board as "/judge"', () => {
  const text = strip(judgeSlash);
  for (const key of TITLE_KEYS) expect(text, key).toContain(esc(EN[key] ?? ''));
  expect(judgeSlash.match(/<h1[ >]/g)).toHaveLength(1);
});

test('judge-board R1.4: at "/judge" the footer notice, the language buttons and the text size control stay', () => {
  expect(judge).toContain(esc(EN['ritual.notice.footer'] ?? ''));
  expect(judge).toContain('lang="te"');
  expect(judge).toContain(esc(EN['text.size.label'] ?? ''));
});

test('judge-board R1.3: at "/judge" the footer link to the board is present', () => {
  expect(judge).toContain('href="/judge"');
});

test('judge-board R1.1: at "/judge" the hero path is not shown', () => {
  expect(judge).not.toContain(esc(EN['gate.question.title'] ?? ''));
  expect(judge).not.toContain('data-testid="helpline"');
});

test('judge-board R1.2: at "/" the hero path shows and no judge section title is on the page', () => {
  expect(hero).toContain(esc(EN['gate.question.title'] ?? ''));
  expect(hero).toContain('href="tel:1930"');
  const text = strip(hero);
  for (const key of TITLE_KEYS) expect(text, key).not.toContain(esc(EN[key] ?? ''));
});

test('judge-board R1.2: any other path shows the hero path', () => {
  for (const pathname of ['/judgement', '/judge/x', '', '/JUDGE', '/x']) {
    const markup = renderToStaticMarkup(createElement(App, { pathname }));
    expect(markup, pathname).toContain(esc(EN['gate.question.title'] ?? ''));
    expect(markup, pathname).not.toContain(esc(EN['judge.lab.title'] ?? ''));
  }
});

test('judge-board R1.3: at "/" the footer holds exactly one link to /judge, with the text "For judges"', () => {
  expect(hero.split('href="/judge"')).toHaveLength(2);
  const links = [...hero.matchAll(/<a\b[^>]*\bhref="\/judge"[^>]*>([\s\S]*?)<\/a>/g)];
  expect(links).toHaveLength(1);
  expect(EN['footer.judges']).toBe('For judges');
  expect(strip(links[0]?.[1] ?? '').trim()).toBe('For judges');
});

test('judge-board R1.3: the footer link is after the footer notice, so it sits in the footer', () => {
  const notice = hero.indexOf(esc(EN['ritual.notice.footer'] ?? ''));
  const link = hero.indexOf('href="/judge"');
  expect(notice).toBeGreaterThan(-1);
  expect(link).toBeGreaterThan(notice);
});

test('judge-board R1.3: the footer link text has no Halloween word', () => {
  const text = (EN['footer.judges'] ?? '').toLowerCase();
  for (const word of HALLOWEEN) expect(text.includes(word), word).toBe(false);
});

test('judge-board R1.3: no other part of the hero page links to /judge', () => {
  const links = hero.match(/href="[^"]*judge[^"]*"/g) ?? [];
  expect(links).toEqual(['href="/judge"']);
});

test('judge-board R1.1: the board page has no inline style and no script', () => {
  expect(judge).not.toMatch(/\sstyle=/);
  expect(judge).not.toMatch(/<script/i);
});
