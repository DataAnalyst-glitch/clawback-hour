import { err, ok, parseIsoDate } from '@clawback/core';
import type { Result } from '@clawback/core';
import { INDUSTRY_DOMAINS, OFFICIAL_DOMAINS } from './official-domains';
import type { PackIssue, Source } from './pack-types';

export interface SourceCheckOptions {
  readonly mode?: 'build' | 'release';
}

// ---- small shared guards (used by the other validate-* files; no pack value is ever returned) ----

export function issue(rule: string, path: string): PackIssue {
  return { code: 'GATE-PACK', rule, path };
}

/** A plain object (from JSON or an object literal). Arrays, null and class instances are not records. */
export function isRecord(v: unknown): v is Readonly<Record<string, unknown>> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const proto: unknown = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

/** Own property value, or undefined. Never reads the prototype chain. */
export function own(rec: Readonly<Record<string, unknown>>, key: string): unknown {
  return Object.prototype.hasOwnProperty.call(rec, key) ? rec[key] : undefined;
}

export function hasUnknownKey(
  rec: Readonly<Record<string, unknown>>,
  allowed: readonly string[],
): boolean {
  return Object.keys(rec).some((k) => !allowed.includes(k));
}

export function isRealDate(v: unknown): v is string {
  return typeof v === 'string' && parseIsoDate(v).ok;
}

const SLUG = /^[a-z0-9.-]{1,48}$/;
export function isSlug(v: unknown): v is string {
  return typeof v === 'string' && SLUG.test(v);
}

export function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.length > 0;
}

/** Parsed https URL, or null when the value is not a string, not a URL, or not https. */
function parseHttpsUrl(v: unknown): URL | null {
  if (typeof v !== 'string') return null;
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    return null; // not a URL: the caller reports PACK-SRC-1 or PACK-SRC-4 at the path
  }
  return u.protocol === 'https:' && u.hostname.length > 0 ? u : null;
}

function hostIsIn(host: string, list: readonly { readonly host: string }[]): boolean {
  return list.some((d) => host === d.host || host.endsWith('.' + d.host));
}

const SOURCE_KEYS: readonly string[] = ['url', 'asOf', 'status'];
const SECONDARY_KEYS: readonly string[] = ['url', 'asOf', 'label'];

/** PACK-SRC-1 and PACK-SRC-2 for one source at `path`. Returns issues; empty means fine. */
export function validateSource(
  input: unknown,
  path: string,
  opts?: SourceCheckOptions,
): Result<Source, readonly PackIssue[]> {
  const mode = opts?.mode ?? 'build';
  if (!isRecord(input)) return err([issue('PACK-SRC-1', path)]);
  const issues: PackIssue[] = [];
  if (hasUnknownKey(input, SOURCE_KEYS)) issues.push(issue('PACK-SRC-1', path));

  const asOf = own(input, 'asOf');
  if (!isRealDate(asOf)) issues.push(issue('PACK-SRC-1', `${path}.asOf`));

  const statusRaw = own(input, 'status');
  const marker = statusRaw === 'needs-official-url';
  if (statusRaw !== undefined && !marker) issues.push(issue('PACK-SRC-1', `${path}.status`));

  const urlRaw = own(input, 'url');
  let host: string | null = null;
  if (urlRaw === undefined) {
    if (!marker) issues.push(issue('PACK-SRC-1', `${path}.url`));
  } else {
    const u = parseHttpsUrl(urlRaw);
    if (u === null) issues.push(issue('PACK-SRC-1', `${path}.url`));
    else host = u.hostname.toLowerCase();
  }

  if (mode === 'release') {
    if (marker) issues.push(issue('PACK-SRC-2', `${path}.status`));
    else if (host !== null && !hostIsIn(host, OFFICIAL_DOMAINS))
      issues.push(issue('PACK-SRC-2', `${path}.url`));
  }

  if (issues.length > 0 || !isRealDate(asOf)) {
    return err(issues.length > 0 ? issues : [issue('PACK-SRC-1', path)]);
  }
  const value: Source = {
    asOf,
    ...(typeof urlRaw === 'string' ? { url: urlRaw } : {}),
    ...(marker ? { status: 'needs-official-url' as const } : {}),
  };
  return ok(value);
}

/** PACK-SRC-4: `secondary` must be an array of industry-body links on INDUSTRY_DOMAINS. Absent is fine. */
export function validateSecondary(input: unknown, path: string): readonly PackIssue[] {
  if (input === undefined) return [];
  if (!Array.isArray(input)) return [issue('PACK-SRC-4', path)];
  const issues: PackIssue[] = [];
  input.forEach((entry: unknown, i: number) => {
    const at = `${path}[${String(i)}]`;
    if (!isRecord(entry)) {
      issues.push(issue('PACK-SRC-4', at));
      return;
    }
    if (hasUnknownKey(entry, SECONDARY_KEYS)) issues.push(issue('PACK-SRC-4', at));
    if (own(entry, 'label') !== 'industry-body') issues.push(issue('PACK-SRC-4', `${at}.label`));
    if (!isRealDate(own(entry, 'asOf'))) issues.push(issue('PACK-SRC-4', `${at}.asOf`));
    const u = parseHttpsUrl(own(entry, 'url'));
    if (u === null || !hostIsIn(u.hostname.toLowerCase(), INDUSTRY_DOMAINS)) {
      issues.push(issue('PACK-SRC-4', `${at}.url`));
    }
  });
  return issues;
}

/** Primary source (PACK-SRC-1, PACK-SRC-2) plus secondary (PACK-SRC-4) for one item. */
export function validateItemSources(
  item: { source: unknown; secondary?: unknown },
  path: string,
  opts?: SourceCheckOptions,
): readonly PackIssue[] {
  const primary = validateSource(item.source, `${path}.source`, opts);
  return [
    ...(primary.ok ? [] : primary.error),
    ...validateSecondary(item.secondary, `${path}.secondary`),
  ];
}
