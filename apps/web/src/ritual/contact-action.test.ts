// golden-hour-ritual task 2.6 (P13, P14, R1.3, R4.3, R7.2) and repair wave (review finding 14): contact action tests.
// API followed: contactAction(view) and portalFields(packetFields, values) from './contact-action'.
// Oracles written here from the task text and design.md "Contact actions", not copied from code.
// Phone rule (design.md): for type 'phone' remove spaces, hyphens, dots and round brackets from the value; if what is
// left matches /^\+?[0-9]+$/ (so at least one digit) the result is { kind: 'dial', href: 'tel:' + that text },
// otherwise text with the value unchanged. There is NO host check for url contacts; the url rules are unchanged.
// Assumptions (design is silent):
//  - "spaces" means the space character U+0020 only. A tab, a new line or a no-break space is not removed, so the
//    value stays text. No fixed example relies on a tab or a no-break space.
//  - A url value of just 'https://' is not asserted either way.
//  - "whitespace" in a url value means the JavaScript \s class.
//  - A contact whose type does not match its value (a phone with an https value, a url with digits) gives text.
//  - The IN pack contacts are read through contactViews(pack, 'en'); the pack is never changed.
import { type ContactType, type PackPacketField, contactViews, getPack } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { contactAction, portalFields } from './contact-action';

type Action = ReturnType<typeof contactAction>;

const TYPES: readonly ContactType[] = ['phone', 'url', 'instruction'];
const EDGE_VALUES = [
  '',
  ' ',
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '__proto__',
  'constructor',
  'javascript:alert(1)',
  'JaVaScRiPt:alert(1)',
  'tel:1930',
  'http://x',
  'https://',
  'data:text/html,hi',
  '//example.org',
  '1930 ',
  ' 1930',
  '19 30',
  '1930\n',
  '+91-1930',
  '(080) 1234',
  '+91 00000 00000',
  '1800.123.456',
  '+(91)1930',
  '+',
  '( )',
  '-',
  '++1930',
  '19+30',
  'https://a b',
  'https://a\nb',
  ' https://example.org',
  'https://example.org\t',
  '\ud83d\udcb8',
  '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
  'x'.repeat(100_000),
  '1'.repeat(100_000),
];

// Reference rule written from the task text and design.md.
const stripPhone = (value: string): string => value.replace(/[ ().-]/g, '');
function oracle(type: ContactType, value: string): Action {
  if (type === 'phone') {
    const stripped = stripPhone(value);
    if (/^\+?[0-9]+$/.test(stripped)) return { kind: 'dial', href: `tel:${stripped}` };
  }
  if (type === 'url' && value.startsWith('https://') && !/\s/.test(value)) {
    return { kind: 'open', href: value };
  }
  return { kind: 'text', text: value };
}
const ambiguous = (value: string): boolean => value === 'https://';

test('golden-hour-ritual R4.3: fixed phone examples give dial with tel: and the value', () => {
  expect(contactAction({ type: 'phone', value: '1930' })).toEqual({
    kind: 'dial',
    href: 'tel:1930',
  });
  expect(contactAction({ type: 'phone', value: '14416' })).toEqual({
    kind: 'dial',
    href: 'tel:14416',
  });
  expect(contactAction({ type: 'phone', value: '+911234567890' })).toEqual({
    kind: 'dial',
    href: 'tel:+911234567890',
  });
});

test('golden-hour-ritual R4.3: a formatted phone value dials with spaces, hyphens, dots and brackets removed', () => {
  const dials: readonly (readonly [string, string])[] = [
    ['19 30', 'tel:1930'],
    ['1930 ', 'tel:1930'],
    [' 1930', 'tel:1930'],
    ['+91-1930', 'tel:+911930'],
    ['(080) 1234', 'tel:0801234'],
    ['+91 00000 00000', 'tel:+910000000000'],
    ['1800.123.456', 'tel:1800123456'],
    ['+(91)1930', 'tel:+911930'],
    ['  +91  1930  ', 'tel:+911930'],
  ];
  for (const [value, href] of dials) {
    expect(contactAction({ type: 'phone', value })).toEqual({ kind: 'dial', href });
  }
});

test('golden-hour-ritual R4.3: a phone value that is not digits after the removal stays text, unchanged', () => {
  const texts = [
    '1930\n',
    '++1930',
    '19+30',
    '91+1930',
    '+ +91',
    'tel:1930',
    'javascript:alert(1)',
    '1930 ext 2',
    '+',
    '( )',
    '.',
    '-',
    '',
    ' ',
    '1930;2',
    '1930,2',
  ];
  for (const value of texts) {
    expect(contactAction({ type: 'phone', value })).toEqual({ kind: 'text', text: value });
  }
});

test('golden-hour-ritual R4.3: the removal applies to phone contacts only', () => {
  for (const type of ['url', 'instruction'] as const) {
    for (const value of ['19 30', '+91-1930', '(080) 1234']) {
      expect(contactAction({ type, value })).toEqual({ kind: 'text', text: value });
    }
  }
});

