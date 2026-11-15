// Reference check against a pack format (country-packs R3.1, R3.2).
// The pattern is parsed by hand from a closed grammar; no regular expression is built from pack data.
export interface RefFormat {
  readonly mode: string;
  readonly pattern: string;
  readonly minLen: number;
  readonly maxLen: number;
}

export type RefCheck =
  | { readonly status: 'valid' }
  | { readonly status: 'unverified-format' }
  | {
      readonly status: 'invalid';
      readonly reason: 'empty' | 'too-long' | 'multi-line' | 'length' | 'characters';
    };

const MAX_LENGTH = 64;
const LINE_BREAKS = ['\n', '\r', '\u2028', '\u2029', '\u0085'];

type CharTest = (code: number) => boolean;

const DIGITS: CharTest = (c) => c >= 48 && c <= 57;
const UPPER: CharTest = (c) => c >= 65 && c <= 90;
const LOWER: CharTest = (c) => c >= 97 && c <= 122;
const SPACE: CharTest = (c) => c === 32;
const HYPHEN: CharTest = (c) => c === 45;

/**
 * Parses `^[CLASS]{min,max}$` or `^[CLASS]{n}$`. CLASS is made of `0-9`, `A-Z`, `a-z`, a space
 * and, last only, a hyphen. Returns a character predicate, or null when the pattern is outside the grammar.
 */
function parseClassPattern(pattern: string): CharTest | null {
  if (!pattern.startsWith('^[')) return null;
  let i = 2;
  const parts: CharTest[] = [];
  let sawHyphen = false;
  for (;;) {
    if (i >= pattern.length) return null;
    if (pattern.charAt(i) === ']') break;
    if (sawHyphen) return null; // hyphen must be last
    if (pattern.startsWith('0-9', i)) {
      parts.push(DIGITS);
      i += 3;
    } else if (pattern.startsWith('A-Z', i)) {
      parts.push(UPPER);
      i += 3;
    } else if (pattern.startsWith('a-z', i)) {
      parts.push(LOWER);
      i += 3;
    } else if (pattern.charAt(i) === ' ') {
      parts.push(SPACE);
      i += 1;
    } else if (pattern.charAt(i) === '-') {
      parts.push(HYPHEN);
      sawHyphen = true;
      i += 1;
    } else {
      return null;
    }
  }
  if (parts.length === 0) return null;
  i += 1; // past ']'
  if (pattern.charAt(i) !== '{') return null;
  i += 1;
  const readDigits = (): boolean => {
    const start = i;
    while (i < pattern.length && pattern.charCodeAt(i) >= 48 && pattern.charCodeAt(i) <= 57) i += 1;
    return i > start && i - start <= 4;
  };
  if (!readDigits()) return null;
  if (pattern.charAt(i) === ',') {
    i += 1;
    if (!readDigits()) return null;
  }
  if (pattern.slice(i) !== '}$') return null;
  return (code) => parts.some((p) => p(code));
}

export function validateRef(mode: string, input: string, formats: readonly RefFormat[]): RefCheck {
  if (input.length === 0) return { status: 'invalid', reason: 'empty' };
  const chars = Array.from(input);
  if (chars.length > MAX_LENGTH) return { status: 'invalid', reason: 'too-long' };
  if (LINE_BREAKS.some((b) => input.includes(b))) {
    return { status: 'invalid', reason: 'multi-line' };
  }

  const format = formats.find((f) => f.mode === mode);
  if (format === undefined) return { status: 'unverified-format' };
  const accepts = parseClassPattern(format.pattern);
  if (accepts === null || !Number.isInteger(format.minLen) || !Number.isInteger(format.maxLen)) {
    return { status: 'unverified-format' };
  }

  if (chars.length < format.minLen || chars.length > format.maxLen) {
    return { status: 'invalid', reason: 'length' };
  }
  for (const ch of chars) {
    if (!accepts(ch.codePointAt(0) ?? -1)) return { status: 'invalid', reason: 'characters' };
  }
  return { status: 'valid' };
}
