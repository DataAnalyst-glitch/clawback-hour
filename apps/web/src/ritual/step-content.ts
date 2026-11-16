// golden-hour-ritual R1.2, R4.3 (task 3.2): the title and the contact of a step, from the active pack.
// Pure. Titles and contact purposes are pack messages (verified, with sources), so they are not in the app catalogs.
import { contactViews, type ContactView, type Locale, type Pack } from '@clawback/packs';

function lookup(
  table: Readonly<Record<string, string>> | undefined,
  key: string,
): string | undefined {
  if (table === undefined || !Object.hasOwn(table, key)) return undefined;
  return table[key];
}

/** The step title in `locale`, else in English, else the step id (never an empty heading). */
export function stepTitle(pack: Pack, locale: Locale, stepId: string): string {
  const step = pack.steps.find((s) => s.id === stepId);
  if (step === undefined) return stepId;
  return (
    lookup(pack.messages[locale], step.titleKey) ??
    lookup(pack.messages.en, step.titleKey) ??
    stepId
  );
}

/** The contact a step points to, or null when the step has none or the pack texts are incomplete. */
export function stepContact(pack: Pack, locale: Locale, stepId: string): ContactView | null {
  const ref = pack.steps.find((s) => s.id === stepId)?.contactRef;
  if (ref === undefined) return null;
  const views = contactViews(pack, locale);
  if (!views.ok) return null;
  return views.value.find((v) => v.id === ref) ?? null;
}
