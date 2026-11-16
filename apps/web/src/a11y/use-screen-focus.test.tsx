// inclusive-ui R3.3 (task 6.1): focus moves to the screen heading when the screen changes, never on the first render.
// No DOM library exists in this project, so the test runs the hook through a tiny stand-in for React's ref and effect
// hooks: refs and effect deps are kept per call position across renders (as React keeps them for a mounted
// component), and an effect runs when its deps change. Refs that start as null point to a fake heading that counts
// focus calls. The hook under test runs for real. The announcement text is checked in e2e/inclusive.spec.ts.
// Assumption, reported to the owner: useScreenFocus(screenId: string) returns the ref for the h2.
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, test, vi } from 'vitest';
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
