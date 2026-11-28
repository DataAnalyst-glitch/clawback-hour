// smoke-fixes R1.1, R1.3, R1.5, R1.6 (D144 a): the on-device warm-up uses only the browser LanguageModel API.
// The host is a fake object, so no real browser API, no network and no Firebase code is involved.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { warmHelper } from '../ritual/ai-ports';
import { DEVICE_LANGUAGES } from './firebase-runtime';
import { createDeviceWarmer, WARM_LANGUAGES } from './warm-device';

interface FakeSession {
  destroyed: number;
  destroy(): void;
}

interface FakeHost {
  readonly LanguageModel: {
    availability(options: unknown): PromiseLike<string>;
    create(options: unknown): PromiseLike<FakeSession>;
  };
  readonly created: FakeSession[];
  readonly availabilityCalls: unknown[];
  readonly createCalls: unknown[];
  /** Finishes every create call that is being held. */
  finish(): void;
}

/**
 * A rejection with any reason at all, as a browser API may give (the reason is not always an Error).
 * An Error is rejected with Promise.reject. Any other reason is rejected through a thenable, so the
 * rejection still reaches the awaiting code with the same reason.
 */
function rejectWith(reason: unknown): PromiseLike<never> {
  if (reason instanceof Error) return Promise.reject(reason);
  const thenable: PromiseLike<never> = {
    then(_onFulfilled, onRejected) {
      if (typeof onRejected === 'function') onRejected(reason);
      return thenable;
    },
  };
  return thenable;
}

// createFails wraps the reason, so "reject with undefined" is told apart from "do not fail".
function fakeHost(
  state: string | (() => Promise<string>),
  options: { hold?: boolean; createFails?: { readonly reason: unknown } } = {},
): FakeHost {
  const created: FakeSession[] = [];
  const availabilityCalls: unknown[] = [];
  const createCalls: unknown[] = [];
  const held: (() => void)[] = [];
  const make = (): FakeSession => {
    const session: FakeSession = {
      destroyed: 0,
      destroy() {
        session.destroyed += 1;
      },
    };
    created.push(session);
    return session;
  };
  return {
    LanguageModel: {
      availability(opts) {
        availabilityCalls.push(opts);
        return typeof state === 'string' ? Promise.resolve(state) : state();
      },
      create(opts) {
        createCalls.push(opts);
        if (options.createFails !== undefined) return rejectWith(options.createFails.reason);
        if (options.hold === true) {
          return new Promise<FakeSession>((resolve) => {
            held.push(() => {
              resolve(make());
            });
          });
        }
        return Promise.resolve(make());
      },
    },
    created,
    availabilityCalls,
    createCalls,
    finish() {
      for (const release of held.splice(0)) release();
    },
  };
}

test('smoke-fixes R1.1: when the model is available, one session is created in the background', async () => {
  const host = fakeHost('available');
  const warmer = createDeviceWarmer(host);
  expect(await warmer.warm()).toEqual({ ok: true });
  expect(host.createCalls).toHaveLength(1);
  expect(host.created).toHaveLength(1);
  expect(host.created[0]?.destroyed).toBe(0);
});

test('smoke-fixes R1.1: the warm-up asks with the same English languages the helper uses', () => {
  expect(WARM_LANGUAGES).toEqual(DEVICE_LANGUAGES);
});

test('smoke-fixes R1.1 R1.6: no session is created unless the answer is exactly "available" (no download is started)', async () => {
  for (const state of ['downloadable', 'downloading', 'unavailable', '', 'AVAILABLE', 'yes']) {
    const host = fakeHost(state);
    expect(await createDeviceWarmer(host).warm()).toEqual({ ok: false, code: 'E-AI-NO-DEVICE' });
    expect(host.createCalls, state).toHaveLength(0);
  }
});

test('smoke-fixes R1.5: a missing or odd LanguageModel API gives E-AI-NO-DEVICE and never throws', async () => {
  const hosts: object[] = [
    {},
    { LanguageModel: null },
    { LanguageModel: 'text' },
    { LanguageModel: {} },
    { LanguageModel: { availability: () => Promise.resolve('available') } },
    {
      get LanguageModel(): never {
        throw new Error('getter');
      },
    },
  ];
  for (const host of hosts) {
    expect(await createDeviceWarmer(host).warm()).toEqual({ ok: false, code: 'E-AI-NO-DEVICE' });
  }
});

test('smoke-fixes R1.5: an error from availability or create gives E-AI-INVALID and never rejects', async () => {
  const failing = fakeHost(() => Promise.reject(new Error('refused')));
  expect(await createDeviceWarmer(failing).warm()).toEqual({ ok: false, code: 'E-AI-INVALID' });
  const reasons: readonly unknown[] = [
    new Error('x'),
    null,
    undefined,
    'text',
    { code: 'E-KILL-SWITCH' },
  ];
  for (const reason of reasons) {
    const host = fakeHost('available', { createFails: { reason } });
    expect(await createDeviceWarmer(host).warm()).toEqual({ ok: false, code: 'E-AI-INVALID' });
  }
});

