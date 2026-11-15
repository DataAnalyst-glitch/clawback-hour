// country-packs contactViews / deadlineViews (task 5.1), written before the code. NOT RUN when written: expected RED.
// Signatures followed: contactViews(pack, locale): Result<readonly ContactView[], readonly PackIssue[]>;
// deadlineViews likewise. ContactView = { id, name, value, type, purpose, source, secondary };
// DeadlineView = { id, rule, anchor, message, source, secondary, checkWithBank: true }.
// (The stubs in the repo still return bare arrays; the listed signature wins.)
// The registered-pack test at the end is RED until task 6.1 migrates the data.
// Assumptions:
//  - A locale with no message table, or a missing key, gives rule PACK-MSG-1.
//  - A `{count}` placeholder in an `asap` deadline text (no count param) gives PACK-MSG-2 from formatMessage.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { must } from '../test/must';
import { cloneJson, validPack } from '../test/pack-fixtures';
import type { CountryCode, Locale, Pack } from './pack-types';
import { contactViews, deadlineViews } from './pack-view';
import { REGISTRY_FILES, getPack } from './registry';

type Json = Record<string, unknown>;
const LOCALES: readonly Locale[] = ['en', 'te'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const noBraces = fc
  .string({ minLength: 1, maxLength: 16 })
  .filter((s) => !s.includes('{') && !s.includes('}') && s.trim().length > 0);

function fresh(): Json {
  return cloneJson(validPack()) as unknown as Json;
}
function asPack(j: Json): Pack {
  return j as unknown as Pack;
}
function messages(j: Json, locale: Locale): Record<string, string> {
  return (j['messages'] as Record<string, Record<string, string>>)[locale] as Record<
    string,
    string
  >;
}
function contactsOk(pack: Pack, locale: Locale) {
  const r = contactViews(pack, locale);
  if (!r.ok) throw new Error(`contactViews failed: ${r.error.map((i) => i.rule).join(',')}`);
  return r.value;
}
function deadlinesOk(pack: Pack, locale: Locale) {
  const r = deadlineViews(pack, locale);
  if (!r.ok) throw new Error(`deadlineViews failed: ${r.error.map((i) => i.rule).join(',')}`);
  return r.value;
}
function ruleOf(r: { ok: boolean; error?: readonly { rule: string; code: string }[] }): string[] {
  if (r.ok) throw new Error('expected an error');
  expect((r.error ?? []).every((i) => i.code === 'GATE-PACK')).toBe(true);
  return (r.error ?? []).map((i) => i.rule);
}
/** Independent oracle for placeholder replacement. */
function fill(template: string, name: string, value: string): string {
  return template.split(`{${name}}`).join(value);
}
function clean(text: string): void {
  expect(text).not.toContain('undefined');
  expect(text).not.toContain('{');
  expect(text).not.toContain('}');
}

// ---------- contactViews ----------
function expectContactViews(pack: Pack, locale: Locale): void {
  const views = contactsOk(pack, locale);
  expect(views.map((v) => v.id)).toEqual(pack.contacts.map((c) => c.id));
  const table = pack.messages[locale] as Record<string, string>;
  views.forEach((v, i) => {
    const c = pack.contacts[i];
    if (c === undefined) throw new Error('index');
    expect(v.name.length).toBeGreaterThan(0);
    expect(v.value.length).toBeGreaterThan(0);
    expect(v.name).toBe(c.name);
    expect(v.value).toBe(c.value);
    expect(v.type).toBe(c.type);
    expect(v.purpose).toBe(fill(table[c.purposeKey] as string, 'value', c.value));
    expect(DATE.test(v.source.asOf)).toBe(true);
    expect(v.source).toEqual(c.source);
    clean(v.purpose);
  });
}

test('country-packs R1.3: contact views carry name, value, source and the localized purpose (validPack, each locale)', () => {
  for (const locale of LOCALES) expectContactViews(validPack(), locale);
});

test('country-packs R5.2: contact name and value are identical in every locale', () => {
  const en = contactsOk(validPack(), 'en');
  const te = contactsOk(validPack(), 'te');
  expect(te.map((v) => [v.id, v.name, v.value])).toEqual(en.map((v) => [v.id, v.name, v.value]));
});

test('country-packs R5.2: for any contact name and value, the purpose is the template with {value} replaced', () => {
  fc.assert(
    fc.property(
      noBraces,
      fc.oneof(noBraces, fc.constant('$& $1')),
      fc.constantFrom<Locale>('en', 'te'),
      (name, value, locale) => {
        const j = fresh();
        const c = (j['contacts'] as Json[])[0] as Json;
        c['name'] = name;
        c['value'] = value;
        const v = contactsOk(asPack(j), locale)[0];
        expect(v?.name).toBe(name);
        expect(v?.value).toBe(value);
        expect(v?.purpose).toBe(
          fill(messages(j, locale)[c['purposeKey'] as string] as string, 'value', value),
        );
        expect(v?.purpose).not.toContain('undefined');
      },
    ),
    fcConfig(),
  );
});

test('country-packs R12.1: a missing purpose key returns PACK-MSG-1, never the text undefined', () => {
  for (const locale of LOCALES) {
    const j = fresh();
    delete messages(j, locale)['contact.helpline-main.purpose'];
    const r = contactViews(asPack(j), locale);
    expect(ruleOf(r)).toContain('PACK-MSG-1');
    expect(JSON.stringify(r)).not.toContain('undefined');
  }
});

test('country-packs R12.1: a locale with no message table returns PACK-MSG-1', () => {
  const j = fresh();
  expect(ruleOf(contactViews(asPack(j), 'hi'))).toContain('PACK-MSG-1');
  expect(ruleOf(deadlineViews(asPack(j), 'hi'))).toContain('PACK-MSG-1');
});

test('country-packs R1.3: secondary links come back labelled industry-body; no secondary gives an empty list', () => {
  const sec = {
    url: 'https://www.example.org/industry',
    asOf: '2026-11-01',
    label: 'industry-body',
  };
  const j = fresh();
  must((j['contacts'] as Json[])[0])['secondary'] = [sec];
  must((j['deadlines'] as Json[])[0])['secondary'] = [sec];
  const c = contactsOk(asPack(j), 'en');
  const d = deadlinesOk(asPack(j), 'en');
  expect(c[0]?.secondary).toEqual([sec]);
  expect(c[0]?.secondary.map((s) => s.label)).toEqual(['industry-body']);
  expect(c[1]?.secondary).toEqual([]);
  expect(d[0]?.secondary).toEqual([sec]);
  expect(d[1]?.secondary).toEqual([]);
});

// ---------- deadlineViews ----------
test('country-packs R11.3: every deadline view says check with your bank, in every locale', () => {
  for (const locale of LOCALES) {
    const views = deadlinesOk(validPack(), locale);
    expect(views.length).toBe(validPack().deadlines.length);
    for (const v of views) expect(v.checkWithBank).toBe(true);
  }
});

test('country-packs R1.3: deadline views carry id, rule, anchor and a source with a valid asOf', () => {
  const pack = validPack();
  const views = deadlinesOk(pack, 'en');
  expect(views.map((v) => [v.id, v.rule, v.anchor])).toEqual(
    pack.deadlines.map((d) => [d.id, d.rule, d.anchor]),
  );
  views.forEach((v, i) => {
    expect(v.source).toEqual(pack.deadlines[i]?.source);
    expect(DATE.test(v.source.asOf)).toBe(true);
  });
});

test('country-packs R5.2: the count in a deadline message is the rule number (workingDays or months)', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 60 }),
      fc.constantFrom<'workingDays' | 'months'>('workingDays', 'months'),
      fc.constantFrom<Locale>('en', 'te'),
      (n, kind, locale) => {
        const j = fresh();
        const d = (j['deadlines'] as Json[])[0] as Json;
        d['rule'] = kind === 'workingDays' ? { workingDays: n } : { months: n };
        const v = deadlinesOk(asPack(j), locale)[0];
        const template = messages(j, locale)[d['messageKey'] as string] as string;
        expect(v?.message).toBe(fill(template, 'count', String(n)));
        expect(v?.message).toContain(String(n));
        clean(v?.message ?? '');
      },
    ),
    fcConfig(),
  );
});

