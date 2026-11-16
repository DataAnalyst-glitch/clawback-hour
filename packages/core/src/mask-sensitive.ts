// maskSensitive: hides secrets in free text before anything else sees it (golden-hour-ritual R2.4,
// design.md "Masking rules v2", V1 to V7, owner decision D-3).
//
// Pure and never throws. Linear time: every pass walks the code points of the text with index
// arithmetic and look-up tables. There is no recursion and no regular expression over the input
// (a regular expression only tests ONE code point at a time). Three passes, each on the output of
// the one before, so the result is a fixed point (masking the output changes nothing, counts 0):
//   1. chains: V1 and V2 (long digit runs and card-shaped chains);
//   2. secret words: V3 and V4 (the secret after OTP, PIN, password and the like);
//   3. numbers by context: V5 (code before a secret word) and V6 (account number after a marker).
// V7 is what is left: a 12 digit run with no context is kept.
export const MASK_TOKEN = '\u2022\u2022\u2022\u2022';

export interface MaskResult {
  readonly text: string;
  readonly maskedCount: number;
}

const MASK_CP = 0x2022;
const MASK_LENGTH = 4;
const FAR = 0x3fffffff;
const MIN_CARD_DIGITS = 13;
const MAX_GROUP_DIGITS = 6;
const MAX_SEPARATOR_RUN = 3;
const MAX_FILLER_WORDS = 6;
const MAX_RUN_TOKENS = 8;
const MAX_WORDS_BETWEEN = 3;

type Ints = Int32Array | Uint8Array;
const at = (a: Ints, i: number): number => a[i] ?? 0;

// ---- Character classes ----

const DECIMAL_DIGIT = /^\p{Nd}$/u;
const LETTER_OR_MARK = /^[\p{L}\p{M}]$/u;

/** Any Unicode decimal digit (category Nd). Tests one code point at a time. */
function isDigitCp(c: number): boolean {
  if (c < 128) return c >= 48 && c <= 57;
  return DECIMAL_DIGIT.test(String.fromCodePoint(c));
}

