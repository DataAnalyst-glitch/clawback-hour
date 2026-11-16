// golden-hour-ritual task 3.2 support (R1.2, R4.3): step titles and contacts from the IN pack.
import { getPack, type Pack } from '@clawback/packs';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { stepContact, stepTitle } from './step-content';

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('IN pack must load for these tests');
const PACK: Pack = loaded.value;

test('golden-hour-ritual R1.2: every IN step has a title in English and in Telugu, and they differ', () => {
  for (const step of PACK.steps) {
    const en = stepTitle(PACK, 'en', step.id);
    const te = stepTitle(PACK, 'te', step.id);
    expect(en, step.id).not.toBe(step.id);
    expect(te, step.id).not.toBe(step.id);
    expect(te, step.id).not.toBe(en);
  }
});

test('golden-hour-ritual R1.2: an unknown or hostile step id gives the id back, never an empty title', () => {
  for (const id of ['', 'nope', '__proto__', 'constructor', '\ud83d\ude00']) {
    expect(stepTitle(PACK, 'en', id)).toBe(id);
    expect(stepContact(PACK, 'en', id)).toBeNull();
  }
});

test('golden-hour-ritual R1.2: a missing Telugu title falls back to English', () => {
  const noTelugu: Pack = { ...PACK, messages: { en: PACK.messages.en ?? {} } };
  for (const step of PACK.steps) {
    expect(stepTitle(noTelugu, 'te', step.id)).toBe(stepTitle(PACK, 'en', step.id));
  }
});

test('golden-hour-ritual R4.3: the call step points to the helpline contact, with the number unchanged', () => {
  for (const locale of ['en', 'te'] as const) {
    const contact = stepContact(PACK, locale, 'call-1930');
    expect(contact?.id).toBe('helpline-1930');
    expect(contact?.value).toBe('1930');
    expect(contact?.type).toBe('phone');
  }
  expect(stepContact(PACK, 'te', 'call-1930')?.purpose).not.toBe(
    stepContact(PACK, 'en', 'call-1930')?.purpose,
  );
});

test('golden-hour-ritual R4.3: steps without a contact give null, and other steps give their own', () => {
  expect(stepContact(PACK, 'en', 'tell')).toBeNull();
  expect(stepContact(PACK, 'en', 'bank-block')?.type).toBe('instruction');
  expect(stepContact(PACK, 'en', 'portal-complaint')?.type).toBe('url');
});

test('golden-hour-ritual R1.2: any id gives a non-empty title', () => {
  fc.assert(
    fc.property(
      fc.string({ unit: 'binary', maxLength: 40 }),
      fc.constantFrom('en', 'te'),
      (id, locale) => {
        const title = stepTitle(PACK, locale, id);
        expect(title.length > 0 || id === '').toBe(true);
      },
    ),
    fcConfig(),
  );
});
