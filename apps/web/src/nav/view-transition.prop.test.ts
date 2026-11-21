// ui-final-polish task 1.7 (R8.1, R8.2): Feature: ui-final-polish, Property 7: A transition runs only when allowed,
// and the update runs once. Expected RED until task 3.6 (./view-transition does not exist yet).
// Contract (design.md C8): shouldAnimate({ supported, reducedMotion }) is supported && !reducedMotion. go(update) reads
// document.startViewTransition and matchMedia('(prefers-reduced-motion: reduce)') (both guarded). It calls update
// exactly once in every case and startViewTransition at most once. With no document or no matchMedia it makes a plain
// call. A rejected `finished` or `ready` promise is caught and dropped.
// **Validates: Requirements 8.1, 8.2**
import * as fc from 'fast-check';
import { afterEach, expect, test, vi, type Mock } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { go, shouldAnimate } from './view-transition';

afterEach(() => {
  vi.unstubAllGlobals();
});

// Factory-line edge values, used as rejection reasons: they must be dropped whatever they are.
const EDGE_REASONS: readonly unknown[] = [
  undefined,
  null,
  '',
  '__proto__',
  'constructor',
  'x'.repeat(10_000),
  '\u{1F47B}\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  Number.NaN,
  -0,
  Number.POSITIVE_INFINITY,
  Number.NEGATIVE_INFINITY,
  [],
  [[[[]]]],
  { '': 1 },
  JSON.parse('{"__proto__": {"constructor": 1}}') as unknown,
  new Error('boom'),
];

const PAIRS = [
  { supported: false, reducedMotion: false },
  { supported: false, reducedMotion: true },
  { supported: true, reducedMotion: false },
  { supported: true, reducedMotion: true },
] as const;

interface Env {
  readonly start: Mock<(callback: () => unknown) => unknown>;
  readonly update: Mock<() => void>;
}

/** Stubs document and matchMedia (on globalThis and on window) for one (supported, reducedMotion) pair. */
function setup(supported: boolean, reducedMotion: boolean, reason: unknown, rejects: boolean): Env {
  // The reason is any edge value on purpose (not always an Error): the app must drop it whatever it is.
  const anyReason = reason as Error;
  const start = vi.fn<(callback: () => unknown) => unknown>((callback) => {
    void callback();
    const finished = rejects ? Promise.reject(anyReason) : Promise.resolve();
    const ready = rejects ? Promise.reject(anyReason) : Promise.resolve();
    return { finished, ready, updateCallbackDone: Promise.resolve() };
  });
  const matchMedia = (query: string): { matches: boolean } => ({
    matches: query.includes('prefers-reduced-motion') && reducedMotion,
  });
  vi.stubGlobal('document', supported ? { startViewTransition: start } : {});
  vi.stubGlobal('matchMedia', matchMedia);
  vi.stubGlobal('window', { matchMedia });
  return { start, update: vi.fn<() => void>() };
}

async function settle(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

test('ui-final-polish R8.1, R8.2: shouldAnimate is supported && !reducedMotion for all four pairs', () => {
  fc.assert(
    fc.property(fc.boolean(), fc.boolean(), (supported, reducedMotion) => {
      expect(shouldAnimate({ supported, reducedMotion })).toBe(supported && !reducedMotion);
    }),
    fcConfig(),
  );
  for (const pair of PAIRS) {
    expect(shouldAnimate(pair)).toBe(pair.supported && !pair.reducedMotion);
  }
});

test('ui-final-polish R8.1, R8.2: go calls update exactly once and startViewTransition at most once, for every pair', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.boolean(),
      fc.boolean(),
      fc.constantFrom(...EDGE_REASONS),
      fc.boolean(),
      async (supported, reducedMotion, reason, rejects) => {
        const { start, update } = setup(supported, reducedMotion, reason, rejects);
        go(update);
        await settle();
        expect(update).toHaveBeenCalledTimes(1);
        expect(start.mock.calls.length).toBe(shouldAnimate({ supported, reducedMotion }) ? 1 : 0);
        vi.unstubAllGlobals();
      },
    ),
    fcConfig(),
  );
});

test('ui-final-polish R8.1: with support and no reduced motion, update runs inside the transition callback', () => {
  const { start, update } = setup(true, false, undefined, false);
  go(update);
  expect(start).toHaveBeenCalledTimes(1);
  expect(update).toHaveBeenCalledTimes(1);
});

test('ui-final-polish R8.2: with reduced motion set, the screen changes at once and no transition starts', () => {
  const { start, update } = setup(true, true, undefined, false);
  go(update);
  expect(update).toHaveBeenCalledTimes(1);
  expect(start).not.toHaveBeenCalled();
});

test('ui-final-polish R8.2: with no document at all, go makes one plain call', () => {
  vi.stubGlobal('document', undefined);
  vi.stubGlobal('window', undefined);
  vi.stubGlobal('matchMedia', undefined);
  const update = vi.fn<() => void>();
  expect(() => {
    go(update);
  }).not.toThrow();
  expect(update).toHaveBeenCalledTimes(1);
});

test('ui-final-polish R8.2: with a document that supports transitions but no matchMedia, go makes one plain call or one guarded call', () => {
  const start = vi.fn((callback: () => unknown) => {
    void callback();
    return { finished: Promise.resolve(), ready: Promise.resolve() };
  });
  vi.stubGlobal('document', { startViewTransition: start });
  vi.stubGlobal('window', {});
  vi.stubGlobal('matchMedia', undefined);
  const update = vi.fn<() => void>();
  expect(() => {
    go(update);
  }).not.toThrow();
  expect(update).toHaveBeenCalledTimes(1);
  expect(start.mock.calls.length).toBeLessThanOrEqual(1);
});

test('ui-final-polish R8.1: a rejected finished and ready promise is dropped, never left unhandled', async () => {
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown): void => {
    unhandled.push(reason);
  };
  process.on('unhandledRejection', onUnhandled);
  try {
    for (const reason of EDGE_REASONS) {
      const { update } = setup(true, false, reason, true);
      expect(() => {
        go(update);
      }).not.toThrow();
      expect(update).toHaveBeenCalledTimes(1);
      vi.unstubAllGlobals();
    }
    await settle();
    await settle();
  } finally {
    process.off('unhandledRejection', onUnhandled);
  }
  expect(unhandled).toEqual([]);
});

test('ui-final-polish R8.1: a transition whose callback runs later still runs update exactly once', async () => {
  const start = vi.fn((callback: () => unknown) => {
    queueMicrotask(() => {
      void callback();
    });
    return { finished: Promise.resolve(), ready: Promise.resolve() };
  });
  const matchMedia = (): { matches: boolean } => ({ matches: false });
  vi.stubGlobal('document', { startViewTransition: start });
  vi.stubGlobal('matchMedia', matchMedia);
  vi.stubGlobal('window', { matchMedia });
  const update = vi.fn<() => void>();
  go(update);
  await settle();
  expect(start).toHaveBeenCalledTimes(1);
  expect(update).toHaveBeenCalledTimes(1);
});