function isLetterCp(c: number): boolean {
  if (c < 128) return (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  return LETTER_OR_MARK.test(String.fromCodePoint(c));
}

const lowerAscii = (c: number): number => (c >= 65 && c <= 90 ? c + 32 : c);

function isWs(c: number): boolean {
  return (
    c === 32 ||
    (c >= 9 && c <= 13) ||
    c === 0x85 ||
    c === 0xa0 ||
    c === 0x1680 ||
    (c >= 0x2000 && c <= 0x200a) ||
    c === 0x2028 ||
    c === 0x2029 ||
    c === 0x202f ||
    c === 0x205f ||
    c === 0x3000
  );
}

/** V2 separator set: space, tab, new line, no-break space, hyphen, dot, slash, dashes, invisible marks. */
function isSeparator(c: number): boolean {
  return (
    c === 32 ||
    c === 9 ||
    c === 10 ||
    c === 0xa0 ||
    c === 45 ||
    c === 46 ||
    c === 47 ||
    c === 0x2212 ||
    c === 0x2060 ||
    c === 0xfeff ||
    (c >= 0x2010 && c <= 0x2015) ||
    (c >= 0x200b && c <= 0x200f) ||
    (c >= 0x202a && c <= 0x202e)
  );
}

/** V4 filler characters between a secret word and its secret. */
function isSkipChar(c: number): boolean {
  return (
    isWs(c) ||
    c === 58 || // :
    c === 61 || // =
    c === 45 || // -
    c === 0x2013 ||
    c === 0x2014 ||
    c === 40 ||
    c === 41 ||
    c === 91 ||
    c === 93 ||
    c === 123 ||
    c === 125
  );
}

// ---- Terms ----

interface Pattern {
  readonly cps: readonly number[];
  readonly first: number;
  readonly latin: boolean;
  readonly numeric: boolean;
}

const toCps = (s: string): number[] => Array.from(s, (ch) => ch.codePointAt(0) ?? 0);

function pattern(text: string, latin: boolean, numeric: boolean): Pattern {
  const cps = toCps(text);
  return { cps, first: cps[0] ?? 0, latin, numeric };
}

// Latin patterns are lower case. A space in a Latin pattern means "one or more white space".
// Telugu and Hindi terms are AI drafts that need a native reader (T-020).
const LATIN_NUMERIC_WORDS: readonly string[] = [
  'one time password',
  'one-time password',
  'security code',
  'verification code',
  'otp',
  'pin',
  'mpin',
  'tpin',
  'cvv',
  'cvc',
];
const LATIN_PASSWORD_WORDS: readonly string[] = ['password', 'passcode', 'pwd'];
const OTHER_NUMERIC_WORDS: readonly string[] = [
  '\u0C13\u0C1F\u0C40\u0C2A\u0C40', // Telugu otp
  '\u0C2A\u0C3F\u0C28\u0C4D', // Telugu pin
  '\u0C38\u0C40\u0C35\u0C40\u0C35\u0C40', // Telugu cvv
  '\u0913\u091F\u0940\u092A\u0940', // Hindi otp
  '\u092A\u093F\u0928', // Hindi pin
  '\u0938\u0940\u0935\u0940\u0935\u0940', // Hindi cvv (Hindi letters only)
];
const OTHER_PASSWORD_WORDS: readonly string[] = [
  '\u0C2A\u0C3E\u0C38\u0C4D\u200C\u0C35\u0C30\u0C4D\u0C21\u0C4D', // Telugu password, with joiner mark
  '\u0C2A\u0C3E\u0C38\u0C4D\u0C35\u0C30\u0C4D\u0C21\u0C4D', // Telugu password
  '\u092A\u093E\u0938\u0935\u0930\u094D\u0921', // Hindi password
  '\u092A\u093E\u0938\u0915\u094B\u0921', // Hindi passcode
];
const SECRET_PATTERNS: readonly Pattern[] = [
  ...LATIN_NUMERIC_WORDS.map((w) => pattern(w, true, true)),
  ...LATIN_PASSWORD_WORDS.map((w) => pattern(w, true, false)),
  ...OTHER_NUMERIC_WORDS.map((w) => pattern(w, false, true)),
  ...OTHER_PASSWORD_WORDS.map((w) => pattern(w, false, false)),
];

const LATIN_MARKERS: readonly string[] = [
  'account',
  'acct',
  'acc',
  'a/c',
  'ac no',
  'acc no',
  'savings ac',
];
const OTHER_MARKERS: readonly string[] = [
  '\u0C16\u0C3E\u0C24\u0C3E', // Telugu account
  '\u0916\u093E\u0924\u093E', // Hindi account
];
const MARKER_PATTERNS: readonly Pattern[] = [
  ...LATIN_MARKERS.map((w) => pattern(w, true, false)),
  ...OTHER_MARKERS.map((w) => pattern(w, false, false)),
];

type PatternIndex = ReadonlyMap<number, readonly Pattern[]>;

/** Groups patterns by their first code point, keeping the original order inside each group. */
function indexByFirst(patterns: readonly Pattern[]): PatternIndex {
  const index = new Map<number, Pattern[]>();
  for (const p of patterns) {
    const list = index.get(p.first);
    if (list === undefined) index.set(p.first, [p]);
    else list.push(p);
  }
  return index;
}

// Look-up by the (ASCII lower-cased) first code point: a position only tries the few patterns that
// can start there, not all of them. matchPattern still checks the first character itself.
const SECRET_INDEX = indexByFirst(SECRET_PATTERNS);
const MARKER_INDEX = indexByFirst(MARKER_PATTERNS);
const NO_PATTERNS: readonly Pattern[] = [];

const FILLER_WORDS: readonly (readonly number[])[] = [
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
].map(toCps);

// ---- Decoded text ----

interface Decoded {
  readonly text: string;
  readonly n: number;
  readonly cps: Int32Array;
  /** offs[i] is the UTF-16 index of code point i; offs[n] is the text length. */
  readonly offs: Int32Array;
  readonly digit: Uint8Array;
}

function decode(text: string): Decoded {
  const cps = new Int32Array(text.length);
  const offs = new Int32Array(text.length + 1);
  let n = 0;
  let u = 0;
  while (u < text.length) {
    const c = text.codePointAt(u) ?? 0;
    cps[n] = c;
    offs[n] = u;
    n += 1;
    u += c > 0xffff ? 2 : 1;
  }
  offs[n] = text.length;
  const digit = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) digit[i] = isDigitCp(at(cps, i)) ? 1 : 0;
  return { text, n, cps, offs, digit };
}

function mark(diff: Int32Array, from: number, to: number): void {
  diff[from] = at(diff, from) + 1;
  diff[to] = at(diff, to) - 1;
}

