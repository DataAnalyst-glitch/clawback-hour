// evidence-extractor R7.1 (example tests): normalise turns a text into the form the cite check compares.
// Contract: NFKC, every Unicode decimal digit to the ASCII digit of the same value, white space and
// zero-width marks removed, commas removed, lower case. All data is synthetic.
import { expect, test } from 'vitest';
import { normalise } from './normalise';

/** Code point of the digit zero for each script used below (ten digits follow each start). */
const ZERO_STARTS: readonly (readonly [string, number])[] = [
  ['Arabic-Indic', 0x660],
  ['Extended Arabic-Indic', 0x6f0],
  ['Devanagari', 0x966],
  ['Bengali', 0x9e6],
  ['Telugu', 0xc66],
  ['Kannada', 0xce6],
  ['Thai', 0xe50],
  ['Fullwidth', 0xff10],
];

function digitsOf(start: number): string {
  let out = '';
  for (let i = 0; i < 10; i += 1) out += String.fromCodePoint(start + i);
  return out;
}

test('evidence-extractor R7.1: Telugu digits U+0C66 to U+0C6F become 0 to 9', () => {
  expect(normalise('\u0c66\u0c67\u0c68\u0c69\u0c6a\u0c6b\u0c6c\u0c6d\u0c6e\u0c6f')).toBe(
    '0123456789',
  );
  expect(normalise('\u0c6a,\u0c6b\u0c66\u0c66')).toBe('4500');
});

test('evidence-extractor R7.1: Devanagari digits U+0966 to U+096F become 0 to 9', () => {
  expect(normalise('\u0966\u0967\u0968\u0969\u096a\u096b\u096c\u096d\u096e\u096f')).toBe(
    '0123456789',
  );
  expect(normalise('\u096a\u096b\u0966\u0966')).toBe('4500');
});

test('evidence-extractor R7.1: Arabic-Indic digits U+0660 to U+0669 become 0 to 9', () => {
  expect(normalise('\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669')).toBe(
    '0123456789',
  );
  expect(normalise('\u0664\u0665\u0660\u0660')).toBe('4500');
});

test('evidence-extractor R7.1: every listed script maps its ten digits to 0123456789', () => {
  for (const [name, start] of ZERO_STARTS) {
    expect([name, normalise(digitsOf(start))]).toEqual([name, '0123456789']);
  }
});

test('evidence-extractor R7.1: "Rs 4,500" and "4500" differ only by the letters, commas and spaces', () => {
  expect(normalise('Rs 4,500')).toBe('rs4500');
  expect(normalise('4500')).toBe('4500');
  expect('rs4500'.includes(normalise('4500'))).toBe(true);
});

test('evidence-extractor R7.1: spaces and line breaks inside a reference are removed', () => {
  expect(normalise('AB 12 34')).toBe('ab1234');
  expect(normalise('AB\t12\n34\u00a0 56\u3000')).toBe('ab123456');
  expect(normalise('1234 5678 9012')).toBe('123456789012');
});

test('evidence-extractor R7.1: letters are lower-cased', () => {
  expect(normalise('Demo BANK')).toBe('demobank');
  expect(normalise('\u00c9')).toBe('\u00e9');
});

test('evidence-extractor R7.1: zero-width marks U+200B to U+200F, U+2060 and U+FEFF are removed', () => {
  expect(normalise('a\u200bb\u200cc\u200dd\u200ee\u200ff\u2060g\ufeffh')).toBe('abcdefgh');
  expect(normalise('1\u200b2\u200b3')).toBe('123');
});

test('evidence-extractor R7.1: NFKC folds full-width and compatibility characters', () => {
  expect(normalise('\uff21\uff22 \uff11\uff12')).toBe('ab12');
  expect(normalise('\ufb01')).toBe('fi');
});

test('evidence-extractor R7.1: emoji and Telugu letters stay as they are', () => {
  expect(normalise('\u{1F600}')).toBe('\u{1F600}');
  expect(normalise('a \u{1F47B} b')).toBe('a\u{1F47B}b');
  expect(normalise('\u0c30\u0c35\u0c3f')).toBe('\u0c30\u0c35\u0c3f');
});

test('evidence-extractor R7.1: the empty string, a blank string and only commas give the empty string', () => {
  expect(normalise('')).toBe('');
  expect(normalise(' \t\n\u200b\ufeff')).toBe('');
  expect(normalise(',,,')).toBe('');
});

test('evidence-extractor R7.1: special words are plain text (no object keys, no number parsing)', () => {
  expect(normalise('__proto__')).toBe('__proto__');
  expect(normalise('constructor')).toBe('constructor');
  expect(normalise('-0')).toBe('-0');
  expect(normalise('NaN')).toBe('nan');
  expect(normalise('-Infinity')).toBe('-infinity');
});

test('evidence-extractor R7.1: a very long text keeps its length when it has nothing to remove', () => {
  const long = 'x'.repeat(100_000);
  expect(normalise(long)).toBe(long);
}, 60_000);

test('evidence-extractor R7.1: the input string is not changed (strings are values, result is a new string)', () => {
  const input = 'Rs 4,500';
  const copy = structuredClone(input);
  normalise(input);
  expect(input).toBe(copy);
});
