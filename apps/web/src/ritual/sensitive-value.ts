// golden-hour-ritual R2.4, R3.2, R3.4, R6.4 (owner decision D-4, design.md "Persisted facts").
// A value must not be stored when it is card-like, or when it holds a character that is not a digit or a
// separator and the masking rules would change it. Digits and separators only are judged by isCardLike alone.
import { maskSensitive } from '@clawback/core';
import { isCardLike } from './card-like';
import { isSeparatorCodePoint } from './separator-char';

const DECIMAL_DIGIT = /^\p{Nd}$/u;

function holdsOtherCharacter(value: string): boolean {
  for (const ch of value) {
    const codePoint = ch.codePointAt(0);
    if (codePoint === undefined || isSeparatorCodePoint(codePoint)) continue;
    if (!DECIMAL_DIGIT.test(ch)) return true;
  }
  return false;
}

export function isSensitiveValue(value: string): boolean {
  if (isCardLike(value)) return true;
  return holdsOtherCharacter(value) && maskSensitive(value).maskedCount > 0;
}
