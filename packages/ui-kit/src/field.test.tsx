// hero-path R6.4, R6.6 (task 4.1): the Field component (label, input, hint, error), rendered to static markup.
// The ids of the hint and error paragraphs are not fixed by the spec, so the tests read them from the markup.
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { Field } from './field';

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

interface FieldProps {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly error?: string;
  readonly value: string;
  readonly onChange: (v: string) => void;
}

function render(props: Omit<FieldProps, 'onChange'>): string {
  return renderToStaticMarkup(createElement(Field, { ...props, onChange: () => undefined }));
}

function inputTag(markup: string): string {
  const m = /<input\b[^>]*>/.exec(markup);
  expect(m).not.toBeNull();
  return m?.[0] ?? '';
}

function attr(tag: string, name: string): string | undefined {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
  return m?.[1];
}

/** The text of the element whose id is `id`, or undefined when no element has it. */
function textOfId(markup: string, id: string): string | undefined {
  const m = new RegExp(`<(\\w+)\\b[^>]*\\sid="${id}"[^>]*>([^<]*)</\\1>`).exec(markup);
  return m?.[2];
}

test('hero-path R6.4: the label is tied to the input by the same id', () => {
  const markup = render({ id: 'f-amount', label: 'Amount', value: '' });
  expect(markup).toMatch(/<label\b[^>]*\sfor="f-amount"[^>]*>Amount<\/label>/);
  expect(attr(inputTag(markup), 'id')).toBe('f-amount');
});

test('hero-path R6.4: the input shows the value', () => {
  const markup = render({ id: 'a', label: 'L', value: '5,000' });
  expect(attr(inputTag(markup), 'value')).toBe('5,000');
});

test('hero-path R6.4: with no hint and no error there is no aria-describedby and no aria-invalid', () => {
  const tag = inputTag(render({ id: 'a', label: 'L', value: '' }));
  expect(tag).not.toContain('aria-describedby');
  expect(tag).not.toContain('aria-invalid');
});

test('hero-path R6.4: a hint is shown and the input points at it', () => {
  const markup = render({ id: 'a', label: 'L', hint: 'Use digits only.', value: '' });
  const ids = (attr(inputTag(markup), 'aria-describedby') ?? '').split(' ').filter(Boolean);
  expect(ids).toHaveLength(1);
  expect(textOfId(markup, ids[0] ?? '')).toBe('Use digits only.');
  expect(inputTag(markup)).not.toContain('aria-invalid');
});

test('hero-path R6.4: an error is shown, the input points at it and is marked invalid', () => {
  const markup = render({ id: 'a', label: 'L', error: 'Please check this.', value: 'x' });
  const tag = inputTag(markup);
  const ids = (attr(tag, 'aria-describedby') ?? '').split(' ').filter(Boolean);
  expect(ids).toHaveLength(1);
  expect(textOfId(markup, ids[0] ?? '')).toBe('Please check this.');
  expect(attr(tag, 'aria-invalid')).toBe('true');
});

test('hero-path R6.4: with a hint and an error, both ids are listed, are different and exist', () => {
  const markup = render({ id: 'a', label: 'L', hint: 'Hint text', error: 'Error text', value: '' });
  const ids = (attr(inputTag(markup), 'aria-describedby') ?? '').split(' ').filter(Boolean);
  expect(ids).toHaveLength(2);
  expect(new Set(ids).size).toBe(2);
  const texts = ids.map((id) => textOfId(markup, id));
  expect(texts).toContain('Hint text');
  expect(texts).toContain('Error text');
});

test('hero-path R6.4: every id in aria-describedby is the id of an element in the markup', () => {
  for (const hint of [undefined, 'h']) {
    for (const error of [undefined, 'e']) {
      const props = {
        id: 'fld',
        label: 'L',
        value: '',
        ...(hint === undefined ? {} : { hint }),
        ...(error === undefined ? {} : { error }),
      };
      const markup = render(props);
      const ids = (attr(inputTag(markup), 'aria-describedby') ?? '').split(' ').filter(Boolean);
      expect(ids).toHaveLength((hint === undefined ? 0 : 1) + (error === undefined ? 0 : 1));
      for (const id of ids) expect(textOfId(markup, id), id).toBeDefined();
    }
  }
});

