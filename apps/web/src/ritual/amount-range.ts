// golden-hour-ritual R2.2, R3.4: an amount is stored as a band, never as the typed number.
// Works on the text only (no Number conversion), so a very long digit string is handled.
import { err, ok, type Result } from '@clawback/core';
import { validationError, type ValidationError } from './ritual-error';

export const AMOUNT_BANDS: readonly string[] = [
  '0-999',
  '1000-9999',
  '10000-99999',
  '100000-999999',
  '1000000+',
];

const BAND_LOW = 0;
const BAND_TOP = 4;

function bandFor(significantDigits: number): string {
  if (significantDigits <= 3) return AMOUNT_BANDS[BAND_LOW] ?? '';
  if (significantDigits >= 7) return AMOUNT_BANDS[BAND_TOP] ?? '';
  return AMOUNT_BANDS[significantDigits - 3] ?? '';
}

export function toAmountRange(text: string): Result<string, ValidationError> {
  let significant = 0;
  let integerDigits = 0;
  let points = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      if (points === 0) {
        integerDigits += 1;
        if (significant > 0 || code !== 48) significant += 1;
      }
    } else if (code === 46) {
      points += 1;
      if (points > 1) return err(validationError('amount'));
    } else if (code !== 44 && code !== 32) {
      return err(validationError('amount'));
    }
  }
  if (integerDigits === 0) return err(validationError('amount'));
  return ok(bandFor(significant));
}
