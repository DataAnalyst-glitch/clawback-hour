// golden-hour-ritual task 2.5 (P5, R4.1, R4.2) and the repair wave (review finding 15): teleprompter tests.
// ui-calm-polish task 1.5 (R5.1, R5.2, R5.4, Property 6): the `helpline` line and the `helpline` input are removed.
// API followed: buildTeleprompter({ catalog, details, ackRef? }): Result<readonly TeleprompterLine[], CoreError>
// and plainTeleprompterLines({ details, ackRef? }): readonly TeleprompterLine[] (fallback, no template).
// Two inline catalogs (English and Telugu), clearly fake text. Each template has at most one placeholder, so the
// oracle can build the expected text with split/join without any chance of expanding a value twice.
// Assumptions (design is silent):
//  - A missing or stray-brace template matters only for a line that is needed (intro, or a confirmed
//    field). An unneeded line with a bad template is not asserted either way.
//  - A template that names a placeholder this module never fills (for example {foo}) is not asserted.
//  - Confirmed values are single-line text, as confirmField guarantees.
import { type CoreError, type Result } from '@clawback/core';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import type { DetailField, Details } from './details';
import { buildTeleprompter, plainTeleprompterLines, type TeleprompterLine } from './teleprompter';

const PREFIX = 'ritual.teleprompter.';
const LINES = [
  { id: 'intro', placeholder: undefined, field: undefined },
  { id: 'amount', placeholder: 'amount', field: 'amount' },
  { id: 'when', placeholder: 'when', field: 'incidentTime' },
  { id: 'reference', placeholder: 'reference', field: 'reference' },
  { id: 'bank', placeholder: 'bank', field: 'bankOrApp' },
  { id: 'beneficiary', placeholder: 'beneficiary', field: 'beneficiary' },
  { id: 'ack', placeholder: 'ack', field: undefined },
] as const;
type LineId = (typeof LINES)[number]['id'];

const EN: Readonly<Record<string, string>> = {
  'ritual.teleprompter.intro': 'Hello. I want to report an online payment fraud.',
  'ritual.teleprompter.amount': 'The amount was {amount}.',
  'ritual.teleprompter.when': 'It happened at {when}.',
  'ritual.teleprompter.reference': 'The transaction reference is {reference}.',
  'ritual.teleprompter.bank': 'The bank or app is {bank}.',
  'ritual.teleprompter.beneficiary': 'The money went to {beneficiary}.',
  'ritual.teleprompter.ack': 'My acknowledgement number is {ack}.',
};
// Telugu catalog: AI draft, native review pending (T-020). Test text only; it is not shipped copy.
const TE: Readonly<Record<string, string>> = {
  'ritual.teleprompter.intro':
    '\u0c28\u0c2e\u0c38\u0c4d\u0c15\u0c3e\u0c30\u0c02. \u0c28\u0c47\u0c28\u0c41 \u0c2e\u0c4b\u0c38\u0c02 \u0c17\u0c41\u0c30\u0c3f\u0c02\u0c1a\u0c3f \u0c1a\u0c46\u0c2a\u0c4d\u0c2a\u0c3e\u0c32\u0c28\u0c41\u0c15\u0c41\u0c02\u0c1f\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41.',
  'ritual.teleprompter.amount': '\u0c2e\u0c4a\u0c24\u0c4d\u0c24\u0c02 {amount}.',
  'ritual.teleprompter.when': '\u0c38\u0c2e\u0c2f\u0c02 {when}.',
  'ritual.teleprompter.reference':
    '\u0c30\u0c3f\u0c2b\u0c30\u0c46\u0c28\u0c4d\u0c38\u0c4d {reference}.',
  'ritual.teleprompter.bank': '\u0c2c\u0c4d\u0c2f\u0c3e\u0c02\u0c15\u0c4d {bank}.',
  'ritual.teleprompter.beneficiary': '\u0c17\u0c4d\u0c30\u0c39\u0c40\u0c24 {beneficiary}.',
  'ritual.teleprompter.ack':
    '\u0c05\u0c15\u0c4d\u0c28\u0c4b\u0c32\u0c46\u0c21\u0c4d\u0c1c\u0c4d {ack}.',
};
const CATALOGS: readonly (readonly [string, Readonly<Record<string, string>>])[] = [
  ['en', EN],
  ['te', TE],
];

