// evidence-extractor R7.1, P4 (example tests): isCited(value, maskedPaste). All data is synthetic.
import { expect, test } from 'vitest';
import { isCited } from './cite';

test('evidence-extractor R7.1: "4500" is cited by a paste that says "Rs 4,500"', () => {
  expect(isCited('4500', 'Demo Bank: Rs 4,500 sent')).toBe(true);
});

test('evidence-extractor R7.1: an ASCII value is cited by Telugu digits in the paste', () => {
  expect(isCited('4500', '\u20b9 \u0c6a,\u0c6b\u0c66\u0c66 sent')).toBe(true);
});

test('evidence-extractor R7.1: Devanagari and Arabic-Indic digits in the paste cite an ASCII value', () => {
  expect(isCited('4500', 'Rs \u096a\u096b\u0966\u0966')).toBe(true);
  expect(isCited('4500', 'Rs \u0664\u0665\u0660\u0660')).toBe(true);
});

test('evidence-extractor R7.1: a Telugu-digit value is cited by ASCII digits in the paste', () => {
  expect(isCited('\u0c6a\u0c6b\u0c66\u0c66', 'Rs 4500')).toBe(true);
});

test('evidence-extractor R7.1: a reference with spaces is cited by the same reference without them', () => {
  expect(isCited('AB1234', 'ref AB 12 34 done')).toBe(true);
  expect(isCited('AB 12 34', 'ref AB1234 done')).toBe(true);
});

test('evidence-extractor R7.1: case does not matter', () => {
  expect(isCited('DEMO BANK', 'from demo bank today')).toBe(true);
  expect(isCited('demo bank', 'FROM DEMO BANK TODAY')).toBe(true);
});

test('evidence-extractor R7.1: zero-width marks in the paste or the value do not break a match', () => {
  expect(isCited('demobank', 'demo\u200bbank')).toBe(true);
  expect(isCited('demo\u200bbank', 'demobank')).toBe(true);
  expect(isCited('1234', '12\ufeff34')).toBe(true);
});

test('evidence-extractor R7.1: emoji values are cited when the paste holds them', () => {
  expect(isCited('\u{1F47B}', 'boo \u{1F47B}')).toBe(true);
  expect(isCited('\u{1F47B}', 'boo \u{1F600}')).toBe(false);
});

test('evidence-extractor R7.1: a value that is not in the paste is not cited', () => {
  expect(isCited('9999', 'Demo Bank: Rs 4,500 sent')).toBe(false);
  expect(isCited('demo.payee@demoupi', 'Demo Bank: Rs 4,500 sent')).toBe(false);
});

test('evidence-extractor R7.1: a value that is empty after normalising is never cited', () => {
  for (const empty of ['', ' ', ',', ' , ', '\u200b', '\ufeff', '\n\t']) {
    expect([empty, isCited(empty, 'Demo Bank: Rs 4,500 sent')]).toEqual([empty, false]);
    expect([empty, isCited(empty, '')]).toEqual([empty, false]);
  }
});

test('evidence-extractor R7.1: an empty paste cites nothing', () => {
  expect(isCited('a', '')).toBe(false);
});

test('evidence-extractor R7.1: special words are matched as text', () => {
  expect(isCited('__proto__', 'x __proto__ y')).toBe(true);
  expect(isCited('constructor', 'x y')).toBe(false);
  expect(isCited('-0', 'balance -0 now')).toBe(true);
  expect(isCited('NaN', 'a nan b')).toBe(true);
});

test('evidence-extractor R7.1: a value is found in a 100,000 character paste', () => {
  const paste = `${'x'.repeat(100_000)} Rs 4,500`;
  expect(isCited('4500', paste)).toBe(true);
  expect(isCited('4501', paste)).toBe(false);
}, 60_000);
