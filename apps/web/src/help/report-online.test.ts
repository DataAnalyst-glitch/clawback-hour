// inclusive-ui R4.2, R4.3, R4.7 (task 5.1): reportOnline picks the official online portal from the pack (design 6).
// reportOnline(pack) returns { name, url, sourceUrl, asOf } or null. Pure: no fetch.
import { getPack, type Pack, type PackContact, type PackStep } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { reportOnline } from './report-online';

function load(code: 'IN' | 'GB' | 'US'): Pack {
  const r = getPack(code);
  if (!r.ok) throw new Error(`the bundled ${code} pack did not load`);
  return r.value;
}

const INDIA = load('IN');
const UK = load('GB');
const US = load('US');

function contact(pack: Pack, id: string): PackContact {
  const found = pack.contacts.find((c) => c.id === id);
  if (found === undefined) throw new Error(`no contact ${id}`);
  return found;
}

test('inclusive-ui R4.2: India resolves to the national cyber crime portal with its source and date', () => {
  const ncrp = contact(INDIA, 'ncrp-portal');
  expect(reportOnline(INDIA)).toEqual({
    name: ncrp.name,
    url: 'https://cybercrime.gov.in',
    sourceUrl: ncrp.source.url,
    asOf: ncrp.source.asOf,
  });
});

test('inclusive-ui R4.2: the United Kingdom resolves to Report Fraud with its source and date', () => {
  const rf = contact(UK, 'report-fraud');
  expect(reportOnline(UK)).toEqual({
    name: rf.name,
    url: 'https://www.reportfraud.police.uk',
    sourceUrl: rf.source.url,
    asOf: rf.source.asOf,
  });
});

test('inclusive-ui R4.2: the United States resolves to the url contact its steps point to', () => {
  const ic3 = contact(US, 'ic3');
  expect(reportOnline(US)?.url).toBe(ic3.value);
});

test('inclusive-ui R4.2: a step-referenced url contact wins over an earlier unreferenced one', () => {
  const extra: PackContact = {
    id: 'zz-first',
    name: 'Fictional portal',
    value: 'https://example.org/first',
    type: 'url',
    purposeKey: 'contact.ncrp.purpose',
    source: { url: 'https://example.org/source', asOf: '2026-01-01' },
  };
  const pack: Pack = { ...INDIA, contacts: [extra, ...INDIA.contacts] };
  expect(reportOnline(pack)?.url).toBe('https://cybercrime.gov.in');
});

test('inclusive-ui R4.2: the first referencing step in step order decides', () => {
  const a: PackContact = {
    ...contact(INDIA, 'ncrp-portal'),
    id: 'portal-a',
    value: 'https://example.org/a',
  };
  const b: PackContact = {
    ...contact(INDIA, 'ncrp-portal'),
    id: 'portal-b',
    value: 'https://example.org/b',
  };
  const base = INDIA.steps[0];
  if (base === undefined) throw new Error('the India pack has no steps');
  const stepA: PackStep = { ...base, id: 'step-a', contactRef: 'portal-a' };
  const stepB: PackStep = { ...base, id: 'step-b', contactRef: 'portal-b' };
  const pack: Pack = { ...INDIA, contacts: [b, a], steps: [stepB, stepA] };
  expect(reportOnline(pack)?.url).toBe('https://example.org/b');
  expect(reportOnline({ ...pack, steps: [stepA, stepB] })?.url).toBe('https://example.org/a');
});

test('inclusive-ui R4.2: with no step reference, the first url contact of the pack is used', () => {
  const steps = INDIA.steps.map((s) => {
    const { contactRef: _drop, ...rest } = s;
    return rest;
  });
  const firstUrl = INDIA.contacts.find((c) => c.type === 'url');
  expect(reportOnline({ ...INDIA, steps })?.url).toBe(firstUrl?.value);
});

test('inclusive-ui R4.3: a pack with no url contact gives null', () => {
  const contacts = INDIA.contacts.filter((c) => c.type !== 'url');
  expect(reportOnline({ ...INDIA, contacts })).toBeNull();
  expect(reportOnline({ ...INDIA, contacts: [], steps: [] })).toBeNull();
});

test('inclusive-ui R4.3: a step that points to a missing or phone contact is skipped', () => {
  const base = INDIA.steps[0];
  if (base === undefined) throw new Error('the India pack has no steps');
  const missingRef: PackStep = { ...base, id: 'missing', contactRef: 'no-such-contact' };
  const phoneRef: PackStep = { ...base, id: 'phone', contactRef: 'helpline-1930' };
  const pack: Pack = { ...INDIA, steps: [missingRef, phoneRef, ...INDIA.steps] };
  expect(reportOnline(pack)?.url).toBe('https://cybercrime.gov.in');
});

test('inclusive-ui R4.7: the result is the same on every call and the pack is not changed', () => {
  for (const pack of [INDIA, UK, US]) {
    const before = structuredClone(pack);
    const first = reportOnline(pack);
    expect(reportOnline(pack)).toEqual(first);
    expect(pack).toEqual(before);
  }
});

const ID_EDGE: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '\u{1F680}',
  'i'.repeat(100_000),
];

test('inclusive-ui R4.3: for any contact ids and step references the result is a pack url contact or null', () => {
  const id = fc.oneof(fc.constantFrom(...ID_EDGE), fc.string({ maxLength: 8 }));
  const type = fc.constantFrom('phone' as const, 'url' as const, 'instruction' as const);
  fc.assert(
    fc.property(
      fc.uniqueArray(fc.tuple(id, type), { maxLength: 6, selector: ([cid]) => cid }),
      fc.array(fc.option(id, { nil: undefined }), { maxLength: 6 }),
      (contactSpecs, refs) => {
        const proto = contact(INDIA, 'ncrp-portal');
        const contacts: PackContact[] = contactSpecs.map(([cid, ctype], i) => ({
          ...proto,
          id: cid,
          type: ctype,
          value: `https://example.org/${String(i)}`,
        }));
        const base = INDIA.steps[0];
        if (base === undefined) throw new Error('the India pack has no steps');
        const steps: PackStep[] = refs.map((ref, i) => {
          const { contactRef: _drop, ...rest } = base;
          return ref === undefined
            ? { ...rest, id: `s${String(i)}` }
            : { ...rest, id: `s${String(i)}`, contactRef: ref };
        });
        const result = reportOnline({ ...INDIA, contacts, steps });
        const urlContacts = contacts.filter((c) => c.type === 'url');
        if (urlContacts.length === 0) {
          expect(result).toBeNull();
          return;
        }
        expect(result).not.toBeNull();
        expect(urlContacts.map((c) => c.value)).toContain(result?.url);
        const referenced = refs
          .filter((r): r is string => r !== undefined)
          .map((r) => contacts.find((c) => c.id === r && c.type === 'url'))
          .find((c) => c !== undefined);
        expect(result?.url).toBe((referenced ?? urlContacts[0])?.value);
      },
    ),
    fcConfig(),
  );
});
