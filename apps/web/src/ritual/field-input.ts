// ui-calm-polish R6.1, R6.3, R6.4, R8.2 (task 3.7; design.md Components 6 and 8): pure helpers for the reference
// format message and the input mode. No I/O. The regular expression below is a constant; it is never built from pack
// data, and the typed value is never echoed back.
import { validateRef, type RefFormat } from '@clawback/core';
import type { DetailKey } from './details';

export type ReferenceHint =
  { readonly kind: 'none' } | { readonly kind: 'format'; readonly digits: number };

const DIGITS_ONLY_PATTERN = /^\^\[0-9\]\{\d{1,4}\}\$$/;

/** The fixed number of digits for this mode when its pack format is digits-only and fixed-length, else null. */
function digitFormat(mode: string, formats: readonly RefFormat[]): number | null {
  const format = formats.find((f) => f.mode === mode);
  if (format === undefined) return null;
  if (!DIGITS_ONLY_PATTERN.test(format.pattern)) return null;
  if (!Number.isInteger(format.maxLen) || format.minLen !== format.maxLen) return null;
  return format.maxLen;
}

export function referenceHint(
  mode: string,
  value: string,
  formats: readonly RefFormat[],
): ReferenceHint {
  if (value === '') return { kind: 'none' };
  const digits = digitFormat(mode, formats);
  if (digits === null) return { kind: 'none' };
  const check = validateRef(mode, value, formats);
  if (check.status === 'invalid' && (check.reason === 'length' || check.reason === 'characters')) {
    return { kind: 'format', digits };
  }
  return { kind: 'none' };
}

export function inputModeOf(
  key: DetailKey,
  paymentMode: string,
  formats: readonly RefFormat[],
): 'numeric' | 'text' {
  if (key === 'amount') return 'numeric';
  if (key === 'reference') return digitFormat(paymentMode, formats) !== null ? 'numeric' : 'text';
  return 'text';
}
