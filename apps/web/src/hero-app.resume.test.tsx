// ui-calm-polish task 1.8 (R9.4, R9.12, R9.13, R9.14, R9.15): Property 14 and the Resume_Choice examples, through the
// real HeroApp. Expected RED until tasks 3.11 and 3.12 (no RitualController.restored, no ResumeChoice yet).
// Contract (design.md Component 9, "Resume_Choice"): after a reload with a saved case that loads, HeroApp draws the
// Resume_Choice instead of the ritual: heading ritual.resume.title, line ritual.resume.body, a primary button
// ritual.resume.continue, "Start a new case" (ritual.newCase.cta) and the helpline bar. It writes nothing to storage.
// "Continue" shows the frontier step (a step heading with id `step-<id>-title`, or the finale) and sends no event.
// A saved text that cannot be opened keeps today's notice (ritual.restore.title) and no Resume_Choice.
// The real HeroApp, RitualApp, useSession and case-store run in the stand-in renderer (ritual/mini-render.testkit.ts);
// only HeroApp's own effects run. The step screen comes from the lazy after-gate chunk, so tests wait for it.
import * as fc from 'fast-check';
import { createElement } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { HeroApp } from './hero-app';
import { CATALOGS } from './i18n/catalogs';
import { createTranslator } from './i18n/translate';
import { CASE_STORAGE_KEY, saveCase, type KeyValueStorage } from './ritual/case-store';
import { allText, buttonsLabelled, click, findAll, MiniRoot } from './ritual/mini-render.testkit';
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
const TOTAL = CONTEXT.init.config.steps.length;

function text(key: string): string {
  const value = EN[key];
  if (value === undefined || value.trim() === '') throw new Error(`missing catalog key ${key}`);
  return value;
}

/** A saved case: the case opened, then the first k steps of the IN order completed (a valid prefix). */
function prefixSession(k: number): Session {
  let session = step(startSession(CONTEXT.init), { type: 'open' }, 1000);
  for (let i = 0; i < k; i += 1) {
    const next = sessionView(session).next;
    if (next === null) break;
    session = step(session, { type: 'completeStep', stepId: next.id }, 2000 + i);
  }
  return session;
}

interface Stage {
  readonly map: Map<string, string>;
  readonly writes: string[];
  readonly removes: string[];
  readonly root: MiniRoot;
}

function stage(saved: { readonly k: number } | { readonly raw: string }): Stage {
  const map = new Map<string, string>();
  const writes: string[] = [];
  const removes: string[] = [];
  const storage: KeyValueStorage = {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      writes.push(key);
      map.set(key, value);
    },
    removeItem: (key) => {
      removes.push(key);
      map.delete(key);
    },
  };
  if ('k' in saved) expect(saveCase(storage, prefixSession(saved.k).log).ok).toBe(true);
  else map.set(CASE_STORAGE_KEY, saved.raw);
  writes.length = 0;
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
  return { map, writes, removes, root };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

function hasStepHeading(root: MiniRoot, id: string): boolean {
  return findAll(root.tree, (n) => n.props['id'] === `step-${id}-title`).length > 0;
}
function anyStepHeading(root: MiniRoot): boolean {
  return (
    findAll(
      root.tree,
      (n) => typeof n.props['id'] === 'string' && /^step-.+-title$/.test(n.props['id']),
    ).length > 0
  );
}
function helplineBars(root: MiniRoot): number {
  return findAll(root.tree, (n) => n.props['data-testid'] === 'helpline').length;
}

async function checkPrefix(k: number): Promise<void> {
  const before = prefixSession(k);
  const expected = sessionView(before);
  const { root, map, writes } = stage({ k });
  const savedText = map.get(CASE_STORAGE_KEY);

  // The Resume_Choice shows, with the helpline, and writes nothing.
  const shown = allText(root);
  expect(shown).toContain(text('ritual.resume.title'));
  expect(shown).not.toContain(text('gate.question.title'));
  expect(shown).not.toContain(text('ritual.finale.title'));
  expect(anyStepHeading(root)).toBe(false);
  expect(buttonsLabelled(root, text('ritual.resume.continue'))).toHaveLength(1);
  expect(buttonsLabelled(root, text('ritual.newCase.cta'))).toHaveLength(1);
  expect(helplineBars(root)).toBe(1);
  expect(writes).toEqual([]);

  // Continue shows the step that nextStep gave before the save, and the stored log is the saved log.
  click(root, text('ritual.resume.continue'));
  expect(allText(root)).not.toContain(text('ritual.resume.title'));
  if (expected.bound) expect(allText(root)).toContain(text('ritual.finale.title'));
  if (expected.next !== null) {
    const id = expected.next.id;
    await vi.waitFor(() => {
      expect(hasStepHeading(root, id)).toBe(true);
    });
  } else {
    expect(anyStepHeading(root)).toBe(false);
  }
  expect(map.get(CASE_STORAGE_KEY)).toBe(savedText);
  expect(writes).toEqual([]);
}

