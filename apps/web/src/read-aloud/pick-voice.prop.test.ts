// inclusive-ui R2.5, R2.6, P4 (task 3.2): pickVoice against an independent oracle.
// Assumption (design 4.2): pickVoice(voices: readonly { lang, localService }[], locale: 'en' | 'te'): 'ok' | 'no-voice'.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { pickVoice } from './pick-voice';

interface Voice {
  readonly lang: string;
  readonly localService: boolean;
}

const LOCALES = ['en', 'te'] as const;

// Oracle: a local voice whose language is the locale code, or starts with the code and a dash or underscore.
function oracle(voices: readonly Voice[], locale: string): 'ok' | 'no-voice' {
  const pattern = new RegExp(`^${locale}(?:[-_]|$)`, 'i');
  return voices.some((v) => v.localService && pattern.test(v.lang)) ? 'ok' : 'no-voice';
}

const LANGS: readonly string[] = [
  'en',
  'en-US',
  'en_GB',
  'EN-in',
  'te',
  'te-IN',
  'te_IN',
  'TE',
  'Te-In',
  'tel',
  'ten',
  'teX',
  'te-',
  'e',
  't',
  '',
  ' te',
  'te ',
  '__proto__',
  'constructor',
  '\u{1F680}',
  '\u0C24\u0C46',
  'hi-IN',
  `te-${'x'.repeat(100_000)}`,
  'x'.repeat(100_000),
];

const voice = fc.record({
  lang: fc.oneof(fc.constantFrom(...LANGS), fc.string({ maxLength: 10 })),
  localService: fc.boolean(),
});
const voices = fc.array(voice, { maxLength: 12 });
const locale = fc.constantFrom(...LOCALES);

test('inclusive-ui R2.6: P4 no-voice exactly when no local voice matches the locale', () => {
  fc.assert(
    fc.property(voices, locale, (list, code) => {
      expect(pickVoice(list, code)).toBe(oracle(list, code));
    }),
    fcConfig(),
  );
});

test('inclusive-ui R2.5: P4 a voice that is not local never counts, whatever its language', () => {
  fc.assert(
    fc.property(voices, locale, (list, code) => {
      const remote = list.map((v) => ({ lang: v.lang, localService: false }));
      expect(pickVoice(remote, code)).toBe('no-voice');
    }),
    fcConfig(),
  );
});

test('inclusive-ui R2.5: P4 the order of the voices does not change the result', () => {
  fc.assert(
    fc.property(
      voices.chain((list) =>
        fc.tuple(
          fc.constant(list),
          fc.shuffledSubarray(list, { minLength: list.length, maxLength: list.length }),
        ),
      ),
      locale,
      ([list, shuffled], code) => {
        expect(pickVoice(shuffled, code)).toBe(pickVoice(list, code));
      },
    ),
    fcConfig(),
  );
});

test('inclusive-ui R2.6: P4 adding a remote voice never changes the result', () => {
  fc.assert(
    fc.property(voices, locale, voice, (list, code, extra) => {
      const before = pickVoice(list, code);
      expect(pickVoice([...list, { lang: extra.lang, localService: false }], code)).toBe(before);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R2.6: P4 adding a local voice for the locale always gives ok', () => {
  fc.assert(
    fc.property(voices, locale, fc.constantFrom('', '-IN', '_IN', '-US'), (list, code, tail) => {
      expect(pickVoice([...list, { lang: `${code}${tail}`, localService: true }], code)).toBe('ok');
    }),
    fcConfig(),
  );
});

test('inclusive-ui R2.6: P4 the input list is not changed', () => {
  fc.assert(
    fc.property(voices, locale, (list, code) => {
      const before = structuredClone(list);
      pickVoice(list, code);
      expect(list).toEqual(before);
    }),
    fcConfig(),
  );
});

const FIXED: readonly (readonly [readonly Voice[], 'en' | 'te', 'ok' | 'no-voice'])[] = [
  [[], 'en', 'no-voice'],
  [[], 'te', 'no-voice'],
  [[{ lang: 'te-IN', localService: true }], 'te', 'ok'],
  [[{ lang: 'te_IN', localService: true }], 'te', 'ok'],
  [[{ lang: 'TE', localService: true }], 'te', 'ok'],
  [[{ lang: 'te-IN', localService: false }], 'te', 'no-voice'],
  [[{ lang: 'en-US', localService: true }], 'te', 'no-voice'],
  [[{ lang: 'tel', localService: true }], 'te', 'no-voice'],
  [[{ lang: 'ten', localService: true }], 'te', 'no-voice'],
  [[{ lang: '', localService: true }], 'en', 'no-voice'],
  [[{ lang: '__proto__', localService: true }], 'en', 'no-voice'],
  [[{ lang: 'en-GB', localService: true }], 'en', 'ok'],
];

test.each(FIXED)('inclusive-ui R2.6: P4 fixed example %#', (list, code, expected) => {
  expect(pickVoice(list, code)).toBe(expected);
});
