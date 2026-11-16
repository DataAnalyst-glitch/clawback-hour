// hero-path R3.2, R3.3 (task 6.1): what the case card shows. Pure: no clock, the incident date is an argument.
import { parseIsoDate } from '@clawback/core';
import type { Pack } from '@clawback/packs';
import type { AppLocale } from '../i18n/translate';
import type { Details } from '../ritual/details';
import { deadlineRows, type DeadlineRow } from './deadline-rows';

export { CaseCard } from './case-card-screen';

export type NextStep = { kind: 'step'; id: string; titleKey: string } | { kind: 'none' };

export function cardView(input: {
  pack: Pack;
  nextStepId: string | null;
  incidentDate: string | null;
  locale: AppLocale;
}): { next: NextStep; rows: readonly DeadlineRow[] } {
  const step = input.pack.steps.find((s) => s.id === input.nextStepId);
  const next: NextStep =
    step === undefined ? { kind: 'none' } : { kind: 'step', id: step.id, titleKey: step.titleKey };
  return { next, rows: deadlineRows(input.pack, input.incidentDate, input.locale) };
}

/** The confirmed incident date, when it is a real YYYY-MM-DD. Anything else is unknown (never today). */
export function incidentDateOf(details: Details): string | null {
  if (!Object.hasOwn(details, 'incidentTime')) return null;
  const field = details.incidentTime;
  if (field?.status !== 'confirmed') return null;
  return parseIsoDate(field.value).ok ? field.value : null;
}
