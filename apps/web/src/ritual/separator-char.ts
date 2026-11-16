// golden-hour-ritual R3.2, R3.4 (owner decision D-4): the separator characters of the masking rules v2 (V2).
// Space, tab, new line, no-break space, hyphen, dot, slash, U+2010 to U+2015, U+2212, U+200B to U+200F,
// U+202A to U+202E, U+2060 and U+FEFF.
const SINGLE: ReadonlySet<number> = new Set([
  0x20, 0x09, 0x0a, 0xa0, 0x2d, 0x2e, 0x2f, 0x2212, 0x2060, 0xfeff,
]);
const RANGES: readonly (readonly [number, number])[] = [
  [0x2010, 0x2015],
  [0x200b, 0x200f],
  [0x202a, 0x202e],
];

/** True when the code point is one of the V2 separator characters. */
export function isSeparatorCodePoint(codePoint: number): boolean {
  if (SINGLE.has(codePoint)) return true;
  return RANGES.some(([low, high]) => codePoint >= low && codePoint <= high);
}
