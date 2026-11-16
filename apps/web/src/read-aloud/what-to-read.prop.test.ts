// inclusive-ui R2.2, R2.10, P3 (task 3.1): the Script of every screen comes only from catalog keys or pack messages.
// Assumptions (design 4.1), reported to the owner:
//   whatToRead(screen: ReadScreen, t: Translate, pack: Pack | null): Script  with Script { title, instruction,
//   action, lang: 'en' | 'te' }, and scriptText(script) = title + '. ' + instruction + '. ' + action.
//   Step titles are pack messages (ritual/step-content.ts), so they are allowed as a source besides the catalogs.
import { getPack, type Pack } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator, type AppLocale, type Translate } from '../i18n/translate';
import { scriptText, whatToRead, type ReadScreen } from './what-to-read';

const IN = getPack('IN');
const GB = getPack('GB');
if (!IN.ok || !GB.ok) throw new Error('a bundled pack did not load');
const INDIA: Pack = IN.value;
const UK: Pack = GB.value;

const STEP_IDS: readonly string[] = INDIA.steps.map((s) => s.id);
const LOCALES: readonly AppLocale[] = ['en', 'te'];

const FIXED_SCREENS: readonly ReadScreen[] = [
  { id: 'gate' },
  { id: 'check' },
  { id: 'check-stop' },
  { id: 'check-none' },
  { id: 'preview' },
  { id: 'preview-error' },
  { id: 'ritual-start' },
  { id: 'finale' },
];

const knownScreen: fc.Arbitrary<ReadScreen> = fc.oneof(
  fc.constantFrom(...FIXED_SCREENS),
  fc.constantFrom(...STEP_IDS).map((stepId): ReadScreen => ({ id: 'step', stepId })),
);

const EDGE_STEP_IDS: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  'toString',
  '\u{1F680}\u{1F47B}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  'q'.repeat(100_000),
  'not-a-step',
];

const allowed = new Set<string>([
  ...Object.values(CATALOGS.en),
  ...Object.values(CATALOGS.te),
  ...Object.values(INDIA.messages).flatMap((table) => Object.values(table)),
  ...Object.values(UK.messages).flatMap((table) => Object.values(table)),
]);

function parts(s: {
  readonly title: string;
  readonly instruction: string;
  readonly action: string;
}) {
  return [s.title, s.instruction, s.action];
}

// A translator that marks every key it is asked for, so a part can be traced back to the key it came from.
function markingTranslator(): { readonly t: Translate; readonly keys: Set<string> } {
  const keys = new Set<string>();
  return {
    keys,
    t: (key) => {
      keys.add(key);
      return `\u27E6${key}\u27E7`;
    },
  };
}

test('inclusive-ui R2.2: P3 for every screen and locale the three parts are non-empty catalog or pack text', () => {
  fc.assert(
    fc.property(
      knownScreen,
      fc.constantFrom(...LOCALES),
      fc.boolean(),
      (screen, locale, withPack) => {
        const t = createTranslator(CATALOGS, locale);
        const script = whatToRead(screen, t, withPack ? INDIA : null);
        for (const part of parts(script)) {
          expect(part.trim().length).toBeGreaterThan(0);
          expect(allowed.has(part), part).toBe(true);
        }
        expect(['en', 'te']).toContain(script.lang);
      },
    ),
    fcConfig(),
  );
});

test('inclusive-ui R2.10: P3 every key the function asks for is a real catalog key', () => {
  fc.assert(
    fc.property(knownScreen, (screen) => {
      const { t, keys } = markingTranslator();
      const script = whatToRead(screen, t, INDIA);
      for (const key of keys) expect(Object.hasOwn(CATALOGS.en, key), key).toBe(true);
      for (const part of parts(script)) {
        const fromKey = /^\u27E6(.+)\u27E7$/.exec(part)?.[1];
        if (fromKey !== undefined) expect(keys.has(fromKey)).toBe(true);
        else expect(allowed.has(part), part).toBe(true);
      }
    }),
    fcConfig(),
  );
});

