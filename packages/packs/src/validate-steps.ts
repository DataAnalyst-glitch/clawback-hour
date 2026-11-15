import type { PackIssue } from './pack-types';
import {
  hasUnknownKey,
  isNonEmptyString,
  isRealDate,
  isRecord,
  isSlug,
  issue,
  own,
  validateItemSources,
  validateSource,
} from './validate-source';

export interface ValidateOptions {
  readonly mode?: 'build' | 'release';
}

const STEP_KEYS: readonly string[] = [
  'id',
  'titleKey',
  'critical',
  'requires',
  'contactRef',
  'source',
  'secondary',
];
const CONTACT_KEYS: readonly string[] = [
  'id',
  'name',
  'value',
  'type',
  'purposeKey',
  'source',
  'secondary',
];
const DEADLINE_KEYS: readonly string[] = [
  'id',
  'rule',
  'anchor',
  'messageKey',
  'effectiveFrom',
  'source',
  'secondary',
];
const CONTACT_TYPES: readonly unknown[] = ['phone', 'url', 'instruction'];
const ANCHORS: readonly unknown[] = ['incident', 'bank-notice', 'claim'];

/** The array at `pack[key]`, or null when `pack` is not a record or the value is not an array. */
function section(pack: unknown, key: string): readonly unknown[] | null {
  if (!isRecord(pack)) return null;
  const v: unknown = own(pack, key);
  return Array.isArray(v) ? v : null;
}

/** PACK-STEP-1 and source rules for steps. Takes the whole pack (contactRef needs the contacts). */
export function validateSteps(input: unknown, opts?: ValidateOptions): readonly PackIssue[] {
  const steps = section(input, 'steps');
  if (steps === null) return [issue('PACK-STEP-1', 'steps')];
  const issues: PackIssue[] = [];

  const contactIds = new Set<string>();
  for (const c of section(input, 'contacts') ?? []) {
    if (isRecord(c)) {
      const id = own(c, 'id');
      if (typeof id === 'string') contactIds.add(id);
    }
  }

  const earlier = new Set<string>();
  steps.forEach((step, i) => {
    const at = `steps[${String(i)}]`;
    if (!isRecord(step)) {
      issues.push(issue('PACK-SHAPE-1', at));
      return;
    }
    if (hasUnknownKey(step, STEP_KEYS)) issues.push(issue('PACK-SHAPE-1', at));

    const id = own(step, 'id');
    if (!isSlug(id) || earlier.has(id)) issues.push(issue('PACK-STEP-1', `${at}.id`));
    if (!isNonEmptyString(own(step, 'titleKey')))
      issues.push(issue('PACK-SHAPE-1', `${at}.titleKey`));

    const critical = own(step, 'critical');
    if (typeof critical !== 'boolean') issues.push(issue('PACK-SHAPE-1', `${at}.critical`));

    const requires = own(step, 'requires');
    if (!Array.isArray(requires)) {
      issues.push(issue('PACK-SHAPE-1', `${at}.requires`));
    } else {
      requires.forEach((r: unknown, j: number) => {
        if (typeof r !== 'string' || !earlier.has(r))
          issues.push(issue('PACK-STEP-1', `${at}.requires[${String(j)}]`));
      });
    }

    const ref = own(step, 'contactRef');
    if (ref !== undefined && (typeof ref !== 'string' || !contactIds.has(ref))) {
      issues.push(issue('PACK-STEP-1', `${at}.contactRef`));
    }

    issues.push(
      ...validateItemSources(
        { source: own(step, 'source'), secondary: own(step, 'secondary') },
        at,
        opts,
      ),
    );
    if (isSlug(id)) earlier.add(id);
  });

  const hasCritical = steps.some((s) => isRecord(s) && own(s, 'critical') === true);
  if (!hasCritical) issues.push(issue('PACK-STEP-1', 'steps'));
  return issues;
}

