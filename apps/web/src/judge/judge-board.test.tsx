// judge-board R1.1, R1.4, R2.1, R5.1 to R5.4: the board as markup (renderToStaticMarkup, no DOM in the web
// project). Expected texts come from the English catalog, never from a copy typed here.
// Contract assumed: `JudgeBoard` is a named export of ./judge-board and takes `{ t: Translate }`.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { COVEN, KIRO_FACTS } from './coven';
import { JudgeBoard } from './judge-board';
import { LAB_PRESETS } from './lab-presets';

const EN = CATALOGS.en;
const t = createTranslator(CATALOGS, 'en');
const markup = renderToStaticMarkup(createElement(JudgeBoard, { t }));

const TITLE_KEYS: readonly string[] = [
  'judge.lab.title',
  'judge.seal.title',
  'judge.ledger.title',
  'judge.drill.title',
  'judge.coven.title',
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

function headings(html: string, tag: string): string[] {
  return [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) =>
    strip(m[1] ?? '').trim(),
  );
}

function buttonTexts(html: string): string[] {
  return headings(html, 'button');
}

test('judge-board R5.2: the five section titles are h2 headings, in order', () => {
  const wanted = TITLE_KEYS.map((key) => esc(t(key)));
  const found = headings(markup, 'h2').filter((text) => wanted.includes(text));
  expect(found).toEqual(wanted);
  for (const key of TITLE_KEYS) expect(Object.hasOwn(EN, key), key).toBe(true);
});

test('judge-board R1.1: the board has no h1 and no main, the shell has them', () => {
  expect(markup).not.toContain('<h1');
  expect(markup).not.toContain('<main');
});

test('judge-board R1.4: one link back to "/" with the text of judge.back', () => {
  const links = [...markup.matchAll(/<a\b[^>]*\bhref="\/"[^>]*>([\s\S]*?)<\/a>/g)];
  expect(links).toHaveLength(1);
  expect(strip(links[0]?.[1] ?? '').trim()).toBe(esc(t('judge.back')));
});

test('judge-board R2.1: five preset buttons whose text is the preset label', () => {
  const texts = buttonTexts(markup);
  for (const preset of LAB_PRESETS) {
    const label = esc(t(preset.labelKey));
    expect(
      texts.filter((x) => x === label),
      preset.id,
    ).toHaveLength(1);
  }
});

test('judge-board R5.3: every picture is decorative, with an empty alt text', () => {
  const images = markup.match(/<img\b[^>]*>/g) ?? [];
  expect(images.length).toBeGreaterThanOrEqual(COVEN.length);
  for (const image of images) expect(image).toMatch(/\balt=""/);
});

test('judge-board R5.2: each agent shows its themed name with the plain role in brackets', () => {
  const text = strip(markup);
  for (const agent of COVEN) {
    const role = t(agent.roleKey);
    expect(role.length, agent.id).toBeGreaterThan(0);
    expect(role, agent.id).not.toBe(agent.roleKey);
    expect(text, agent.id).toContain(esc(`${agent.name} (${role})`));
  }
});

test('judge-board R5.4: the seven repo paths appear as text', () => {
  const text = strip(markup);
  expect(KIRO_FACTS).toHaveLength(7);
  for (const fact of KIRO_FACTS) expect(text, fact.path).toContain(esc(fact.path));
});

test('judge-board R5.1: the Drill has links to /?drill=ai-down and /?drill=slow', () => {
  expect(markup).toContain('href="/?drill=ai-down"');
  expect(markup).toContain('href="/?drill=slow"');
  expect(markup.split('href="/?drill=ai-down"')).toHaveLength(2);
  expect(markup.split('href="/?drill=slow"')).toHaveLength(2);
});

test('judge-board R5.1: the Drill explains how to test offline', () => {
  expect(strip(markup)).toContain(esc(t('judge.drill.offline')));
});

test('judge-board R2.3: no inline style and no dangerouslySetInnerHTML in the markup', () => {
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toContain('dangerouslySetInnerHTML');
  expect(markup).not.toMatch(/<script/i);
});

test('judge-board R2.6 R4.3: the board text never says "safe"', () => {
  expect(strip(markup)).not.toMatch(/\bsafe\b/i);
});

test('judge-board R5.2: in Telugu the five section titles are the Telugu catalog text', () => {
  const te = createTranslator(CATALOGS, 'te');
  const telugu = renderToStaticMarkup(createElement(JudgeBoard, { t: te }));
  const text = strip(telugu);
  for (const key of TITLE_KEYS) {
    expect(te(key), key).not.toBe(key);
    expect(text, key).toContain(esc(te(key)));
  }
});
