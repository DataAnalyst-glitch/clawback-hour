// evidence-extractor R7.1 (P4): the form two texts are compared in by the cite check.
// NFKC, every Unicode decimal digit to the ASCII digit of the same value, white space, zero-width marks
// and commas removed, lower case. Pure; linear in the length of the text.
const DECIMAL_DIGIT = /^\p{Nd}$/u;
const WHITE_SPACE = /^\s$/u;
const MAX_DIGIT_RUN = 100;

function isZeroWidth(cp: number): boolean {
  return (cp >= 0x200b && cp <= 0x200f) || cp === 0x2060 || cp === 0xfeff;
}

/** Decimal digits come in blocks of ten that start at zero, so the value is the position in the block. */
function digitValue(cp: number): number {
  let before = 0;
  while (
    before < MAX_DIGIT_RUN &&
    cp - before - 1 >= 0 &&
    DECIMAL_DIGIT.test(String.fromCodePoint(cp - before - 1))
  ) {
    before += 1;
  }
  return before % 10;
}

export function normalise(text: string): string {
  const parts: string[] = [];
  for (const ch of text.normalize('NFKC')) {
    const cp = ch.codePointAt(0) ?? 0;
    if (WHITE_SPACE.test(ch) || isZeroWidth(cp) || ch === ',') continue;
    if (cp >= 0x30 && cp <= 0x39) {
      parts.push(ch);
    } else if (DECIMAL_DIGIT.test(ch)) {
      parts.push(String(digitValue(cp)));
    } else {
      parts.push(ch);
    }
  }
  return parts.join('').toLowerCase();
}
