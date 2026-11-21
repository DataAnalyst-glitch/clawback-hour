// ui-final-polish task 1.1 (R1.1 to R1.5): Properties 2 (state part), 10 and 11, and the Home, Resume and Gate
// examples, through the real HeroApp in the stand-in renderer (ritual/mini-render.testkit.ts) with in-memory storage.
// Expected RED until tasks 3.1 and 3.3 (no top bar, no Home flag, the Check screen still draws gate.check.back).
// Contract (design.md C1): HeroApp draws <nav class="top-bar"> above the screen. Its buttons are named by the text
// ritual.nav.back and nav.bar.home. Home sets a web-state flag only: with a saved case the Resume_Choice shows,
// otherwise the Gate. It never calls setItem or removeItem. A popstate view change, Continue and a confirmed new case
// clear the flag. Back does what Phone_Back does (history.back() when an earlier entry exists). After every Home, Back
// and Phone_Back, focus moves to the new screen heading (a tabIndex -1 h2, focused through its ref).
// A small fake browser holds the history entries and fires popstate; the stand-in renderer has no real DOM.
import * as fc from 'fast-check';
import { createElement } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { HeroApp } from './hero-app';
import { CATALOGS } from './i18n/catalogs';
import { createTranslator } from './i18n/translate';
import { CASE_STORAGE_KEY, saveCase, type KeyValueStorage } from './ritual/case-store';
import {
  allText,
  buttonsLabelled,
  findAll,
  MiniRoot,
  textOf,
  type HostNode,
} from './ritual/mini-render.testkit';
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
const STEP_IDS = CONTEXT.init.config.steps.map((entry) => entry.id);
const TOTAL = STEP_IDS.length;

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

function frontierId(k: number): string {
  const next = sessionView(prefixSession(k)).next;
  if (next === null) throw new Error(`no frontier step after ${String(k)} steps`);
  return next.id;
}

// ---- the fake browser -------------------------------------------------------------------------------------------
type PopListener = (event: { readonly state?: unknown }) => void;

class FakeBrowser {
  entries: unknown[] = [null];
  index = 0;
  private readonly listeners = new Set<PopListener>();
  /** Set by stage(); history.back() fires popstate inside this root's act, like back(root). */
  root: MiniRoot | null = null;
  readonly history = {
    /** Like a real history.back(): asynchronous. One entry back, then popstate; a no-op at the first entry. */
    back: (): void => {
      queueMicrotask(() => {
        const root = this.root;
        if (root !== null) this.back(root);
      });
    },
    pushState: (state: unknown): void => {
      this.entries.splice(this.index + 1);
      this.entries.push(state);
      this.index += 1;
    },
    replaceState: (state: unknown): void => {
      this.entries[this.index] = state;
    },
  };
  addEventListener = (type: string, listener: PopListener): void => {
    if (type === 'popstate') this.listeners.add(listener);
  };
  removeEventListener = (type: string, listener: PopListener): void => {
    if (type === 'popstate') this.listeners.delete(listener);
  };
  /** Phone_Back: moves one entry back and fires popstate. Returns false when there is no earlier entry. */
  back(root: MiniRoot): boolean {
    if (this.index === 0) return false;
    this.index -= 1;
    const state = this.entries[this.index];
    root.act(() => {
      for (const listener of [...this.listeners]) listener({ state });
    });
    return true;
  }
}

interface Stage {
  readonly map: Map<string, string>;
  readonly writes: string[];
  readonly removes: string[];
  readonly root: MiniRoot;
  readonly browser: FakeBrowser;
}

