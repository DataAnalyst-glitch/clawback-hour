// Deadline rule shape and validation (country-packs R4.4, R9.2).
import { coreError, type CoreError } from './core-error';
import { err, ok, type Result } from './result';

export type DeadlineRule = { readonly workingDays: number } | { readonly months: number } | 'asap';

function isCount(n: unknown): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 60;
}

/** Accepts 'asap', or an object with exactly one key, workingDays or months, an integer from 1 to 60. */
export function validateDeadlineRule(input: unknown): Result<DeadlineRule, CoreError> {
  const bad = (): Result<DeadlineRule, CoreError> =>
    err(coreError('E-CONFIG-INVALID', { path: 'rule' }));
  if (input === 'asap') return ok('asap');
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return bad();
  const keys = Object.keys(input);
  if (keys.length !== 1) return bad();
  const record = input as Record<string, unknown>;
  if (keys[0] === 'workingDays') {
    const n = record['workingDays'];
    return isCount(n) ? ok({ workingDays: n }) : bad();
  }
  if (keys[0] === 'months') {
    const n = record['months'];
    return isCount(n) ? ok({ months: n }) : bad();
  }
  return bad();
}
