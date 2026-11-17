// evidence-extractor R7.1, P4 (property tests): normalise against a reference written in this file.
// The digit table is written by code point ranges (not with the Unicode digit class). Edge values from
// the factory-line D105 list are mixed in. Generated characters are chosen so that each one is
// normalised on its own; exotic characters are covered by the fixed examples.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { normalise } from './normalise';

/** Code points of the digit zero; each script has ten digits from there. */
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

function isZeroWidth(cp: number): boolean {
  return (cp >= 0x200b && cp <= 0x200f) || cp === 0x2060 || cp === 0xfeff;
}

/** Reference normaliser: NFKC, digit values, drop white space, zero-width marks and commas, lower case. */
function reference(text: string): string {
  let out = '';
  for (const ch of text.normalize('NFKC')) {
    const cp = ch.codePointAt(0) ?? 0;
    if (/\s/u.test(ch) || isZeroWidth(cp) || ch === ',') continue;
    const value = digitValue(cp);
    out += value === undefined ? ch : String(value);
  }
  return out.toLowerCase();
}

const allDigits: string[] = [];
for (const start of ZERO_STARTS) {
  for (let i = 0; i < 10; i += 1) allDigits.push(String.fromCodePoint(start + i));
}

const CHARS: readonly string[] = [
  ...allDigits,
  'a',
  'B',
  'z',
  'Z',
  '\u00c9',
  '\u00df',
  '\u0c30',
  '\u0c35',
  '\u20b9',
  '\u{1F600}',
  '\u{1F47B}',
  '\uff21',
  '\uff11',
  '\ufb01',
  '\u2163',
  ',',
  '.',
  '-',
  ' ',
  '\t',
  '\n',
  '\r',
  '\u00a0',
  '\u2003',
  '\u3000',
  '\u2028',
  '\u200b',
  '\u200c',
  '\u200d',
  '\u200e',
  '\u200f',
  '\u2060',
  '\ufeff',
];

const EDGE: readonly string[] = [
  '',
  '-0',
  'NaN',
  'Infinity',
  '-Infinity',
  '__proto__',
  'constructor',
  '{}',
  '[]',
  '[[[]]]',
  '{"": {"__proto__": {}}}',
  '\u{1F600}'.repeat(50),
  'x'.repeat(100_000),
];

const alphabetText = fc.array(fc.constantFrom(...CHARS), { maxLength: 40 }).map((a) => a.join(''));
const text = fc.oneof(fc.constantFrom(...EDGE), alphabetText);

/** Fixed examples: a past counterexample cannot silently return. */
const FIXED: readonly string[] = [
  'Rs 4,500',
  '\u0c6a,\u0c6b\u0c66\u0c66',
  '\u096a\u096b\u0966\u0966',
  '\u0664\u0665\u0660\u0660',
  'AB 12 34',
  'a\u200bb\u2060c\ufeffd',
  '\uff21\uff11 \ufb01',
  '\u2163',
  '',
  ',',
  '\u{1F600}',
];

test('evidence-extractor R7.1: fixed examples equal the reference normaliser', () => {
  for (const sample of FIXED) {
    const copy = structuredClone(sample);
    expect([sample, normalise(sample)]).toEqual([sample, reference(sample)]);
    expect(sample).toBe(copy);
  }
});

test('evidence-extractor R7.1: for any text, normalise equals the reference normaliser', () => {
  fc.assert(
    fc.property(text, (value) => {
      expect(normalise(value) === reference(value)).toBe(true);
    }),
    fcConfig(),
  );
}, 60_000);

test('evidence-extractor R7.1: normalise is idempotent', () => {
  fc.assert(
    fc.property(text, (value) => {
      const once = normalise(value);
      expect(normalise(once) === once).toBe(true);
    }),
    fcConfig(),
  );
}, 60_000);

test('evidence-extractor R7.1: a result holds no white space, comma, zero-width mark or non-ASCII digit', () => {
  fc.assert(
    fc.property(text, (value) => {
      for (const ch of normalise(value)) {
        const cp = ch.codePointAt(0) ?? 0;
        expect(/\s/u.test(ch) || ch === ',' || isZeroWidth(cp)).toBe(false);
        const digit = digitValue(cp);
        if (digit !== undefined) expect(cp).toBe(0x30 + digit);
      }
    }),
    fcConfig(),
  );
}, 60_000);

test('evidence-extractor R7.1: the same digits in any script give the same result', () => {
  const digits = fc.array(fc.integer({ min: 0, max: 9 }), { minLength: 1, maxLength: 12 });
  fc.assert(
    fc.property(digits, fc.constantFrom(...ZERO_STARTS), (values, start) => {
      const scripted = values.map((v) => String.fromCodePoint(start + v)).join('');
      expect(normalise(scripted)).toBe(values.join(''));
    }),
    fcConfig(),
  );
});

test('evidence-extractor R7.1: normalise never throws, even for lone surrogates and binary text', () => {
  fc.assert(
    fc.property(fc.string({ unit: 'binary', maxLength: 60 }), (value) => {
      expect(typeof normalise(value)).toBe('string');
    }),
    fcConfig(),
  );
});
