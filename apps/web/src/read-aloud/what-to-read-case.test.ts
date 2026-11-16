// hero-path R6.4 with inclusive-ui R2.2, R2.10 (tasks 6.2, 7.2, 8.1): the three case screens are in the Read aloud
// table. what-to-read.prop.test.ts is not edited. Contract assumed (see
// docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   ReadScreen gains { id: 'card' } | { id: 'packet' } | { id: 'seal' }; the title is the screen title key
//   (card.title, packet.title, seal.title); the instruction and the action are other catalog keys of the screen.
import { getPack, type Pack } from '@clawback/packs';
import { expect, test } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator, type AppLocale } from '../i18n/translate';
import { scriptText, whatToRead, type ReadScreen } from './what-to-read';

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const INDIA: Pack = loaded.value;

const SCREENS: readonly (readonly [ReadScreen, string])[] = [
  [{ id: 'card' }, 'card.title'],
  [{ id: 'packet' }, 'packet.title'],
  [{ id: 'seal' }, 'seal.title'],
];
const LOCALES: readonly AppLocale[] = ['en', 'te'];

test.each(SCREENS)(
  'hero-path R6.4: %j is in the Read aloud table with its title',
  (screen, titleKey) => {
    for (const locale of LOCALES) {
      const t = createTranslator(CATALOGS, locale);
      const script = whatToRead(screen, t, INDIA);
      expect(script.title, locale).toBe(t(titleKey));
      expect(script.title.trim().length).toBeGreaterThan(0);
      expect(script.instruction.trim().length).toBeGreaterThan(0);
      expect(script.action.trim().length).toBeGreaterThan(0);
      expect(script.lang).toBe(locale);
    }
  },
);

test.each(SCREENS)(
  'hero-path R6.4: %j reads only catalog text, never a key name and never typed text',
  (screen) => {
    for (const locale of LOCALES) {
      const t = createTranslator(CATALOGS, locale);
      const allowed = new Set<string>([
        ...Object.values(CATALOGS[locale]),
        ...Object.values(CATALOGS.en),
      ]);
      const script = whatToRead(screen, t, INDIA);
      for (const part of [script.title, script.instruction, script.action]) {
        expect(allowed.has(part), `${locale}: ${part}`).toBe(true);
        expect(part).not.toMatch(/^[a-z]+(\.[A-Za-z0-9-]+)+$/);
      }
    }
  },
);

test.each(SCREENS)(
  'hero-path R6.4: %j script text is title, instruction and action in order',
  (screen) => {
    const t = createTranslator(CATALOGS, 'en');
    const script = whatToRead(screen, t, INDIA);
    expect(scriptText(script)).toBe(`${script.title}. ${script.instruction}. ${script.action}`);
  },
);

test('hero-path R6.4: the three new screens are different scripts and the existing finale still works', () => {
  const t = createTranslator(CATALOGS, 'en');
  const titles = SCREENS.map(([screen]) => whatToRead(screen, t, null).title);
  expect(new Set(titles).size).toBe(3);
  expect(whatToRead({ id: 'finale' }, t, null).title).toBe(t('ritual.finale.title'));
  expect(whatToRead({ id: 'gate' }, t, null).title).toBe(t('gate.question.title'));
});

test('hero-path R6.4: the new scripts work with no pack', () => {
  const t = createTranslator(CATALOGS, 'te');
  for (const [screen] of SCREENS) {
    expect(whatToRead(screen, t, null).title.trim().length).toBeGreaterThan(0);
  }
});
