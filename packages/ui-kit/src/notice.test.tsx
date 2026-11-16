// hero-path R6.4, R6.6 (task 4.1): the Notice component, rendered to static markup.
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { Notice } from './notice';

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

test('hero-path R6.6: a notice is a div with the class notice-box and role status', () => {
  const markup = renderToStaticMarkup(createElement(Notice, null, 'Saved'));
  expect(markup).toMatch(/^<div\b/);
  expect(markup).toMatch(/class="notice-box"/);
  expect(markup).toContain('role="status"');
  expect(markup).toContain('>Saved</div>');
});

test('hero-path R6.4: the role is status on every render', () => {
  for (const child of ['', 'x', '<b>', '\u{1F680}']) {
    expect(renderToStaticMarkup(createElement(Notice, null, child))).toContain('role="status"');
  }
});

test('hero-path R6.6: text with <, &, $&, {x} and emoji is escaped or left as it is', () => {
  for (const text of ['<script>1</script>', 'a & b', '$&', '{x}', '\u{1F680}', '__proto__', '']) {
    const markup = renderToStaticMarkup(createElement(Notice, null, text));
    expect(markup.endsWith(`>${esc(text)}</div>`), text).toBe(true);
    expect(markup).not.toContain('<script');
  }
});

test('hero-path R6.6: no style attribute is ever emitted', () => {
  expect(renderToStaticMarkup(createElement(Notice, null, 'x'))).not.toMatch(/\sstyle=/);
});

test('hero-path R6.6: the module has no default export', async () => {
  const mod: Record<string, unknown> = await import('./notice');
  expect(Object.keys(mod)).not.toContain('default');
  expect(typeof mod['Notice']).toBe('function');
});

test('hero-path R6.6: for any text the notice shows it escaped exactly', () => {
  const text = fc.oneof(
    fc.string({ unit: 'binary', maxLength: 40 }),
    fc.constantFrom('', '__proto__', 'constructor', '$&', '&lt;', '\u{1F680}', 'y'.repeat(100_000)),
  );
  fc.assert(
    fc.property(text, (label) => {
      const markup = renderToStaticMarkup(createElement(Notice, null, label));
      expect(markup.endsWith(`>${esc(label)}</div>`)).toBe(true);
      expect(markup).toContain('role="status"');
      expect(markup).not.toMatch(/\sstyle=/);
    }),
    fcConfig(),
  );
}, 60_000);