/** Source rules and id rules for contacts. */
export function validateContacts(input: unknown, opts?: ValidateOptions): readonly PackIssue[] {
  const contacts = section(input, 'contacts');
  if (contacts === null) return [issue('PACK-SHAPE-1', 'contacts')];
  const issues: PackIssue[] = [];
  const seen = new Set<string>();
  contacts.forEach((contact, i) => {
    const at = `contacts[${String(i)}]`;
    if (!isRecord(contact)) {
      issues.push(issue('PACK-SHAPE-1', at));
      return;
    }
    if (hasUnknownKey(contact, CONTACT_KEYS)) issues.push(issue('PACK-SHAPE-1', at));
    const id = own(contact, 'id');
    if (!isSlug(id) || seen.has(id)) issues.push(issue('PACK-SHAPE-1', `${at}.id`));
    else seen.add(id);
    for (const field of ['name', 'value', 'purposeKey']) {
      if (!isNonEmptyString(own(contact, field)))
        issues.push(issue('PACK-SHAPE-1', `${at}.${field}`));
    }
    if (!CONTACT_TYPES.includes(own(contact, 'type')))
      issues.push(issue('PACK-SHAPE-1', `${at}.type`));
    issues.push(
      ...validateItemSources(
        { source: own(contact, 'source'), secondary: own(contact, 'secondary') },
        at,
        opts,
      ),
    );
  });
  return issues;
}

function isRuleCount(v: unknown): boolean {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 60;
}

function isDeadlineRule(v: unknown): boolean {
  if (v === 'asap') return true;
  if (!isRecord(v)) return false;
  const keys = Object.keys(v);
  const only = keys[0];
  return (
    keys.length === 1 && (only === 'workingDays' || only === 'months') && isRuleCount(own(v, only))
  );
}

/** PACK-DL-1 and source rules for deadlines. */
export function validateDeadlines(input: unknown, opts?: ValidateOptions): readonly PackIssue[] {
  const deadlines = section(input, 'deadlines');
  if (deadlines === null) return [issue('PACK-SHAPE-1', 'deadlines')];
  const issues: PackIssue[] = [];
  const seen = new Set<string>();
  deadlines.forEach((dl, i) => {
    const at = `deadlines[${String(i)}]`;
    if (!isRecord(dl)) {
      issues.push(issue('PACK-SHAPE-1', at));
      return;
    }
    if (hasUnknownKey(dl, DEADLINE_KEYS)) issues.push(issue('PACK-SHAPE-1', at));
    const id = own(dl, 'id');
    if (!isSlug(id) || seen.has(id)) issues.push(issue('PACK-DL-1', `${at}.id`));
    else seen.add(id);
    if (!isDeadlineRule(own(dl, 'rule'))) issues.push(issue('PACK-DL-1', `${at}.rule`));
    if (!ANCHORS.includes(own(dl, 'anchor'))) issues.push(issue('PACK-DL-1', `${at}.anchor`));
    if (!isNonEmptyString(own(dl, 'messageKey')))
      issues.push(issue('PACK-DL-1', `${at}.messageKey`));
    const from = own(dl, 'effectiveFrom');
    if (from !== undefined && !isRealDate(from))
      issues.push(issue('PACK-DL-1', `${at}.effectiveFrom`));
    issues.push(
      ...validateItemSources(
        { source: own(dl, 'source'), secondary: own(dl, 'secondary') },
        at,
        opts,
      ),
    );
  });
  return issues;
}

/** PACK-HOL-1. */
export function validateHolidays(input: unknown, opts?: ValidateOptions): readonly PackIssue[] {
  if (!isRecord(input)) return [issue('PACK-HOL-1', 'holidays')];
  const holidays = own(input, 'holidays');
  if (!isRecord(holidays)) return [issue('PACK-HOL-1', 'holidays')];
  const issues: PackIssue[] = [];
  if (hasUnknownKey(holidays, ['dates', 'source'])) issues.push(issue('PACK-HOL-1', 'holidays'));

  const dates = own(holidays, 'dates');
  let count = 0;
  if (!Array.isArray(dates)) {
    issues.push(issue('PACK-HOL-1', 'holidays.dates'));
  } else {
    count = dates.length;
    let previous: string | null = null;
    dates.forEach((d: unknown, i: number) => {
      if (!isRealDate(d)) {
        issues.push(issue('PACK-HOL-1', `holidays.dates[${String(i)}]`));
        return;
      }
      // Valid dates are YYYY-MM-DD, so string order is calendar order. Strictly ascending also means unique.
      if (previous !== null && d <= previous)
        issues.push(issue('PACK-HOL-1', `holidays.dates[${String(i)}]`));
      previous = d;
    });
  }

  const source = own(holidays, 'source');
  if (source === undefined) {
    if (count > 0) issues.push(issue('PACK-HOL-1', 'holidays.source'));
  } else {
    const r = validateSource(source, 'holidays.source', opts);
    if (!r.ok) issues.push(...r.error);
  }
  return issues;
}
