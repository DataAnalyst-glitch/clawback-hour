// hero-path R2.5 (P2, task 2.1): previewFacts returns only verified items, in pack order, whatever the pack holds.
// The oracle below is written from the rule in requirements.md (non-empty source.url, no source.status).
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { previewFacts } from './preview-facts';

interface SourceShape {
  readonly url?: unknown;
  readonly status?: unknown;
  readonly asOf: string;
}

const long = 'u'.repeat(100_000);
const edgeText = fc.oneof(
  fc.constantFrom('', '__proto__', 'constructor', '\u{1F680}\u0C24\u0C46', long, '-0', 'NaN'),
  fc.string({ maxLength: 16 }),
);

// One source: verified, or one of the ways of not being verified.
const source: fc.Arbitrary<{ readonly src: SourceShape; readonly verified: boolean }> = fc.oneof(
  edgeText
    .filter((u) => u !== '')
    .map((url) => ({ src: { url, asOf: '2026-11-15' }, verified: true })),
  fc.constant({ src: { asOf: '2026-11-15' }, verified: false }),
  fc.constant({ src: { url: '', asOf: '2026-11-15' }, verified: false }),
  fc
    .constantFrom<unknown>(5, -0, NaN, Infinity, null, [], {}, true)
    .map((url) => ({ src: { url, asOf: '2026-11-15' }, verified: false })),
  edgeText.map((url) => ({
    src: {
      url: url === '' ? 'https://example.org/a' : url,
      status: 'needs-official-url',
      asOf: 'x',
    },
    verified: false,
  })),
  fc.constantFrom<unknown>('other', '', null, 0).map((status) => ({
    src: { url: 'https://example.org/a', status, asOf: '2026-11-15' },
    verified: false,
  })),
);

const junkEntry = fc.constantFrom<unknown>(null, undefined, 0, -0, NaN, 'x', true, [], [[]]);

type Entry = { readonly raw: unknown; readonly verifiedId: string | null };

function contactEntry(i: number): fc.Arbitrary<Entry> {
  return fc
    .record({
      src: source,
      name: edgeText,
      value: edgeText,
      type: fc.constantFrom('phone', 'url', 'instruction'),
      tag: edgeText,
    })
    .map(({ src, name, value, type, tag }) => {
      const id = `${String(i)}:${tag}`;
      return {
        raw: { id, name, value, type, purposeKey: `k${String(i)}`, source: src.src },
        verifiedId: src.verified ? id : null,
      };
    });
}

const rule = fc.oneof(
  fc.constant<unknown>('asap'),
  fc.constantFrom<unknown>(
    { months: -0 },
    { months: NaN },
    { workingDays: Infinity },
    { months: 13 },
  ),
  fc.record({ months: fc.integer({ min: -5, max: 50 }) }),
);

function deadlineEntry(i: number): fc.Arbitrary<Entry> {
  return fc
    .record({
      src: source,
      rule,
      effective: fc.option(fc.constantFrom('2024-10-07', '', '\u{1F680}'), { nil: undefined }),
      tag: edgeText,
    })
    .map(({ src, rule: r, effective, tag }) => {
      const id = `${String(i)}:${tag}`;
      const raw: Record<string, unknown> = {
        id,
        rule: r,
        anchor: 'incident',
        messageKey: `m${String(i)}`,
        source: src.src,
      };
      if (effective !== undefined) raw['effectiveFrom'] = effective;
      return { raw, verifiedId: src.verified ? id : null };
    });
}

function list(make: (i: number) => fc.Arbitrary<Entry>): fc.Arbitrary<readonly Entry[]> {
  return fc
    .integer({ min: 0, max: 8 })
    .chain((n) =>
      fc.tuple(
        ...Array.from({ length: n }, (_unused, i) =>
          fc.oneof(
            { weight: 5, arbitrary: make(i) },
            { weight: 1, arbitrary: junkEntry.map((raw) => ({ raw, verifiedId: null })) },
          ),
        ),
      ),
    );
}

const packArb = fc.record({
  contacts: list(contactEntry),
  deadlines: list(deadlineEntry),
  helplineIndex: fc.nat({ max: 9 }),
});

function build(p: {
  contacts: readonly Entry[];
  deadlines: readonly Entry[];
  helplineIndex: number;
}): { pack: Record<string, unknown>; contactIds: string[]; deadlineIds: string[] } {
  const named = p.contacts[p.helplineIndex]?.raw;
  const helplineId =
    typeof named === 'object' && named !== null && 'id' in named
      ? (named as { id: string }).id
      : '';
  return {
    pack: {
      meta: { helplineContact: helplineId },
      contacts: p.contacts.map((c) => c.raw),
      deadlines: p.deadlines.map((d) => d.raw),
    },
    contactIds: p.contacts.flatMap((c) => (c.verifiedId === null ? [] : [c.verifiedId])),
    deadlineIds: p.deadlines.flatMap((d) => (d.verifiedId === null ? [] : [d.verifiedId])),
  };
}

