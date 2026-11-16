// inclusive-ui R1.1, R1.2, R3.2, R3.7 (task 2.3): the presentational text size control (design 3).
// Assumption: props are { groupLabel, names: { normal, large, largest }, value, onChange } and the buttons show
// "A", "A+" and "A++" (not translated). `names` are the accessible names from the text.size.* keys.
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { TextSizeControl } from './text-size-control';

type Size = 'normal' | 'large' | 'largest';

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

const NAMES = {
  normal: 'Normal text size',
  large: 'Large text size',
  largest: 'Largest text size',
} as const;

function render(
  value: Size,
  groupLabel = 'Text size',
  names: Readonly<Record<Size, string>> = NAMES,
) {
  return renderToStaticMarkup(
    createElement(TextSizeControl, { groupLabel, names, value, onChange: () => undefined }),
  );
}

function buttons(markup: string): string[] {
  return [...markup.matchAll(/<button\b[\s\S]*?<\/button>/g)].map((m) => m[0]);
}

test('inclusive-ui R1.1: a group named by the label holds three buttons A, A+ and A++ in that order', () => {
  const markup = render('normal');
  expect(markup).toMatch(/role="group"/);
  expect(markup).toContain('aria-label="Text size"');
  const found = buttons(markup);
  expect(found).toHaveLength(3);
  const visible = found.map((b) =>
    b
      .replace(/<svg[\s\S]*?<\/svg>/g, '')
      .replace(/<[^>]+>/g, '')
      .trim(),
  );
  expect(visible).toEqual(['A', 'A+', 'A++']);
});

test('inclusive-ui R1.1 R3.2: each button has the accessible name of its size', () => {
  const found = buttons(render('large'));
  expect(found[0]).toContain(`aria-label="${NAMES.normal}"`);
  expect(found[1]).toContain(`aria-label="${NAMES.large}"`);
  expect(found[2]).toContain(`aria-label="${NAMES.largest}"`);
});

test.each<readonly [Size, number]>([
  ['normal', 0],
  ['large', 1],
  ['largest', 2],
])('inclusive-ui R1.1: with %s chosen only button %i is pressed', (value, index) => {
  const found = buttons(render(value));
  found.forEach((button, i) => {
    expect(button, `${value} ${String(i)}`).toContain(`aria-pressed="${String(i === index)}"`);
  });
});

test('inclusive-ui R3.7: the chosen size shows a check glyph, the others do not', () => {
  for (const [value, index] of [
    ['normal', 0],
    ['large', 1],
    ['largest', 2],
  ] as const) {
    buttons(render(value)).forEach((button, i) => {
      expect(/<svg/.test(button), `${value} ${String(i)}`).toBe(i === index);
    });
  }
});

test('inclusive-ui R1.7: the buttons are secondary and never primary', () => {
  for (const button of buttons(render('large'))) {
    expect(button).toContain('button-secondary');
    expect(button).not.toContain('button-primary');
    expect(button).toContain('type="button"');
  }
});

test('inclusive-ui R1.2: no inline style, form or positive tabindex', () => {
  const markup = render('largest');
  expect(markup).not.toMatch(/\sstyle=/);
  expect(markup).not.toContain('<form');
  expect(markup).not.toMatch(/tabindex="[1-9]/i);
});

test('inclusive-ui R3.2: for any label text the names are escaped exactly and three buttons remain', () => {
  const text = fc.oneof(
    fc.string({ unit: 'binary', minLength: 1, maxLength: 30 }),
    fc.constantFrom(
      '__proto__',
      'constructor',
      '"q"',
      '<b>',
      '$&',
      '\u{1F680}',
      'y'.repeat(100_000),
    ),
  );
  fc.assert(
    fc.property(text, text, text, text, (group, a, b, c) => {
      const markup = render('largest', group, { normal: a, large: b, largest: c });
      expect(markup).toContain(`aria-label="${esc(group)}"`);
      expect(markup).toContain(`aria-label="${esc(a)}"`);
      expect(markup).toContain(`aria-label="${esc(b)}"`);
      expect(markup).toContain(`aria-label="${esc(c)}"`);
      expect(buttons(markup)).toHaveLength(3);
    }),
    fcConfig(),
  );
}, 60_000);
