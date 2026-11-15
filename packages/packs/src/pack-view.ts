import { err, ok, type Result } from '@clawback/core';
import { formatMessage } from './format-message';
import type { ContactView, DeadlineView, Locale, Pack, PackIssue } from './pack-types';

export type { ContactView, DeadlineView } from './pack-types';

const issue = (rule: string, path: string): PackIssue => ({ code: 'GATE-PACK', rule, path });

/** Looks up a localized template. Missing table or key gives PACK-MSG-1 with a path. */
function template(pack: Pack, locale: Locale, key: string): Result<string, PackIssue> {
  const table = pack.messages[locale];
  const path = `messages.${locale}.${key}`;
  if (table === undefined || !Object.prototype.hasOwnProperty.call(table, key))
    return err(issue('PACK-MSG-1', path));
  const text = table[key];
  if (typeof text !== 'string') return err(issue('PACK-MSG-1', path));
  return ok(text);
}

function localized(
  pack: Pack,
  locale: Locale,
  key: string,
  params: Readonly<Record<string, string | number>>,
): Result<string, PackIssue> {
  const t = template(pack, locale, key);
  if (!t.ok) return t;
  const f = formatMessage(t.value, params);
  if (!f.ok) return err(issue(f.error.rule, `messages.${locale}.${key}`));
  return f;
}

export function contactViews(
  pack: Pack,
  locale: Locale,
): Result<readonly ContactView[], readonly PackIssue[]> {
  const views: ContactView[] = [];
  const issues: PackIssue[] = [];
  for (const c of pack.contacts) {
    const purpose = localized(pack, locale, c.purposeKey, { value: c.value });
    if (!purpose.ok) {
      issues.push(purpose.error);
      continue;
    }
    views.push({
      id: c.id,
      name: c.name,
      value: c.value,
      purpose: purpose.value,
      source: c.source,
      secondary: c.secondary ?? [],
      type: c.type,
    });
  }
  return issues.length > 0 ? err(issues) : ok(views);
}

export function deadlineViews(
  pack: Pack,
  locale: Locale,
): Result<readonly DeadlineView[], readonly PackIssue[]> {
  const views: DeadlineView[] = [];
  const issues: PackIssue[] = [];
  for (const d of pack.deadlines) {
    const params: Record<string, number> = {};
    if (d.rule !== 'asap')
      params['count'] = 'workingDays' in d.rule ? d.rule.workingDays : d.rule.months;
    const message = localized(pack, locale, d.messageKey, params);
    if (!message.ok) {
      issues.push(message.error);
      continue;
    }
    views.push({
      id: d.id,
      message: message.value,
      rule: d.rule,
      anchor: d.anchor,
      source: d.source,
      secondary: d.secondary ?? [],
      checkWithBank: true,
    });
  }
  return issues.length > 0 ? err(issues) : ok(views);
}