const confirmed = (value: string): DetailField => ({ value, status: 'confirmed' });

// A new catalog without one key (no `delete`, so the original catalog is never changed).
function withoutKey(
  catalog: Readonly<Record<string, string>>,
  key: string,
): Readonly<Record<string, string>> {
  return Object.fromEntries(Object.entries(catalog).filter(([k]) => k !== key));
}

interface Values {
  amount?: string;
  incidentTime?: string;
  reference?: string;
  bankOrApp?: string;
  beneficiary?: string;
  ackRef?: string;
}

// Reference output: the lines that must appear, in order, with split/join insertion.
function expectedLines(
  catalog: Readonly<Record<string, string>>,
  values: Values,
): TeleprompterLine[] {
  const valueOf = (id: LineId): string | undefined => {
    switch (id) {
      case 'intro':
        return '';
      case 'amount':
        return values.amount;
      case 'when':
        return values.incidentTime;
      case 'reference':
        return values.reference;
      case 'bank':
        return values.bankOrApp;
      case 'beneficiary':
        return values.beneficiary;
      case 'ack':
        return values.ackRef;
    }
  };
  const out: TeleprompterLine[] = [];
  for (const line of LINES) {
    const value = valueOf(line.id);
    if (value === undefined) continue;
    const template = catalog[PREFIX + line.id] ?? '';
    if (line.placeholder === undefined) {
      out.push({ id: line.id, text: template });
      continue;
    }
    const parts = template.split(`{${line.placeholder}}`);
    out.push({ id: line.id, text: (parts[0] ?? '') + value + (parts[1] ?? '') });
  }
  return out;
}

function detailsOf(values: Values): Details {
  const d: Record<string, DetailField> = {};
  if (values.amount !== undefined) d['amount'] = confirmed(values.amount);
  if (values.incidentTime !== undefined) d['incidentTime'] = confirmed(values.incidentTime);
  if (values.reference !== undefined) d['reference'] = confirmed(values.reference);
  if (values.bankOrApp !== undefined) d['bankOrApp'] = confirmed(values.bankOrApp);
  if (values.beneficiary !== undefined) d['beneficiary'] = confirmed(values.beneficiary);
  return d;
}

function linesOf(r: Result<readonly TeleprompterLine[], CoreError>): readonly TeleprompterLine[] {
  if (!r.ok) throw new Error(`expected ok, got ${r.error.code} ${r.error.path ?? ''}`);
  return r.value;
}

const value = fc
  .oneof(
    fc.string({ unit: 'grapheme', minLength: 1, maxLength: 20 }),
    fc.constantFrom(
      '5,000',
      '123456789012',
      ' padded ',
      '-0',
      'NaN',
      'Infinity',
      '-Infinity',
      '__proto__',
      'constructor',
      '{amount}',
      '{helpline}',
      '{',
      '}',
      '$&',
      "$'",
      '$1',
      '\ud83d\udcb8',
      '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
      'x'.repeat(64),
    ),
  )
  .filter((s) => s.length >= 1 && !s.includes('undefined') && !/[\n\r\u2028\u2029]/.test(s));
const optional = fc.option(value, { nil: undefined });
const valuesArb: fc.Arbitrary<Values> = fc
  .record({
    amount: optional,
    incidentTime: optional,
    reference: optional,
    bankOrApp: optional,
    beneficiary: optional,
    ackRef: optional,
  })
  .map((r) => {
    const v: Values = {};
    for (const [k, x] of Object.entries(r))
      if (x !== undefined) (v as Record<string, string>)[k] = x;
    return v;
  });