test('golden-hour-ritual R1.3: fixed url examples give open only for https without whitespace', () => {
  expect(contactAction({ type: 'url', value: 'https://example.org/path' })).toEqual({
    kind: 'open',
    href: 'https://example.org/path',
  });
  for (const value of [
    'http://x',
    'javascript:alert(1)',
    'https://a b',
    'https://a\nb',
    ' https://x',
    '//example.org',
    '',
  ]) {
    expect(contactAction({ type: 'url', value })).toEqual({ kind: 'text', text: value });
  }
});

test('golden-hour-ritual R4.3: edge values for every type follow the reference rule', () => {
  for (const type of TYPES) {
    for (const value of EDGE_VALUES) {
      if (ambiguous(value)) continue;
      expect(contactAction({ type, value })).toEqual(oracle(type, value));
    }
  }
});

test('golden-hour-ritual R4.3: an instruction contact is always text with the value unchanged', () => {
  for (const value of [...EDGE_VALUES, '1930', 'https://example.org', '+911234567890']) {
    expect(contactAction({ type: 'instruction', value })).toEqual({ kind: 'text', text: value });
  }
});

test('golden-hour-ritual R4.3: tel: and javascript: values are text, never a link', () => {
  for (const type of TYPES) {
    for (const value of [
      'tel:1930',
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:text/html,x',
    ]) {
      expect(contactAction({ type, value })).toEqual({ kind: 'text', text: value });
    }
  }
});

