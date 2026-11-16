// hero-path R2.9 (task 3.1): previewText picks pack text in the person's language, or English with a flag.
// Uses the bundled GB pack (English only) and IN pack (English and Telugu).
import { getPack, type Pack } from '@clawback/packs';
import { expect, test } from 'vitest';
import { previewText } from './preview-text';

function pack(code: 'IN' | 'GB' | 'US'): Pack {
  const r = getPack(code);
  if (!r.ok) throw new Error(`pack ${code} did not load`);
  return r.value;
}

const GB_KEY = 'contact.reportFraud.purpose';
const GB_TEXT = 'Report to the national fraud service (England, Wales, Northern Ireland).';

test('hero-path R2.9: GB text in English is not marked English only', () => {
  expect(previewText(pack('GB'), 'en', GB_KEY)).toEqual({
    text: GB_TEXT,
    lang: 'en',
    englishOnly: false,
  });
});

test('hero-path R2.9: GB text in Telugu falls back to English and is marked English only', () => {
  expect(previewText(pack('GB'), 'te', GB_KEY)).toEqual({
    text: GB_TEXT,
    lang: 'en',
    englishOnly: true,
  });
});

test('hero-path R2.9: IN text in Telugu is Telugu, with lang te and no English-only mark', () => {
  const p = pack('IN');
  const te = p.messages.te?.['deadline.report1930'];
  expect(te).toBeDefined();
  expect(previewText(p, 'te', 'deadline.report1930')).toEqual({
    text: te,
    lang: 'te',
    englishOnly: false,
  });
});

test('hero-path R2.9: IN text in English is English', () => {
  const p = pack('IN');
  expect(previewText(p, 'en', 'deadline.report1930')).toEqual({
    text: p.messages.en?.['deadline.report1930'],
    lang: 'en',
    englishOnly: false,
  });
});

test('hero-path R2.9: a Telugu pack that lacks a key falls back to English and says so', () => {
  const base = pack('IN');
  const key = 'only.in.english';
  const custom: Pack = {
    ...base,
    messages: { en: { ...base.messages.en, [key]: 'Plain English.' }, te: base.messages.te ?? {} },
  };
  expect(previewText(custom, 'te', key)).toEqual({
    text: 'Plain English.',
    lang: 'en',
    englishOnly: true,
  });
});

test('hero-path R2.9: params fill the placeholders', () => {
  const out = previewText(pack('GB'), 'en', 'deadline.appClaim', { count: 13 });
  expect(out?.text).toContain('within 13 months');
  expect(out?.text).not.toContain('{');
});

test('hero-path R2.9: a value with braces, $& or emoji is put in as it is', () => {
  const out = previewText(pack('GB'), 'en', 'deadline.appClaim', { count: '{x}$&\u{1F680}' });
  expect(out?.text).toContain('{x}$&\u{1F680} months');
});

test('hero-path R2.9: a missing param gives null, not a broken text', () => {
  expect(previewText(pack('GB'), 'en', 'deadline.appClaim')).toBeNull();
  expect(previewText(pack('GB'), 'te', 'deadline.appClaim', {})).toBeNull();
});

test('hero-path R2.9: a key in neither language gives null', () => {
  expect(previewText(pack('GB'), 'en', 'no.such.key')).toBeNull();
  expect(previewText(pack('GB'), 'te', 'no.such.key')).toBeNull();
  expect(previewText(pack('IN'), 'te', '')).toBeNull();
});

test('hero-path R2.9: object-prototype keys are not read as messages', () => {
  for (const key of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    expect(previewText(pack('GB'), 'en', key)).toBeNull();
    expect(previewText(pack('IN'), 'te', key)).toBeNull();
  }
});

test('hero-path R2.9: the pack is not changed', () => {
  const p = pack('GB');
  const before = structuredClone(p);
  previewText(p, 'te', GB_KEY);
  expect(p).toEqual(before);
});
