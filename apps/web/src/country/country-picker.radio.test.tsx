// ui-final-polish R2.1, R2.2, R2.3, R2.5 (task 1.2): the country chooser as radio cards.
// Feature: ui-final-polish, Property 3: Exactly one country is chosen.
// Static markup (the web test project has no DOM). onChange is checked by walking the element tree that
// CountryPicker returns, which has no hooks, and calling the real handler on each radio input.
import type { CountryCode } from '@clawback/packs';
import fc from 'fast-check';
import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator, type Translate } from '../i18n/translate';
import type { CountryOption } from './country-list';
import { CountryPicker } from './country-picker';

const EN = CATALOGS.en;
const CODES: readonly CountryCode[] = ['IN', 'GB', 'US'];
const t = createTranslator(CATALOGS, 'en');

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

interface Props {
  readonly t: Translate;
  readonly value: CountryCode;
  readonly options: readonly CountryOption[];
  readonly onChange: (code: CountryCode) => void;
}

function props(
  value: CountryCode,
  options: readonly CountryOption[],
  onChange: (code: CountryCode) => void = () => undefined,
  translate: Translate = t,
): Props {
  return { t: translate, value, options, onChange };
}

function render(p: Props): string {
  return renderToStaticMarkup(createElement(CountryPicker, p));
}

function tags(markup: string, name: string): string[] {
  return [...markup.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => m[0]);
}

function attr(tag: string, name: string): string | undefined {
  const m = new RegExp(`\\s${name}(?:="([^"]*)")?(?=[\\s/>])`).exec(tag);
  return m === null ? undefined : (m[1] ?? '');
}

function radios(markup: string): string[] {
  return tags(markup, 'input').filter((tag) => attr(tag, 'type') === 'radio');
}

function labelClasses(markup: string): string[][] {
  return tags(markup, 'label').map((tag) =>
    (attr(tag, 'class') ?? '')
      .split(/\s+/)
      .filter((c) => c !== '' && !/selected|checked|active|current/i.test(c))
      .sort(),
  );
}

function inputsIn(node: ReactNode, found: ReactElement<Record<string, unknown>>[] = []) {
  if (Array.isArray(node)) {
    for (const child of node as ReactNode[]) inputsIn(child, found);
  } else if (isValidElement(node)) {
    const el = node as ReactElement<Record<string, unknown>>;
    if (el.type === 'input') found.push(el);
    inputsIn(el.props['children'] as ReactNode, found);
  }
  return found;
}

const FULL_OPTIONS: readonly CountryOption[] = [
  { code: 'IN', full: true },
  { code: 'GB', full: false },
  { code: 'US', full: false },
];

// Edge-value label texts (factory-line): empty, markup, proto keys, long, unicode, emoji, minus zero text.
const EDGE_TEXTS: readonly string[] = [
  '',
  '<b>x</b>',
  '__proto__',
  'constructor',
  'a'.repeat(5000),
  'తెలుగు',
  '🕯️👻',
  '-0',
  'NaN',
  'Infinity',
];

const subsetArb = fc
  .subarray([...CODES], { minLength: 1 })
  .chain((codes) =>
    fc.tuple(
      fc.shuffledSubarray(codes, { minLength: codes.length, maxLength: codes.length }),
      fc.constantFrom(...codes),
      fc.array(fc.boolean(), { minLength: 3, maxLength: 3 }),
    ),
  )
  .map(([codes, value, fulls]) => ({
    value,
    options: codes.map((code, i): CountryOption => ({ code, full: fulls[i] ?? false })),
  }));

test('ui-final-polish R2.2: the chooser is a radiogroup named by picker-label', () => {
  const markup = render(props('IN', FULL_OPTIONS));
  const group = tags(markup, 'div').find((tag) => attr(tag, 'role') === 'radiogroup');
  expect(group).toBeDefined();
  expect(attr(group ?? '', 'aria-labelledby')).toBe('picker-label');
  const labelTag = tags(markup, 'p').find((tag) => attr(tag, 'id') === 'picker-label');
  expect(labelTag).toBeDefined();
  expect(markup).toContain(esc(EN['picker.label'] ?? ''));
  expect(markup).not.toMatch(/role="group"/);
});