/** Replaces every marked region (running sum above zero) with one token; each region counts once. */
function applyRegions(d: Decoded, diff: Int32Array): MaskResult {
  const parts: string[] = [];
  let copyFrom = 0;
  let running = 0;
  let inRegion = false;
  let count = 0;
  for (let i = 0; i < d.n; i += 1) {
    running += at(diff, i);
    if (running > 0) {
      if (!inRegion) {
        parts.push(d.text.slice(at(d.offs, copyFrom), at(d.offs, i)), MASK_TOKEN);
        inRegion = true;
        count += 1;
      }
    } else if (inRegion) {
      inRegion = false;
      copyFrom = i;
    }
  }
  if (count === 0) return { text: d.text, maskedCount: 0 };
  if (!inRegion) parts.push(d.text.slice(at(d.offs, copyFrom)));
  return { text: parts.join(''), maskedCount: count };
}

// ---- Pass 1: V1 and V2 ----

/** The gap between two digit groups is 1 to 3 separator characters. */
function isJoin(d: Decoded, from: number, to: number): boolean {
  const len = to - from;
  if (len < 1 || len > MAX_SEPARATOR_RUN) return false;
  for (let k = from; k < to; k += 1) {
    if (!isSeparator(at(d.cps, k))) return false;
  }
  return true;
}

function chainPass(text: string): MaskResult {
  const d = decode(text);
  const diff = new Int32Array(d.n + 1);
  let chainStart = -1;
  let chainDigits = 0;
  let prevEnd = -1;
  const closeChain = (): void => {
    if (chainStart >= 0 && chainDigits >= MIN_CARD_DIGITS) mark(diff, chainStart, prevEnd);
    chainStart = -1;
    chainDigits = 0;
  };
  let i = 0;
  while (i < d.n) {
    if (at(d.digit, i) === 0) {
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < d.n && at(d.digit, j) === 1) j += 1;
    const size = j - i;
    if (size > MAX_GROUP_DIGITS) {
      // V1 and V2: a long group is never part of a chain and ends it.
      closeChain();
      if (size >= MIN_CARD_DIGITS) mark(diff, i, j);
    } else {
      if (chainStart < 0 || !isJoin(d, prevEnd, i)) {
        closeChain();
        chainStart = i;
      }
      chainDigits += size;
    }
    prevEnd = j;
    i = j;
  }
  closeChain();
  return applyRegions(d, diff);
}

// ---- Term finding (V3, V6) ----

interface Keyword {
  readonly start: number;
  readonly end: number;
  readonly numeric: boolean;
}

interface Terms {
  readonly keywords: readonly Keyword[];
  /** Code point index just after each account marker. */
  readonly markerEnds: readonly number[];
}

/** End of a match of `p` at `i`, or -1. Latin matches whole words, other scripts match substrings. */
function matchAt(d: Decoded, i: number, p: Pattern, letterEnd: (q: number) => number): number {
  let q = i;
  for (const pc of p.cps) {
    if (q >= d.n) return -1;
    const c = at(d.cps, q);
    if (p.latin && pc === 32) {
      if (!isWs(c)) return -1;
      while (q < d.n && isWs(at(d.cps, q))) q += 1;
    } else {
      if ((p.latin ? lowerAscii(c) : c) !== pc) return -1;
      q += 1;
    }
  }
  if (p.latin) {
    if (q < d.n && isLetterCp(at(d.cps, q))) return -1;
  } else {
    // An ending attached to a Telugu or Hindi word belongs to the word.
    q = letterEnd(q);
  }
  return q;
}

/** letterEnds[i]: index of the first code point at or after i that is not a letter or mark. */
function letterRunEnds(d: Decoded): Int32Array {
  const out = new Int32Array(d.n + 1);
  out[d.n] = d.n;
  for (let i = d.n - 1; i >= 0; i -= 1) {
    out[i] = isLetterCp(at(d.cps, i)) ? at(out, i + 1) : i;
  }
  return out;
}

/** End of a match of `p` starting at `i` (first character, start boundary and body), or -1. */
function matchPattern(d: Decoded, i: number, p: Pattern, letterEnd: (q: number) => number): number {
  const c = at(d.cps, i);
  if ((p.latin ? lowerAscii(c) : c) !== p.first) return -1;
  if (p.latin && i > 0 && isLetterCp(at(d.cps, i - 1))) return -1;
  return matchAt(d, i, p, letterEnd);
}

