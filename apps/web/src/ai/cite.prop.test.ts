// evidence-extractor R7.1, P4 (property tests): isCited against a reference written in this file.
// Edge values from the factory-line D105 list are mixed in.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { isCited } from './cite';

const ZERO_STARTS: readonly number[] = [
  0x30, 0x660, 0x6f0, 0x7c0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xde6,
  0xe50, 0xed0, 0xf20, 0x1040, 0x1090, 0x17e0, 0x1810,
];

function digitValue(cp: number): number | undefined {
  for (const start of ZERO_STARTS) {
    if (cp >= start && cp <= start + 9) return cp - start;
  }
  return undefined;
}

function referenceNormalise(text: string): string {
  let out = '';
  for (const ch of text.normalize('NFKC')) {
    const cp = ch.codePointAt(0) ?? 0;
    const zeroWidth = (cp >= 0x200b && cp <= 0x200f) || cp === 0x2060 || cp === 0xfeff;
    if (/\s/u.test(ch) || zeroWidth || ch === ',') continue;
    const value = digitValue(cp);
    out += value === undefined ? ch : String(value);
  }
  return out.toLowerCase();
}

function referenceCited(value: string, paste: string): boolean {
  const needle = referenceNormalise(value);
  return needle !== '' && referenceNormalise(paste).includes(needle);
}

const allDigits: string[] = [];
for (const start of ZERO_STARTS) {
  for (let i = 0; i < 10; i += 1) allDigits.push(String.fromCodePoint(start + i));
}

const CHARS: readonly string[] = [
  ...allDigits,
  'a',
  'B',
  'q',
  '\u00c9',
  '\u0c30',
  '\u20b9',
  '\u{1F600}',
  '\u{1F47B}',
  '\uff21',
  ',',
  '.',
  ' ',
  '\t',
  '\n',
  '\u00a0',
  '\u3000',
  '\u200b',
  '\u200f',
  '\u2060',
  '\ufeff',
];

const EDGE: readonly string[] = [
  '',
  ' ',
  ',',
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '__proto__',
  'constructor',
  '[]',
  '[[[]]]',
  '{"": {}}',
  '\u{1F600}'.repeat(30),
  'x'.repeat(100_000),
];

const chars = fc.array(fc.constantFrom(...CHARS), { maxLength: 30 }).map((a) => a.join(''));
const text = fc.oneof(fc.constantFrom(...EDGE), chars);

const FIXED: readonly (readonly [string, string])[] = [
  ['4500', 'Rs 4,500'],
  ['\u0c6a\u0c6b\u0c66\u0c66', 'Rs 4500'],
  ['AB 12 34', 'ref AB1234'],
  ['', 'abc'],
  [',', 'a,b'],
  ['a', ''],
  ['\u{1F47B}', 'x \u{1F47B}'],
];

test('evidence-extractor R7.1: fixed examples equal the reference', () => {
  for (const [value, paste] of FIXED) {
    expect([value, isCited(value, paste)]).toEqual([value, referenceCited(value, paste)]);
  }
});

test('evidence-extractor R7.1: for any value and paste, isCited equals the reference', () => {
  fc.assert(
    fc.property(text, text, (value, paste) => {
      expect(isCited(value, paste)).toBe(referenceCited(value, paste));
    }),
    fcConfig(),
  );
}, 60_000);

test('evidence-extractor R7.1: any piece of a paste is cited unless it normalises to nothing', () => {
  const pasteAndRange = chars.chain((paste) => {
    const length = Array.from(paste).length;
    return fc
      .tuple(fc.integer({ min: 0, max: length }), fc.integer({ min: 0, max: length }))
      .map(([a, b]) => ({ paste, from: Math.min(a, b), to: Math.max(a, b) }));
  });
  fc.assert(
    fc.property(pasteAndRange, ({ paste, from, to }) => {
      const piece = Array.from(paste).slice(from, to).join('');
      const expected = referenceNormalise(piece) !== '';
      expect(isCited(piece, paste)).toBe(expected);
    }),
    fcConfig(),
  );
});

test('evidence-extractor R7.1: a value from a disjoint alphabet is never cited', () => {
  const pasteChars = fc.constantFrom(...Array.from('abcdefghijklm01234 ,'));
  const valueChars = fc.constantFrom(...Array.from('nopqrstuvwxyz56789'));
  const paste = fc.array(pasteChars, { maxLength: 40 }).map((a) => a.join(''));
  const value = fc.array(valueChars, { minLength: 1, maxLength: 10 }).map((a) => a.join(''));
  fc.assert(
    fc.property(paste, value, (p, v) => {
      expect(isCited(v, p)).toBe(false);
    }),
    fcConfig(),
  );
});

test('evidence-extractor R7.1: citing does not depend on the script of the digits', () => {
  const digits = fc.array(fc.integer({ min: 0, max: 9 }), { minLength: 1, maxLength: 10 });
  fc.assert(
    fc.property(
      digits,
      fc.constantFrom(...ZERO_STARTS),
      fc.constantFrom(...ZERO_STARTS),
      (values, a, b) => {
        const inPaste = `Rs ${values.map((v) => String.fromCodePoint(a + v)).join('')}`;
        const asValue = values.map((v) => String.fromCodePoint(b + v)).join('');
        expect(isCited(asValue, inPaste)).toBe(true);
      },
    ),
    fcConfig(),
  );
});
