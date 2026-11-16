// Properties of maskSensitive (golden-hour-ritual R2.4, P4). Rewritten on 16 Nov 2026 from the
// masking rules v2 (design.md, "Repair wave decisions", V1 to V7), owner decision D-3, repair wave
// of the grim-judge verdict (findings 1 to 6 and 19).
//
// Task: golden-hour-ritual task 1.1 (R2.4).
//
// What changed against the first version of this file (the three owner-decision changes):
//   (a) The test that pinned "Arabic-Indic digits are not digits, so a long run of them is kept"
//       now says that ALL Unicode decimal digits (Arabic-Indic, Devanagari, Telugu, full-width and
//       the others) count as digits, so a run of 13 or more of them is masked (V1).
//   (b) After a numeric secret word (otp, pin, mpin, tpin, cvv, cvc, security code, verification
//       code, one time password and the Telugu and Hindi forms) only a digit-holding token is
//       masked. After password, passcode, pwd (and their Telugu and Hindi forms) the next token is
//       masked with or without digits (V3, V4). The old file masked any alphanumeric word.
//   (c) Groups of 7 or more digits do not join a card chain (V2). Chains in the generators use
//       groups of 1 to 6 digits; unbroken runs are tested on their own.
// Every other old assertion is kept: shape {text, maskedCount}, idempotence, never throws,
// 100,000-character inputs finish, the UTR is kept, M3 and M4 style cases (now V5 and V6).
//
// The oracle is independent of the code. It is written here from the rules text with a different
// method: expected strings are built by construction from generated parts, and a slow reference
// scanner walks code points with the Unicode category test \p{Nd} and the V2 separator set. It
// does not use the old rule "one space or hyphen between digits". No result is checked by
// searching for a piece of a generated string. Property inputs stay at 200 characters or fewer;
// the 100,000-character inputs only check shape, idempotence and that no 13-digit chain survives.
//
// Telugu and Hindi secret words below are AI drafts that need native review (T-020).
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { MASK_TOKEN, maskSensitive } from './mask-sensitive';

// ---- Rule data, written from design.md V2 to V6 ----
const NUMERIC_LATIN = [
  'otp',
  'pin',
  'mpin',
  'tpin',
  'cvv',
  'cvc',
  'security code',
  'verification code',
  'one time password',
  'one-time password',
] as const;
const PASSWORD_LATIN = ['password', 'passcode', 'pwd'] as const;
const ALL_LATIN = [...NUMERIC_LATIN, ...PASSWORD_LATIN] as const;
// AI drafts, native review pending (T-020). The Hindi cvv term is left out: design.md V3 writes it
// in two ways that differ (see the evidence note).
const NUMERIC_TE_HI = ['ఓటీపీ', 'పిన్', 'సీవీవీ', 'ओटीपी', 'पिन'] as const;
const PASSWORD_TE_HI = ['పాస్\u200Cవర్డ్', 'పాస్వర్డ్', 'पासवर्ड', 'पासकोड'] as const;
const ALL_SECRET_WORDS = [...ALL_LATIN, ...NUMERIC_TE_HI, ...PASSWORD_TE_HI] as const;
const ACCOUNT_MARKERS = [
  'account',
  'acct',
  'acc',
  'a/c',
  'ac no',
  'acc no',
  'savings ac',
  'ఖాతా',
  'खाता',
] as const;
const FILLER = [
  'is',
  'was',
  'are',
  'were',
  'code',
  'number',
  'no',
  'sent',
  'to',
  'me',
  'the',
  'my',
  'your',
  'for',
  'of',
  'a',
] as const;

// V2 separator set: space, tab, new line, no-break space, hyphen, dot, slash, U+2010 to U+2015,
// U+2212, U+200B to U+200F, U+202A to U+202E, U+2060, U+FEFF.
function buildSeparators(): readonly string[] {
  const out = new Set<string>([
    ' ',
    '\t',
    '\n',
    '\u00A0',
    '-',
    '.',
    '/',
    '\u2212',
    '\u2060',
    '\uFEFF',
  ]);
  for (let c = 0x2010; c <= 0x2015; c += 1) out.add(String.fromCodePoint(c));
  for (let c = 0x200b; c <= 0x200f; c += 1) out.add(String.fromCodePoint(c));
  for (let c = 0x202a; c <= 0x202e; c += 1) out.add(String.fromCodePoint(c));
  return Array.from(out);
}
const SEPARATOR_LIST = buildSeparators();
const SEPARATORS: ReadonlySet<string> = new Set(SEPARATOR_LIST);

// First code point of ten consecutive decimal digits (category Nd).
const DIGIT_BASES = [0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xc66, 0xe50, 0xff10, 0x1d7ce] as const;

// ---- Reference scanner (slow, over code points) ----
const ND = /^\p{Nd}$/u;
const isDigitChar = (ch: string): boolean => ND.test(ch);

interface Group {
  readonly start: number;
  readonly end: number; // exclusive
}

function digitGroups(cps: readonly string[]): Group[] {
  const groups: Group[] = [];
  let start = -1;
  for (let i = 0; i < cps.length; i += 1) {
    const d = isDigitChar(cps[i] ?? '');
    if (d && start < 0) start = i;
    if (!d && start >= 0) {
      groups.push({ start, end: i });
      start = -1;
    }
  }
  if (start >= 0) groups.push({ start, end: cps.length });
  return groups;
}

/**
 * Largest card-shaped digit count in the text, by rules V1 and V2: a contiguous run counts as its
 * length; groups of 1 to 6 digits join through one separator run of 1 to 3 characters from the V2
 * set; a group of 7 or more digits is never part of a chain and ends it.
 */
function maxCardDigits(s: string): number {
  const cps = Array.from(s);
  let best = 0;
  let chain = 0;
  let prevEnd = -1;
  let prevWasLong = false;
  for (const g of digitGroups(cps)) {
    const size = g.end - g.start;
    if (size >= 7) {
      best = Math.max(best, size);
      chain = 0;
      prevWasLong = true;
      prevEnd = g.end;
      continue;
    }
    const gap = prevEnd >= 0 ? cps.slice(prevEnd, g.start) : [];
    const joins =
      !prevWasLong &&
      prevEnd >= 0 &&
      gap.length >= 1 &&
      gap.length <= 3 &&
      gap.every((c) => SEPARATORS.has(c));
    chain = joins ? chain + size : size;
    best = Math.max(best, chain);
    prevWasLong = false;
    prevEnd = g.end;
  }
  return best;
}

