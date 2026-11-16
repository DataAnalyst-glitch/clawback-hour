// inclusive-ui R2.2, R2.10, P3 (task 3.1): what Read aloud says on each screen. Pure.
// Every part is a catalog text or a pack message the screen already shows. Nothing the person entered can reach it:
// the function receives a screen name, the translator and the pack, and nothing else.
import type { Pack } from '@clawback/packs';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator, type AppLocale, type Translate } from '../i18n/translate';

export type ReadScreen =
  | { readonly id: 'gate' }
  | { readonly id: 'check' }
  | { readonly id: 'check-stop' }
  | { readonly id: 'check-none' }
  | { readonly id: 'preview' }
  | { readonly id: 'preview-error' }
  | { readonly id: 'ritual-start' }
  | { readonly id: 'step'; readonly stepId: string }
  | { readonly id: 'finale' }
  | { readonly id: 'card' }
  | { readonly id: 'packet' }
  | { readonly id: 'seal' }
  | { readonly id: 'judge' };

export interface Script {
  readonly title: string;
  readonly instruction: string;
  readonly action: string;
  /** The language of the text actually produced. */
  readonly lang: AppLocale;
}

// Title key, instruction key, main button key (design 4.1).
const FIXED: Readonly<
  Record<Exclude<ReadScreen['id'], 'step'>, readonly [string, string, string]>
> = {
  gate: ['gate.question.title', 'read.gate.instruction', 'gate.answer.yes'],
  check: ['gate.check.title', 'gate.check.intro', 'gate.check.cta'],
  'check-stop': ['gate.stop.title', 'gate.stop.body', 'gate.check.back'],
  'check-none': ['gate.none.title', 'gate.none.body', 'gate.check.back'],
  preview: ['picker.preview.label', 'preview.body', 'preview.back'],
  'preview-error': ['preview.error.title', 'preview.error.next', 'preview.back'],
  'ritual-start': ['ritual.start.title', 'ritual.start.body', 'ritual.start.cta'],
  finale: ['ritual.finale.title', 'ritual.finale.body', 'ritual.finale.done'],
  card: ['card.title', 'read.card.instruction', 'card.packet.cta'],
  packet: ['packet.title', 'packet.hint', 'card.back'],
  seal: ['seal.title', 'seal.body', 'seal.check.cta'],
  judge: ['judge.title', 'judge.read.instruction', 'judge.back'],
};

/**
 * The language a translator speaks. A translator carries no locale, so it is read from one catalog text that
 * differs between the two languages.
 */
export function localeOf(t: Translate): AppLocale {
  const probe = 'read.button';
  const te = CATALOGS.te[probe];
  return te !== undefined && te !== CATALOGS.en[probe] && t(probe) === te ? 'te' : 'en';
}

function lookup(
  table: Readonly<Record<string, string>> | undefined,
  key: string,
): string | undefined {
  if (table === undefined || !Object.hasOwn(table, key)) return undefined;
  return table[key];
}

function stepScript(stepId: string, t: Translate, pack: Pack | null): Script {
  const locale = localeOf(t);
  const step = pack?.steps.find((s) => s.id === stepId);
  const inLocale = step === undefined ? undefined : lookup(pack?.messages[locale], step.titleKey);
  const inEnglish = step === undefined ? undefined : lookup(pack?.messages.en, step.titleKey);
  // When the pack has no text for the step in the chosen language, the whole script is English, so one voice
  // reads one language.
  const useEnglish = locale !== 'en' && inLocale === undefined && inEnglish !== undefined;
  const say = useEnglish ? createTranslator(CATALOGS, 'en') : t;
  const own = `ritual.step.${stepId}.why`;
  const other = `step.${stepId}.why`;
  const reasonKey = Object.hasOwn(CATALOGS.en, own)
    ? own
    : Object.hasOwn(CATALOGS.en, other)
      ? other
      : 'ritual.step.generic.why';
  return {
    title: (useEnglish ? inEnglish : (inLocale ?? inEnglish)) ?? say('read.step.title'),
    instruction: say(reasonKey),
    action: say('ritual.step.done'),
    lang: useEnglish ? 'en' : locale,
  };
}

export function whatToRead(screen: ReadScreen, t: Translate, pack: Pack | null): Script {
  if (screen.id === 'step') return stepScript(screen.stepId, t, pack);
  const [title, instruction, action] = FIXED[screen.id];
  return { title: t(title), instruction: t(instruction), action: t(action), lang: localeOf(t) };
}

/** The text that is spoken: title, then the instruction, then the main button. */
export function scriptText(script: Script): string {
  return `${script.title}. ${script.instruction}. ${script.action}`;
}
