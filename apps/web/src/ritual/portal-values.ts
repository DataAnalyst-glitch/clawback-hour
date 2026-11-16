// golden-hour-ritual R7.2 (task 3.2): the values a person copies into the official online form themselves.
// Only confirmed details and the saved acknowledgement number are used. Nothing is sent from here (R7.1).
import { confirmedValue, type DetailKey, type Details } from './details';

const FROM_DETAILS: readonly (readonly [string, DetailKey])[] = [
  ['bankOrApp', 'bankOrApp'],
  ['transactionRef', 'reference'],
  ['transactionTime', 'incidentTime'],
  ['amount', 'amount'],
  ['beneficiary', 'beneficiary'],
];

/** Case field name (as in the pack `packetFields`) to value. A missing value is left out. */
export function portalValues(details: Details, ackRef: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [caseField, key] of FROM_DETAILS) {
    const value = confirmedValue(details, key);
    if (value !== undefined) out[caseField] = value;
  }
  if (ackRef !== undefined && ackRef !== '') out['ackNumber'] = ackRef;
  return out;
}