function findTerms(d: Decoded, wantMarkers: boolean): Terms {
  const keywords: Keyword[] = [];
  const markerEnds: number[] = [];
  // Built once, and only when a Telugu or Hindi term needs it, so an attached ending costs O(1).
  let letterEnds: Int32Array | undefined;
  const letterEnd = (q: number): number => {
    letterEnds ??= letterRunEnds(d);
    return at(letterEnds, q);
  };
  let i = 0;
  while (i < d.n) {
    const first = lowerAscii(at(d.cps, i));
    let keyword: Keyword | undefined;
    for (const p of SECRET_INDEX.get(first) ?? NO_PATTERNS) {
      const end = matchPattern(d, i, p, letterEnd);
      if (end >= 0) {
        keyword = { start: i, end, numeric: p.numeric };
        break;
      }
    }
    if (keyword !== undefined) {
      keywords.push(keyword);
      i = keyword.end;
      continue;
    }
    if (wantMarkers) {
      for (const p of MARKER_INDEX.get(first) ?? NO_PATTERNS) {
        const end = matchPattern(d, i, p, letterEnd);
        if (end >= 0) markerEnds.push(end);
      }
    }
    i += 1;
  }
  return { keywords, markerEnds };
}

// ---- Pass 2: V3 and V4 ----

/** tokenEnd[i]: index of the first white space at or after i. */
function tokenEnds(d: Decoded): Int32Array {
  const out = new Int32Array(d.n + 1);
  out[d.n] = d.n;
  for (let i = d.n - 1; i >= 0; i -= 1) {
    out[i] = isWs(at(d.cps, i)) ? i : at(out, i + 1);
  }
  return out;
}

/** digitCount[i]: how many digits sit before index i. */
function digitCounts(d: Decoded): Int32Array {
  const out = new Int32Array(d.n + 1);
  for (let i = 0; i < d.n; i += 1) out[i + 1] = at(out, i) + at(d.digit, i);
  return out;
}

/** End of a filler word at `p` (whole word, any letter case), or -1. */
function fillerEnd(d: Decoded, p: number): number {
  for (const word of FILLER_WORDS) {
    let q = p;
    let ok = true;
    for (const wc of word) {
      if (q >= d.n || lowerAscii(at(d.cps, q)) !== wc) {
        ok = false;
        break;
      }
      q += 1;
    }
    if (!ok) continue;
    if (q >= d.n) return q;
    const next = at(d.cps, q);
    if (!isLetterCp(next) && at(d.digit, q) === 0 && next !== 47) return q;
  }
  return -1;
}

/**
 * Start of the token that holds the secret, after a secret word that ends at `from`: skip filler
 * characters and at most six filler words. A seventh filler word is treated as the token, so the
 * result stays stable when the text is masked a second time. Returns -1 when no token follows.
 */
function secretStart(d: Decoded, from: number): number {
  let p = from;
  let fillers = 0;
  for (;;) {
    while (p < d.n && isSkipChar(at(d.cps, p))) p += 1;
    if (p >= d.n) return -1;
    if (fillers >= MAX_FILLER_WORDS) return p;
    const end = fillerEnd(d, p);
    if (end < 0) return p;
    fillers += 1;
    p = end;
  }
}

function isMaskTokenAt(d: Decoded, p: number, end: number): boolean {
  if (end - p !== MASK_LENGTH) return false;
  for (let k = p; k < end; k += 1) {
    if (at(d.cps, k) !== MASK_CP) return false;
  }
  return true;
}