function stage(saved: { readonly k: number } | null): Stage {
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
  if (saved !== null) expect(saveCase(storage, prefixSession(saved.k).log).ok).toBe(true);
  writes.length = 0;
  const browser = new FakeBrowser();
  vi.stubGlobal('window', {
    localStorage: storage,
    history: browser.history,
    addEventListener: browser.addEventListener,
    removeEventListener: browser.removeEventListener,
  });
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
  browser.root = root;
  root.mount();
  return { map, writes, removes, root, browser };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

// ---- tree helpers -----------------------------------------------------------------------------------------------
function barNode(root: MiniRoot): HostNode | undefined {
  return findAll(root.tree, (n) => {
    const className = n.props['className'];
    return (
      n.tag === 'nav' && typeof className === 'string' && className.split(/\s+/).includes('top-bar')
    );
  })[0];
}
function barButton(root: MiniRoot, label: string): HostNode | undefined {
  const bar = barNode(root);
  if (bar === undefined) return undefined;
  return findAll(bar.children, (n) => n.tag === 'button' && textOf(n).trim() === label)[0];
}
function tap(root: MiniRoot, node: HostNode): void {
  const handler = node.props['onClick'];
  if (typeof handler !== 'function') throw new Error('the button has no onClick');
  root.act(() => {
    (handler as () => void)();
  });
}
function tapBar(root: MiniRoot, label: string): void {
  const node = barButton(root, label);
  if (node === undefined) throw new Error(`no top bar button "${label}"`);
  tap(root, node);
}
function tapButton(root: MiniRoot, label: string): void {
  const found = buttonsLabelled(root, label);
  if (found.length !== 1)
    throw new Error(`expected one button "${label}", found ${String(found.length)}`);
  const node = found[0];
  if (node !== undefined) tap(root, node);
}
function stepHeading(root: MiniRoot, id: string): boolean {
  return findAll(root.tree, (n) => n.props['id'] === `step-${id}-title`).length > 0;
}
function headingNodes(root: MiniRoot): HostNode[] {
  return findAll(root.tree, (n) => n.tag === 'h2' && n.props['tabIndex'] === -1);
}
function headingText(root: MiniRoot): string {
  return headingNodes(root).map(textOf).join('|');
}
function focusSnapshot(root: MiniRoot): Map<string, number> {
  return new Map(headingNodes(root).map((n) => [n.path, root.fake(n.path)?.focusCalls ?? 0]));
}
function focusMoved(root: MiniRoot, before: Map<string, number>): boolean {
  return headingNodes(root).some(
    (n) => (root.fake(n.path)?.focusCalls ?? 0) > (before.get(n.path) ?? 0),
  );
}
async function settled(root: MiniRoot): Promise<void> {
  await vi.waitFor(() => {
    expect(headingNodes(root).length).toBeGreaterThan(0);
  });
}

const BACK = (): string => text('ritual.nav.back');
const HOME = (): string => text('nav.bar.home');
const CONTINUE = (): string => text('ritual.resume.continue');

// ---- examples ---------------------------------------------------------------------------------------------------
test('ui-final-polish R1.1: the top bar is drawn on the Gate, on the Resume_Choice and on a step', async () => {
  const gate = stage(null);
  expect(barNode(gate.root)).toBeDefined();
  expect(allText(gate.root)).toContain(text('gate.question.title'));
  vi.unstubAllGlobals();

  const resume = stage({ k: 2 });
  expect(barNode(resume.root)).toBeDefined();
  expect(allText(resume.root)).toContain(text('ritual.resume.title'));
  tapButton(resume.root, CONTINUE());
  await vi.waitFor(() => {
    expect(stepHeading(resume.root, frontierId(2))).toBe(true);
  });
  expect(barNode(resume.root)).toBeDefined();
});

test('ui-final-polish R1.2: Back is hidden on the Gate and on the Resume_Choice; Home stays', () => {
  const gate = stage(null);
  expect(barButton(gate.root, BACK())).toBeUndefined();
  expect(barButton(gate.root, HOME())).toBeDefined();
  vi.unstubAllGlobals();
  const resume = stage({ k: 2 });
  expect(barButton(resume.root, BACK())).toBeUndefined();
  expect(barButton(resume.root, HOME())).toBeDefined();
});

test('ui-final-polish R1.3: Home with a saved case shows the Resume_Choice and writes nothing', async () => {
  const { root, map, writes, removes } = stage({ k: 3 });
  const savedText = map.get(CASE_STORAGE_KEY);
  tapButton(root, CONTINUE());
  await vi.waitFor(() => {
    expect(stepHeading(root, frontierId(3))).toBe(true);
  });
  tapBar(root, HOME());
  expect(allText(root)).toContain(text('ritual.resume.title'));
  expect(buttonsLabelled(root, CONTINUE())).toHaveLength(1);
  expect(writes).toEqual([]);
  expect(removes).toEqual([]);
  expect(map.get(CASE_STORAGE_KEY)).toBe(savedText);
});

test('ui-final-polish R1.3: Home with no saved case shows the Gate, from the start screen and from the Check screen', async () => {
  const first = stage(null);
  tapButton(first.root, text('gate.answer.yes'));
  expect(allText(first.root)).not.toContain(text('gate.question.title'));
  tapBar(first.root, HOME());
  expect(allText(first.root)).toContain(text('gate.question.title'));
  expect(allText(first.root)).not.toContain(text('ritual.resume.title'));
  expect(first.writes).toEqual([]);
  expect(first.removes).toEqual([]);
  vi.unstubAllGlobals();

  const second = stage(null);
  tapButton(second.root, text('gate.answer.no'));
  await vi.waitFor(() => {
    expect(allText(second.root)).toContain(text('gate.check.title'));
  });
  tapBar(second.root, HOME());
  expect(allText(second.root)).toContain(text('gate.question.title'));
  expect(second.writes).toEqual([]);
  expect(second.removes).toEqual([]);
});

test('ui-final-polish R1.1: the Check screen no longer renders gate.check.back; the one Back is in the top bar', async () => {
  const { root } = stage(null);
  tapButton(root, text('gate.answer.no'));
  await vi.waitFor(() => {
    expect(allText(root)).toContain(text('gate.check.title'));
  });
  // gate.check.back and ritual.nav.back read the same ("Back"), so count: one button, and it is inside the bar.
  const label = text('gate.check.back');
  expect(buttonsLabelled(root, label)).toHaveLength(1);
  expect(barButton(root, label)).toBeDefined();
  expect(allText(root)).toContain(text('nav.bar.check'));
});

test('ui-final-polish R1.5: Back on the Check screen returns to the Gate', async () => {
  const { root } = stage(null);
  tapButton(root, text('gate.answer.no'));
  await vi.waitFor(() => {
    expect(allText(root)).toContain(text('gate.check.title'));
  });
  tapBar(root, BACK());
  await vi.waitFor(() => {
    expect(allText(root)).toContain(text('gate.question.title'));
  });
});

test('ui-final-polish R1.3: a popstate view change clears the Home flag', async () => {
  const { root, browser } = stage({ k: 4 });
  tapButton(root, CONTINUE());
  await vi.waitFor(() => {
    expect(stepHeading(root, frontierId(4))).toBe(true);
  });
  tapBar(root, BACK());
  await vi.waitFor(() => {
    expect(stepHeading(root, STEP_IDS[3] ?? '')).toBe(true);
  });
  // The bar's Back only rewrites the entry (owner decision 3). Going forward again pushes one in-app entry below
  // the step on show, so Phone_Back has an in-app entry to pop to.
  tapButton(root, text('ritual.nav.forward'));
  await vi.waitFor(() => {
    expect(stepHeading(root, frontierId(4))).toBe(true);
  });
  tapBar(root, HOME());
  expect(allText(root)).toContain(text('ritual.resume.title'));
  expect(browser.index).toBeGreaterThanOrEqual(2);
  expect(browser.back(root)).toBe(true);
  await vi.waitFor(() => {
    expect(allText(root)).not.toContain(text('ritual.resume.title'));
    expect(headingNodes(root).length).toBeGreaterThan(0);
  });
});

test('ui-final-polish R1.3: Continue after Home returns to the screen the person left', async () => {
  for (const [k, backs] of [
    [3, 0],
    [3, 1],
    [TOTAL - 1, 1],
  ] as const) {
    const { root } = stage({ k });
    tapButton(root, CONTINUE());
    await vi.waitFor(() => {
      expect(stepHeading(root, frontierId(k))).toBe(true);
    });
    for (let i = 0; i < backs; i += 1) tapBar(root, BACK());
    const leftOn = headingText(root);
    expect(leftOn).not.toBe('');
    tapBar(root, HOME());
    expect(allText(root)).toContain(text('ritual.resume.title'));
    tapButton(root, CONTINUE());
    await vi.waitFor(() => {
      expect(headingText(root)).toBe(leftOn);
    });
    vi.unstubAllGlobals();
  }
});

test('ui-final-polish R1.3: a confirmed new case clears the Home flag and shows the Gate', () => {
  const { root, map } = stage({ k: 2 });
  tapBar(root, HOME());
  tapButton(root, text('ritual.newCase.cta'));
  tapButton(root, text('ritual.newCase.confirm'));
  expect(map.has(CASE_STORAGE_KEY)).toBe(false);
  expect(allText(root)).toContain(text('gate.question.title'));
  expect(allText(root)).not.toContain(text('ritual.resume.title'));
});

// ---- Property 2 (state part) ------------------------------------------------------------------------------------
type Op = 'home' | 'back' | 'continue' | 'popstate';
const OPS: readonly Op[] = ['home', 'back', 'continue', 'popstate'];

function applyOp(s: Stage, op: Op): boolean {
  if (op === 'popstate') return s.browser.back(s.root);
  if (op === 'continue') {
    if (buttonsLabelled(s.root, CONTINUE()).length !== 1) return false;
    tapButton(s.root, CONTINUE());
    return true;
  }
  const node = barButton(s.root, op === 'home' ? HOME() : BACK());
  if (node === undefined) return false;
  tap(s.root, node);
  return true;
}

test('ui-final-polish R1.3: Feature: ui-final-polish, Property 2: Home, Back, Continue and popstate never change the stored case', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: TOTAL }),
      fc.array(fc.constantFrom(...OPS), { maxLength: 8 }),
      (k, ops) => {
        const s = stage({ k });
        const before = s.map.get(CASE_STORAGE_KEY);
        for (const op of ops) applyOp(s, op);
        expect(s.map.get(CASE_STORAGE_KEY)).toBe(before);
        expect(s.writes).toEqual([]);
        expect(s.removes).toEqual([]);
        vi.unstubAllGlobals();
      },
    ),
    fcConfig<[number, Op[]]>({
      examples: [
        [0, []],
        [0, ['home', 'continue']],
        [3, ['continue', 'back', 'home', 'continue']],
        [3, ['continue', 'back', 'home', 'popstate']],
        [TOTAL, ['home', 'home', 'continue', 'back', 'popstate']],
        [2, ['popstate', 'back', 'continue', 'home', 'home']],
      ],
    }),
  );
}, 120_000);

