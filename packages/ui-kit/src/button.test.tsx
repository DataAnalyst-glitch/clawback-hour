// hero-path R6.4, R6.6 (task 4.1): the Button component, rendered to static markup (no DOM in this project).
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { Button } from './button';

// Independent oracle for React's text escaping.
function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

function openTag(markup: string): string {
  const m = /^<button\b[^>]*>/.exec(markup);
  expect(m).not.toBeNull();
  return m?.[0] ?? '';
}

test('hero-path R6.6: a primary button has the classes the app already uses', () => {
  const tag = openTag(renderToStaticMarkup(createElement(Button, { variant: 'primary' }, 'Go')));
  expect(tag).toContain('type="button"');
  expect(tag).toMatch(/class="button button-primary"/);
});

test('hero-path R6.6: a secondary button has button and button-secondary', () => {
  const tag = openTag(renderToStaticMarkup(createElement(Button, { variant: 'secondary' }, 'Go')));
  expect(tag).toMatch(/class="button button-secondary"/);
  expect(tag).not.toContain('button-primary');
});

test('hero-path R6.4: aria-pressed is absent unless pressed is given', () => {
  const tag = openTag(renderToStaticMarkup(createElement(Button, { variant: 'primary' }, 'Go')));
  expect(tag).not.toContain('aria-pressed');
});

test('hero-path R6.4: pressed true and false are both written as aria-pressed', () => {
  const on = openTag(
    renderToStaticMarkup(createElement(Button, { variant: 'secondary', pressed: true }, 'Go')),
  );
  const off = openTag(
    renderToStaticMarkup(createElement(Button, { variant: 'secondary', pressed: false }, 'Go')),
  );
  expect(on).toContain('aria-pressed="true"');
  expect(off).toContain('aria-pressed="false"');
});

test('hero-path R6.4: disabled adds the disabled attribute, and a normal button has none', () => {
  const off = openTag(
    renderToStaticMarkup(createElement(Button, { variant: 'primary', disabled: true }, 'Go')),
  );
  const on = openTag(renderToStaticMarkup(createElement(Button, { variant: 'primary' }, 'Go')));
  expect(off).toMatch(/\sdisabled(=""|\s|>)/);
  expect(on).not.toContain('disabled');
});

test('hero-path R6.6: the button is not a submit button', () => {
  const markup = renderToStaticMarkup(createElement(Button, { variant: 'primary' }, 'Go'));
  expect(markup).not.toContain('type="submit"');
  expect(markup).not.toContain('<form');
});

test('hero-path R6.6: text with <, &, $&, {x} and emoji is escaped or left as it is', () => {
  const cases: readonly string[] = [
    '<script>x</script>',
    'a & b',
    '$&',
    "$1 $` $'",
    '{x} {{y}}',
    '\u{1F680} \u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
    '__proto__',
    'constructor',
    '"quoted" \'single\'',
    '',
  ];
  for (const text of cases) {
    const markup = renderToStaticMarkup(createElement(Button, { variant: 'primary' }, text));
    expect(markup.endsWith(`>${esc(text)}</button>`), text).toBe(true);
    expect(markup).not.toContain('<script');
  }
});

test('hero-path R6.6: no style attribute is ever emitted', () => {
  for (const pressed of [undefined, true, false]) {
    for (const disabled of [undefined, true, false]) {
      for (const variant of ['primary', 'secondary'] as const) {
        const props = {
          variant,
          ...(pressed === undefined ? {} : { pressed }),
          ...(disabled === undefined ? {} : { disabled }),
        };
        expect(renderToStaticMarkup(createElement(Button, props, 'x'))).not.toMatch(/\sstyle=/);
      }
    }
  }
});

test('hero-path R6.6: the module has no default export', async () => {
  const mod: Record<string, unknown> = await import('./button');
  expect(Object.keys(mod)).not.toContain('default');
  expect(typeof mod['Button']).toBe('function');
});

test('hero-path R6.6: for any text the label is escaped exactly, with no style and one button', () => {
  const text = fc.oneof(
    fc.string({ unit: 'binary', maxLength: 40 }),
    fc.constantFrom(
      '',
      '__proto__',
      'constructor',
      '$&',
      '<b>',
      '&amp;',
      '\u{1F680}',
      'x'.repeat(100_000),
    ),
  );
  fc.assert(
    fc.property(text, fc.constantFrom('primary', 'secondary'), (label, variant) => {
      const markup = renderToStaticMarkup(createElement(Button, { variant }, label));
      expect(markup.endsWith(`>${esc(label)}</button>`)).toBe(true);
      expect(markup).not.toMatch(/\sstyle=/);
      expect(markup.match(/<button\b/g)).toHaveLength(1);
    }),
    fcConfig(),
  );
}, 60_000);