test('inclusive-ui R2.10: P3 an unknown or hostile step id is never read out', () => {
  fc.assert(
    fc.property(
      fc.oneof(fc.constantFrom(...EDGE_STEP_IDS), fc.string({ minLength: 4, maxLength: 20 })),
      fc.constantFrom(...LOCALES),
      (stepId, locale) => {
        fc.pre(!STEP_IDS.includes(stepId));
        const script = whatToRead(
          { id: 'step', stepId },
          createTranslator(CATALOGS, locale),
          INDIA,
        );
        for (const part of parts(script)) {
          expect(part.trim().length).toBeGreaterThan(0);
          if (stepId.length >= 4 && ![...allowed].some((v) => v.includes(stepId))) {
            expect(part.includes(stepId)).toBe(false);
          }
        }
      },
    ),
    fcConfig(),
  );
});

test('inclusive-ui R2.2: the same screen gives the same Script on a second call (pure)', () => {
  fc.assert(
    fc.property(knownScreen, fc.constantFrom(...LOCALES), (screen, locale) => {
      const t = createTranslator(CATALOGS, locale);
      const before = structuredClone(screen);
      const first = whatToRead(screen, t, INDIA);
      expect(whatToRead(screen, t, INDIA)).toEqual(first);
      expect(screen).toEqual(before);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R2.2: scriptText reads title, then instruction, then action', () => {
  fc.assert(
    fc.property(knownScreen, fc.constantFrom(...LOCALES), (screen, locale) => {
      const script = whatToRead(screen, createTranslator(CATALOGS, locale), INDIA);
      expect(scriptText(script)).toBe(`${script.title}. ${script.instruction}. ${script.action}`);
    }),
    fcConfig(),
  );
});

const TABLE: readonly (readonly [ReadScreen, string, string, string])[] = [
  [{ id: 'gate' }, 'gate.question.title', 'read.gate.instruction', 'gate.answer.yes'],
  [{ id: 'check' }, 'gate.check.title', 'gate.check.intro', 'gate.check.cta'],
  [{ id: 'check-stop' }, 'gate.stop.title', 'gate.stop.body', 'gate.check.back'],
  [{ id: 'check-none' }, 'gate.none.title', 'gate.none.body', 'gate.check.back'],
  [{ id: 'preview' }, 'picker.preview.label', 'preview.body', 'preview.back'],
  [{ id: 'preview-error' }, 'preview.error.title', 'preview.error.next', 'preview.back'],
  [{ id: 'ritual-start' }, 'ritual.start.title', 'ritual.start.body', 'ritual.start.cta'],
  [{ id: 'finale' }, 'ritual.finale.title', 'ritual.finale.body', ''],
];

test.each(TABLE)(
  'inclusive-ui R2.2: screen %o reads the keys of the design 4.1 table',
  (screen, title, instruction, action) => {
    for (const locale of LOCALES) {
      const t = createTranslator(CATALOGS, locale);
      const script = whatToRead(screen, t, INDIA);
      expect(script.title).toBe(t(title));
      expect(script.instruction).toBe(t(instruction));
      if (action !== '') expect(script.action).toBe(t(action));
      expect(script.lang).toBe(locale);
    }
  },
);

test('inclusive-ui R2.2: a step reads the step title, then the step reason or the generic reason', () => {
  const t = createTranslator(CATALOGS, 'en');
  for (const step of INDIA.steps) {
    const script = whatToRead({ id: 'step', stepId: step.id }, t, INDIA);
    const titles = Object.values(INDIA.messages).map((table) => table[step.titleKey]);
    expect(titles, step.id).toContain(script.title);
    const own = `ritual.step.${step.id}.why`;
    const other = `step.${step.id}.why`;
    const reason = Object.hasOwn(CATALOGS.en, own)
      ? t(own)
      : Object.hasOwn(CATALOGS.en, other)
        ? t(other)
        : t('ritual.step.generic.why');
    expect(script.instruction, step.id).toBe(reason);
  }
});

test('inclusive-ui R7.5: the new read-aloud keys used by the table exist in en and te', () => {
  for (const key of ['read.gate.instruction', 'preview.error.title', 'preview.error.next']) {
    expect(Object.hasOwn(CATALOGS.en, key), `en ${key}`).toBe(true);
    expect(Object.hasOwn(CATALOGS.te, key), `te ${key}`).toBe(true);
  }
});