// ---- Property 10: Back matches Phone_Back -----------------------------------------------------------------------
interface TwoMoves {
  readonly root: MiniRoot;
  readonly browser: FakeBrowser;
  readonly hadEarlier: boolean;
  readonly heading: string;
}

async function twoMoves(k: number, second: 'bar' | 'phone'): Promise<TwoMoves> {
  const s = stage({ k });
  tapButton(s.root, CONTINUE());
  await vi.waitFor(() => {
    expect(stepHeading(s.root, frontierId(k))).toBe(true);
  });
  tapBar(s.root, BACK());
  await settled(s.root);
  // An earlier IN-APP entry: the page that was open before the app (state null) is not one (owner decision 3).
  const hadEarlier = s.browser.entries.slice(0, s.browser.index).some((entry) => entry !== null);
  if (second === 'bar') tapBar(s.root, BACK());
  else if (hadEarlier) s.browser.back(s.root);
  await settled(s.root);
  return { root: s.root, browser: s.browser, hadEarlier, heading: headingText(s.root) };
}

test('ui-final-polish R1.5: Feature: ui-final-polish, Property 10: Back lands where Phone_Back lands', async () => {
  await fc.assert(
    fc.asyncProperty(fc.integer({ min: 2, max: Math.max(2, TOTAL - 1) }), async (k) => {
      const viaBar = await twoMoves(k, 'bar');
      const barIndex = viaBar.browser.index;
      const barLength = viaBar.browser.entries.length;
      vi.unstubAllGlobals();
      const viaPhone = await twoMoves(k, 'phone');
      if (viaPhone.hadEarlier) {
        expect(viaBar.heading).toBe(viaPhone.heading);
        expect(barIndex).toBe(viaPhone.browser.index);
        expect(barLength).toBe(viaPhone.browser.entries.length);
      } else {
        // No earlier entry: Back uses the direct handler, one step earlier (design C1 table).
        expect(stepHeading(viaBar.root, STEP_IDS[k - 2] ?? '')).toBe(true);
      }
      vi.unstubAllGlobals();
    }),
    fcConfig<[number]>({ examples: [[2], [3], [Math.max(2, TOTAL - 1)]] }),
  );
}, 120_000);