test('ui-final-polish R2.2: there is one radio per option, with one shared name, and no button', () => {
  const markup = render(props('GB', FULL_OPTIONS));
  const found = radios(markup);
  expect(found).toHaveLength(3);
  const names = new Set(found.map((tag) => attr(tag, 'name')));
  expect(names.size).toBe(1);
  expect([...names][0]).toBeTruthy();
  expect(found.map((tag) => attr(tag, 'value'))).toEqual(['IN', 'GB', 'US']);
  expect(markup).not.toContain('<button');
});

test('ui-final-polish R2.2: no element carries aria-pressed', () => {
  for (const value of CODES) {
    expect(render(props(value, FULL_OPTIONS))).not.toContain('aria-pressed');
  }
});

test.each(CODES)('ui-final-polish R2.2: only %s is checked when it is the value', (value) => {
  const found = radios(render(props(value, FULL_OPTIONS)));
  for (const tag of found) {
    expect(
      attr(tag, 'checked') !== undefined,
      `${attr(tag, 'value') ?? '(none)'} for ${value}`,
    ).toBe(attr(tag, 'value') === value);
  }
});

test('ui-final-polish R2.2: onChange fires with the code of the radio that changed', () => {
  const inputs = inputsIn(CountryPicker(props('IN', FULL_OPTIONS)));
  expect(inputs).toHaveLength(3);
  for (const input of inputs) {
    const seen: CountryCode[] = [];
    const p = props('IN', FULL_OPTIONS, (code) => seen.push(code));
    const fresh = inputsIn(CountryPicker(p)).find(
      (el) => el.props['value'] === input.props['value'],
    );
    const handler = fresh?.props['onChange'] as ((event: unknown) => void) | undefined;
    expect(handler).toBeTypeOf('function');
    handler?.({ target: { value: input.props['value'], checked: true } });
    expect(seen).toEqual([input.props['value']]);
  }
});

test('ui-final-polish R2.3: the selected card shows one check icon and unselected cards show none', () => {
  for (const value of CODES) {
    const markup = render(props(value, FULL_OPTIONS));
    expect(markup.match(/<svg\b/g)?.length ?? 0, value).toBe(1);
  }
});

test('ui-final-polish R2.1: Telugu labels fill the same three radio cards', () => {
  const te = createTranslator(CATALOGS, 'te');
  const markup = render(props('IN', FULL_OPTIONS, () => undefined, te));
  expect(radios(markup)).toHaveLength(3);
  expect(markup).toContain(esc(CATALOGS.te['picker.country.IN'] ?? ''));
});

test('ui-final-polish R2.1: the radio count follows the options, even for odd label text', () => {
  for (const text of EDGE_TEXTS) {
    const odd: Translate = () => text;
    const markup = render(props('US', FULL_OPTIONS, () => undefined, odd));
    expect(radios(markup), JSON.stringify(text.slice(0, 20))).toHaveLength(3);
    expect(markup).not.toContain('aria-pressed');
  }
});

test('ui-final-polish R2.2, R2.3: Property 3, one checked radio, one check icon, equal card classes', () => {
  fc.assert(
    fc.property(subsetArb, fc.constantFrom(...EDGE_TEXTS, 'India'), ({ value, options }, text) => {
      const odd: Translate = (key) => (key.startsWith('picker.country.') ? text : t(key));
      const markup = render(props(value, options, () => undefined, odd));
      const found = radios(markup);
      expect(found).toHaveLength(options.length);
      const checked = found.filter((tag) => attr(tag, 'checked') !== undefined);
      expect(checked).toHaveLength(1);
      expect(attr(checked[0] ?? '', 'value')).toBe(value);
      expect(new Set(found.map((tag) => attr(tag, 'name'))).size).toBe(1);
      expect(markup.match(/<svg\b/g)?.length ?? 0).toBe(1);
      expect(markup).not.toContain('aria-pressed');
      const classes = labelClasses(markup).map((c) => c.join(' '));
      expect(classes).toHaveLength(options.length);
      expect(new Set(classes).size).toBe(1);
    }),
    fcConfig(),
  );
});

// Pinned examples (no shrunk failure exists yet): a list with one option and a hostile label.
test('ui-final-polish R2.2: pinned example, a single option is the one checked radio', () => {
  const markup = render(
    props(
      'GB',
      [{ code: 'GB', full: false }],
      () => undefined,
      () => '__proto__',
    ),
  );
  const found = radios(markup);
  expect(found).toHaveLength(1);
  expect(attr(found[0] ?? '', 'checked')).toBeDefined();
});
