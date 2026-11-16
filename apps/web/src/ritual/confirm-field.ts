// golden-hour-ritual R3.2, R3.3: a value becomes confirmed only after it passes its check.
// A reference is checked against the pack format; an unknown format is allowed, but flagged unverified.
import { err, ok, validateRef, type RefFormat, type Result } from '@clawback/core';
import {
  editField,
  isDetailKey,
  type DetailField,
  type Details,
  type MutableDetails,
} from './details';
import { validationError, type ValidationError } from './ritual-error';
import { isSensitiveValue } from './sensitive-value';

const MAX_LENGTH = 64;
const LINE_BREAK = /[\n\r\u2028\u2029\u0085\v\f]/;

function isSingleLine(value: string): boolean {
  return value.length >= 1 && value.length <= MAX_LENGTH && !LINE_BREAK.test(value);
}

export function confirmField(
  details: Details,
  key: string,
  value: string,
  ctx: { paymentMode: string; formats: readonly RefFormat[] },
): Result<Details, ValidationError> {
  if (!isDetailKey(key)) return err(validationError('key'));
  if (!isSingleLine(value)) return err(validationError(key));
  if ((key === 'reference' || key === 'incidentTime') && isSensitiveValue(value)) {
    return err(validationError(key));
  }

  let field: DetailField = { value, status: 'confirmed' };
  if (key === 'reference') {
    const check = validateRef(ctx.paymentMode, value, ctx.formats);
    if (check.status === 'invalid') return err(validationError(key));
    if (check.status === 'unverified-format')
      field = { value, status: 'confirmed', unverified: true };
  }

  const out: MutableDetails = { ...editField(details, key, value) };
  out[key] = field;
  return ok(out);
}