// ---- Property 11: focus follows navigation ----------------------------------------------------------------------
type Nav = 'home' | 'back' | 'phone';
const NAVS: readonly Nav[] = ['home', 'back', 'phone'];

test('ui-final-polish R1.5: Feature: ui-final-polish, Property 11: after Home, Back and Phone_Back focus is on the new heading', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.integer({ min: 1, max: TOTAL - 1 }),
      fc.array(fc.constantFrom(...NAVS), { minLength: 1, maxLength: 6 }),
      async (k, navs) => {
        const s = stage({ k });
        tapButton(s.root, CONTINUE());
        await vi.waitFor(() => {
          expect(stepHeading(s.root, frontierId(k))).toBe(true);
        });
        for (const nav of navs) {
          const textBefore = headingText(s.root);
          const focusBefore = focusSnapshot(s.root);
          let moved: boolean;
          if (nav === 'phone') moved = s.browser.back(s.root);
          else {
            const node = barButton(s.root, nav === 'home' ? HOME() : BACK());
            moved = node !== undefined;
            if (node !== undefined) tap(s.root, node);
          }
          if (!moved) continue;
          await settled(s.root);
          if (headingText(s.root) !== textBefore) {
            expect(focusMoved(s.root, focusBefore), `${nav}: ${headingText(s.root)}`).toBe(true);
          }
          // After Home with a saved case, Continue is the next navigation in the same run.
          if (buttonsLabelled(s.root, CONTINUE()).length === 1) {
            const beforeContinue = focusSnapshot(s.root);
            const left = headingText(s.root);
            tapButton(s.root, CONTINUE());
            await settled(s.root);
            if (headingText(s.root) !== left) expect(focusMoved(s.root, beforeContinue)).toBe(true);
          }
        }
        vi.unstubAllGlobals();
      },
    ),
    fcConfig<[number, Nav[]]>({
      examples: [
        [1, ['home']],
        [3, ['back', 'home']],
        [3, ['back', 'phone']],
        [TOTAL - 1, ['back', 'back', 'home', 'phone']],
      ],
    }),
  );
}, 120_000);