const MARKERS_LOWER: readonly string[] = [...ALL_SECRET_WORDS, ...ACCOUNT_MARKERS].map((w) =>
  w.toLowerCase(),
);

/** Wide on purpose: any secret word or account marker anywhere, or a 13-digit chain, may hit. */
function mayHit(s: string): boolean {
  if (maxCardDigits(s) >= 13) return true;
  const lower = s.toLowerCase();
  return MARKERS_LOWER.some((w) => lower.includes(w));
}

function hasMarker(s: string): boolean {
  const lower = s.toLowerCase();
  return MARKERS_LOWER.some((w) => lower.includes(w));
}

/** A run of masked tokens joined only by single spaces or hyphens (V4, several tokens). */
function isMaskRun(mid: string): boolean {
  const parts = mid.split(MASK_TOKEN);
  return parts.length >= 2 && parts.every((p) => p === '' || p === ' ' || p === '-');
}

function variant(word: string, flags: readonly boolean[]): string {
  const n = Math.max(flags.length, 1);
  return Array.from(word)
    .map((ch, i) => (flags[i % n] === true ? ch.toUpperCase() : ch.toLowerCase()))
    .join('');
}

/** Cuts a list of digits into groups of the given sizes (cycled) joined by the given separators. */
function groupDigits(
  digits: readonly string[],
  sizes: readonly number[],
  seps: readonly string[],
): string {
  let out = '';
  let at = 0;
  let n = 0;
  while (at < digits.length) {
    const size = Math.max(1, sizes[n % Math.max(sizes.length, 1)] ?? 1);
    if (n > 0) out += seps[(n - 1) % Math.max(seps.length, 1)] ?? ' ';
    out += digits.slice(at, at + size).join('');
    at += size;
    n += 1;
  }
  return out;
}

function digitRun(base: number, length: number): string {
  return Array.from({ length }, (_, i) => String.fromCodePoint(base + (i % 10))).join('');
}

// ---- Generators ----
const safeWord = fc.constantFrom(
  'please',
  'call',
  'today',
  'bank',
  'hello',
  'sent',
  'your',
  'the',
  'and',
  'help',
  'me',
  'card',
  'upi',
  'utr',
  'refund',
);
const prefixArb = fc
  .array(safeWord, { maxLength: 4 })
  .map((a) => (a.length === 0 ? '' : `${a.join(' ')} `));
const caseFlags = fc.array(fc.boolean(), { minLength: 1, maxLength: 8 });

const anyDigit: fc.Arbitrary<string> = fc
  .tuple(
    fc.constantFrom(0x30, 0x30, 0x30, 0x660, 0x6f0, 0x966, 0x9e6, 0xc66, 0xe50, 0xff10, 0x1d7ce),
    fc.integer({ min: 0, max: 9 }),
  )
  .map(([base, d]) => String.fromCodePoint(base + d));
const digitList = (min: number, max: number): fc.Arbitrary<string[]> =>
  fc.array(anyDigit, { minLength: min, maxLength: max });
const digitsOf = (min: number, max: number): fc.Arbitrary<string> =>
  digitList(min, max).map((a) => a.join(''));
const sepRun: fc.Arbitrary<string> = fc
  .array(fc.constantFrom(...SEPARATOR_LIST), { minLength: 1, maxLength: 3 })
  .map((a) => a.join(''));

const ARABIC_INDIC_12 = digitRun(0x660, 12);
const ARABIC_INDIC_16 = digitRun(0x660, 16);

// D105 edge values for text: empty, prototype names, emoji, other scripts, controls, NaN, -0.
const EDGE_WORDS = [
  '',
  '__proto__',
  'constructor',
  'toString',
  'hasOwnProperty',
  'NaN',
  '-0',
  'Infinity',
  '-Infinity',
  '\u{1F600}',
  '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  '\u0939\u093F\u0902\u0926\u0940',
  '\u0000',
  '\u202e',
  ARABIC_INDIC_12,
  ARABIC_INDIC_16,
] as const;
const edgeWord = fc.constantFrom(...EDGE_WORDS);

/** Text that mixes everything. Used for the safety properties. At most 200 characters. */
const dirtyPiece = fc.oneof(
  safeWord,
  edgeWord,
  fc.constantFrom(...ALL_SECRET_WORDS),
  fc.constantFrom(...ALL_SECRET_WORDS).map((w) => w.toUpperCase()),
  fc.constantFrom(...ACCOUNT_MARKERS),
  fc.constantFrom(...FILLER),
  fc.constantFrom(':', '=', '-', MASK_TOKEN),
  digitsOf(1, 14),
);
const dirtySep = fc.oneof(
  fc.constantFrom('', ' ', ' ', '-', ': ', '\n'),
  fc.constantFrom(...SEPARATOR_LIST),
);
const dirtyArb: fc.Arbitrary<string> = fc.oneof(
  fc
    .array(fc.tuple(dirtyPiece, dirtySep), { maxLength: 10 })
    .map((rows) => rows.map(([f, s]) => f + s).join(''))
    .filter((s) => s.length <= 200),
  fc.string({ unit: 'binary', maxLength: 80 }),
  fc.string({ unit: 'grapheme', maxLength: 40 }),
);

/** Text where no rule can apply according to the reference scanner. */
const cleanPiece = fc.oneof(safeWord, edgeWord, digitsOf(1, 3));
const cleanSep = fc.constantFrom('', ' ', ' ', ', ', '\n');
const cleanArb: fc.Arbitrary<string> = fc
  .oneof(
    fc
      .array(fc.tuple(cleanPiece, cleanSep), { maxLength: 12 })
      .map((rows) => rows.map(([f, s]) => f + s).join('')),
    fc.string({ unit: 'binary', maxLength: 60 }),
    fc.string({ unit: 'grapheme', maxLength: 40 }),
  )
  .filter((s) => !mayHit(s));

function expectShape(input: string): { text: string; maskedCount: number } {
  const r = maskSensitive(input);
  expect(Object.keys(r).sort()).toEqual(['maskedCount', 'text']);
  expect(typeof r.text).toBe('string');
  expect(Number.isSafeInteger(r.maskedCount)).toBe(true);
  expect(r.maskedCount).toBeGreaterThanOrEqual(0);
  return r;
}