test('ui-calm-polish R9.12: Feature: ui-calm-polish, Property 14: Continue restores the same step and adds no event', async () => {
  await fc.assert(
    fc.asyncProperty(fc.integer({ min: 0, max: TOTAL }), async (k) => {
      await checkPrefix(k);
      vi.unstubAllGlobals();
    }),
    fcConfig<[number]>({ examples: [[0], [1], [TOTAL - 1], [TOTAL]] }),
  );
}, 120_000);

test('ui-calm-polish R9.13: Property 14: "Start a new case" then confirm gives an empty stored case, and a second confirm changes nothing', () => {
  for (const k of [0, 2, TOTAL]) {
    const { root, map, removes } = stage({ k });
    click(root, text('ritual.newCase.cta'));
    const confirm = buttonsLabelled(root, text('ritual.newCase.confirm'))[0]?.props['onClick'];
    if (typeof confirm !== 'function') throw new Error('no confirm handler');
    root.act(() => {
      (confirm as () => void)();
    });
    expect(map.has(CASE_STORAGE_KEY)).toBe(false);
    expect(removes).toEqual([CASE_STORAGE_KEY]);
    const once = allText(root);
    expect(once).toContain(text('gate.question.title'));
    expect(once).not.toContain(text('ritual.resume.title'));
    root.act(() => {
      (confirm as () => void)();
    });
    expect(allText(root)).toBe(once);
    expect(map.has(CASE_STORAGE_KEY)).toBe(false);
    vi.unstubAllGlobals();
  }
});

test('ui-calm-polish R9.13: cancel in the New_Case_Dialog keeps the Resume_Choice and the saved case', () => {
  const { root, map, removes } = stage({ k: 2 });
  const savedText = map.get(CASE_STORAGE_KEY);
  click(root, text('ritual.newCase.cta'));
  expect(allText(root)).toContain(text('ritual.newCase.body'));
  click(root, text('ritual.newCase.cancel'));
  expect(allText(root)).toContain(text('ritual.resume.title'));
  expect(buttonsLabelled(root, text('ritual.resume.continue'))).toHaveLength(1);
  expect(removes).toEqual([]);
  expect(map.get(CASE_STORAGE_KEY)).toBe(savedText);
});

test('ui-calm-polish R9.14: the Resume_Choice shows the helpline bar with the 1930 link and writes nothing to storage', () => {
  const { root, writes, removes } = stage({ k: 3 });
  expect(helplineBars(root)).toBe(1);
  expect(allText(root)).toContain(text('ritual.helpline.call').replace('{number}', '1930'));
  expect(writes).toEqual([]);
  expect(removes).toEqual([]);
});

test('ui-calm-polish R9.15: a saved text that cannot be opened shows the old notice and no Resume_Choice', () => {
  for (const raw of ['not json {', '\u{1F680}', '[1,2']) {
    const { root } = stage({ raw });
    const shown = allText(root);
    expect(shown, raw).toContain(text('ritual.restore.title'));
    expect(shown, raw).not.toContain(text('ritual.resume.title'));
    expect(buttonsLabelled(root, text('ritual.resume.continue')), raw).toHaveLength(0);
    vi.unstubAllGlobals();
  }
});

test('ui-calm-polish R9.4: with no saved case the Pause Gate shows and there is no Resume_Choice', () => {
  const map = new Map<string, string>();
  const storage: KeyValueStorage = {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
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
  expect(allText(root)).toContain(text('gate.question.title'));
  expect(allText(root)).not.toContain(text('ritual.resume.title'));
});