// ---- owner decisions 3 and 4 (fix round) --------------------------------------------------------------------------
test('ui-final-polish R1.5: Back twice from a reloaded step never moves forward and adds no history entry', async () => {
  const { root, browser } = stage({ k: 4 });
  tapButton(root, CONTINUE());
  await vi.waitFor(() => {
    expect(stepHeading(root, frontierId(4))).toBe(true);
  });
  const lengthAfterContinue = browser.entries.length;
  tapBar(root, BACK());
  await vi.waitFor(() => {
    expect(stepHeading(root, STEP_IDS[3] ?? '')).toBe(true);
  });
  tapBar(root, BACK());
  await vi.waitFor(() => {
    expect(stepHeading(root, STEP_IDS[2] ?? '')).toBe(true);
  });
  // Direct Back only rewrites the entry on show: no pushState, so the entry count did not grow.
  expect(browser.entries.length).toBe(lengthAfterContinue);
});

test('ui-final-polish R1.1: Home from a country preview resets the country to India and shows the Gate', async () => {
  const { root } = stage(null);
  const radio = findAll(
    root.tree,
    (n) => n.tag === 'input' && n.props['type'] === 'radio' && n.props['value'] === 'US',
  )[0];
  const onChange = radio?.props['onChange'];
  if (typeof onChange !== 'function') throw new Error('no United States radio in the picker');
  root.act(() => {
    (onChange as (event?: unknown) => void)({ target: { value: 'US' } });
  });
  await vi.waitFor(() => {
    expect(buttonsLabelled(root, text('preview.back'))).toHaveLength(1);
  });
  tapBar(root, HOME());
  expect(allText(root)).toContain(text('gate.question.title'));
  expect(buttonsLabelled(root, text('preview.back'))).toHaveLength(0);
  const india = findAll(
    root.tree,
    (n) => n.tag === 'input' && n.props['type'] === 'radio' && n.props['value'] === 'IN',
  )[0];
  expect(india?.props['checked']).toBe(true);
});
