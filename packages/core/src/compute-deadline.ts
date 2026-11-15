// Deadline calculation from a rule, an anchor time and a pack context (country-packs R4.1 to R4.4, R9.1).
// Pure: the anchor and the offset are inputs; nothing reads a clock or a time zone.
import {
  addMonths,
  dayNumber,
  formatIsoDate,
  fromDayNumber,
  parseIsoDate,
  weekday,
} from './civil-date';
import { coreError, type CoreError } from './core-error';
import { validateDeadlineRule, type DeadlineRule } from './deadline-rule';
import { err, ok, type Result } from './result';

export interface DeadlineContext {
  readonly utcOffsetMinutes: number;
  readonly holidays: readonly string[];
}

export type DeadlineOutcome =
  | { readonly kind: 'unknown' }
  | { readonly kind: 'asap' }
  | { readonly kind: 'due'; readonly dueDate: string; readonly dueAt: number };

const MS_DAY = 86_400_000;
const MS_MIN = 60_000;
/** Safety stop for the day walk; 60 counted days plus any realistic holiday list fit well inside. */
const MAX_STEPS = 100_000;

function invalid(path: string): Result<DeadlineOutcome, CoreError> {
  return err(coreError('E-CONFIG-INVALID', { path }));
}

export function computeDeadline(
  rule: DeadlineRule,
  anchorAt: number | null,
  ctx: DeadlineContext,
): Result<DeadlineOutcome, CoreError> {
  if (anchorAt === null) return ok({ kind: 'unknown' });
  if (typeof anchorAt !== 'number' || !Number.isSafeInteger(anchorAt) || anchorAt < 0) {
    return invalid('anchorAt');
  }

  const checkedRule = validateDeadlineRule(rule);
  if (!checkedRule.ok) return invalid('rule');
  const r = checkedRule.value;

  const rawCtx: unknown = ctx;
  if (typeof rawCtx !== 'object' || rawCtx === null) return invalid('ctx');
  const offset = ctx.utcOffsetMinutes;
  if (typeof offset !== 'number' || !Number.isInteger(offset) || offset < -720 || offset > 840) {
    return invalid('ctx.utcOffsetMinutes');
  }
  if (!Array.isArray(ctx.holidays)) return invalid('ctx.holidays');
  const holidays = new Set<string>();
  for (const h of ctx.holidays as readonly unknown[]) {
    if (typeof h !== 'string' || !parseIsoDate(h).ok) return invalid('ctx.holidays');
    holidays.add(h);
  }

  if (r === 'asap') return ok({ kind: 'asap' });

  const localDay = Math.floor((anchorAt + offset * MS_MIN) / MS_DAY);

  let dueDay: number;
  if ('workingDays' in r) {
    dueDay = localDay;
    let counted = 0;
    let steps = 0;
    while (counted < r.workingDays) {
      if (steps >= MAX_STEPS) return invalid('ctx.holidays');
      steps += 1;
      dueDay += 1;
      const w = weekday(dueDay);
      if (w !== 0 && w !== 6 && !holidays.has(formatIsoDate(fromDayNumber(dueDay)))) counted += 1;
    }
  } else {
    dueDay = dayNumber(addMonths(fromDayNumber(localDay), r.months));
  }

  const dueAt = (dueDay + 1) * MS_DAY - 1 - offset * MS_MIN;
  if (!Number.isSafeInteger(dueAt)) return invalid('anchorAt');
  return ok({ kind: 'due', dueDate: formatIsoDate(fromDayNumber(dueDay)), dueAt });
}
