// golden-hour-ritual R1.3, R4.3, R7.1, R7.2: what a contact tap does, and copy-ready portal values.
// A link is made only for a strict value shape. Anything else is shown as text. Nothing is sent anywhere.
import type { ContactView, PackPacketField } from '@clawback/packs';

export type ContactActionResult =
  | { readonly kind: 'dial'; readonly href: string }
  | { readonly kind: 'open'; readonly href: string }
  | { readonly kind: 'text'; readonly text: string };

const PHONE_VALUE = /^\+?[0-9]+$/;
const PHONE_FORMATTING = /[ ().-]/g;
const WHITESPACE = /\s/;

export function contactAction(view: Pick<ContactView, 'type' | 'value'>): ContactActionResult {
  const { type, value } = view;
  if (type === 'phone') {
    const dialable = value.replace(PHONE_FORMATTING, '');
    if (PHONE_VALUE.test(dialable)) return { kind: 'dial', href: `tel:${dialable}` };
  }
  if (type === 'url' && value.startsWith('https://') && !WHITESPACE.test(value)) {
    return { kind: 'open', href: value };
  }
  return { kind: 'text', text: value };
}

export interface PortalFieldValue {
  readonly portalField: string;
  readonly value: string;
}

export function portalFields(
  packetFields: readonly PackPacketField[],
  values: Readonly<Record<string, string>>,
): readonly PortalFieldValue[] {
  const out: PortalFieldValue[] = [];
  for (const field of packetFields) {
    if (!Object.hasOwn(values, field.caseField)) continue;
    const value: unknown = values[field.caseField];
    if (typeof value === 'string' && value !== '')
      out.push({ portalField: field.portalField, value });
  }
  return out;
}