test('golden-hour-ritual R4.3: any type and value give the reference result', () => {
  const valueArb = fc.oneof(
    fc.string({ unit: 'binary', maxLength: 40 }),
    fc.constantFrom(...EDGE_VALUES),
    fc.stringMatching(/^\+?[0-9]{1,15}$/),
    fc.stringMatching(/^[0-9 ().+-]{1,20}$/),
    fc.stringMatching(/^https:\/\/[a-z0-9./-]{1,30}$/),
    fc
      .tuple(
        fc.stringMatching(/^[a-z]{1,8}$/),
        fc.constantFrom(' ', '\n', '\t', '\u00a0', '\u2028'),
      )
      .map(([a, ws]) => `https://${a}${ws}x`),
  );
  fc.assert(
    fc.property(fc.constantFrom(...TYPES), valueArb, (type, value) => {
      fc.pre(!ambiguous(value));
      const view = { type, value };
      const snapshot = structuredClone(view);
      expect(contactAction(view)).toEqual(oracle(type, value));
      expect(view).toEqual(snapshot);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R4.3: dial happens only for a digits-and-plus phone, open only for an https url', () => {
  fc.assert(
    fc.property(
      fc.constantFrom(...TYPES),
      fc.string({ unit: 'binary', maxLength: 40 }),
      (type, value) => {
        fc.pre(!ambiguous(value));
        const a = contactAction({ type, value });
        if (a.kind === 'dial') {
          expect(type).toBe('phone');
          const stripped = stripPhone(value);
          expect(/^\+?[0-9]+$/.test(stripped)).toBe(true);
          expect(a.href).toBe(`tel:${stripped}`);
        } else if (a.kind === 'open') {
          expect(type).toBe('url');
          expect(value.startsWith('https://')).toBe(true);
          expect(/\s/.test(value)).toBe(false);
          expect(a.href).toBe(value);
        } else {
          expect(a.text).toBe(value);
          expect('href' in a).toBe(false);
        }
      },
    ),
    fcConfig(),
  );
});

test('golden-hour-ritual R1.3: the IN pack contacts give dial, open or text as their type says', () => {
  const pack = getPack('IN');
  if (!pack.ok) throw new Error('IN pack must load');
  const views = contactViews(pack.value, 'en');
  if (!views.ok) throw new Error('IN contact views must build');
  const byId = (id: string) => views.value.find((v) => v.id === id);
  const helpline = byId('helpline-1930');
  expect(helpline).toBeDefined();
  if (helpline !== undefined) {
    expect(contactAction(helpline)).toEqual({ kind: 'dial', href: 'tel:1930' });
  }
  const ncrp = byId('ncrp-portal');
  if (ncrp !== undefined) expect(contactAction(ncrp)).toEqual({ kind: 'open', href: ncrp.value });
  const bank = byId('own-bank');
  if (bank !== undefined) expect(contactAction(bank)).toEqual({ kind: 'text', text: bank.value });
  for (const view of views.value) {
    expect(contactAction(view)).toEqual(oracle(view.type, view.value));
  }
});

// ---------- portalFields ----------

const CASE_FIELDS = [
  'amount',
  'bankOrApp',
  'ackNumber',
  'constructor',
  '__proto__',
  'toString',
  'hasOwnProperty',
  '',
];
const packetFieldArb: fc.Arbitrary<PackPacketField> = fc.record({
  portalField: fc.oneof(
    fc.string({ unit: 'grapheme', minLength: 1, maxLength: 12 }),
    fc.constantFrom('Amount', 'Transaction ID'),
  ),
  caseField: fc.constantFrom(...CASE_FIELDS),
});
const anyValue = fc.oneof(
  fc.string({ unit: 'binary', maxLength: 20 }),
  fc.constantFrom(
    '',
    ' ',
    ' padded ',
    '-0',
    'NaN',
    'Infinity',
    '{x}',
    '\ud83d\udcb8',
    'x'.repeat(10_000),
  ),
  fc.constantFrom(-0, Number.NaN, Infinity, 0, 5),
  fc.constantFrom(null, undefined, true, [], [[]], {}, { a: {} }),
);

function oraclePortal(
  packetFields: readonly PackPacketField[],
  values: Readonly<Record<string, unknown>>,
): { portalField: string; value: string }[] {
  const out: { portalField: string; value: string }[] = [];
  for (const f of packetFields) {
    if (!Object.hasOwn(values, f.caseField)) continue;
    const v = values[f.caseField];
    if (typeof v === 'string' && v !== '') out.push({ portalField: f.portalField, value: v });
  }
  return out;
}
const asValues = (
  entries: readonly (readonly [string, unknown])[],
): Readonly<Record<string, string>> =>
  Object.fromEntries(entries) as unknown as Readonly<Record<string, string>>;

test('golden-hour-ritual R7.2: the IN pack packetFields give copy-ready values in pack order', () => {
  const pack = getPack('IN');
  if (!pack.ok) throw new Error('IN pack must load');
  const fields = pack.value.packetFields;
  const values = {
    bankOrApp: 'Example Bank',
    transactionRef: '123456789012',
    amount: '5,000',
    ackNumber: 'ACK-0001',
  };
  const snapshot = structuredClone({ fields, values });
  const result = portalFields(fields, values);
  expect(result).toEqual(oraclePortal(fields, values));
  expect(result.map((r) => r.value)).toEqual(['Example Bank', '123456789012', '5,000', 'ACK-0001']);
  expect({ fields, values }).toEqual(snapshot);
});

test('golden-hour-ritual R7.2: no values gives no entries, and no fields gives no entries', () => {
  const pack = getPack('IN');
  if (!pack.ok) throw new Error('IN pack must load');
  expect(portalFields(pack.value.packetFields, {})).toEqual([]);
  expect(portalFields([], { amount: '5' })).toEqual([]);
});

test('golden-hour-ritual R7.2: an empty string and a missing key leave the entry out', () => {
  const fields: readonly PackPacketField[] = [
    { portalField: 'A', caseField: 'amount' },
    { portalField: 'B', caseField: 'bankOrApp' },
    { portalField: 'C', caseField: 'ackNumber' },
  ];
  expect(portalFields(fields, { amount: '', ackNumber: ' ' })).toEqual([
    { portalField: 'C', value: ' ' },
  ]);
});

test('golden-hour-ritual R7.2: a caseField named constructor or __proto__ never reads the prototype', () => {
  const fields: readonly PackPacketField[] = [
    { portalField: 'P1', caseField: 'constructor' },
    { portalField: 'P2', caseField: '__proto__' },
    { portalField: 'P3', caseField: 'toString' },
    { portalField: 'P4', caseField: 'hasOwnProperty' },
  ];
  expect(portalFields(fields, {})).toEqual([]);
  const inherited = Object.create({ constructor: 'inherited', amount: 'inherited' }) as Record<
    string,
    string
  >;
  expect(portalFields([...fields, { portalField: 'P5', caseField: 'amount' }], inherited)).toEqual(
    [],
  );
  // An OWN key with that name is a real value.
  expect(
    portalFields(
      fields,
      asValues([
        ['constructor', 'own-1'],
        ['__proto__', 'own-2'],
      ]),
    ),
  ).toEqual([
    { portalField: 'P1', value: 'own-1' },
    { portalField: 'P2', value: 'own-2' },
  ]);
  expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
});

test('golden-hour-ritual R7.2: any fields and values give the reference result, in field order', () => {
  fc.assert(
    fc.property(
      fc.array(packetFieldArb, { maxLength: 8 }),
      fc.array(fc.tuple(fc.constantFrom(...CASE_FIELDS), anyValue), { maxLength: 8 }),
      (fields, entries) => {
        const values = asValues(entries);
        const snapshot = structuredClone({ fields, values });
        const result = portalFields(fields, values);
        expect(result).toEqual(oraclePortal(fields, values));
        for (const entry of result) expect(entry.value).not.toBe('');
        expect({ fields, values }).toEqual(snapshot);
        expect(portalFields(fields, values)).toEqual(result);
      },
    ),
    fcConfig(),
  );
});