test('golden-hour-ritual R4.1: a full example in English and Telugu has the seven lines in order', () => {
  const values: Values = {
    amount: '5,000',
    incidentTime: '2026-11-16 10:30',
    reference: '123456789012',
    bankOrApp: 'Example Bank',
    beneficiary: 'someone@example',
    ackRef: 'ACK-0001',
  };
  for (const [, catalog] of CATALOGS) {
    const details = detailsOf(values);
    const snapshot = structuredClone({ details, catalog });
    const lines = linesOf(buildTeleprompter({ catalog, details, ackRef: 'ACK-0001' }));
    expect(lines.map((l) => l.id)).toEqual([
      'intro',
      'amount',
      'when',
      'reference',
      'bank',
      'beneficiary',
      'ack',
    ]);
    expect(lines).toEqual(expectedLines(catalog, values));
    expect({ details, catalog }).toEqual(snapshot);
  }
});

test('golden-hour-ritual R4.1: with nothing confirmed only the intro appears', () => {
  for (const [, catalog] of CATALOGS) {
    const lines = linesOf(buildTeleprompter({ catalog, details: {} }));
    expect(lines).toEqual(expectedLines(catalog, {}));
    expect(lines.map((l) => l.id)).toEqual(['intro']);
  }
});

test('golden-hour-ritual R4.1: proposed and edited values are never used', () => {
  const details: Details = {
    amount: { value: 'PROPOSED-AMOUNT', status: 'proposed' },
    incidentTime: { value: 'EDITED-TIME', status: 'edited' },
    reference: { value: 'PROPOSED-REF', status: 'proposed' },
    bankOrApp: { value: 'EDITED-BANK', status: 'edited' },
    beneficiary: confirmed('Confirmed Person'),
  };
  for (const [, catalog] of CATALOGS) {
    const lines = linesOf(buildTeleprompter({ catalog, details }));
    expect(lines).toEqual(expectedLines(catalog, { beneficiary: 'Confirmed Person' }));
    for (const line of lines) {
      for (const secret of ['PROPOSED-AMOUNT', 'EDITED-TIME', 'PROPOSED-REF', 'EDITED-BANK']) {
        expect(line.text.split(secret)).toHaveLength(1);
      }
    }
  }
});

