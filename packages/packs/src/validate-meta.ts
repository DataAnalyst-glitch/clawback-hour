import { isPackStale } from './pack-freshness';
import type { CountryCode, Locale, Pack, PackIssue } from './pack-types';
import { hasUnknownKey, isRealDate, isRecord, issue, own } from './validate-source';

/** Policy data (ND-2): locales a pack must carry. */
export const REQUIRED_LOCALES: Readonly<Record<CountryCode, readonly Locale[]>> = {
  IN: ['en', 'te'],
  US: ['en'],
  GB: ['en'],
};

export interface MetaCheckOptions {
  readonly mode?: 'build' | 'release';
  /** Epoch ms. Required for the PACK-META-8 age check in release mode. */
  readonly now?: number;
}

// Release-mode rules (design "Build mode and release mode", R10.3):
// - PACK-META-7: fails when meta.status is 'draft' or meta.version ends with '-draft'.
// - PACK-META-8: fails when meta.lastVerified is older than 90 days relative to `now`,
//   or when `now` is missing.

const META_KEYS: readonly string[] = [
  'schemaVersion',
  'country',
  'version',
  'status',
  'lastVerified',
  'locales',
  'helplineContact',
  'utcOffsetMinutes',
  'note',
];
const ALL_LOCALES: readonly string[] = ['en', 'te', 'hi'];

function isCountry(v: unknown): v is CountryCode {
  return v === 'IN' || v === 'US' || v === 'GB';
}

/** PACK-META-5: the helpline contact exists, is a phone, and carries a source record. */
function helplineIsValid(helpline: unknown, contacts: unknown): boolean {
  if (typeof helpline !== 'string' || helpline.length === 0 || !Array.isArray(contacts))
    return false;
  return contacts.some(
    (c: unknown) =>
      isRecord(c) &&
      own(c, 'id') === helpline &&
      own(c, 'type') === 'phone' &&
      isRecord(own(c, 'source')),
  );
}

/** PACK-META-1 to PACK-META-8. Checks `meta` against the rest of the pack. */
export function validateMeta(
  input: unknown,
  pack: Partial<Pack>,
  opts?: MetaCheckOptions,
): readonly PackIssue[] {
  const mode = opts?.mode ?? 'build';
  if (!isRecord(input)) return [issue('PACK-SHAPE-1', 'meta')];
  const issues: PackIssue[] = [];
  const at = (field: string): string => `meta.${field}`;

  if (hasUnknownKey(input, META_KEYS)) issues.push(issue('PACK-SHAPE-1', 'meta'));
  if (own(input, 'schemaVersion') !== 1) issues.push(issue('PACK-SHAPE-1', at('schemaVersion')));
  const status = own(input, 'status');
  if (status !== 'ready' && status !== 'draft') issues.push(issue('PACK-SHAPE-1', at('status')));
  const note = own(input, 'note');
  if (note !== undefined && typeof note !== 'string')
    issues.push(issue('PACK-SHAPE-1', at('note')));

  const country = own(input, 'country');
  if (!isCountry(country)) issues.push(issue('PACK-META-1', at('country')));

  const version = own(input, 'version');
  if (typeof version !== 'string' || version.length < 1 || version.length > 32) {
    issues.push(issue('PACK-META-2', at('version')));
  }

  const lastVerified = own(input, 'lastVerified');
  const lastVerifiedOk = isRealDate(lastVerified);
  if (!lastVerifiedOk) issues.push(issue('PACK-META-3', at('lastVerified')));

  const locales = own(input, 'locales');
  if (
    !Array.isArray(locales) ||
    locales.some((l: unknown) => typeof l !== 'string' || !ALL_LOCALES.includes(l))
  ) {
    issues.push(issue('PACK-META-4', at('locales')));
  } else if (isCountry(country) && !REQUIRED_LOCALES[country].every((l) => locales.includes(l))) {
    issues.push(issue('PACK-META-4', at('locales')));
  }

  // A draft pack may omit the helpline (design, owner decision 3).
  if (status !== 'draft' && !helplineIsValid(own(input, 'helplineContact'), pack.contacts)) {
    issues.push(issue('PACK-META-5', at('helplineContact')));
  }

  const offset = own(input, 'utcOffsetMinutes');
  if (typeof offset !== 'number' || !Number.isInteger(offset) || offset < -720 || offset > 840) {
    issues.push(issue('PACK-META-6', at('utcOffsetMinutes')));
  }

  if (mode === 'release') {
    if (status === 'draft' || (typeof version === 'string' && version.endsWith('-draft'))) {
      issues.push(issue('PACK-META-7', status === 'draft' ? at('status') : at('version')));
    }
    const now = opts?.now;
    if (typeof now !== 'number' || !Number.isFinite(now)) {
      issues.push(issue('PACK-META-8', at('lastVerified')));
    } else if (lastVerifiedOk && isPackStale(lastVerified, now)) {
      issues.push(issue('PACK-META-8', at('lastVerified')));
    }
  }
  return issues;
}
