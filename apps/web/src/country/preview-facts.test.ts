// hero-path R2.4, R2.5, R2.6, R2.10 (task 2.1): example tests for previewFacts with the bundled packs and odd input.
// The oracle reads the pack JSON files and applies the rule from requirements.md: a verified item has a
// non-empty source.url and no source.status. It is written here, not copied from the source.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { previewFacts } from './preview-facts';

function readPack(name: string): Record<string, unknown> {
  const path = fileURLToPath(new URL(`../../../../packages/packs/${name}.json`, import.meta.url));
  return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
}

interface RawItem {
  readonly id: string;
  readonly type?: string;
  readonly source: { readonly url?: string; readonly status?: string };
}

function verifiedIds(pack: Record<string, unknown>, field: 'contacts' | 'deadlines'): string[] {
  const items = pack[field] as readonly RawItem[];
  return items
    .filter(
      (i) => typeof i.source.url === 'string' && i.source.url !== '' && !('status' in i.source),
    )
    .map((i) => i.id);
}

const EMPTY = { contacts: [], deadlines: [], helpline: null };

test('hero-path R2.5: the GB pack gives the two verified contacts, in pack order', () => {
  const facts = previewFacts(readPack('gb'));
  expect(facts.contacts.map((c) => c.id)).toEqual(['report-fraud', 'report-fraud-phone']);
  expect(facts.contacts.map((c) => c.id)).toEqual(verifiedIds(readPack('gb'), 'contacts'));
  expect(facts.contacts[0]).toEqual({
    id: 'report-fraud',
    name: 'Report Fraud (replaced Action Fraud)',
    value: 'https://www.reportfraud.police.uk',
    type: 'url',
    purposeKey: 'contact.reportFraud.purpose',
    sourceUrl: 'https://www.reportfraud.police.uk/contact-us',
    asOf: '2026-11-15',
  });
});

test('hero-path R2.5: the GB pack gives one verified deadline with its effective date', () => {
  const facts = previewFacts(readPack('gb'));
  expect(facts.deadlines).toEqual([
    {
      id: 'app-reimbursement-claim',
      messageKey: 'deadline.appClaim',
      rule: { months: 13 },
      effectiveFrom: '2024-10-07',
      sourceUrl:
        'https://www.psr.org.uk/information-for-consumers/app-fraud-reimbursement-protections',
      asOf: '2026-11-14',
    },
  ]);
});

test('hero-path R2.5: no needs-official-url or secondary-only item appears for GB', () => {
  const facts = previewFacts(readPack('gb'));
  const ids = facts.contacts.map((c) => c.id);
  for (const hidden of ['bank-159', 'police-scotland', 'spam-7726'])
    expect(ids).not.toContain(hidden);
  expect(facts.deadlines.map((d) => d.id)).not.toContain('bank-contact');
  expect(JSON.stringify(facts)).not.toContain('stopscamsuk');
});

test('hero-path R2.10: the GB helpline is the verified Report Fraud phone contact', () => {
  const facts = previewFacts(readPack('gb'));
  expect(facts.helpline).not.toBeNull();
  expect(facts.helpline?.id).toBe('report-fraud-phone');
  expect(facts.helpline?.type).toBe('phone');
  expect(facts.helpline?.value).toBe('0300 123 2040');
});

test('hero-path R2.5: the US pack gives the IC3 contact and no deadline', () => {
  const facts = previewFacts(readPack('us'));
  expect(facts.contacts.map((c) => c.id)).toEqual(['ic3']);
  expect(facts.contacts[0]?.sourceUrl).toBe('https://www.ic3.gov/');
  expect(facts.deadlines).toEqual([]);
});

test('hero-path R2.10: the US pack has no helpline', () => {
  expect(previewFacts(readPack('us')).helpline).toBeNull();
});

test('hero-path R2.5: the IN pack gives only the verified contacts and deadlines', () => {
  const pack = readPack('in');
  const facts = previewFacts(pack);
  expect(facts.contacts.map((c) => c.id)).toEqual(verifiedIds(pack, 'contacts'));
  expect(facts.deadlines.map((d) => d.id)).toEqual(verifiedIds(pack, 'deadlines'));
  expect(facts.deadlines.map((d) => d.id)).not.toContain('report-1930');
  expect(facts.deadlines.map((d) => d.id)).toContain('bank-zero-liability');
});