test('golden-hour-ritual R4.2: for any confirmed values the lines equal the reference output, unchanged, in en and te', () => {
  fc.assert(
    fc.property(valuesArb, (values) => {
      for (const [, catalog] of CATALOGS) {
        const details = detailsOf(values);
        const snapshot = structuredClone({ details, catalog });
        const input = {
          catalog,
          details,
          ...(values.ackRef === undefined ? {} : { ackRef: values.ackRef }),
        };
        const lines = linesOf(buildTeleprompter(input));
        expect(lines).toEqual(expectedLines(catalog, values));
        for (const line of lines) expect(line.text.split('undefined')).toHaveLength(1);
        expect({ details, catalog }).toEqual(snapshot);
        // The same input twice gives equal output.
        expect(buildTeleprompter(input)).toEqual(buildTeleprompter(structuredClone(input)));
      }
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R4.2: both catalogs give the same line ids and the same inserted values', () => {
  fc.assert(
    fc.property(valuesArb, (values) => {
      const build = (catalog: Readonly<Record<string, string>>): readonly TeleprompterLine[] =>
        linesOf(
          buildTeleprompter({
            catalog,
            details: detailsOf(values),
            ...(values.ackRef === undefined ? {} : { ackRef: values.ackRef }),
          }),
        );
      expect(build(EN).map((l) => l.id)).toEqual(build(TE).map((l) => l.id));
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R4.2: a value that looks like a placeholder or a replacement pattern is inserted as text', () => {
  const values: Values = { amount: '{helpline}', reference: '$&$1{reference}', bankOrApp: '{' };
  const lines = linesOf(buildTeleprompter({ catalog: EN, details: detailsOf(values) }));
  expect(lines).toEqual(expectedLines(EN, values));
  expect(lines.find((l) => l.id === 'amount')?.text).toBe('The amount was {helpline}.');
});

test('golden-hour-ritual R4.2: ackRef is inserted with no trim and no change', () => {
  const lines = linesOf(
    buildTeleprompter({
      catalog: EN,
      details: {},
      ackRef: '  AB 12  ',
    }),
  );
  expect(lines.find((l) => l.id === 'ack')?.text).toBe('My acknowledgement number is   AB 12  .');
});

test('golden-hour-ritual R4.1: a missing catalog key for a needed line gives E-CONFIG-INVALID with the key as path', () => {
  fc.assert(
    fc.property(valuesArb, fc.constantFrom(...LINES.map((l) => l.id)), (values, missingId) => {
      const catalog = withoutKey(EN, PREFIX + missingId);
      const needed =
        missingId === 'intro' ||
        (missingId === 'amount' && values.amount !== undefined) ||
        (missingId === 'when' && values.incidentTime !== undefined) ||
        (missingId === 'reference' && values.reference !== undefined) ||
        (missingId === 'bank' && values.bankOrApp !== undefined) ||
        (missingId === 'beneficiary' && values.beneficiary !== undefined) ||
        (missingId === 'ack' && values.ackRef !== undefined);
      const r = buildTeleprompter({
        catalog,
        details: detailsOf(values),
        ...(values.ackRef === undefined ? {} : { ackRef: values.ackRef }),
      });
      if (needed) {
        expect(r.ok).toBe(false);
        if (!r.ok) expect(r.error).toEqual({ code: 'E-CONFIG-INVALID', path: PREFIX + missingId });
      } else {
        const lines = linesOf(r);
        expect(lines.map((l) => l.id)).not.toContain(missingId);
      }
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R4.1: a template with a stray brace gives E-CONFIG-INVALID with the key as path', () => {
  const strays = ['Amount {amount', 'Amount { {amount}', '{', 'a } b { c', 'Open {name'];
  const all: Values = {
    amount: '5000',
    incidentTime: 'now',
    reference: '123456789012',
    bankOrApp: 'Example Bank',
    beneficiary: 'someone@example',
    ackRef: 'ACK-1',
  };
  for (const id of LINES.map((l) => l.id)) {
    for (const stray of strays) {
      const catalog = { ...EN, [PREFIX + id]: stray };
      const r = buildTeleprompter({
        catalog,
        details: detailsOf(all),
        ackRef: 'ACK-1',
      });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toEqual({ code: 'E-CONFIG-INVALID', path: PREFIX + id });
    }
  }
});

test('golden-hour-ritual R4.2: an error never carries a confirmed value', () => {
  const secret = 'SECRET-VALUE-9917';
  const catalog = withoutKey(EN, PREFIX + 'amount');
  const r = buildTeleprompter({
    catalog,
    details: detailsOf({ amount: secret }),
  });
  expect(r.ok).toBe(false);
  if (!r.ok) {
    const errorValues: unknown[] = Object.values(r.error);
    expect(errorValues.some((v) => typeof v === 'string' && v.split(secret).length > 1)).toBe(
      false,
    );
  }
});

// ---------- plainTeleprompterLines (fallback when buildTeleprompter fails with E-CONFIG-INVALID) ----------
// Rule from design.md (ui-calm-polish Component 5): one line per confirmed value, the text is the raw value, ids in
// the order amount, when, reference, bank, beneficiary, ack, no helpline line, no template, no intro line.
// Assumption (design is silent): a confirmed value that is the empty string still gives a line, with empty text,
// the same as buildTeleprompter treats it.

function expectedPlain(values: Values): TeleprompterLine[] {
  const pairs: readonly (readonly [string, string | undefined])[] = [
    ['amount', values.amount],
    ['when', values.incidentTime],
    ['reference', values.reference],
    ['bank', values.bankOrApp],
    ['beneficiary', values.beneficiary],
    ['ack', values.ackRef],
  ];
  const out: TeleprompterLine[] = [];
  for (const [id, text] of pairs) if (text !== undefined) out.push({ id, text });
  return out;
}

const plainInput = (values: Values): Parameters<typeof plainTeleprompterLines>[0] => ({
  details: detailsOf(values),
  ...(values.ackRef === undefined ? {} : { ackRef: values.ackRef }),
});

const PLAIN_EDGE_VALUES: readonly string[] = [
  '',
  ' padded ',
  '{amount}',
  '{helpline}',
  '{',
  '}',
  '$&',
  "$'",
  '$1',
  '$$',
  '-0',
  'NaN',
  'Infinity',
  '__proto__',
  'constructor',
  '\ud83d\udcb8\ud83d\ude80',
  '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41',
  'x'.repeat(100_000),
];

const plainValue = fc
  .oneof(fc.string({ unit: 'grapheme', maxLength: 20 }), fc.constantFrom(...PLAIN_EDGE_VALUES))
  .filter((s) => !s.includes('undefined') && !/[\n\r\u2028\u2029]/.test(s));
const plainOptional = fc.option(plainValue, { nil: undefined });
const plainValuesArb: fc.Arbitrary<Values> = fc
  .record({
    amount: plainOptional,
    incidentTime: plainOptional,
    reference: plainOptional,
    bankOrApp: plainOptional,
    beneficiary: plainOptional,
    ackRef: plainOptional,
  })
  .map((r) => {
    const v: Values = {};
    for (const [k, x] of Object.entries(r))
      if (x !== undefined) (v as Record<string, string>)[k] = x;
    return v;
  });

test('golden-hour-ritual R4.1: plain lines for a full example are the six lines in order with raw text', () => {
  const values: Values = {
    amount: '5,000',
    incidentTime: '2026-11-16 10:30',
    reference: '123456789012',
    bankOrApp: 'Example Bank',
    beneficiary: 'someone@example',
    ackRef: 'ACK-0001',
  };
  const input = plainInput(values);
  const snapshot = structuredClone(input);
  const lines = plainTeleprompterLines(input);
  expect(lines.map((l) => l.id)).toEqual([
    'amount',
    'when',
    'reference',
    'bank',
    'beneficiary',
    'ack',
  ]);
  expect(lines).toEqual([
    { id: 'amount', text: '5,000' },
    { id: 'when', text: '2026-11-16 10:30' },
    { id: 'reference', text: '123456789012' },
    { id: 'bank', text: 'Example Bank' },
    { id: 'beneficiary', text: 'someone@example' },
    { id: 'ack', text: 'ACK-0001' },
  ]);
  expect(input).toEqual(snapshot);
});

test('ui-calm-polish R5.2: plain lines with nothing confirmed are an empty list', () => {
  expect(plainTeleprompterLines({ details: {} })).toEqual([]);
});

test('golden-hour-ritual R4.1: plain lines never use proposed or edited values', () => {
  const details: Details = {
    amount: { value: 'PROPOSED-AMOUNT', status: 'proposed' },
    incidentTime: { value: 'EDITED-TIME', status: 'edited' },
    reference: { value: 'PROPOSED-REF', status: 'proposed' },
    bankOrApp: { value: 'EDITED-BANK', status: 'edited' },
    beneficiary: confirmed('Confirmed Person'),
  };
  const snapshot = structuredClone(details);
  const lines = plainTeleprompterLines({ details });
  expect(lines).toEqual([{ id: 'beneficiary', text: 'Confirmed Person' }]);
  expect(details).toEqual(snapshot);
});

test('golden-hour-ritual R4.2: plain lines keep braces, replacement patterns, emoji and empty strings unchanged', () => {
  for (const edge of PLAIN_EDGE_VALUES) {
    const values: Values = { amount: edge, reference: edge, ackRef: edge };
    const lines = plainTeleprompterLines(plainInput(values));
    expect(lines).toEqual(expectedPlain(values));
    for (const line of lines) expect(line.text).toBe(edge);
    expect(lines.map((l) => l.id)).toEqual(['amount', 'reference', 'ack']);
  }
});

test('golden-hour-ritual R4.2: for any confirmed values plain lines equal the reference list and never hold undefined', () => {
  fc.assert(
    fc.property(plainValuesArb, (values) => {
      const input = plainInput(values);
      const snapshot = structuredClone(input);
      const lines = plainTeleprompterLines(input);
      expect(lines).toEqual(expectedPlain(values));
      for (const line of lines) expect(line.text).not.toBe('undefined');
      expect(lines.map((l) => l.id)).not.toContain('intro');
      expect(input).toEqual(snapshot);
      // The same input twice gives equal output.
      expect(plainTeleprompterLines(structuredClone(input))).toEqual(lines);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R4.2: plain lines use the same ids as the templated lines, without the intro', () => {
  fc.assert(
    fc.property(valuesArb, (values) => {
      const templated = linesOf(buildTeleprompter({ catalog: EN, ...plainInput(values) })).filter(
        (l) => l.id !== 'intro',
      );
      const plain = plainTeleprompterLines(plainInput(values));
      expect(plain.map((l) => l.id)).toEqual(templated.map((l) => l.id));
    }),
    fcConfig(),
  );
});

// ---------- ui-calm-polish Property 6 ----------
// The reference list is written here, in order, with the source value of each id. It is not built from LINES.
const P6_REFERENCE: readonly (readonly [string, keyof Values])[] = [
  ['amount', 'amount'],
  ['when', 'incidentTime'],
  ['reference', 'reference'],
  ['bank', 'bankOrApp'],
  ['beneficiary', 'beneficiary'],
  ['ack', 'ackRef'],
];
const P6_EDGE: readonly string[] = [
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '__proto__',
  'constructor',
  '{helpline}',
  '1930',
  '\ud83d\udcb8',
  'x'.repeat(10_000),
];
// A catalog that still holds the old helpline key: the builder must ignore it.
const EN_WITH_OLD_KEY: Readonly<Record<string, string>> = {
  ...EN,
  'ritual.teleprompter.helpline': 'I am calling {helpline}.',
};

function p6Ids(values: Values, withIntro: boolean): string[] {
  const ids = P6_REFERENCE.filter(([, key]) => values[key] !== undefined).map(([id]) => id);
  return withIntro ? ['intro', ...ids] : ids;
}

// Feature: ui-calm-polish, Property 6: The 1930 script keeps the old lines, in order, minus the removed line
test('ui-calm-polish R5.1 R5.2 R5.4: Property 6 line ids never hold helpline and equal the reference list, text unchanged', () => {
  fc.assert(
    fc.property(valuesArb, (values) => {
      const input = {
        details: detailsOf(values),
        ...(values.ackRef === undefined ? {} : { ackRef: values.ackRef }),
      };
      for (const catalog of [EN, TE, EN_WITH_OLD_KEY]) {
        const templated = linesOf(buildTeleprompter({ catalog, ...input }));
        expect(templated.map((l) => l.id)).toEqual(p6Ids(values, true));
        expect(templated.map((l) => l.id)).not.toContain('helpline');
        expect(templated).toEqual(expectedLines(catalog, values));
      }
      const plain = plainTeleprompterLines(input);
      expect(plain.map((l) => l.id)).toEqual(p6Ids(values, false));
      expect(plain.map((l) => l.id)).not.toContain('helpline');
      expect(plain).toEqual(expectedPlain(values));
    }),
    fcConfig(),
  );
});

test('ui-calm-polish R5.4: Property 6 pinned edge values keep their text and never add a helpline line', () => {
  for (const edge of P6_EDGE) {
    const values: Values = {
      amount: edge,
      incidentTime: edge,
      reference: edge,
      bankOrApp: edge,
      beneficiary: edge,
      ackRef: edge,
    };
    const input = { details: detailsOf(values), ackRef: edge };
    const templated = linesOf(buildTeleprompter({ catalog: EN, ...input }));
    expect(templated.map((l) => l.id)).toEqual([
      'intro',
      'amount',
      'when',
      'reference',
      'bank',
      'beneficiary',
      'ack',
    ]);
    expect(templated).toEqual(expectedLines(EN, values));
    const plain = plainTeleprompterLines(input);
    expect(plain).toEqual(P6_REFERENCE.map(([id]) => ({ id, text: edge })));
  }
});

test('ui-calm-polish R5.1: with nothing confirmed the script has only the intro and the plain list is empty', () => {
  expect(linesOf(buildTeleprompter({ catalog: EN, details: {} })).map((l) => l.id)).toEqual([
    'intro',
  ]);
  expect(plainTeleprompterLines({ details: {} })).toEqual([]);
});
