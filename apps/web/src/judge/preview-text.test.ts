// judge-board R2.5: previewText as examples. The preview holds the first max code points; the length is the
// code point count of the whole text, so the board shows a length it computed.
import { expect, test } from 'vitest';
import { previewText } from './preview-text';

test('judge-board R2.5: a short text is kept whole and is not truncated', () => {
  expect(previewText('hello', 80)).toEqual({ text: 'hello', length: 5, truncated: false });
});

test('judge-board R2.5: a text exactly as long as max is not truncated', () => {
  expect(previewText('abcd', 4)).toEqual({ text: 'abcd', length: 4, truncated: false });
});

test('judge-board R2.5: a longer text is cut to max code points and reports the full length', () => {
  expect(previewText('abcdef', 3)).toEqual({ text: 'abc', length: 6, truncated: true });
});

test('judge-board R2.5: the empty string gives an empty preview of length 0', () => {
  expect(previewText('', 10)).toEqual({ text: '', length: 0, truncated: false });
  expect(previewText('', 0)).toEqual({ text: '', length: 0, truncated: false });
});

test('judge-board R2.5: emoji count as one code point and are never cut in half', () => {
  const ghosts = '\u{1F47B}'.repeat(5);
  expect(ghosts.length).toBe(10);
  expect(previewText(ghosts, 2)).toEqual({
    text: '\u{1F47B}\u{1F47B}',
    length: 5,
    truncated: true,
  });
});

test('judge-board R2.5: Telugu text is counted by code point', () => {
  const telugu = '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41';
  const all = Array.from(telugu);
  expect(previewText(telugu, 3)).toEqual({
    text: all.slice(0, 3).join(''),
    length: all.length,
    truncated: true,
  });
});

test('judge-board R2.5: a max of 0, -0, NaN, a negative number or -Infinity keeps nothing', () => {
  for (const max of [0, -0, Number.NaN, -1, -0.5, -1e9, Number.NEGATIVE_INFINITY]) {
    expect(previewText('abc', max), String(max)).toEqual({ text: '', length: 3, truncated: true });
  }
});

test('judge-board R2.5: a fractional max is floored', () => {
  expect(previewText('abcdef', 2.9).text).toBe('ab');
  expect(previewText('abcdef', 0.9).text).toBe('');
});

test('judge-board R2.5: +Infinity keeps everything', () => {
  expect(previewText('abcdef', Number.POSITIVE_INFINITY)).toEqual({
    text: 'abcdef',
    length: 6,
    truncated: false,
  });
});

test('judge-board R2.5: a very long text reports its real length and a short preview', () => {
  const text = 'word '.repeat(20_000);
  const result = previewText(text, 80);
  expect(result.length).toBe(100_000);
  expect(result.text).toBe(text.slice(0, 80));
  expect(result.truncated).toBe(true);
}, 60_000);

test('judge-board R2.5: keys such as __proto__ and constructor are plain text', () => {
  expect(previewText('__proto__', 4)).toEqual({ text: '__pr', length: 9, truncated: true });
  expect(previewText('constructor', 100)).toEqual({
    text: 'constructor',
    length: 11,
    truncated: false,
  });
});

test('judge-board R2.5: the input is not changed', () => {
  const text = 'abc\u{1F47B}def';
  const before = structuredClone(text);
  previewText(text, 2);
  expect(text).toBe(before);
});
