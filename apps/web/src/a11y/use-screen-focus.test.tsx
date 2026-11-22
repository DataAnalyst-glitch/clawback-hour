// inclusive-ui R3.3 (task 6.1): focus moves to the screen heading when the screen changes, never on the first render.
// No DOM library exists in this project, so the test runs the hook through a tiny stand-in for React's ref and effect
// hooks: refs and effect deps are kept per call position across renders (as React keeps them for a mounted
// component), and an effect runs when its deps change. Refs that start as null point to a fake heading that counts
// focus calls. The hook under test runs for real. The announcement text is checked in e2e/inclusive.spec.ts.
// Assumption, reported to the owner: useScreenFocus(screenId: string) returns the ref for the h2.
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { AnnouncerProvider } from './announcer';
import { useScreenFocus } from './use-screen-focus';

const runtime = vi.hoisted(() => {
  const state = {
    refSlot: 0,
    effectSlot: 0,
    refs: [] as { current: unknown }[],
    deps: new Map<number, readonly unknown[] | undefined>(),
    cleanups: new Map<number, () => void>(),
    focusCalls: 0,
  };
  const heading = {
    focus: () => {
      state.focusCalls += 1;
    },
  };
  const useRef = (initial: unknown) => {
    const i = state.refSlot;
    state.refSlot += 1;
    const existing = state.refs[i];
    if (existing !== undefined) return existing;
    const made = { current: initial === null ? heading : initial };
    state.refs[i] = made;
    return made;
  };
  const useEffect = (effect: () => unknown, deps?: readonly unknown[]) => {
    const i = state.effectSlot;
    state.effectSlot += 1;
    const known = state.deps.has(i);
    const prev = state.deps.get(i);
    const changed =
      !known ||
      deps === undefined ||
      prev === undefined ||
      deps.length !== prev.length ||
      deps.some((v, k) => !Object.is(v, prev[k]));
    state.deps.set(i, deps);
    if (!changed) return;
    state.cleanups.get(i)?.();
    const cleanup = effect();
    if (typeof cleanup === 'function') state.cleanups.set(i, cleanup as () => void);
    else state.cleanups.delete(i);
  };
  const reset = () => {
    state.refSlot = 0;
    state.effectSlot = 0;
    state.refs = [];
    state.deps.clear();
    state.cleanups.clear();
    state.focusCalls = 0;
  };
  return { state, useRef, useEffect, reset };
});

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useRef: runtime.useRef,
    useEffect: runtime.useEffect,
    useLayoutEffect: runtime.useEffect,
  };
});

beforeEach(() => {
  runtime.reset();
});

function Probe({ id }: { readonly id: string }) {
  const ref = useScreenFocus(id);
  return createElement('h2', { ref, tabIndex: -1 }, id);
}

function render(id: string): string {
  runtime.state.refSlot = 0;
  runtime.state.effectSlot = 0;
  return renderToStaticMarkup(createElement(AnnouncerProvider, null, createElement(Probe, { id })));
}

test('inclusive-ui R3.3: the first render never moves focus (the page load keeps its own start)', () => {
  render('gate');
  expect(runtime.state.focusCalls).toBe(0);
});

test('inclusive-ui R3.3: a render with the same screen id does not move focus again', () => {
  render('gate');
  render('gate');
  render('gate');
  expect(runtime.state.focusCalls).toBe(0);
});

test('inclusive-ui R3.3: a new screen id moves focus to the heading once', () => {
  render('gate');
  render('check');
  expect(runtime.state.focusCalls).toBe(1);
  render('check');
  expect(runtime.state.focusCalls).toBe(1);
  render('check-stop');
  expect(runtime.state.focusCalls).toBe(2);
});

test('inclusive-ui R3.3: the heading is an h2 with tabindex -1', () => {
  const markup = render('gate');
  expect(markup).toContain('<h2 tabindex="-1">gate</h2>');
});

const ID_EDGE: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '\u{1F680}',
  '\u0C24\u0C46',
  'p'.repeat(100_000),
  'gate',
  'step',
];

test('inclusive-ui R3.3: for any sequence of screen ids, focus moves once per change and never on the first', () => {
  fc.assert(
    fc.property(
      fc.array(fc.oneof(fc.constantFrom(...ID_EDGE), fc.string({ maxLength: 6 })), {
        minLength: 1,
        maxLength: 15,
      }),
      (ids) => {
        runtime.reset();
        for (const id of ids) render(id);
        let changes = 0;
        for (let i = 1; i < ids.length; i += 1) if (ids[i] !== ids[i - 1]) changes += 1;
        expect(runtime.state.focusCalls).toBe(changes);
      },
    ),
    fcConfig(),
  );
}, 60_000);

// ui-calm-polish task 1.8 (R9.7): after focus moves to the new heading the page scrolls to the top, once per screen
// change, never on the first render, and never when window.scrollTo is missing (the test project has no DOM).
// Expected RED until task 3.15 (useScreenFocus has no scroll yet). The stand-in window is set per test.
afterEach(() => {
  vi.unstubAllGlobals();
});

function stubScroll(): { readonly calls: { args: unknown[]; focusAtCall: number }[] } {
  const calls: { args: unknown[]; focusAtCall: number }[] = [];
  vi.stubGlobal('window', {
    scrollTo: (...args: unknown[]) => {
      calls.push({ args, focusAtCall: runtime.state.focusCalls });
    },
  });
  return { calls };
}

test('ui-calm-polish R9.7: the first render does not scroll, a new screen id scrolls to (0, 0) after focus', () => {
  const { calls } = stubScroll();
  render('step:a');
  expect(calls).toEqual([]);
  render('step:b');
  expect(calls).toHaveLength(1);
  expect(calls[0]?.args).toEqual([0, 0]);
  expect(calls[0]?.focusAtCall).toBe(1);
});

test('ui-calm-polish R9.7: the same screen id does not scroll again, and the scroll is instant (no options object)', () => {
  const { calls } = stubScroll();
  render('step:a');
  render('step:a');
  render('step:b');
  render('step:b');
  expect(calls).toHaveLength(1);
  expect(calls[0]?.args).toHaveLength(2);
});

test('ui-calm-polish R9.7: with no window.scrollTo the hook still moves focus and does not throw', () => {
  vi.stubGlobal('window', {});
  render('step:a');
  expect(() => render('step:b')).not.toThrow();
  expect(runtime.state.focusCalls).toBe(1);
});

test('ui-calm-polish R9.7: for any sequence of screen ids the scroll count equals the focus count', () => {
  fc.assert(
    fc.property(
      fc.array(fc.oneof(fc.constantFrom(...ID_EDGE), fc.string({ maxLength: 6 })), {
        minLength: 1,
        maxLength: 15,
      }),
      (ids) => {
        runtime.reset();
        const { calls } = stubScroll();
        for (const id of ids) render(id);
        expect(calls).toHaveLength(runtime.state.focusCalls);
        calls.forEach((call, index) => {
          expect(call.args).toEqual([0, 0]);
          expect(call.focusAtCall).toBe(index + 1);
        });
      },
    ),
    fcConfig(),
  );
}, 60_000);