test('hero-path R6.6: label, hint, error and value with <, &, $&, {x} and emoji are escaped or unchanged', () => {
  const text = '<b>&</b> $& {x} \u{1F680} __proto__';
  const markup = render({ id: 'a', label: text, hint: text, error: text, value: text });
  expect(markup).not.toContain('<b>');
  expect(markup.split(esc(text)).length - 1).toBeGreaterThanOrEqual(4);
});

test('hero-path R6.6: no style attribute is ever emitted', () => {
  expect(render({ id: 'a', label: 'L', value: '' })).not.toMatch(/\sstyle=/);
  expect(render({ id: 'a', label: 'L', hint: 'h', error: 'e', value: 'v' })).not.toMatch(
    /\sstyle=/,
  );
});

test('ui-calm-polish R8.1: the input always has autocomplete="off" and an inputmode, text by default', () => {
  const tag = inputTag(render({ id: 'a', label: 'L', value: '' }));
  expect(attr(tag, 'autoComplete') ?? attr(tag, 'autocomplete')).toBe('off');
  expect(attr(tag, 'inputMode') ?? attr(tag, 'inputmode')).toBe('text');
  const withAll = inputTag(render({ id: 'a', label: 'L', hint: 'h', error: 'e', value: 'v' }));
  expect(attr(withAll, 'autoComplete') ?? attr(withAll, 'autocomplete')).toBe('off');
  expect(attr(withAll, 'inputMode') ?? attr(withAll, 'inputmode')).toBe('text');
});

test('ui-calm-polish R8.2: an inputMode prop is passed through, and autocomplete stays off', () => {
  const markup = renderToStaticMarkup(
    createElement(Field, {
      id: 'a',
      label: 'L',
      value: '',
      inputMode: 'numeric',
      onChange: () => undefined,
    }),
  );
  const tag = inputTag(markup);
  expect(attr(tag, 'inputMode') ?? attr(tag, 'inputmode')).toBe('numeric');
  expect(attr(tag, 'autoComplete') ?? attr(tag, 'autocomplete')).toBe('off');
});

test('hero-path R6.6: the module has no default export', async () => {
  const mod: Record<string, unknown> = await import('./field');
  expect(Object.keys(mod)).not.toContain('default');
  expect(typeof mod['Field']).toBe('function');
});

test('hero-path R6.4: for any texts the label and the value are escaped exactly, and the wiring holds', () => {
  const text = fc.oneof(
    fc.string({ unit: 'binary', minLength: 1, maxLength: 30 }),
    fc.constantFrom('__proto__', 'constructor', '\u{1F680}', '{x}', '$&', 'z'.repeat(100_000)),
  );
  const id = fc.constantFrom('a', 'field-1', 'x_y', '__proto__', 'constructor');
  fc.assert(
    fc.property(
      id,
      text,
      fc.option(text, { nil: undefined }),
      fc.option(text, { nil: undefined }),
      text,
      (fid, label, hint, error, value) => {
        const props = {
          id: fid,
          label,
          value,
          ...(hint === undefined ? {} : { hint }),
          ...(error === undefined ? {} : { error }),
        };
        const markup = render(props);
        expect(markup).toContain(`>${esc(label)}</label>`);
        const tag = inputTag(markup);
        expect(attr(tag, 'id')).toBe(esc(fid));
        expect(attr(tag, 'value')).toBe(esc(value));
        const ids = (attr(tag, 'aria-describedby') ?? '').split(' ').filter(Boolean);
        expect(ids).toHaveLength((hint === undefined ? 0 : 1) + (error === undefined ? 0 : 1));
        expect(tag.includes('aria-invalid')).toBe(error !== undefined);
        expect(markup).not.toMatch(/\sstyle=/);
      },
    ),
    fcConfig(),
  );
}, 60_000);
