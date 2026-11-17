// evidence-extractor R6.1, R6.2, R7.4: the six keys the model may return, the response schema (plain data
// for the SDK later) and the map to the ritual's detail keys. currency has no entry: it is counted as unmapped.
import type { DetailKey } from '../ritual/details';

export const ALLOWED_KEYS = [
  'amount',
  'currency',
  'reference',
  'incidentTime',
  'bankOrApp',
  'beneficiary',
] as const;

export type AiKey = (typeof ALLOWED_KEYS)[number];

export const KEY_TO_DETAIL: Readonly<Partial<Record<AiKey, DetailKey>>> = {
  amount: 'amount',
  reference: 'reference',
  incidentTime: 'incidentTime',
  bankOrApp: 'bankOrApp',
  beneficiary: 'beneficiary',
};

export const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    amount: { type: 'string' },
    currency: { type: 'string' },
    reference: { type: 'string' },
    incidentTime: { type: 'string' },
    bankOrApp: { type: 'string' },
    beneficiary: { type: 'string' },
  },
  additionalProperties: false,
} as const;