test('hero-path R2.5: every shown item carries a source link and an asOf date', () => {
  for (const name of ['in', 'gb', 'us']) {
    const facts = previewFacts(readPack(name));
    for (const item of [...facts.contacts, ...facts.deadlines]) {
      expect(item.sourceUrl).toMatch(/^https:\/\//);
      expect(item.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  }
});

test('hero-path R2.5: a pack with a needs-official-url item never shows that item', () => {
  const pack = structuredClone(readPack('gb')) as { contacts: RawItem[] };
  pack.contacts.push({
    id: 'marker-only',
    type: 'phone',
    source: { status: 'needs-official-url' },
  });
  expect(previewFacts(pack).contacts.map((c) => c.id)).not.toContain('marker-only');
});

test('hero-path R2.5: an item with both a url and a status is not verified', () => {
  const pack = {
    meta: {},
    contacts: [
      {
        id: 'both',
        name: 'n',
        value: 'v',
        type: 'url',
        purposeKey: 'p',
        source: { url: 'https://example.org/a', status: 'needs-official-url', asOf: '2026-01-01' },
      },
    ],
    deadlines: [],
  };
  expect(previewFacts(pack)).toEqual(EMPTY);
});

test('hero-path R2.5: an empty url or a non-string url is not verified', () => {
  const base = { name: 'n', value: 'v', type: 'url', purposeKey: 'p' };
  const pack = {
    meta: {},
    contacts: [
      { ...base, id: 'empty', source: { url: '', asOf: '2026-01-01' } },
      { ...base, id: 'number', source: { url: 5, asOf: '2026-01-01' } },
      { ...base, id: 'null', source: { url: null, asOf: '2026-01-01' } },
      { ...base, id: 'missing', source: { asOf: '2026-01-01' } },
      { ...base, id: 'no-source' },
      { ...base, id: 'bad-source', source: 'https://example.org' },
    ],
    deadlines: [],
  };
  expect(previewFacts(pack).contacts).toEqual([]);
});

test('hero-path R2.5: a secondary source alone never makes an item verified', () => {
  const pack = {
    meta: {},
    contacts: [
      {
        id: 'sec',
        name: 'n',
        value: 'v',
        type: 'url',
        purposeKey: 'p',
        source: { asOf: '2026-01-01', status: 'needs-official-url' },
        secondary: [{ url: 'https://example.org/x', asOf: '2026-01-01', label: 'industry-body' }],
      },
    ],
    deadlines: [],
  };
  expect(previewFacts(pack)).toEqual(EMPTY);
});

test('hero-path R2.6: input that is not an object gives empty results', () => {
  const inputs: readonly unknown[] = [
    undefined,
    null,
    0,
    -0,
    NaN,
    Infinity,
    -Infinity,
    '',
    'pack',
    true,
    [],
    [[]],
    () => 1,
  ];
  for (const input of inputs) expect(previewFacts(input)).toEqual(EMPTY);
});

test('hero-path R2.6: contacts or deadlines that are not arrays give empty results', () => {
  for (const bad of [undefined, null, 1, 'x', {}, { 0: {} }, true]) {
    expect(previewFacts({ meta: {}, contacts: bad, deadlines: bad })).toEqual(EMPTY);
  }
});

test('hero-path R2.6: an object with no contacts or deadlines gives empty results', () => {
  expect(previewFacts({})).toEqual(EMPTY);
  expect(previewFacts({ '': 1 })).toEqual(EMPTY);
});

test('hero-path R2.5: array entries that are not objects are skipped', () => {
  const pack = { meta: {}, contacts: [null, 1, 'x', [], undefined, NaN], deadlines: [null, []] };
  expect(previewFacts(pack)).toEqual(EMPTY);
});

test('hero-path R2.5: inherited properties are not read', () => {
  const inherited = {
    meta: { helplineContact: 'p' },
    contacts: [
      {
        id: 'p',
        name: 'n',
        value: '0300',
        type: 'phone',
        purposeKey: 'k',
        source: { url: 'https://example.org/a', asOf: '2026-01-01' },
      },
    ],
    deadlines: [],
  };
  expect(previewFacts(Object.create(inherited))).toEqual(EMPTY);
});

test('hero-path R2.5: an own __proto__ key and a constructor key are not read as facts', () => {
  const pack = JSON.parse(
    '{"__proto__":{"contacts":[{"id":"x"}]},"constructor":{"contacts":[]},"contacts":[],"deadlines":[]}',
  ) as unknown;
  expect(previewFacts(pack)).toEqual(EMPTY);
});

test('hero-path R2.10: the helpline needs a verified phone contact that meta.helplineContact names', () => {
  const contact = (id: string, type: string, verified: boolean) => ({
    id,
    name: id,
    value: '0300 000 0000',
    type,
    purposeKey: 'k',
    source: verified
      ? { url: 'https://example.org/a', asOf: '2026-01-01' }
      : { asOf: '2026-01-01', status: 'needs-official-url' },
  });
  const make = (named: string, items: unknown[]) => ({
    meta: { helplineContact: named },
    contacts: items,
    deadlines: [],
  });
  expect(previewFacts(make('a', [contact('a', 'phone', true)])).helpline?.id).toBe('a');
  expect(previewFacts(make('a', [contact('a', 'phone', false)])).helpline).toBeNull();
  expect(previewFacts(make('a', [contact('a', 'url', true)])).helpline).toBeNull();
  expect(previewFacts(make('a', [contact('a', 'instruction', true)])).helpline).toBeNull();
  expect(previewFacts(make('b', [contact('a', 'phone', true)])).helpline).toBeNull();
  expect(previewFacts(make('', [contact('', 'phone', true)])).helpline?.id).toBe('');
  expect(
    previewFacts({ meta: {}, contacts: [contact('a', 'phone', true)], deadlines: [] }).helpline,
  ).toBeNull();
  expect(
    previewFacts({ contacts: [contact('a', 'phone', true)], deadlines: [] }).helpline,
  ).toBeNull();
});

test('hero-path R2.5: the pack is not changed and the same pack gives the same facts', () => {
  for (const name of ['in', 'gb', 'us']) {
    const pack = readPack(name);
    const before = structuredClone(pack);
    const first = previewFacts(pack);
    expect(pack).toEqual(before);
    expect(previewFacts(pack)).toEqual(first);
  }
});

test('hero-path R2.5: very long and unicode values pass through unchanged', () => {
  const long = 'x'.repeat(100_000);
  const pack = {
    meta: {},
    contacts: [
      {
        id: '\u{1F680}',
        name: long,
        value: '\u0C24\u0C46',
        type: 'url',
        purposeKey: 'k',
        source: { url: `https://example.org/${long}`, asOf: '2026-01-01' },
      },
    ],
    deadlines: [],
  };
  const facts = previewFacts(pack);
  expect(facts.contacts).toHaveLength(1);
  expect(facts.contacts[0]?.name).toBe(long);
  expect(facts.contacts[0]?.id).toBe('\u{1F680}');
  expect(facts.contacts[0]?.sourceUrl).toBe(`https://example.org/${long}`);
}, 60_000);
