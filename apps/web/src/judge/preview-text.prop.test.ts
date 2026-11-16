// judge-board R2.5 (P2): previewText returns at most max code points as a prefix, and the length is the code
// point count of the whole text. The reference is written here with Array.from. Edge values (D105) are in the
// generators and in the fixed examples list.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { previewText } from './preview-text';

function reference(
  text: string,
  max: number,
): { text: string; length: number; truncated: boolean } {
  const points = Array.from(text);
  const keep =
    Number.isNaN(max) || max <= 0
      ? 0
      : max === Number.POSITIVE_INFINITY
        ? points.length
        : Math.min(Math.floor(max), points.length);
  return {
    text: points.slice(0, keep).join(''),
    length: points.length,
    truncated: points.length > keep,
  };
}

const TEXTS: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '\u{1F47B}',
  '\u{1F47B}'.repeat(50),
  'a\u0301\u0301',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  '\uD800',
  'word '.repeat(2_000),
  'x'.repeat(100_000),
];
const MAXES: readonly number[] = [
  0,
  -0,
  1,
  2.5,
  80,
  -1,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  Number.MAX_SAFE_INTEGER,
  1e300,
];

const texts = fc.oneof(
  fc.constantFrom(...TEXTS),
  fc.string({ maxLength: 60 }),
  fc.string({ unit: 'binary', maxLength: 60 }),
  fc
    .array(fc.constantFrom('a', '\u{1F47B}', '\u0C24', ''), { maxLength: 20 })
    .map((a) => a.join('')),
);
const maxes = fc.oneof(
  fc.constantFrom(...MAXES),
  fc.integer({ min: -5, max: 80 }),
  fc.double({ min: -5, max: 80, noNaN: true }),
  fc.double(),
);

test('judge-board R2.5: P2 previewText agrees with the Array.from reference', () => {
  fc.assert(
    fc.property(texts, maxes, (text, max) => {
      expect(previewText(text, max)).toEqual(reference(text, max));
    }),
    fcConfig(),
  );
}, 60_000);

test('judge-board R2.5: P2 the preview is a prefix of the text and never holds more than max code points', () => {
  fc.assert(
    fc.property(texts, fc.integer({ min: 0, max: 100 }), (text, max) => {
      const result = previewText(text, max);
      expect(text.startsWith(result.text)).toBe(true);
      expect(Array.from(result.text).length).toBeLessThanOrEqual(max);
      expect(result.length).toBe(Array.from(text).length);
      expect(result.truncated).toBe(result.length > Array.from(result.text).length);
    }),
    fcConfig(),
  );
}, 60_000);

test('judge-board R2.5: P2 fixed examples keep their answer for every text and max pair', () => {
  for (const text of TEXTS) {
    for (const max of MAXES) {
      expect(previewText(text, max), `${String(text.length)} ${String(max)}`).toEqual(
        reference(text, max),
      );
    }
  }
}, 60_000);
