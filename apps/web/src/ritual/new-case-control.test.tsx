// ui-calm-polish task 1.3 (R3.1 to R3.4): the "Start a new case" control, tested from the outside.
// Contract followed (design.md Component 3): named export NewCaseControl from ./new-case-control, props
// { t: Translate; onConfirm: () => void }. Closed: one button with ritual.newCase.cta. Open: an in-page panel with a
// focused heading (ritual.newCase.title), the body, a confirm button and a cancel button. Cancel closes the panel and
// returns focus to the opening button (through a ref). Opening and cancelling never touch storage.
// Expected RED until task 3.3: the component and the five ritual.newCase.* keys do not exist yet.
// No DOM library exists in this project, so the real component runs inside the stand-in renderer (mini-render.testkit).
import { createElement } from 'react';
import { expect, test, vi } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { clearCase, CASE_STORAGE_KEY, type KeyValueStorage } from './case-store';
import {
  allText,
  buttonsLabelled,
  click,
  findAll,
  MiniRoot,
  type FakeElement,
} from './mini-render.testkit';
import { NewCaseControl } from './new-case-control';

vi.mock('react', async (importOriginal) => {
  const kit = await import('./mini-render.testkit');
  return kit.withMiniHooks(await importOriginal<typeof import('react')>());
});

const KEYS = [
  'ritual.newCase.cta',
  'ritual.newCase.title',
  'ritual.newCase.body',
  'ritual.newCase.confirm',
  'ritual.newCase.cancel',
] as const;

function label(key: (typeof KEYS)[number], locale: 'en' | 'te' = 'en'): string {
  const text = CATALOGS[locale][key];
  if (text === undefined || text.trim() === '') throw new Error(`missing catalog key ${key}`);
  return text;
}

function spyStorage(): {
  readonly storage: KeyValueStorage;
  readonly removed: string[];
  readonly map: Map<string, string>;
} {
  const map = new Map<string, string>([[CASE_STORAGE_KEY, 'stored case text']]);
  const removed: string[] = [];
  return {
    map,
    removed,
    storage: {
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, value) => {
        map.set(key, value);
      },
      removeItem: (key) => {
        removed.push(key);
        map.delete(key);
      },
    },
  };
}

function mount(onConfirm: () => void, locale: 'en' | 'te' = 'en'): MiniRoot {
  const root = new MiniRoot(() =>
    createElement(NewCaseControl, { t: createTranslator(CATALOGS, locale), onConfirm }),
  );
  root.mount();
  return root;
}

function focusedFakes(root: MiniRoot): FakeElement[] {
  return findAll(root.tree, () => true)
    .map((n) => root.fake(n.path))
    .filter((f): f is FakeElement => f !== undefined && f.focusCalls > 0);
}

test('ui-calm-polish R3.1: the five catalog keys exist in en and te', () => {
  for (const locale of ['en', 'te'] as const) {
    for (const key of KEYS) expect(label(key, locale).length).toBeGreaterThan(0);
  }
});

test('ui-calm-polish R3.1: closed, only the opening button shows, and nothing is asked yet', () => {
  const root = mount(() => undefined);
  expect(buttonsLabelled(root, label('ritual.newCase.cta'))).toHaveLength(1);
  expect(buttonsLabelled(root, label('ritual.newCase.confirm'))).toHaveLength(0);
  expect(buttonsLabelled(root, label('ritual.newCase.cancel'))).toHaveLength(0);
  expect(allText(root)).not.toContain(label('ritual.newCase.body'));
});

test('ui-calm-polish R3.2: tapping the button opens the panel with the sentence, confirm and cancel', () => {
  const root = mount(() => undefined);
  click(root, label('ritual.newCase.cta'));
  expect(allText(root)).toContain(label('ritual.newCase.title'));
  expect(allText(root)).toContain(label('ritual.newCase.body'));
  expect(buttonsLabelled(root, label('ritual.newCase.confirm'))).toHaveLength(1);
  expect(buttonsLabelled(root, label('ritual.newCase.cancel'))).toHaveLength(1);
});

test('ui-calm-polish R3.2: opening moves focus to the panel heading', () => {
  const root = mount(() => undefined);
  click(root, label('ritual.newCase.cta'));
  expect(focusedFakes(root).length).toBeGreaterThan(0);
});

test('ui-calm-polish R3.3: cancel makes zero removeItem calls, closes the panel and returns focus to the opener', () => {
  const { storage, removed, map } = spyStorage();
  const onConfirm = vi.fn(() => {
    clearCase(storage);
  });
  const root = mount(onConfirm);
  const opener = buttonsLabelled(root, label('ritual.newCase.cta'))[0];
  if (opener === undefined) throw new Error('no opening button');
  const before = root.fake(opener.path)?.focusCalls ?? 0;

  click(root, label('ritual.newCase.cta'));
  click(root, label('ritual.newCase.cancel'));

  expect(removed).toEqual([]);
  expect(map.has(CASE_STORAGE_KEY)).toBe(true);
  expect(onConfirm).not.toHaveBeenCalled();
  expect(buttonsLabelled(root, label('ritual.newCase.confirm'))).toHaveLength(0);
  expect(buttonsLabelled(root, label('ritual.newCase.cta'))).toHaveLength(1);
  const fake = root.fake(opener.path);
  expect(fake).toBeDefined();
  expect(fake?.focusCalls ?? 0).toBeGreaterThan(before);
});

test('ui-calm-polish R3.4: confirm calls onConfirm once, which clears the case under the one key', () => {
  const { storage, removed } = spyStorage();
  const onConfirm = vi.fn(() => {
    clearCase(storage);
  });
  const root = mount(onConfirm);
  click(root, label('ritual.newCase.cta'));
  click(root, label('ritual.newCase.confirm'));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(removed).toEqual([CASE_STORAGE_KEY]);
});

test('ui-calm-polish R3.2: the Telugu panel has the same two buttons', () => {
  const root = mount(() => undefined, 'te');
  click(root, label('ritual.newCase.cta', 'te'));
  expect(buttonsLabelled(root, label('ritual.newCase.confirm', 'te'))).toHaveLength(1);
  expect(buttonsLabelled(root, label('ritual.newCase.cancel', 'te'))).toHaveLength(1);
});

test('ui-calm-polish R3.2: the panel copy is calm, with no blame, no promise and no "safe"', () => {
  for (const locale of ['en'] as const) {
    const text = KEYS.map((k) => label(k, locale)).join(' ');
    expect(text).not.toMatch(/\b(should have|careless|guarantee|100%|urgent|safe)\b/i);
    expect(text).not.toMatch(/[A-Z]{6,}/);
  }
});
