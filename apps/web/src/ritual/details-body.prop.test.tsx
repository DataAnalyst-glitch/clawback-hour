// ui-calm-polish R2.3 (Property 3): "This is correct" shows exactly for suggested (proposed) values.
// The screen is rendered to static markup with the real React and the real en catalog. Values go into
// attributes, where '>' is escaped, so a generated value cannot fake a button.
import fc from 'fast-check';
import { renderToStaticMarkup } from 'react-dom/server';
import { getPack } from '@clawback/packs';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { DETAIL_KEYS, type DetailField, type Details } from './details';
import { DetailsBody } from './details-body';
import type { ScreenProps } from './screen-props';

const t = createTranslator(CATALOGS, 'en');

// DetailsBody reads pack.refFormats (task 3.7), so the real bundled IN pack is used.
// With it, the reference format message ("A UTR has 12 digits. ...") can show for upi or imps. It holds neither
// the "This is correct" button text nor the "Confirmed" paragraph, so the two counts below are unaffected.
const loaded = getPack('IN');
if (!loaded.ok) throw new Error('The IN pack did not load.');
const IN_PACK = loaded.value;

function markupFor(details: Details): string {
  const props = {
    t,
    locale: 'en',
    view: { details } as unknown as ScreenProps['view'],
    pack: IN_PACK,
    send: () => undefined,
  } satisfies ScreenProps;
  return renderToStaticMarkup(<DetailsBody {...props} />);
}

function countOf(markup: string, needle: string): number {
  return markup.split(needle).length - 1;
}

const EDGE_VALUES = [
  '',
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '__proto__',
  'constructor',
  'x'.repeat(5000),
  '\u{1F600}',
  '\u0c30\u0c35\u0c3f',
  '<b>This is correct</b>',
  '>This is correct</button>',
];

const valueArb = fc.oneof(fc.constantFrom(...EDGE_VALUES), fc.string({ maxLength: 40 }));
const fieldArb: fc.Arbitrary<DetailField | undefined> = fc.oneof(
  fc.constant(undefined),
  fc.record({
    value: valueArb,
    status: fc.constantFrom<DetailField['status']>('proposed', 'edited', 'confirmed'),
  }),
);
const detailsArb: fc.Arbitrary<Details> = fc
  .array(fieldArb, { minLength: DETAIL_KEYS.length, maxLength: DETAIL_KEYS.length })
  .map((fields) => {
    const out: Record<string, DetailField> = {};
    DETAIL_KEYS.forEach((key, i) => {
      const field = fields[i];
      if (field !== undefined) out[key] = field;
    });
    return out;
  });

test('ui-calm-polish R2.3: Feature: ui-calm-polish, Property 3: "This is correct" shows exactly for suggested values', () => {
  const button = `>${t('ritual.details.confirm')}</button>`;
  const confirmedText = `>${t('ritual.details.confirmed')}</p>`;
  fc.assert(
    fc.property(detailsArb, (details) => {
      const markup = markupFor(details);
      const fields = DETAIL_KEYS.map((key) => details[key]);
      const proposed = fields.filter((f) => f?.status === 'proposed').length;
      const confirmed = fields.filter((f) => f?.status === 'confirmed').length;
      expect(countOf(markup, button)).toBe(proposed);
      expect(countOf(markup, confirmedText)).toBe(confirmed);
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R2.3: fixed examples: none for edited or confirmed, one per proposed field', () => {
  const all = (status: DetailField['status']): Details =>
    Object.fromEntries(DETAIL_KEYS.map((key) => [key, { value: '1', status }]));
  const button = `>${t('ritual.details.confirm')}</button>`;
  expect(countOf(markupFor({}), button)).toBe(0);
  expect(countOf(markupFor(all('edited')), button)).toBe(0);
  expect(countOf(markupFor(all('confirmed')), button)).toBe(0);
  expect(countOf(markupFor(all('proposed')), button)).toBe(DETAIL_KEYS.length);
});
