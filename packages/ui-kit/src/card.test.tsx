// hero-path R6.4, R6.6 (task 4.1): the Card component, rendered to static markup.
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { Card } from './card';

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

test('hero-path R6.6: a card is a section with the class card', () => {
  const markup = renderToStaticMarkup(createElement(Card, null, 'Body'));
  expect(markup).toMatch(/^<section\b[^>]*class="card"[^>]*>Body<\/section>$/);
});

test('hero-path R6.4: aria-labelledby is written only when labelledBy is given', () => {
  const none = renderToStaticMarkup(createElement(Card, null, 'x'));
  const some = renderToStaticMarkup(createElement(Card, { labelledBy: 'title-1' }, 'x'));
  expect(none).not.toContain('aria-labelledby');
  expect(some).toContain('aria-labelledby="title-1"');
});

test('hero-path R6.6: children are rendered inside the card', () => {
  const markup = renderToStaticMarkup(
    createElement(Card, { labelledBy: 't' }, createElement('h2', { id: 't' }, 'Title'), 'Text'),
  );
  expect(markup).toContain('<h2 id="t">Title</h2>Text</section>');
});

test('hero-path R6.6: text with <, &, $&, {x} and emoji is escaped or left as it is', () => {
  for (const text of [
    '<img src=x onerror=1>',
    'a & b',
    '$&',
    '{x}',
    '\u{1F680}',
    '__proto__',
    '',
  ]) {
    const markup = renderToStaticMarkup(createElement(Card, null, text));
    expect(markup.endsWith(`>${esc(text)}</section>`), text).toBe(true);
    expect(markup).not.toContain('<img');
  }
});

test('hero-path R6.6: no style attribute is ever emitted', () => {
  expect(renderToStaticMarkup(createElement(Card, null, 'x'))).not.toMatch(/\sstyle=/);
  expect(renderToStaticMarkup(createElement(Card, { labelledBy: 'a' }, 'x'))).not.toMatch(
    /\sstyle=/,
  );
});

test('hero-path R6.6: the module has no default export', async () => {
  const mod: Record<string, unknown> = await import('./card');
  expect(Object.keys(mod)).not.toContain('default');
  expect(typeof mod['Card']).toBe('function');
});

test('hero-path R6.4: for any label id the attribute holds that id, escaped, and no style appears', () => {
  const id = fc.oneof(
    fc.string({ unit: 'binary', minLength: 1, maxLength: 30 }),
    fc.constantFrom('__proto__', 'constructor', '\u{1F680}', 'a"b', 'x'.repeat(100_000)),
  );
  fc.assert(
    fc.property(id, (labelledBy) => {
      const markup = renderToStaticMarkup(createElement(Card, { labelledBy }, 'x'));
      expect(markup).toContain(`aria-labelledby="${esc(labelledBy)}"`);
      expect(markup).not.toMatch(/\sstyle=/);
      expect(markup.match(/<section\b/g)).toHaveLength(1);
    }),
    fcConfig(),
  );
}, 60_000);