test('smoke-fixes R1.3: two warm calls give one create call', async () => {
  const host = fakeHost('available');
  const warmer = createDeviceWarmer(host);
  const [a, b] = await Promise.all([warmer.warm(), warmer.warm()]);
  expect(a).toEqual({ ok: true });
  expect(b).toEqual({ ok: true });
  expect(host.createCalls).toHaveLength(1);
});

test('smoke-fixes R1.3: release destroys the held session once, and a second release does nothing', async () => {
  const host = fakeHost('available');
  const warmer = createDeviceWarmer(host);
  await warmer.warm();
  warmer.release();
  warmer.release();
  expect(host.created[0]?.destroyed).toBe(1);
});

test('smoke-fixes R1.3: a session that finishes after the person left is destroyed when it arrives', async () => {
  const host = fakeHost('available', { hold: true });
  const warmer = createDeviceWarmer(host);
  const pending = warmer.warm();
  await Promise.resolve();
  await Promise.resolve();
  warmer.release();
  host.finish();
  expect(await pending).toEqual({ ok: false, code: 'E-AI-NO-DEVICE' });
  expect(host.created).toHaveLength(1);
  expect(host.created[0]?.destroyed).toBe(1);
});

test('smoke-fixes R1.3: release before the availability answer arrives creates nothing', async () => {
  let answer: (state: string) => void = () => undefined;
  const host = fakeHost(
    () =>
      new Promise<string>((resolve) => {
        answer = resolve;
      }),
  );
  const warmer = createDeviceWarmer(host);
  const pending = warmer.warm();
  warmer.release();
  answer('available');
  await pending;
  expect(host.createCalls).toHaveLength(0);
});

test('smoke-fixes R1.5: a session whose destroy throws does not make release throw', async () => {
  const host: object = {
    LanguageModel: {
      availability: () => Promise.resolve('available'),
      create: () =>
        Promise.resolve({
          destroy() {
            throw new Error('destroy failed');
          },
        }),
    },
  };
  const warmer = createDeviceWarmer(host);
  await warmer.warm();
  expect(() => {
    warmer.release();
  }).not.toThrow();
});

// ---- warmHelper (the ritual side) ----

const never = new Promise<never>(() => undefined);

test('smoke-fixes R1.5: with ?drill= the warm-up is never loaded', () => {
  let loads = 0;
  for (const search of ['?drill=ai-down', '?drill=slow']) {
    const helper = warmHelper(search, () => {
      loads += 1;
      return never;
    });
    helper.release();
  }
  expect(loads).toBe(0);
});

test('smoke-fixes R1.2: warmHelper returns at once while the chunk is still loading', () => {
  const helper = warmHelper('', () => never);
  expect(typeof helper.release).toBe('function');
  helper.release();
});

test('smoke-fixes R1.3: release before the chunk arrives destroys the session as soon as it exists', async () => {
  const host = fakeHost('available');
  let arrive: () => void = () => undefined;
  const helper = warmHelper(
    '',
    () =>
      new Promise((resolve) => {
        arrive = () => {
          resolve({ createDeviceWarmer: () => createDeviceWarmer(host) });
        };
      }),
  );
  helper.release();
  arrive();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(host.createCalls).toHaveLength(0);
});

test('smoke-fixes R1.3: a normal visit warms once and release destroys that session once', async () => {
  const host = fakeHost('available');
  const helper = warmHelper('', () =>
    Promise.resolve({ createDeviceWarmer: () => createDeviceWarmer(host) }),
  );
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(host.created).toHaveLength(1);
  helper.release();
  helper.release();
  expect(host.created[0]?.destroyed).toBe(1);
});

test('smoke-fixes R1.5: a chunk that fails to load is silent', async () => {
  const helper = warmHelper('', () => Promise.reject(new Error('offline')));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(() => {
    helper.release();
  }).not.toThrow();
});

// ---- R1.6: the warm-up code touches no network and no Firebase ----

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, '');
}

test('smoke-fixes R1.6: warm-device.ts has no firebase import, no fetch, no XHR, no Remote Config, no App Check', () => {
  const source = stripComments(readFileSync(new URL('./warm-device.ts', import.meta.url), 'utf8'));
  expect(source).not.toMatch(/firebase/i);
  expect(source).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/);
  expect(source).not.toMatch(/remote-?config|app-?check|initializeApp/i);
  expect(source).not.toMatch(/from\s+['"]\.\/(?!\.)/);
});