function secretWordPass(text: string): MaskResult {
  const d = decode(text);
  const { keywords } = findTerms(d, false);
  if (keywords.length === 0) return { text, maskedCount: 0 };
  const tokEnd = tokenEnds(d);
  const digits = digitCounts(d);
  const holdsDigit = (a: number, b: number): boolean => at(digits, b) - at(digits, a) > 0;
  const diff = new Int32Array(d.n + 1);
  for (let k = 0; k < keywords.length; k += 1) {
    const kw = keywords[k];
    if (kw === undefined) continue;
    const p = secretStart(d, kw.end);
    if (p < 0) continue;
    let end = at(tokEnd, p);
    // A mask token is never masked again.
    if (isMaskTokenAt(d, p, end)) continue;
    if (kw.numeric) {
      // V4: only a token that holds a digit, then up to seven more joined by single spaces.
      if (!holdsDigit(p, end)) continue;
      let tokens = 1;
      while (
        tokens < MAX_RUN_TOKENS &&
        end + 1 < d.n &&
        at(d.cps, end) === 32 &&
        !isWs(at(d.cps, end + 1))
      ) {
        const next = at(tokEnd, end + 1);
        if (!holdsDigit(end + 1, next)) break;
        end = next;
        tokens += 1;
      }
    }
    // A region never covers a code point of another secret word found in this pass (for example the
    // words of "one-time password"): it ends just before that word. Otherwise a second pass would see
    // the rest of the word alone, for example "password", and mask more. Keywords do not overlap and
    // are in text order, and the region starts at or before the next one, so only that one can overlap.
    const following = keywords[k + 1];
    if (following !== undefined && following.start < end) {
      end = following.start;
      if (end <= p) continue;
      // A cut region that is only a mask token, or a numeric region left with no digit, is not masked.
      if (isMaskTokenAt(d, p, end)) continue;
      if (kw.numeric && !holdsDigit(p, end)) continue;
    }
    mark(diff, p, end);
  }
  return applyRegions(d, diff);
}

// ---- Pass 3: V5 and V6 ----

function numberContextPass(text: string): MaskResult {
  const d = decode(text);
  const { keywords, markerEnds } = findTerms(d, true);
  if (keywords.length === 0 && markerEnds.length === 0) return { text, maskedCount: 0 };

  // wordOf[i]: ordinal of the white-space separated word that holds code point i (-1 for space).
  const wordOf = new Int32Array(d.n).fill(-1);
  let words = 0;
  for (let i = 0; i < d.n; i += 1) {
    if (isWs(at(d.cps, i))) continue;
    if (i === 0 || isWs(at(d.cps, i - 1))) words += 1;
    wordOf[i] = words - 1;
  }

  // nextKeyword[w]: first word ordinal at or after w where a secret word starts.
  const startsKeyword = new Uint8Array(words);
  for (const kw of keywords) startsKeyword[at(wordOf, kw.start)] = 1;
  const nextKeyword = new Int32Array(words + 1).fill(FAR);
  for (let w = words - 1; w >= 0; w -= 1) {
    nextKeyword[w] = at(startsKeyword, w) === 1 ? w : at(nextKeyword, w + 1);
  }

  // markerWord[i]: word ordinal of the last account marker that ends at or before index i (-1: none).
  const markerWord = new Int32Array(d.n + 1).fill(-1);
  for (const end of markerEnds) {
    markerWord[end] = Math.max(at(markerWord, end), at(wordOf, end - 1));
  }
  for (let i = 1; i <= d.n; i += 1)
    markerWord[i] = Math.max(at(markerWord, i), at(markerWord, i - 1));

  const diff = new Int32Array(d.n + 1);
  let i = 0;
  while (i < d.n) {
    if (at(d.digit, i) === 0) {
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < d.n && at(d.digit, j) === 1) j += 1;
    const size = j - i;
    const w = at(wordOf, i);
    if (size >= 4 && size <= 8) {
      // V5: up to three words, then a secret word.
      if (at(nextKeyword, w) - w <= MAX_WORDS_BETWEEN + 1) mark(diff, i, j);
    } else if (size >= 9 && size <= 18) {
      // V6: within three words after an account marker.
      const m = at(markerWord, i);
      if (m >= 0 && w - m <= MAX_WORDS_BETWEEN) mark(diff, i, j);
    }
    i = j;
  }
  return applyRegions(d, diff);
}

/**
 * Replaces secrets in `input` with MASK_TOKEN and counts the replacements.
 * V1, V2: 13 or more digits in a row, or in a card-shaped chain, are one token.
 * V3, V4: the secret after OTP, PIN, CVV, password and the like (English, Telugu, Hindi).
 * V5: a 4 to 8 digit code up to three words before a secret word.
 * V6: a 9 to 18 digit number up to three words after an account marker.
 * V7: a 12 digit run with none of these contexts is kept. Masking the output again changes nothing.
 */
export function maskSensitive(input: string): MaskResult {
  const chains = chainPass(input);
  const secrets = secretWordPass(chains.text);
  const numbers = numberContextPass(secrets.text);
  return {
    text: numbers.text,
    maskedCount: chains.maskedCount + secrets.maskedCount + numbers.maskedCount,
  };
}
