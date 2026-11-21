// ui-calm-polish task 1.3 (R3.4, R3.5, R3.6): "Start a new case" through HeroApp.
// Contract (design.md Component 3): in the finale, confirming calls HeroApp's handleNewCase. It clears the stored case
// (clearCase), resets the session in memory, sets the route to the start screen (the Pause Gate) and clears the Check,
// card and seal state. Confirming twice repeats the same reset with no extra effect (D79). When the removal throws
// (E-STORAGE) the memory is reset anyway and the storage notice shows (docs/RELIABILITY.md row, task 5.2).
// Expected RED until task 3.3: the button, removeItem and clearCase do not exist yet.
// No DOM library exists in this project, so the REAL HeroApp, RitualApp, useSession and case-store run inside the
// stand-in renderer in ritual/mini-render.testkit.ts. Only HeroApp's own effects run (the restore from storage); the
// other screens' effects (read aloud, family share) are skipped because they need a browser.
// The saved case is a fully completed IN case, so the finale has no further step and no step chunk is needed.
import { createElement } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { HeroApp } from './hero-app';
import { CATALOGS } from './i18n/catalogs';
import { createTranslator } from './i18n/translate';
import { CASE_STORAGE_KEY, saveCase, type KeyValueStorage } from './ritual/case-store';
import { allText, buttonsLabelled, click, MiniRoot } from './ritual/mini-render.testkit';
import { buildContext } from './ritual/ritual-context';
import { sessionView, startSession, step, type Session } from './ritual/session';

vi.mock('react', async (importOriginal) => {
  const kit = await import('./ritual/mini-render.testkit');
  return kit.withMiniHooks(await importOriginal<typeof import('react')>());
});

const EN = CATALOGS.en;
const built = buildContext();
if (!built.ok) throw new Error('the bundled India pack did not load');
const CONTEXT = built.value;

function text(key: string): string {
  const value = EN[key];
  if (value === undefined || value.trim() === '') throw new Error(`missing catalog key ${key}`);
  return value;
}

function finishedSession(): Session {
  let session = step(startSession(CONTEXT.init), { type: 'open' }, 1000);
  for (let i = 0; i < 20; i += 1) {
    const next = sessionView(session).next;
    if (next === null) break;
    session = step(session, { type: 'completeStep', stepId: next.id }, 2000 + i);
  }
  const view = sessionView(session);
  if (!view.bound || view.next !== null) throw new Error('the fixture session is not finished');
  return session;
}

interface Stage {
  readonly map: Map<string, string>;
  readonly removeCalls: string[];
  readonly root: MiniRoot;
}

function stage(options: { readonly removeThrows?: boolean } = {}): Stage {
  const map = new Map<string, string>();
  const removeCalls: string[] = [];
  const storage: KeyValueStorage = {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      removeCalls.push(key);
      if (options.removeThrows === true) throw new DOMException('blocked', 'SecurityError');
      map.delete(key);
    },
  };
  expect(saveCase(storage, finishedSession().log).ok).toBe(true);
  vi.stubGlobal('window', { localStorage: storage });
  vi.stubGlobal('document', {
    visibilityState: 'visible',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    documentElement: { setAttribute: () => undefined },
  });
  const root = new MiniRoot(
    () =>
      createElement(HeroApp, {
        t: createTranslator(CATALOGS, 'en'),
        locale: 'en',
        context: CONTEXT,
      }),
    { effectsFor: (name) => name === 'HeroApp' },
  );
  root.mount();
  // ui-calm-polish R9.4: a saved case now opens on the Resume_Choice. The person continues first, then the old
  // finale assertions below run unchanged.
  click(root, text('ritual.resume.continue'));
  return { map, removeCalls, root };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

function caseKeys(map: Map<string, string>): string[] {
  return [...map.keys()].filter((k) => k.includes('case'));
}

test('ui-calm-polish R3.4: the saved finished case is restored and the finale shows "Start a new case"', () => {
  const { root } = stage();
  expect(allText(root)).toContain(text('ritual.finale.title'));
  expect(buttonsLabelled(root, text('ritual.newCase.cta'))).toHaveLength(1);
});

test('ui-calm-polish R3.4: confirming clears storage, resets the session and shows the start screen', () => {
  const { root, map, removeCalls } = stage();
  expect(map.has(CASE_STORAGE_KEY)).toBe(true);

  click(root, text('ritual.newCase.cta'));
  click(root, text('ritual.newCase.confirm'));

  expect(removeCalls).toEqual([CASE_STORAGE_KEY]);
  expect(caseKeys(map)).toEqual([]);
  const shown = allText(root);
  expect(shown).toContain(text('gate.question.title'));
  expect(shown).not.toContain(text('ritual.finale.title'));
  expect(shown).not.toContain(text('ritual.newCase.body'));
  expect(shown).not.toContain(text('ritual.error.E-STORAGE'));
});

test('ui-calm-polish R3.6: confirming twice leaves exactly one reset state (D79)', () => {
  const { root, map } = stage();
  click(root, text('ritual.newCase.cta'));
  const confirm = buttonsLabelled(root, text('ritual.newCase.confirm'))[0]?.props['onClick'];
  if (typeof confirm !== 'function') throw new Error('no confirm handler');

  root.act(() => {
    (confirm as () => void)();
  });
  const once = allText(root);
  const keysOnce = [...map.entries()];

  root.act(() => {
    (confirm as () => void)();
  });
  expect(allText(root)).toBe(once);
  expect([...map.entries()]).toEqual(keysOnce);
  expect(caseKeys(map)).toEqual([]);
  expect(once).toContain(text('gate.question.title'));
});

test('ui-calm-polish R3.5: a failed removal (E-STORAGE) still resets the memory and shows the storage notice', () => {
  const { root, removeCalls } = stage({ removeThrows: true });
  click(root, text('ritual.newCase.cta'));
  click(root, text('ritual.newCase.confirm'));

  expect(removeCalls).toEqual([CASE_STORAGE_KEY]);
  const shown = allText(root);
  expect(shown).toContain(text('gate.question.title'));
  expect(shown).not.toContain(text('ritual.finale.title'));
  expect(shown).toContain(text('ritual.error.E-STORAGE'));
  expect(buttonsLabelled(root, text('ritual.newCase.confirm'))).toHaveLength(0);
});

test('ui-calm-polish R3.5: the storage notice carries no raw error and a calm next action', () => {
  const { root } = stage({ removeThrows: true });
  click(root, text('ritual.newCase.cta'));
  click(root, text('ritual.newCase.confirm'));
  const shown = allText(root);
  expect(shown).not.toMatch(/SecurityError|DOMException|E-STORAGE/);
  expect(text('ritual.error.E-STORAGE')).toMatch(/keep this page open/i);
});

test('ui-calm-polish R3.4: after the reset the helpline is still reachable', () => {
  const { root } = stage();
  click(root, text('ritual.newCase.cta'));
  click(root, text('ritual.newCase.confirm'));
  expect(allText(root)).toContain(text('ritual.helpline.call').replace('{number}', '1930'));
});
