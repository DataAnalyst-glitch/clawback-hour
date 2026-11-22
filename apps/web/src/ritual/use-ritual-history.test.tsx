// ui-calm-polish task 1.8 (R9.3, R9.11): the hook that runs the history plan with window.history and popstate.
// Expected RED until task 3.9 (use-ritual-history.ts is missing).
// Hook contract picked here (design.md names the file and the behaviour, not the signature):
//   useRitualHistory({ load, stepIds, view, maxIndex, onShow }): void
//     load: string      the per-load id (the caller makes it once per page load)
//     stepIds           pack order
//     view: NavView     the view on show now (type from ./nav-history, see nav-history.prop.test.ts)
//     maxIndex: number  maxViewIndex, used to clamp a pop
//     onShow(view)      called with the view a pop to a current-load entry names
//   It reads window.history and window.addEventListener('popstate', ...) only inside effects, never at render, and does
//   nothing when window.history or window.addEventListener is missing. It never calls history.back, history.go or
//   event.preventDefault (the owner decision: the first screen is not intercepted).
// A fake History and a popstate source replace the browser. The real hook runs in the stand-in renderer.
import { createElement } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { MiniRoot } from './mini-render.testkit';
import type { NavView } from './nav-history';
import { useRitualHistory } from './use-ritual-history';

vi.mock('react', async (importOriginal) => {
  const kit = await import('./mini-render.testkit');
  return kit.withMiniHooks(await importOriginal<typeof import('react')>());
});

const IDS = ['s-one', 's-two', 's-three', 's-four'] as const;
const LOAD = 'load-A';

interface Fake {
  state: unknown;
  readonly pushes: unknown[];
  readonly replaces: unknown[];
  moves: number;
  readonly listeners: Map<string, (event: unknown) => void>;
  removed: string[];
}

function install(options: { readonly history?: boolean; readonly listen?: boolean } = {}): Fake {
  const fake: Fake = {
    state: null,
    pushes: [],
    replaces: [],
    moves: 0,
    listeners: new Map(),
    removed: [],
  };
  const history = {
    get state() {
      return fake.state;
    },
    pushState: (state: unknown) => {
      fake.pushes.push(state);
      fake.state = state;
    },
    replaceState: (state: unknown) => {
      fake.replaces.push(state);
      fake.state = state;
    },
    back: () => {
      fake.moves += 1;
    },
    go: () => {
      fake.moves += 1;
    },
    forward: () => {
      fake.moves += 1;
    },
  };
  const win: Record<string, unknown> = {};
  if (options.history !== false) win['history'] = history;
  if (options.listen !== false) {
    win['addEventListener'] = (type: string, fn: (event: unknown) => void) => {
      fake.listeners.set(type, fn);
    };
    win['removeEventListener'] = (type: string) => {
      fake.removed.push(type);
    };
  }
  vi.stubGlobal('window', win);
  return fake;
}

interface Props {
  view: NavView;
  maxIndex: number;
  readonly shown: NavView[];
}
const holder: { props: Props } = { props: { view: { kind: 'before' }, maxIndex: 0, shown: [] } };

function Probe() {
  useRitualHistory({
    load: LOAD,
    stepIds: IDS,
    view: holder.props.view,
    maxIndex: holder.props.maxIndex,
    onShow: (view: NavView) => {
      holder.props.shown.push(view);
    },
  });
  return null;
}

function mount(view: NavView, maxIndex = 3): MiniRoot {
  holder.props = { view, maxIndex, shown: [] };
  const root = new MiniRoot(() => createElement(Probe));
  root.mount();
  return root;
}
function go(root: MiniRoot, view: NavView): void {
  holder.props.view = view;
  root.invalidate();
}
function step(index: number): NavView {
  return { kind: 'step', index, id: IDS[index] ?? '' };
}
function pop(fake: Fake, state: unknown): { prevented: number } {
  const seen = { prevented: 0 };
  fake.listeners.get('popstate')?.({
    state,
    preventDefault: () => {
      seen.prevented += 1;
    },
  });
  return seen;
}

beforeEach(() => {
  holder.props = { view: { kind: 'before' }, maxIndex: 0, shown: [] };
});
afterEach(() => {
  vi.unstubAllGlobals();
});

