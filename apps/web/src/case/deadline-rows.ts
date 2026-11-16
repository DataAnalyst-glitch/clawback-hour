// hero-path R3.3, R3.4, R3.6 (task 6.1): the date rows of the case card. Pure: the incident date is an argument and
// nothing reads a clock. Dates come from core computeDeadline, counted from the calendar day of the incident date.
import { computeDeadline, dayNumber, parseIsoDate } from '@clawback/core';
import { activeDeadlines, type Pack, type PackDeadline } from '@clawback/packs';
import type { AppLocale } from '../i18n/translate';

export type DeadlineOutcome =
  | { kind: 'asap' }
  | { kind: 'unknown' }
  | { kind: 'due'; dueDate: string; dateText: string }
  | { kind: 'error'; code: 'E-CONFIG-INVALID' };

export interface DeadlineRow {
  id: string;
  messageKey: string;
  sourceUrl: string | null;
  asOf: string;
  outcome: DeadlineOutcome;
}

const MS_DAY = 86_400_000;
const MS_MIN = 60_000;

function sourceUrlOf(deadline: PackDeadline): string | null {
  const { url, status } = deadline.source;
  return url !== undefined && url !== '' && status === undefined ? url : null;
}

function dateText(dueDate: string, locale: AppLocale, country: string): string | null {
  const parsed = parseIsoDate(dueDate);
  if (!parsed.ok) return null;
  const { year, month, day } = parsed.value;
  return new Intl.DateTimeFormat(`${locale}-${country}`, { timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

function outcomeOf(
  deadline: PackDeadline,
  incidentDay: number | null,
  pack: Pack,
  locale: AppLocale,
): DeadlineOutcome {
  const { rule } = deadline;
  if (rule !== 'asap' && deadline.anchor !== 'incident') return { kind: 'unknown' };
  if (incidentDay === null) return rule === 'asap' ? { kind: 'asap' } : { kind: 'unknown' };
  const offset = pack.meta.utcOffsetMinutes;
  const computed = computeDeadline(rule, incidentDay * MS_DAY - offset * MS_MIN, {
    utcOffsetMinutes: offset,
    holidays: pack.holidays.dates,
  });
  if (!computed.ok) return { kind: 'error', code: 'E-CONFIG-INVALID' };
  const value = computed.value;
  if (value.kind === 'asap') return { kind: 'asap' };
  if (value.kind === 'unknown') return { kind: 'unknown' };
  const text = dateText(value.dueDate, locale, pack.meta.country);
  if (text === null) return { kind: 'error', code: 'E-CONFIG-INVALID' };
  return { kind: 'due', dueDate: value.dueDate, dateText: text };
}

export function deadlineRows(
  pack: Pack,
  incidentDate: string | null,
  locale: AppLocale,
): readonly DeadlineRow[] {
  const parsed = typeof incidentDate === 'string' ? parseIsoDate(incidentDate) : null;
  const incidentDay = parsed?.ok === true ? dayNumber(parsed.value) : null;
  const listed =
    incidentDate !== null && incidentDay !== null
      ? activeDeadlines(pack, incidentDate)
      : pack.deadlines;
  return listed.map((deadline) => {
    const sourceUrl = sourceUrlOf(deadline);
    const outcome = outcomeOf(deadline, incidentDay, pack, locale);
    return {
      id: deadline.id,
      messageKey: deadline.messageKey,
      sourceUrl,
      asOf: deadline.source.asOf,
      // Cite-or-drop: a date is shown only when the deadline has an official source link.
      outcome: sourceUrl === null && outcome.kind === 'due' ? { kind: 'unknown' } : outcome,
    };
  });
}
