// golden-hour-ritual R3.4, R6.4 (owner decisions D-4, D-6): confirmed details become FACT_CONFIRMED drafts.
// Only the fact keys utr, incident_date, amount_range and ack_ref are made here; other details stay in memory.
// The amount is stored as a band. Ids are `fact-<n>`: n starts at `counter` (the number of events already in the
// case log) and goes up by one per draft produced, in draft order. No hash and no key is part of an id.
// Errors are checked in this order: counter, then the details in draft order (reference, time, amount), then ackRef.
import { err, ok, type EventDraft, type FactKey, type Result } from '@clawback/core';
import { toAmountRange } from './amount-range';
import { confirmedValue, type Details } from './details';
import { validationError, type ValidationError } from './ritual-error';
import { isSensitiveValue } from './sensitive-value';

const MAX_LENGTH = 64;
const LINE_BREAK = /[\n\r\u2028\u2029\u0085\v\f]/;

function isSingleLine(value: string): boolean {
  return value.length >= 1 && value.length <= MAX_LENGTH && !LINE_BREAK.test(value);
}

/** A value that may be stored as entered: one line, 1 to 64 characters, not card-like, nothing to mask. */
function isStorable(value: string): boolean {
  return isSingleLine(value) && !isSensitiveValue(value);
}

export function factDrafts(
  details: Details,
  ackRef: string | undefined,
  counter: number,
): Result<readonly EventDraft[], ValidationError> {
  if (!Number.isSafeInteger(counter) || counter < 0) return err(validationError('counter'));

  const facts: { readonly key: FactKey; readonly value: string }[] = [];

  const reference = confirmedValue(details, 'reference');
  if (reference !== undefined) {
    if (!isStorable(reference)) return err(validationError('reference'));
    facts.push({ key: 'utr', value: reference });
  }

  const when = confirmedValue(details, 'incidentTime');
  if (when !== undefined) {
    if (!isStorable(when)) return err(validationError('incidentTime'));
    facts.push({ key: 'incident_date', value: when });
  }

  const amount = confirmedValue(details, 'amount');
  if (amount !== undefined) {
    const band = toAmountRange(amount);
    if (!band.ok) return err(band.error);
    facts.push({ key: 'amount_range', value: band.value });
  }

  if (ackRef !== undefined) {
    if (!isStorable(ackRef)) return err(validationError('ackRef'));
    facts.push({ key: 'ack_ref', value: ackRef });
  }

  // The last id is counter + facts.length - 1; compared this way so no sum leaves the safe range.
  if (counter > Number.MAX_SAFE_INTEGER - facts.length + 1) return err(validationError('counter'));

  const drafts = facts.map(({ key, value }, index): EventDraft => ({
    id: `fact-${String(counter + index)}`,
    type: 'FACT_CONFIRMED',
    payload: { key, value },
  }));
  return ok(drafts);
}
