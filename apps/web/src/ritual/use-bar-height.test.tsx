// ui-calm-polish R4.1 (task 1.4): useBarHeight writes the measured bar height to `--helpline-height` on `html`.
// The web project runs in node (no DOM library), so this test follows use-preferences.test.tsx: `document` and
// `ResizeObserver` are stand-ins made with vi.stubGlobal, and the effect hooks of React run at once inside
// renderToStaticMarkup, with their cleanup functions collected so the test can run them as an unmount.
// Assumptions, reported to the owner: ./use-bar-height exports useBarHeight(ref: { current: { offsetHeight: number } | null }): void;
// it writes with document.documentElement.style.setProperty and removes with style.removeProperty.
import { createElement, type EffectCallback } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useBarHeight } from './use-bar-height';

const cleanups = vi.hoisted((): (() => void)[] => []);

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  const run = (effect: EffectCallback): void => {
    const cleanup = effect();
    if (typeof cleanup === 'function') cleanups.push(cleanup);
  };
  return { ...actual, useLayoutEffect: run, useEffect: run };
});

const PROPERTY = '--helpline-height';

interface Stage {
  readonly values: Map<string, string>;
  readonly reads: () => number;
  readonly render: (height: number | null) => void;
  readonly setHeight: (height: number) => void;
}

function stage(): Stage {
  const values = new Map<string, string>();
  vi.stubGlobal('document', {
    documentElement: {
      style: {
        setProperty: (name: string, value: string) => {
          values.set(name, value);
        },
        removeProperty: (name: string) => {
          values.delete(name);
          return '';
        },
        getPropertyValue: (name: string) => values.get(name) ?? '',
      },
    },
  });
  let count = 0;
  let height = 0;
  const ref = {
    current: {
      get offsetHeight(): number {
        count += 1;
        return height;
      },
    },
  };
  const render = (next: number | null): void => {
    if (next === null) {
      height = 0;
      const empty = { current: null };
      renderToStaticMarkup(createElement(() => (useBarHeight(empty), createElement('i'))));
      return;
    }
    height = next;
    renderToStaticMarkup(createElement(() => (useBarHeight(ref), createElement('i'))));
  };
  const setHeight = (next: number): void => {
    height = next;
  };
  return { values, reads: () => count, render, setHeight };
}

function unmount(): void {
  for (const cleanup of cleanups.splice(0)) cleanup();
}

beforeEach(() => {
  cleanups.length = 0;
  // jsdom case of the design: no ResizeObserver, so the hook measures once.
  vi.stubGlobal('ResizeObserver', undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

test('ui-calm-polish R4.1: the measured height is written to --helpline-height', () => {
  const s = stage();
  s.render(96.4);
  expect(s.values.get(PROPERTY)).toBe('97px');
});

test('ui-calm-polish R4.1: the property is removed on unmount', () => {
  const s = stage();
  s.render(120);
  expect(s.values.get(PROPERTY)).toBe('120px');
  unmount();
  expect(s.values.has(PROPERTY)).toBe(false);
});

test('ui-calm-polish R4.1: without ResizeObserver the element is measured once', () => {
  const s = stage();
  s.render(80);
  expect(s.reads()).toBe(1);
});

test.each([0, -0, -5, Number.NaN, Number.POSITIVE_INFINITY])(
  'ui-calm-polish R4.1: a height of %s leaves the property unset, so the CSS fallback applies',
  (height) => {
    const s = stage();
    s.render(height);
    expect(s.values.has(PROPERTY)).toBe(false);
  },
);

test('ui-calm-polish R4.1: with no element yet nothing is written and nothing throws', () => {
  const s = stage();
  expect(() => {
    s.render(null);
  }).not.toThrow();
  expect(s.values.has(PROPERTY)).toBe(false);
});

test('ui-calm-polish R4.1: with ResizeObserver the element is observed and the observer is disconnected on unmount', () => {
  const s = stage();
  const observed: unknown[] = [];
  let disconnected = 0;
  class FakeObserver {
    observe(target: unknown): void {
      observed.push(target);
    }
    unobserve(): void {}
    disconnect(): void {
      disconnected += 1;
    }
  }
  vi.stubGlobal('ResizeObserver', FakeObserver);
  s.render(64);
  expect(observed).toHaveLength(1);
  unmount();
  expect(disconnected).toBe(1);
  expect(s.values.has(PROPERTY)).toBe(false);
});

test('ui-calm-polish R4.1: a change of data-input-focus on html re-measures the bar and the observer is disconnected on unmount', () => {
  const s = stage();
  const observed: { target: unknown; options: unknown }[] = [];
  let notify: () => void = () => undefined;
  let disconnected = 0;
  class FakeMutationObserver {
    constructor(callback: () => void) {
      notify = callback;
    }
    observe(target: unknown, options: unknown): void {
      observed.push({ target, options });
    }
    disconnect(): void {
      disconnected += 1;
    }
  }
  vi.stubGlobal('MutationObserver', FakeMutationObserver);
  s.render(160);
  expect(s.values.get(PROPERTY)).toBe('160px');
  expect(observed).toHaveLength(1);
  expect(observed[0]?.options).toEqual({ attributes: true, attributeFilter: ['data-input-focus'] });

  // The bar grows or shrinks with the flag; the callback measures again at once, with no frame in between.
  s.setHeight(72);
  notify();
  expect(s.values.get(PROPERTY)).toBe('72px');
  s.setHeight(160);
  notify();
  expect(s.values.get(PROPERTY)).toBe('160px');

  unmount();
  expect(disconnected).toBe(1);
  expect(s.values.has(PROPERTY)).toBe(false);
});
