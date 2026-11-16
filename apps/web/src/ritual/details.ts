// golden-hour-ritual R2.2, R3.3: details move from proposed, to edited, to confirmed.
// Only confirmField (confirm-field.ts) makes a field confirmed. Inputs are never changed.
export const DETAIL_KEYS = [
  'amount',
  'incidentTime',
  'paymentMode',
  'bankOrApp',
  'beneficiary',
  'scamType',
  'reference',
] as const;

export type DetailKey = (typeof DETAIL_KEYS)[number];
export type FieldStatus = 'proposed' | 'edited' | 'confirmed';
export interface DetailField {
  readonly value: string;
  readonly status: FieldStatus;
  readonly unverified?: true;
}
export type Details = Readonly<Partial<Record<DetailKey, DetailField>>>;

export type MutableDetails = { -readonly [K in DetailKey]?: DetailField };

export function isDetailKey(key: string): key is DetailKey {
  return (DETAIL_KEYS as readonly string[]).includes(key);
}

/** Copies the known own fields into a fresh plain object. */
function copyOf(details: Details): MutableDetails {
  const out: MutableDetails = {};
  for (const key of DETAIL_KEYS) {
    if (!Object.hasOwn(details, key)) continue;
    const field = details[key];
    if (field !== undefined) out[key] = { ...field };
  }
  return out;
}

export function proposeFields(raw: Readonly<Partial<Record<DetailKey, unknown>>>): Details {
  const out: MutableDetails = {};
  for (const key of DETAIL_KEYS) {
    if (!Object.hasOwn(raw, key)) continue;
    const value = raw[key];
    if (typeof value === 'string') out[key] = { value, status: 'proposed' };
  }
  return out;
}

export function editField(details: Details, key: DetailKey, value: string): Details {
  const out = copyOf(details);
  if (isDetailKey(key)) out[key] = { value, status: 'edited' };
  return out;
}

export function confirmedValue(details: Details, key: DetailKey): string | undefined {
  if (!isDetailKey(key) || !Object.hasOwn(details, key)) return undefined;
  const field = details[key];
  return field !== undefined && field.status === 'confirmed' ? field.value : undefined;
}