describe('maskSensitive: the reference scanner itself (oracle sanity)', () => {
  test('golden-hour-ritual R2.4: the scanner counts V1 runs and V2 chains as the rules say', () => {
    expect(maxCardDigits('')).toBe(0);
    expect(maxCardDigits('1234 5678 9012 3456')).toBe(16);
    expect(maxCardDigits(digitRun(0xc66, 13))).toBe(13);
    // A 12 digit group never joins a chain, so a UTR followed by an amount stays at 12.
    expect(maxCardDigits('412345678901 5000')).toBe(12);
    // A group of 7 digits ends the chain: 4, then 7, then 4 + 4.
    expect(maxCardDigits('1234 5678901 2345 6789')).toBe(8);
    // A letter is not a separator.
    expect(maxCardDigits('1234a5678a9012a3456')).toBe(4);
  });
});

describe('maskSensitive: safety properties (R2.4, P4)', () => {
  test('golden-hour-ritual R2.4: never throws and always returns text and a non-negative count', () => {
    fc.assert(
      fc.property(dirtyArb, (input) => {
        const r = expectShape(input);
        // maskedCount is 0 exactly when nothing changed.
        expect(r.maskedCount === 0).toBe(r.text === input);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: the output is idempotent (a second pass changes nothing and counts 0)', () => {
    fc.assert(
      fc.property(dirtyArb, (input) => {
        const once = maskSensitive(input);
        const twice = maskSensitive(once.text);
        expect(twice.text).toBe(once.text);
        expect(twice.maskedCount).toBe(0);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: no card-shaped chain of 13 or more digits survives, and one is always counted', () => {
    fc.assert(
      fc.property(dirtyArb, (input) => {
        const r = maskSensitive(input);
        expect(maxCardDigits(r.text)).toBeLessThan(13);
        if (maxCardDigits(input) >= 13) {
          expect(r.maskedCount).toBeGreaterThanOrEqual(1);
          expect(r.text).not.toBe(input);
        }
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: text with no rule hit is returned unchanged with count 0', () => {
    fc.assert(
      fc.property(cleanArb, (input) => {
        expect(mayHit(input)).toBe(false);
        const r = maskSensitive(input);
        expect(r.text).toBe(input);
        expect(r.maskedCount).toBe(0);
      }),
      fcConfig(),
    );
  });
});

describe('maskSensitive: V1 and V2 long digit runs and card chains', () => {
  const cardArb = fc
    .tuple(
      digitList(13, 19),
      fc.array(fc.integer({ min: 1, max: 6 }), { minLength: 1, maxLength: 6 }),
      fc.array(sepRun, { minLength: 1, maxLength: 6 }),
    )
    .map(([digits, sizes, seps]) => groupDigits(digits, sizes, seps));
  const cardSuffix = fc.constantFrom('', '.', ', thanks', ' and call me', ' \u{1F600}');

  test('golden-hour-ritual R2.4: V2 groups of 1 to 6 digits (any script) joined by 1 to 3 separator characters become one token', () => {
    fc.assert(
      fc.property(prefixArb, cardArb, cardSuffix, (prefix, chain, suffix) => {
        expect(maxCardDigits(chain)).toBeGreaterThanOrEqual(13);
        const r = maskSensitive(`${prefix}${chain}${suffix}`);
        expect(r.text).toBe(`${prefix}${MASK_TOKEN}${suffix}`);
        expect(r.maskedCount).toBe(1);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V1 an unbroken run of 13 to 40 digits (any script) becomes one token', () => {
    fc.assert(
      fc.property(prefixArb, digitsOf(13, 40), cardSuffix, (prefix, run, suffix) => {
        const r = maskSensitive(`${prefix}${run}${suffix}`);
        expect(r.text).toBe(`${prefix}${MASK_TOKEN}${suffix}`);
        expect(r.maskedCount).toBe(1);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V1 a chain of 20 or more digits leaves no 13 digit chain behind', () => {
    fc.assert(
      fc.property(
        digitList(20, 60),
        fc.array(fc.integer({ min: 1, max: 9 }), { minLength: 1, maxLength: 6 }),
        // A separator may be '' so that some inputs are plain unbroken runs.
        fc.array(fc.oneof(sepRun, fc.constant('')), { minLength: 1, maxLength: 6 }),
        (digits, sizes, seps) => {
          const input = groupDigits(digits, sizes, seps);
          const r = maskSensitive(input);
          expect(maxCardDigits(r.text)).toBeLessThan(13);
          if (maxCardDigits(input) >= 13) expect(r.maskedCount).toBeGreaterThanOrEqual(1);
          expect(maskSensitive(r.text).text).toBe(r.text);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V2 a group of 7 or more digits never joins a chain, so it ends it', () => {
    fc.assert(
      fc.property(
        prefixArb,
        digitsOf(1, 6),
        sepRun,
        digitsOf(7, 12),
        sepRun,
        digitsOf(1, 6),
        (prefix, a, s1, long, s2, b) => {
          const input = `${prefix}${a}${s1}${long}${s2}${b}`;
          expect(maxCardDigits(input)).toBeLessThan(13);
          const r = maskSensitive(input);
          expect(r.text).toBe(input);
          expect(r.maskedCount).toBe(0);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V7 a 12 digit run (a UPI reference) is kept when an amount or a date follows', () => {
    const tails = [
      '5000',
      '15-11-2026',
      '15/11/2026',
      '2026-11-15',
      '1500.50',
      '5000 15-11-2026',
      'Rs 5000',
    ] as const;
    fc.assert(
      fc.property(
        prefixArb,
        fc.constantFrom('UTR', 'utr', 'Utr'),
        digitsOf(12, 12),
        fc.constantFrom(...tails),
        (prefix, word, utr, tail) => {
          const input = `${prefix}${word} ${utr} ${tail}`;
          const r = maskSensitive(input);
          expect(r.text).toBe(input);
          expect(r.maskedCount).toBe(0);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V7 a 12 digit run with no context is kept', () => {
    fc.assert(
      fc.property(
        prefixArb,
        digitsOf(12, 12),
        fc.constantFrom('', '.', ', thanks', ' and call me'),
        (prefix, utr, suffix) => {
          const input = `${prefix}${utr}${suffix}`;
          const r = maskSensitive(input);
          expect(r.text).toBe(input);
          expect(r.maskedCount).toBe(0);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V7 a bare digit run of 1 to 12 digits (any script) with no marker is kept', () => {
    fc.assert(
      fc.property(
        prefixArb,
        digitsOf(1, 12),
        fc.constantFrom('', '.', ' and call me'),
        (prefix, digits, suffix) => {
          const input = `${prefix}${digits}${suffix}`;
          const r = maskSensitive(input);
          expect(r.text).toBe(input);
          expect(r.maskedCount).toBe(0);
        },
      ),
      fcConfig(),
    );
  });

  // Replaces the old test "Arabic-Indic digits are not digits, so a long run of them is kept"
  // (owner decision D-3, change (a)): every Unicode decimal digit counts.
  test('golden-hour-ritual R2.4: ALL Unicode decimal digits count, so a run of 13 or more in any script is masked and 12 is kept', () => {
    for (const base of DIGIT_BASES) {
      for (const n of [13, 14, 19, 30]) {
        const r = maskSensitive(digitRun(base, n));
        expect({ base, text: r.text, count: r.maskedCount }).toEqual({
          base,
          text: MASK_TOKEN,
          count: 1,
        });
      }
      const twelve = digitRun(base, 12);
      const kept = maskSensitive(twelve);
      expect({ base, text: kept.text, count: kept.maskedCount }).toEqual({
        base,
        text: twelve,
        count: 0,
      });
    }
    fc.assert(
      fc.property(prefixArb, digitsOf(13, 40), (prefix, run) => {
        const r = maskSensitive(`${prefix}${run}`);
        expect(r.text).toBe(`${prefix}${MASK_TOKEN}`);
        expect(r.maskedCount).toBe(1);
      }),
      fcConfig(),
    );
  });
});

describe('maskSensitive: V3 and V4 secret word then secret', () => {
  const tailArb = fc.constantFrom('', ' and call me', ' thanks', '\nhello');
  const joinerArb = fc.constantFrom(
    ' ',
    ': ',
    ' : ',
    ':',
    '=',
    ' = ',
    ' - ',
    ' \u2013 ',
    ' \u2014 ',
  );
  // Up to 6 filler words (V4), each with a space before it.
  const fillerArb = fc
    .array(fc.constantFrom(...FILLER), { maxLength: 6 })
    .map((words) => words.map((w) => ` ${w}`).join(''));
  // A token that holds a digit: letters, digits in any script, letters.
  const letters = fc
    .array(fc.constantFrom('a', 'b', 'x', 'y', 'z'), { maxLength: 3 })
    .map((a) => a.join(''));
  const digitToken = fc.tuple(letters, digitsOf(1, 8), letters).map(([l, d, r]) => `${l}${d}${r}`);
  // A token with no digit and no secret word, not a filler word.
  const plainToken = fc.constantFrom(
    'hello',
    'thanks',
    'working',
    'later',
    'NaN',
    'Infinity',
    '__proto__',
    'constructor',
    '\u{1F600}',
    '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  );
  const secretToken = fc
    .stringMatching(/^[A-Za-z0-9]{1,12}$/)
    .filter((s) => !hasMarker(s) && !FILLER.some((w) => w === s.toLowerCase()));

  test('golden-hour-ritual R2.4: V4 after a numeric secret word, up to 6 filler words and a joiner, the digit token is masked, any letter case', () => {
    fc.assert(
      fc.property(
        prefixArb,
        fc.constantFrom(...NUMERIC_LATIN),
        caseFlags,
        fillerArb,
        joinerArb,
        digitToken,
        tailArb,
        (prefix, kw, flags, fillers, joiner, token, tail) => {
          const keyword = variant(kw, flags);
          const r = maskSensitive(`${prefix}${keyword}${fillers}${joiner}${token}${tail}`);
          expect(r.text).toBe(`${prefix}${keyword}${fillers}${joiner}${MASK_TOKEN}${tail}`);
          expect(r.maskedCount).toBe(1);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V4 after a numeric secret word a run of 2 to 8 digit tokens joined by single spaces or hyphens is masked', () => {
    // Assumption: the run becomes one mask token, but the check below accepts one token per
    // word as well, so only "nothing from the run is left" is pinned.
    fc.assert(
      fc.property(
        prefixArb,
        fc.constantFrom(...NUMERIC_LATIN),
        caseFlags,
        joinerArb,
        fc.array(digitsOf(1, 2), { minLength: 2, maxLength: 8 }),
        fc.array(fc.constantFrom(' ', '-'), { minLength: 7, maxLength: 7 }),
        tailArb,
        (prefix, kw, flags, joiner, tokens, joins, tail) => {
          const keyword = variant(kw, flags);
          const run = tokens.map((t, i) => (i === 0 ? t : `${joins[i - 1] ?? ' '}${t}`)).join('');
          const head = `${prefix}${keyword}${joiner}`;
          const r = maskSensitive(`${head}${run}${tail}`);
          expect(r.text.startsWith(head)).toBe(true);
          expect(r.text.endsWith(tail)).toBe(true);
          const mid = r.text.slice(head.length, r.text.length - tail.length);
          expect(isMaskRun(mid)).toBe(true);
          expect(r.maskedCount).toBeGreaterThanOrEqual(1);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V4 after a numeric secret word a next token with no digit masks nothing', () => {
    fc.assert(
      fc.property(
        prefixArb,
        fc.constantFrom(...NUMERIC_LATIN),
        caseFlags,
        fillerArb,
        joinerArb,
        plainToken,
        (prefix, kw, flags, fillers, joiner, token) => {
          const input = `${prefix}${variant(kw, flags)}${fillers}${joiner}${token}`;
          const r = maskSensitive(input);
          expect(r.text).toBe(input);
          expect(r.maskedCount).toBe(0);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V3 a digit run glued to a Latin keyword (otp123456) is masked and the keyword stays', () => {
    fc.assert(
      fc.property(
        prefixArb,
        fc.constantFrom('otp', 'pin', 'mpin', 'tpin', 'cvv', 'cvc'),
        caseFlags,
        digitsOf(1, 12),
        fc.constantFrom('', ' and call me', ' thanks'),
        (prefix, kw, flags, digits, tail) => {
          const keyword = variant(kw, flags);
          const r = maskSensitive(`${prefix}${keyword}${digits}${tail}`);
          expect(r.text).toBe(`${prefix}${keyword}${MASK_TOKEN}${tail}`);
          expect(r.maskedCount).toBe(1);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V4 after password, passcode or pwd the next token is masked, with or without digits', () => {
    fc.assert(
      fc.property(
        prefixArb,
        fc.constantFrom(...PASSWORD_LATIN),
        caseFlags,
        fillerArb,
        joinerArb,
        secretToken,
        tailArb,
        (prefix, kw, flags, fillers, joiner, secret, tail) => {
          const keyword = variant(kw, flags);
          const r = maskSensitive(`${prefix}${keyword}${fillers}${joiner}${secret}${tail}`);
          expect(r.text).toBe(`${prefix}${keyword}${fillers}${joiner}${MASK_TOKEN}${tail}`);
          expect(r.maskedCount).toBe(1);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V4 a token that is already the mask token is not replaced again', () => {
    fc.assert(
      fc.property(
        prefixArb,
        fc.constantFrom(...ALL_LATIN),
        caseFlags,
        joinerArb,
        tailArb,
        (prefix, kw, flags, joiner, tail) => {
          const input = `${prefix}${variant(kw, flags)}${joiner}${MASK_TOKEN}${tail}`;
          const r = maskSensitive(input);
          expect(r.text).toBe(input);
          expect(r.maskedCount).toBe(0);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V4 a secret word with nothing after it changes nothing', () => {
    fc.assert(
      fc.property(prefixArb, fc.constantFrom(...ALL_LATIN), caseFlags, (prefix, kw, flags) => {
        const input = `${prefix}${variant(kw, flags)}`;
        const r = maskSensitive(input);
        expect(r.text).toBe(input);
        expect(r.maskedCount).toBe(0);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V3 Latin secret words match whole words only, so spin, opinion or hotpot mask nothing', () => {
    fc.assert(
      fc.property(
        prefixArb,
        fc.constantFrom('spin', 'opinion', 'hotpot', 'typing', 'pint', 'pinned', 'shipping'),
        digitsOf(1, 12),
        tailArb,
        (prefix, word, digits, tail) => {
          const input = `${prefix}${word} ${digits}${tail}`;
          const r = maskSensitive(input);
          expect(r.text).toBe(input);
          expect(r.maskedCount).toBe(0);
        },
      ),
      fcConfig(),
    );
  });

  // AI drafts, native review pending (T-020). Telugu and Hindi terms match as substrings.
  test('golden-hour-ritual R2.4: V3 Telugu and Hindi numeric secret words mask a digit token in any script, also with an ending attached', () => {
    const endings = ['', '\u0C28\u0C3F', '\u0C32\u0C4B', '\u0915\u093E'] as const;
    fc.assert(
      fc.property(
        prefixArb,
        fc.constantFrom(...NUMERIC_TE_HI),
        fc.constantFrom(...endings),
        joinerArb,
        digitToken,
        tailArb,
        (prefix, word, ending, joiner, token, tail) => {
          const r = maskSensitive(`${prefix}${word}${ending}${joiner}${token}${tail}`);
          expect(r.text).toBe(`${prefix}${word}${ending}${joiner}${MASK_TOKEN}${tail}`);
          expect(r.maskedCount).toBe(1);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V3 Telugu and Hindi password words mask the next token, with or without digits', () => {
    const endings = ['', '\u0C28\u0C3F', '\u0915\u093E'] as const;
    fc.assert(
      fc.property(
        prefixArb,
        fc.constantFrom(...PASSWORD_TE_HI),
        fc.constantFrom(...endings),
        joinerArb,
        secretToken,
        tailArb,
        (prefix, word, ending, joiner, secret, tail) => {
          const r = maskSensitive(`${prefix}${word}${ending}${joiner}${secret}${tail}`);
          expect(r.text).toBe(`${prefix}${word}${ending}${joiner}${MASK_TOKEN}${tail}`);
          expect(r.maskedCount).toBe(1);
        },
      ),
      fcConfig(),
    );
  });
});

describe('maskSensitive: V5 code before the secret word', () => {
  const wordArb = fc.constantFrom('is', 'your', 'the', 'code', 'for', 'login');

  test('golden-hour-ritual R2.4: V5 a 4 to 8 digit run, up to three words, then a secret word is masked', () => {
    fc.assert(
      fc.property(
        prefixArb,
        digitsOf(4, 8),
        fc.array(wordArb, { maxLength: 3 }),
        fc.constantFrom(...ALL_LATIN),
        caseFlags,
        (prefix, digits, words, kw, flags) => {
          const between = words.map((w) => ` ${w}`).join('');
          const keyword = variant(kw, flags);
          const r = maskSensitive(`${prefix}${digits}${between} ${keyword}`);
          expect(r.text).toBe(`${prefix}${MASK_TOKEN}${between} ${keyword}`);
          expect(r.maskedCount).toBe(1);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V5 four words between the digits and the secret word is out of range, so the digits stay', () => {
    fc.assert(
      fc.property(
        prefixArb,
        digitsOf(4, 8),
        fc.array(wordArb, { minLength: 4, maxLength: 4 }),
        fc.constantFrom(...ALL_LATIN),
        (prefix, digits, words, kw) => {
          const input = `${prefix}${digits} ${words.join(' ')} ${kw}`;
          const r = maskSensitive(input);
          expect(r.text).toBe(input);
          expect(r.maskedCount).toBe(0);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V5 runs of 1 to 3 digits or of 9 to 12 digits are not code-sized, so they stay', () => {
    fc.assert(
      fc.property(
        prefixArb,
        fc.oneof(digitsOf(1, 3), digitsOf(9, 12)),
        fc.constantFrom(...ALL_LATIN),
        (prefix, digits, kw) => {
          const input = `${prefix}${digits} is your ${kw}`;
          const r = maskSensitive(input);
          expect(r.text).toBe(input);
          expect(r.maskedCount).toBe(0);
        },
      ),
      fcConfig(),
    );
  });
});

describe('maskSensitive: V6 account number after a marker', () => {
  const marker = fc.constantFrom(...ACCOUNT_MARKERS);
  // Up to two words between the marker and the digits, so the digits are within three words.
  const betweenWords = fc
    .array(fc.constantFrom('number', 'is', 'the'), { maxLength: 2 })
    .map((words) => words.map((w) => ` ${w}`).join(''));

  test('golden-hour-ritual R2.4: V6 a 9 to 12 digit run within three words after an account marker is masked', () => {
    fc.assert(
      fc.property(
        prefixArb,
        marker,
        betweenWords,
        digitsOf(9, 12),
        fc.constantFrom('', '.', ' thanks'),
        (prefix, word, between, digits, suffix) => {
          const r = maskSensitive(`${prefix}${word}${between} ${digits}${suffix}`);
          expect(r.text).toBe(`${prefix}${word}${between} ${MASK_TOKEN}${suffix}`);
          expect(r.maskedCount).toBe(1);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V6 a 13 to 18 digit run after an account marker is masked and never left', () => {
    fc.assert(
      fc.property(
        prefixArb,
        marker,
        betweenWords,
        digitsOf(13, 18),
        (prefix, word, between, digits) => {
          const r = maskSensitive(`${prefix}${word}${between} ${digits}`);
          expect(r.text).toBe(`${prefix}${word}${between} ${MASK_TOKEN}`);
          expect(r.maskedCount).toBeGreaterThanOrEqual(1);
        },
      ),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V6 an 8 digit run after an account marker is below the range, so it stays', () => {
    fc.assert(
      fc.property(prefixArb, marker, digitsOf(8, 8), (prefix, word, digits) => {
        const input = `${prefix}${word} ${digits}`;
        const r = maskSensitive(input);
        expect(r.text).toBe(input);
        expect(r.maskedCount).toBe(0);
      }),
      fcConfig(),
    );
  });

  test('golden-hour-ritual R2.4: V6 a digit run that is the fifth word after the marker is out of range, so it stays', () => {
    fc.assert(
      fc.property(
        prefixArb,
        marker,
        fc.array(fc.constantFrom('number', 'is', 'the'), { minLength: 4, maxLength: 4 }),
        digitsOf(9, 12),
        (prefix, word, between, digits) => {
          const input = `${prefix}${word} ${between.join(' ')} ${digits}`;
          const r = maskSensitive(input);
          expect(r.text).toBe(input);
          expect(r.maskedCount).toBe(0);
        },
      ),
      fcConfig(),
    );
  });
});

interface Fixed {
  readonly name: string;
  readonly input: string;
  readonly text: string;
  readonly count: number;
}

const card = (sep: string): string => `4111${sep}1111${sep}1111${sep}1111`;
const TELUGU_13 = digitRun(0xc66, 13);
const FULLWIDTH_13 = digitRun(0xff10, 13);
const ARABIC_13 = digitRun(0x660, 13);
const DEVANAGARI_13 = digitRun(0x966, 13);

// Fixed examples: a counterexample from the past cannot silently come back (D105 gate 2).
// No shrunk failure exists yet, so this list holds the examples named in the rules and the review.
// Assumption for 'account debited UTR 412345678901': V6 masks a 9 to 18 digit run within three
// words after an account marker. Here the digits are the third word after "account", so V6 masks
// it, although it is a UTR. Rule V7 keeps a 12-digit run only when none of the contexts V3 to V6
// applies.
const FIXED: readonly Fixed[] = [
  { name: 'card', input: card(' '), text: MASK_TOKEN, count: 1 },
  { name: 'card with hyphens', input: card('-'), text: MASK_TOKEN, count: 1 },
  { name: 'card with spaced hyphens', input: card(' - '), text: MASK_TOKEN, count: 1 },
  { name: 'card with double spaces', input: card('  '), text: MASK_TOKEN, count: 1 },
  { name: 'card with dots', input: card('.'), text: MASK_TOKEN, count: 1 },
  { name: 'card with slashes', input: card('/'), text: MASK_TOKEN, count: 1 },
  { name: 'card with no-break spaces', input: card('\u00A0'), text: MASK_TOKEN, count: 1 },
  { name: 'card with new lines', input: card('\n'), text: MASK_TOKEN, count: 1 },
  { name: 'card with zero-width spaces', input: card('\u200B'), text: MASK_TOKEN, count: 1 },
  { name: 'card with direction marks', input: card('\u200E'), text: MASK_TOKEN, count: 1 },
  { name: 'card with mixed separators', input: card(' \u200B'), text: MASK_TOKEN, count: 1 },
  {
    name: 'card in a sentence',
    input: `card ${card(' ')} sent`,
    text: `card ${MASK_TOKEN} sent`,
    count: 1,
  },
  { name: 'Telugu digits, 13 in a row', input: TELUGU_13, text: MASK_TOKEN, count: 1 },
  { name: 'full-width digits, 13 in a row', input: FULLWIDTH_13, text: MASK_TOKEN, count: 1 },
  { name: 'Arabic-Indic digits, 13 in a row', input: ARABIC_13, text: MASK_TOKEN, count: 1 },
  { name: 'Devanagari digits, 13 in a row', input: DEVANAGARI_13, text: MASK_TOKEN, count: 1 },
  {
    name: 'Arabic-Indic digits, 12 in a row',
    input: ARABIC_INDIC_12,
    text: ARABIC_INDIC_12,
    count: 0,
  },
  // Natural phrasing (review finding 1).
  { name: 'OTP', input: 'OTP 123456', text: `OTP ${MASK_TOKEN}`, count: 1 },
  {
    name: 'OTP with is',
    input: 'OTP is 123456 do not share',
    text: `OTP is ${MASK_TOKEN} do not share`,
    count: 1,
  },
  {
    name: 'the OTP code is',
    input: 'the OTP code is 481516',
    text: `the OTP code is ${MASK_TOKEN}`,
    count: 1,
  },
  { name: 'OTP was', input: 'OTP was 123456', text: `OTP was ${MASK_TOKEN}`, count: 1 },
  {
    name: 'OTP sent to me',
    input: 'OTP sent to me: 482913',
    text: `OTP sent to me: ${MASK_TOKEN}`,
    count: 1,
  },
  { name: 'PIN number', input: 'PIN number 4821', text: `PIN number ${MASK_TOKEN}`, count: 1 },
  { name: 'pin', input: 'my pin is 4821', text: `my pin is ${MASK_TOKEN}`, count: 1 },
  { name: 'mpin', input: 'mpin 4821', text: `mpin ${MASK_TOKEN}`, count: 1 },
  { name: 'tpin', input: 'tpin 4821', text: `tpin ${MASK_TOKEN}`, count: 1 },
  { name: 'glued digits', input: 'otp123456', text: `otp${MASK_TOKEN}`, count: 1 },
  {
    name: 'security code',
    input: 'security code 123',
    text: `security code ${MASK_TOKEN}`,
    count: 1,
  },
  {
    name: 'verification code',
    input: 'verification code 123456',
    text: `verification code ${MASK_TOKEN}`,
    count: 1,
  },
  {
    name: 'one time password',
    input: 'one time password 123456',
    text: `one time password ${MASK_TOKEN}`,
    count: 1,
  },
  {
    name: 'one-time password',
    input: 'one-time password 123456',
    text: `one-time password ${MASK_TOKEN}`,
    count: 1,
  },
  { name: 'mixed case CVV', input: 'CvV: 123', text: `CvV: ${MASK_TOKEN}`, count: 1 },
  { name: 'password', input: 'password=hunter22', text: `password=${MASK_TOKEN}`, count: 1 },
  {
    name: 'password with a word and no digit',
    input: 'password is hunter',
    text: `password is ${MASK_TOKEN}`,
    count: 1,
  },
  { name: 'pwd', input: 'pwd hunter', text: `pwd ${MASK_TOKEN}`, count: 1 },
  {
    name: 'numeric word, next token has no digit',
    input: 'otp thanks 123456',
    text: 'otp thanks 123456',
    count: 0,
  },
  {
    name: 'numeric word, no digit anywhere',
    input: 'my pin is not working',
    text: 'my pin is not working',
    count: 0,
  },
  { name: 'spin is not the word pin', input: 'spin 4821', text: 'spin 4821', count: 0 },
  // Telugu and Hindi secret words (AI drafts, T-020).
  { name: 'Telugu otp', input: 'ఓటీపీ 481516', text: `ఓటీపీ ${MASK_TOKEN}`, count: 1 },
  {
    name: 'Telugu otp, Telugu digits',
    input: 'ఓటీపీ \u0C6A\u0C6E\u0C68\u0C67',
    text: `ఓటీపీ ${MASK_TOKEN}`,
    count: 1,
  },
  { name: 'Telugu pin', input: 'పిన్ 4821', text: `పిన్ ${MASK_TOKEN}`, count: 1 },
  { name: 'Telugu cvv', input: 'సీవీవీ 123', text: `సీవీవీ ${MASK_TOKEN}`, count: 1 },
  {
    name: 'Hindi otp, Devanagari digits',
    input: 'ओटीपी \u096A\u096E\u0967\u096B\u0967\u096C',
    text: `ओटीपी ${MASK_TOKEN}`,
    count: 1,
  },
  {
    name: 'Hindi pin, Arabic-Indic digits',
    input: 'पिन \u0664\u0668\u0662\u0661',
    text: `पिन ${MASK_TOKEN}`,
    count: 1,
  },
  {
    name: 'Telugu password with a joiner mark',
    input: 'పాస్\u200Cవర్డ్ hunter',
    text: `పాస్\u200Cవర్డ్ ${MASK_TOKEN}`,
    count: 1,
  },
  {
    name: 'Telugu password, plain',
    input: 'పాస్వర్డ్ hunter22',
    text: `పాస్వర్డ్ ${MASK_TOKEN}`,
    count: 1,
  },
  { name: 'Hindi password', input: 'पासवर्ड hunter', text: `पासवर्ड ${MASK_TOKEN}`, count: 1 },
  { name: 'Hindi passcode', input: 'पासकोड 4821', text: `पासकोड ${MASK_TOKEN}`, count: 1 },
  // V5.
  {
    name: 'code before keyword',
    input: '123456 is your OTP',
    text: `${MASK_TOKEN} is your OTP`,
    count: 1,
  },
  {
    name: 'three words between',
    input: '123456 one two three OTP',
    text: `${MASK_TOKEN} one two three OTP`,
    count: 1,
  },
  {
    name: 'four words between',
    input: '123456 one two three four OTP',
    text: '123456 one two three four OTP',
    count: 0,
  },
  {
    name: 'three digits before keyword',
    input: '123 is your OTP',
    text: '123 is your OTP',
    count: 0,
  },
  {
    name: 'nine digits before keyword',
    input: '123456789 is your OTP',
    text: '123456789 is your OTP',
    count: 0,
  },
  // V6.
  { name: 'account', input: 'account 1234567890', text: `account ${MASK_TOKEN}`, count: 1 },
  { name: 'a/c', input: 'a/c no 123456789012', text: `a/c no ${MASK_TOKEN}`, count: 1 },
  { name: 'acc no', input: 'acc no 123456789012', text: `acc no ${MASK_TOKEN}`, count: 1 },
  {
    name: 'savings ac',
    input: 'savings ac 123456789012',
    text: `savings ac ${MASK_TOKEN}`,
    count: 1,
  },
  { name: 'Telugu account marker', input: 'ఖాతా 123456789012', text: `ఖాతా ${MASK_TOKEN}`, count: 1 },
  {
    name: 'Hindi account marker',
    input: 'खाता 123456789012',
    text: `खाता ${MASK_TOKEN}`,
    count: 1,
  },
  {
    name: 'account then a UTR (V6 applies)',
    input: 'account debited UTR 412345678901',
    text: `account debited UTR ${MASK_TOKEN}`,
    count: 1,
  },
  // V7 and the UTR.
  { name: 'UTR kept', input: 'UTR 412345678901', text: 'UTR 412345678901', count: 0 },
  {
    name: 'UTR then an amount',
    input: 'UTR 412345678901 5000',
    text: 'UTR 412345678901 5000',
    count: 0,
  },
  {
    name: 'UTR then a date',
    input: '412345678901 15-11-2026',
    text: '412345678901 15-11-2026',
    count: 0,
  },
  { name: '12 digits alone kept', input: '412345678901', text: '412345678901', count: 0 },
  {
    name: 'bare 11 digit number kept',
    input: 'transferred to 12345678901',
    text: 'transferred to 12345678901',
    count: 0,
  },
  { name: 'six digits alone kept', input: '123456', text: '123456', count: 0 },
  {
    name: 'group of 7 digits ends a chain',
    input: '1234 5678901 2345 6789',
    text: '1234 5678901 2345 6789',
    count: 0,
  },
  // Edge values (D105).
  { name: 'already masked', input: `OTP ${MASK_TOKEN}`, text: `OTP ${MASK_TOKEN}`, count: 0 },
  { name: 'empty string', input: '', text: '', count: 0 },
  { name: 'keyword at the end', input: 'my OTP', text: 'my OTP', count: 0 },
  { name: 'keyword alone', input: 'PIN', text: 'PIN', count: 0 },
  { name: 'keyword then colon only', input: 'otp:', text: 'otp:', count: 0 },
  { name: 'keyword then equals only', input: 'Password =', text: 'Password =', count: 0 },
  { name: 'negative zero text', input: '-0', text: '-0', count: 0 },
  { name: 'NaN text', input: 'NaN', text: 'NaN', count: 0 },
  { name: 'infinity text', input: 'Infinity -Infinity', text: 'Infinity -Infinity', count: 0 },
  { name: 'numeric word then NaN', input: 'otp NaN', text: 'otp NaN', count: 0 },
  { name: 'numeric word then __proto__', input: 'otp __proto__', text: 'otp __proto__', count: 0 },
  { name: 'password then NaN', input: 'password NaN', text: `password ${MASK_TOKEN}`, count: 1 },
  {
    name: 'password then __proto__',
    input: 'password __proto__',
    text: `password ${MASK_TOKEN}`,
    count: 1,
  },
  {
    name: 'password then constructor',
    input: 'password constructor',
    text: `password ${MASK_TOKEN}`,
    count: 1,
  },
  {
    name: 'prototype words',
    input: '__proto__ constructor toString',
    text: '__proto__ constructor toString',
    count: 0,
  },
  {
    name: 'emoji',
    input: '\u{1F600} \u{1F468}\u200D\u{1F469}\u200D\u{1F467}',
    text: '\u{1F600} \u{1F468}\u200D\u{1F469}\u200D\u{1F467}',
    count: 0,
  },
  {
    name: 'Telugu text with a short number',
    input: '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41 1234',
    text: '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41 1234',
    count: 0,
  },
];

describe('maskSensitive: fixed examples and edge values (D105)', () => {
  test('golden-hour-ritual R2.4: fixed examples give the exact documented output', () => {
    for (const ex of FIXED) {
      const r = maskSensitive(ex.input);
      expect({ name: ex.name, text: r.text, count: r.maskedCount }).toEqual({
        name: ex.name,
        text: ex.text,
        count: ex.count,
      });
      // Each example output is also a fixed point of the function.
      expect(maskSensitive(r.text).text).toBe(r.text);
    }
  });

  // Regression for a CI failure (fast-check seed 1992016089, path "65:1:1:1:3:3:3:3"): a region masked after
  // one secret word used to swallow the "one-time" part of "one-time password", so a second pass saw
  // "PASSWORD" alone and masked more. The exact first-pass text is not pinned on purpose.
  test('golden-hour-ritual R2.4: CI counterexamples with "one-time password" after a secret word stay idempotent and digit-free', () => {
    const inputs = [
      'OTP0ONE-TIME PASSWORD\u2012',
      'OTP1-ONE-TIME PASSWORD\u2012',
      'PWD 9\u{1D7D1}\u06F1-ONE-TIME PASSWORD\u2012',
      'OTP 9\u{1D7D1}\u06F1-ONE-TIME PASSWORD\u2012',
    ];
    for (const input of inputs) {
      const first = maskSensitive(input);
      const second = maskSensitive(first.text);
      expect(second, input).toEqual({ text: first.text, maskedCount: 0 });
      expect(/\p{Nd}/u.test(first.text), input).toBe(false);
    }
  });

  test('golden-hour-ritual R2.4: V4 a run of digit tokens after a numeric secret word leaves no digit behind (OTP 12 34 56)', () => {
    for (const input of ['OTP 12 34 56', 'otp 12-34-56', 'pin 1 2 3 4']) {
      const r = maskSensitive(input);
      const head = input.slice(0, input.indexOf(' ') + 1);
      expect(r.text.startsWith(head)).toBe(true);
      expect(isMaskRun(r.text.slice(head.length))).toBe(true);
      expect(r.maskedCount).toBeGreaterThanOrEqual(1);
    }
  });

  test('golden-hour-ritual R2.4: unbroken digit runs of 20, 25, 40 and 100 digits are masked', () => {
    for (const n of [20, 25, 40, 100]) {
      const r = maskSensitive('9'.repeat(n));
      expect(maxCardDigits(r.text)).toBeLessThan(13);
      expect(r.maskedCount).toBeGreaterThanOrEqual(1);
    }
  });

  // Load-sensitive under parallel coverage runs (measured 0.68 s alone), so it gets a longer timeout.
  test('golden-hour-ritual R2.4: very long hostile inputs of 100,000 characters finish and stay safe', () => {
    const hostile: readonly string[] = [
      'a'.repeat(100_000),
      ' '.repeat(100_000),
      '1'.repeat(100_000),
      '1 '.repeat(50_000),
      '1-'.repeat(50_000),
      '1 - '.repeat(25_000),
      '1\u200B'.repeat(50_000),
      '\u0661'.repeat(100_000),
      '\u0C66 '.repeat(50_000),
      '123456 word '.repeat(8_334),
      '123456 '.repeat(14_286),
      'OTP '.repeat(25_000),
      'otp 1 '.repeat(16_667),
      'password '.repeat(11_112),
      'account '.repeat(12_500),
      'a/c 12345678 '.repeat(7_700),
      `${'1 '.repeat(12)}x`.repeat(7_000),
      '\u{1F600}'.repeat(50_000),
    ];
    for (const input of hostile) {
      const r = expectShape(input);
      expect(maxCardDigits(r.text)).toBeLessThan(13);
      const again = maskSensitive(r.text);
      expect(again.text).toBe(r.text);
      expect(again.maskedCount).toBe(0);
    }
  }, 60_000);
});
