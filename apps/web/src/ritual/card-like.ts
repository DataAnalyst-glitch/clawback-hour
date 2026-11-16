// golden-hour-ritual R3.2, R3.4, R6.4 (owner decision D-4): is this value shaped like a card number?
// Remove the V2 separators. What is left must be only decimal digits (Unicode category Nd), 13 to 19 of them.
// ASCII digits (after NFKC) must also pass the Luhn sum. Digits of other scripts: any 13 to 19 digits count.
// One pass over the code points, so the time is linear. It stops early once there are too many digits.
import { isSeparatorCodePoint } from './separator-char';

const MIN_DIGITS = 13;
const MAX_DIGITS = 19;
const DECIMAL_DIGIT = /^\p{Nd}$/u;
const ASCII_DIGITS = /^[0-9]+$/;

function luhnValid(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

export function isCardLike(value: string): boolean {
  const digits: string[] = [];
  for (const ch of value) {
    const codePoint = ch.codePointAt(0);
    if (codePoint === undefined || isSeparatorCodePoint(codePoint)) continue;
    if (!DECIMAL_DIGIT.test(ch)) return false;
    digits.push(ch);
    if (digits.length > MAX_DIGITS) return false;
  }
  if (digits.length < MIN_DIGITS) return false;
  const normalised = digits.join('').normalize('NFKC');
  return ASCII_DIGITS.test(normalised) ? luhnValid(normalised) : true;
}