test('country-packs R4.3: the asap rule gets no count and its template has no {count}', () => {
  for (const locale of LOCALES) {
    const j = fresh();
    const asap = (j['deadlines'] as Json[]).find((d) => d['rule'] === 'asap') as Json;
    const template = messages(j, locale)[asap['messageKey'] as string] as string;
    expect(template).not.toContain('{count}');
    const v = deadlinesOk(asPack(j), locale).find((x) => x.id === asap['id']);
    expect(v?.message).toBe(template);
    expect(v?.rule).toBe('asap');
  }
});

test('country-packs R12.1: a {count} placeholder in an asap message returns PACK-MSG-2, not a made-up count', () => {
  const j = fresh();
  messages(j, 'en')['deadline.report-soon.message'] = 'Please report within {count} days.';
  const r = deadlineViews(asPack(j), 'en');
  expect(ruleOf(r)).toContain('PACK-MSG-2');
  expect(JSON.stringify(r)).not.toContain('undefined');
});

test('country-packs R12.1: a missing deadline message key returns PACK-MSG-1', () => {
  for (const locale of LOCALES) {
    const j = fresh();
    delete messages(j, locale)['deadline.bank-window.message'];
    const r = deadlineViews(asPack(j), locale);
    expect(ruleOf(r)).toContain('PACK-MSG-1');
    expect(JSON.stringify(r)).not.toContain('undefined');
  }
});

test('country-packs R12.1: views never mutate the pack', () => {
  const pack = validPack();
  const before = structuredClone(pack); // exact copy (D105): a JSON string would hide -0, NaN and undefined
  contactViews(pack, 'en');
  deadlineViews(pack, 'te');
  expect(pack).toStrictEqual(before);
});

// ---------- registered packs (RED until task 6.1) ----------
test('country-packs R1.3: every registered ready pack gives clean views in each of its locales (RED until task 6.1)', () => {
  expect(REGISTRY_FILES.length).toBeGreaterThan(0);
  for (const file of REGISTRY_FILES) {
    const code = file.slice(0, 2).toUpperCase() as CountryCode;
    const r = getPack(code);
    if (!r.ok) throw new Error(`getPack(${code}) failed`);
    const pack = r.value;
    if (pack.meta.status !== 'ready') continue;
    for (const locale of pack.meta.locales) {
      expectContactViews(pack, locale);
      for (const v of deadlinesOk(pack, locale)) {
        expect(v.checkWithBank).toBe(true);
        expect(DATE.test(v.source.asOf)).toBe(true);
        clean(v.message);
      }
    }
  }
});
