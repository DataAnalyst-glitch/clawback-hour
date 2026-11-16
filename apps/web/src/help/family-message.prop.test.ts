// inclusive-ui R4.4, R4.8, P6 (task 5.1): the Family message holds only the helpline and the portal.
// Assumption (design 6), reported to the owner: familyMessage(t: Translate, helpline: string, portal: string): string,
// built from `help.family.text` with the `{helpline}` and `{portal}` placeholders only. With no portal (an empty
// string) it uses `help.family.textNoPortal` ({helpline} only), so no broken sentence is shown (safety review).
// The helpline is never empty in the property tests: the pack validator rejects a pack with an empty helpline.
import { getPack, type Pack } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator, type AppLocale } from '../i18n/translate';
import { familyMessage } from './family-message';
import { reportOnline } from './report-online';

const LOCALES: readonly AppLocale[] = ['en', 'te'];

function load(code: 'IN' | 'GB'): Pack {
  const r = getPack(code);
  if (!r.ok) throw new Error(`the bundled ${code} pack did not load`);
  return r.value;
}

function helplineOf(pack: Pack): string {
  const id = pack.meta.helplineContact;
  const found = pack.contacts.find((c) => c.id === id);
  if (found === undefined) throw new Error('the pack has no helpline contact');
  return found.value;
}

const PACKS: readonly Pack[] = [load('IN'), load('GB')];

// Text left after the two allowed values are taken out.
function rest(message: string, helpline: string, portal: string): string {
  let out = message;
  for (const value of [portal, helpline].filter((v) => v !== '')) out = out.split(value).join(' ');
  return out;
}

const EDGE: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '{helpline}',
  '{portal}',
  '$&',
  '\u{1F680}\u{1F468}\u200D\u{1F469}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  '1930',
  '03001232040',
  'https://cybercrime.gov.in',
  'n'.repeat(100_000),
];

const value = fc.oneof(fc.constantFrom(...EDGE), fc.string({ maxLength: 20 }));
const helplineValue = fc.oneof(
  fc.constantFrom(...EDGE.filter((v) => v !== '')),
  fc.string({ minLength: 1, maxLength: 20 }),
);

test('inclusive-ui R4.4: the message is exactly the catalog template with the two values', () => {
  fc.assert(
    fc.property(fc.constantFrom(...LOCALES), helplineValue, value, (locale, helpline, portal) => {
      const t = createTranslator(CATALOGS, locale);
      const expected =
        portal === ''
          ? t('help.family.textNoPortal', { helpline })
          : t('help.family.text', { helpline, portal });
      expect(familyMessage(t, helpline, portal)).toBe(expected);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R4.4: with no portal the message has no report-online sentence, fixed example', () => {
  const t = createTranslator(CATALOGS, 'en');
  expect(familyMessage(t, '1930', '')).toBe(
    'I think I was targeted by a scam. I cannot call right now. Please call 1930 for me.',
  );
});

test('inclusive-ui R4.4: P6 for any pack and locale no 6+ digit run appears besides the helpline', () => {
  fc.assert(
    fc.property(fc.constantFrom(...PACKS), fc.constantFrom(...LOCALES), (pack, locale) => {
      const t = createTranslator(CATALOGS, locale);
      const helpline = helplineOf(pack);
      const portal = reportOnline(pack)?.url ?? '';
      const message = familyMessage(t, helpline, portal);
      expect(message).toContain(helpline);
      if (portal !== '') expect(message).toContain(portal);
      expect(/\d{6,}/.test(rest(message, helpline, portal))).toBe(false);
      expect(/canary/i.test(message)).toBe(false);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R4.4: P6 for any helpline and portal value the rest of the text holds no digit run or canary', () => {
  fc.assert(
    fc.property(fc.constantFrom(...LOCALES), helplineValue, value, (locale, helpline, portal) => {
      const message = familyMessage(createTranslator(CATALOGS, locale), helpline, portal);
      const left = rest(message, helpline, portal);
      expect(/\d{6,}/.test(left)).toBe(false);
      expect(/canary/i.test(left)).toBe(false);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R4.4: the function takes no case data: three parameters only', () => {
  expect(familyMessage.length).toBe(3);
});

test('inclusive-ui R4.8: the English message has no must, no promise and no pressure words', () => {
  const t = createTranslator(CATALOGS, 'en');
  const message = familyMessage(t, '1930', 'https://cybercrime.gov.in');
  for (const word of [
    /\bmust\b/i,
    /\bguarantee/i,
    /money back/i,
    /\brecover/i,
    /\burgent/i,
    /\bhurry\b/i,
    /!/,
    /\bsafe\b/i,
  ]) {
    expect(word.test(message), String(word)).toBe(false);
  }
});

test('inclusive-ui R4.4: the template uses exactly the two placeholders in en and te', () => {
  for (const locale of LOCALES) {
    const template = CATALOGS[locale]['help.family.text'] ?? '';
    const names = [...template.matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((m) => m[1] ?? '').sort();
    expect(names, locale).toEqual(['helpline', 'portal']);
  }
});

test('inclusive-ui R4.4: the India message names 1930 and cybercrime.gov.in, fixed example', () => {
  const t = createTranslator(CATALOGS, 'en');
  expect(familyMessage(t, '1930', 'https://cybercrime.gov.in')).toBe(
    'I think I was targeted by a scam. I cannot call right now. Please call 1930 for me. ' +
      'You can also report online at https://cybercrime.gov.in.',
  );
});