test('hero-path R2.5: only verified items are returned, in pack order, for any pack', () => {
  fc.assert(
    fc.property(packArb, (p) => {
      const { pack, contactIds, deadlineIds } = build(p);
      const facts = previewFacts(pack);
      expect(facts.contacts.map((c) => c.id)).toEqual(contactIds);
      expect(facts.deadlines.map((d) => d.id)).toEqual(deadlineIds);
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R2.5: every returned item exists in the pack and keeps its values', () => {
  fc.assert(
    fc.property(packArb, (p) => {
      const { pack } = build(p);
      const facts = previewFacts(pack);
      const rawContacts = (pack['contacts'] as readonly unknown[]).filter(
        (c): c is Record<string, unknown> =>
          typeof c === 'object' && c !== null && !Array.isArray(c),
      );
      for (const item of facts.contacts) {
        const raw = rawContacts.find((c) => c['id'] === item.id);
        expect(raw).toBeDefined();
        expect(item.sourceUrl).toBe((raw?.['source'] as SourceShape).url);
        expect(item.name).toBe(raw?.['name']);
        expect(item.value).toBe(raw?.['value']);
        expect(item.type).toBe(raw?.['type']);
        expect(item.purposeKey).toBe(raw?.['purposeKey']);
      }
      for (const item of facts.deadlines) {
        expect(typeof item.sourceUrl).toBe('string');
        expect(item.sourceUrl).not.toBe('');
        expect(Object.hasOwn(item, 'status')).toBe(false);
      }
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R2.5: no returned item carries a status marker or an empty url', () => {
  fc.assert(
    fc.property(packArb, (p) => {
      const facts = previewFacts(build(p).pack);
      for (const item of [...facts.contacts, ...facts.deadlines]) {
        expect(typeof item.sourceUrl === 'string' && item.sourceUrl !== '').toBe(true);
        expect(Object.keys(item)).not.toContain('status');
      }
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R2.10: the helpline is the named verified phone contact, or null', () => {
  fc.assert(
    fc.property(packArb, (p) => {
      const { pack } = build(p);
      const facts = previewFacts(pack);
      const named = (pack['meta'] as { helplineContact: string }).helplineContact;
      const expected = facts.contacts.find((c) => c.id === named && c.type === 'phone') ?? null;
      expect(facts.helpline).toEqual(expected);
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R2.5: the same pack gives the same facts, and the pack is not changed', () => {
  fc.assert(
    fc.property(packArb, (p) => {
      const { pack } = build(p);
      const before = structuredClone(pack);
      const first = previewFacts(pack);
      expect(pack).toEqual(before);
      expect(previewFacts(pack)).toEqual(first);
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R2.6: any value at all as the pack gives a result and never throws', () => {
  fc.assert(
    fc.property(fc.anything({ withNullPrototype: true, withBigInt: true }), (value) => {
      const facts = previewFacts(value);
      expect(Array.isArray(facts.contacts)).toBe(true);
      expect(Array.isArray(facts.deadlines)).toBe(true);
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R2.6: a pack whose contacts or deadlines are not arrays gives empty results', () => {
  fc.assert(
    fc.property(
      fc.anything().filter((v) => !Array.isArray(v)),
      (bad) => {
        expect(previewFacts({ meta: {}, contacts: bad, deadlines: bad })).toEqual({
          contacts: [],
          deadlines: [],
          helpline: null,
        });
      },
    ),
    fcConfig(),
  );
}, 60_000);

// Fixed examples (D105): shapes that must keep working.
test('hero-path R2.5: fixed example, ids that look like object keys are kept as plain ids', () => {
  const src = { url: 'https://example.org/a', asOf: '2026-01-01' };
  const item = (id: string) => ({
    id,
    name: 'n',
    value: 'v',
    type: 'url',
    purposeKey: 'k',
    source: src,
  });
  const facts = previewFacts({
    meta: {},
    contacts: [item('__proto__'), item('constructor'), item(''), item('\u{1F680}')],
    deadlines: [],
  });
  expect(facts.contacts.map((c) => c.id)).toEqual(['__proto__', 'constructor', '', '\u{1F680}']);
});

test('hero-path R2.5: fixed example, -0 and NaN in a verified deadline rule are passed through', () => {
  const src = { url: 'https://example.org/a', asOf: '2026-01-01' };
  const facts = previewFacts({
    meta: {},
    contacts: [],
    deadlines: [
      { id: 'a', rule: { months: -0 }, anchor: 'incident', messageKey: 'm', source: src },
      { id: 'b', rule: { workingDays: NaN }, anchor: 'incident', messageKey: 'm', source: src },
    ],
  });
  expect(facts.deadlines.map((d) => d.id)).toEqual(['a', 'b']);
  expect(Object.is((facts.deadlines[0]?.rule as { months: number }).months, -0)).toBe(true);
  expect(Number.isNaN((facts.deadlines[1]?.rule as { workingDays: number }).workingDays)).toBe(
    true,
  );
});
