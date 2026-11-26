// smoke-fixes R3.1 to R3.4 (D144 b): the "Incident description" for the complaint packet, built from confirmed fields only.
// It reuses the sentences of the call script (so the two always agree), without the greeting and without the
// acknowledgement line, after one short opening sentence. The raw pasted text is never an input: `Details` holds only
// field values. A value that is card-like or masked is left out, as everywhere in the packet. Nothing is sent from here.
import { DETAIL_KEYS, confirmedValue, type DetailField, type Details } from '../ritual/details';
import { isSensitiveValue } from '../ritual/sensitive-value';
import { buildTeleprompter } from '../ritual/teleprompter';

const INTRO_KEY = 'packet.description.intro';

export function incidentDescription(input: {
  readonly catalog: Readonly<Record<string, string>>;
  readonly locale: string;
  readonly details: Details;
}): string | null {
  const safe: Partial<Record<(typeof DETAIL_KEYS)[number], DetailField>> = {};
  for (const key of DETAIL_KEYS) {
    const value = confirmedValue(input.details, key);
    if (value !== undefined && !isSensitiveValue(value)) safe[key] = { value, status: 'confirmed' };
  }
  const built = buildTeleprompter({ catalog: input.catalog, details: safe, locale: input.locale });
  // E-CONFIG-INVALID: the entry stays "To fill"; the person can still type it into the form.
  if (!built.ok) return null;
  const lines = built.value.filter((line) => line.id !== 'intro' && line.id !== 'ack');
  if (lines.length === 0) return null;
  const intro = Object.hasOwn(input.catalog, INTRO_KEY) ? input.catalog[INTRO_KEY] : undefined;
  if (intro === undefined) return null;
  return [intro, ...lines.map((line) => line.text)].join(' ');
}
