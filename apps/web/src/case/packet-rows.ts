// hero-path R4.1, R4.2, R4.4 (task 7.1): the complaint packet entries. One entry per pack packet field, in pack order.
// A value is shown only when it is confirmed, not empty and not sensitive (card-like or masked). Otherwise it is null,
// shown as "To fill". Nothing is sent from here: the person copies each value into the official form.
import type { Pack } from '@clawback/packs';
import type { Details } from '../ritual/details';
import { portalValues } from '../ritual/portal-values';
import { isSensitiveValue } from '../ritual/sensitive-value';

export interface PacketEntry {
  portalField: string;
  caseField: string;
  value: string | null;
}

export interface PacketOptions {
  /**
   * smoke-fixes R3.1 (D144 b): the "Incident description" text built from confirmed fields (incident-description.ts).
   * Left out or null: that entry stays "To fill".
   */
  readonly description?: string | null;
}

export function packetRows(
  pack: Pack,
  details: Details,
  ackRef: string | undefined,
  options: PacketOptions = {},
): readonly PacketEntry[] {
  const values = portalValues(details, ackRef);
  if (typeof options.description === 'string' && options.description !== '') {
    values['description'] = options.description;
  }
  return pack.packetFields.map((field) => {
    const found = Object.hasOwn(values, field.caseField) ? values[field.caseField] : undefined;
    const shown = found !== undefined && found !== '' && !isSensitiveValue(found) ? found : null;
    return { portalField: field.portalField, caseField: field.caseField, value: shown };
  });
}