test('ui-calm-polish R9.11: the screens before the Ritual and step 1 add no entry', () => {
  const fake = install();
  const root = mount({ kind: 'before' });
  go(root, step(0));
  go(root, { kind: 'before' });
  expect(fake.pushes).toEqual([]);
  expect(fake.replaces).toEqual([]);
});

test('ui-calm-polish R9.3: step 2 and later push one entry each; the first push tags step 1 with one replace', () => {
  const fake = install();
  const root = mount({ kind: 'before' });
  go(root, step(0));
  go(root, step(1));
  go(root, step(2));
  go(root, { kind: 'after', name: 'card' });
  expect(fake.replaces).toEqual([{ cb: 1, load: LOAD, key: `step:${IDS[0]}` }]);
  expect(fake.pushes).toEqual([
    { cb: 1, load: LOAD, key: `step:${IDS[1]}` },
    { cb: 1, load: LOAD, key: `step:${IDS[2]}` },
    { cb: 1, load: LOAD, key: 'card' },
  ]);
});

test('ui-calm-polish R9.3: a reload that continues at step 3 pushes one entry and has no earlier step to tag', () => {
  const fake = install();
  const root = mount({ kind: 'before' });
  go(root, step(2));
  expect(fake.pushes).toEqual([{ cb: 1, load: LOAD, key: `step:${IDS[2]}` }]);
  expect(fake.replaces).toEqual([]);
});

test('ui-calm-polish R9.3: a pop to a current-load entry shows the view named by its key', () => {
  const fake = install();
  const root = mount({ kind: 'before' });
  go(root, step(0));
  go(root, step(1));
  go(root, step(2));
  const seen = pop(fake, { cb: 1, load: LOAD, key: `step:${IDS[1]}` });
  expect(holder.props.shown).toEqual([step(1)]);
  expect(seen.prevented).toBe(0);
  expect(fake.moves).toBe(0);
});

test('ui-calm-polish R9.3: a pop to a step beyond the reachable range is clamped', () => {
  const fake = install();
  const root = mount({ kind: 'before' }, 1);
  go(root, step(0));
  go(root, step(1));
  pop(fake, { cb: 1, load: LOAD, key: `step:${IDS[3]}` });
  expect(holder.props.shown).toEqual([step(1)]);
});

test('ui-calm-polish R9.3: a pop to an entry from an earlier load, or with no app state, is ignored', () => {
  const fake = install();
  const root = mount({ kind: 'before' });
  go(root, step(0));
  go(root, step(1));
  pop(fake, { cb: 1, load: 'load-OLD', key: `step:${IDS[0]}` });
  pop(fake, null);
  pop(fake, {});
  pop(fake, { cb: 1, load: LOAD, key: '__proto__' });
  expect(holder.props.shown).toEqual([]);
  expect(fake.pushes).toHaveLength(1);
});

test('ui-calm-polish R9.11: nothing is intercepted at the first screen (no back, no go, no preventDefault, no entry)', () => {
  const fake = install();
  mount(step(0));
  const seen = pop(fake, null);
  expect(seen.prevented).toBe(0);
  expect(fake.moves).toBe(0);
  expect(fake.pushes).toEqual([]);
  expect(fake.replaces).toEqual([]);
  expect(holder.props.shown).toEqual([]);
});

test('ui-calm-polish R9.3: the hook does nothing when history is missing (no crash, no listener use needed)', () => {
  install({ history: false });
  const root = mount({ kind: 'before' });
  expect(() => {
    go(root, step(1));
    go(root, { kind: 'after', name: 'seal' });
  }).not.toThrow();
});

test('ui-calm-polish R9.3: the hook does nothing when there is no window at all', () => {
  vi.stubGlobal('window', undefined);
  const root = mount({ kind: 'before' });
  expect(() => {
    go(root, step(1));
  }).not.toThrow();
});

test('ui-calm-polish R9.3: the hook does nothing when addEventListener is missing', () => {
  const fake = install({ listen: false });
  const root = mount({ kind: 'before' });
  expect(() => {
    go(root, step(0));
    go(root, step(1));
  }).not.toThrow();
  expect(fake.moves).toBe(0);
});
