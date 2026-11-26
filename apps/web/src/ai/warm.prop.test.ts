// smoke-fixes R1.3, R1.5 (D144 a): properties of the on-device warm-up, with a fake LanguageModel host.
// Property 1: any order of warm, release and "finish the held create" gives at most one create call, and after the
// last release and the last finish no session is left alive. Property 2: any host shape or answer resolves with ok
// or an existing code, and never rejects.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { createDeviceWarmer } from './warm-device';

interface Live {
  created: number;
  destroyed: number;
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

function holdingHost(live: Live): { host: object; finish: () => void } {
  const held: (() => void)[] = [];
  const host = {
    LanguageModel: {
      availability: () => Promise.resolve('available'),
      create: () =>
        new Promise((resolve) => {
          held.push(() => {
            live.created += 1;
            resolve({
              destroy() {
                live.destroyed += 1;
              },
            });
          });
        }),
    },
  };
  return {
    host,
    finish() {
      for (const done of held.splice(0)) done();
    },
  };
}

const OPS = fc.array(fc.constantFrom('warm', 'release', 'finish', 'tick'), {
  maxLength: 12,
});

const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

test('smoke-fixes R1.3: any order of warm, release and finish gives at most one session and none left alive', async () => {
  await fc.assert(
    fc.asyncProperty(OPS, async (ops) => {
      const live: Live = { created: 0, destroyed: 0 };
      const { host, finish } = holdingHost(live);
      const warmer = createDeviceWarmer(host);
      const pending: Promise<unknown>[] = [];
      for (const op of ops) {
        if (op === 'warm') pending.push(warmer.warm());
        else if (op === 'release') warmer.release();
        else if (op === 'finish') finish();
        else await tick();
      }
      await tick();
      warmer.release();
      finish();
      await Promise.all(pending);
      await tick();
      warmer.release();
      expect(live.created).toBeLessThanOrEqual(1);
      expect(live.destroyed).toBeLessThanOrEqual(live.created);
      expect(live.created - live.destroyed).toBe(0);
    }),
    fcConfig(),
  );
});

const WEIRD: readonly unknown[] = [
  undefined,
  null,
  0,
  -0,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  '',
  '__proto__',
  'constructor',
  'available',
  'x'.repeat(10_000),
  '\ud83d\udca1',
  [],
  [[]],
  {},
  { '': 1 },
  Object.create(null) as object,
];

const answer = fc.oneof(
  fc.constantFrom(...WEIRD),
  fc.string({ unit: 'grapheme' }),
  fc.constantFrom('available', 'downloadable', 'downloading', 'unavailable'),
);

test('smoke-fixes R1.5: any availability answer or API shape resolves with ok or an existing code and never rejects', async () => {
  await fc.assert(
    fc.asyncProperty(
      answer,
      answer,
      fc.boolean(),
      fc.boolean(),
      async (state, made, availabilityThrows, createThrows) => {
        const host = {
          LanguageModel: {
            availability: () => (availabilityThrows ? rejectWith(state) : Promise.resolve(state)),
            create: () => (createThrows ? rejectWith(made) : Promise.resolve(made)),
          },
        };
        const result = await createDeviceWarmer(host).warm();
        if (result.ok) expect(result).toEqual({ ok: true });
        else expect(['E-AI-NO-DEVICE', 'E-AI-INVALID']).toContain(result.code);
      },
    ),
    fcConfig(),
  );
});

test('smoke-fixes R1.5: pinned examples: odd hosts never reject', async () => {
  const hosts: unknown[] = [
    undefined,
    null,
    0,
    '',
    [],
    { LanguageModel: [] },
    { LanguageModel: { availability: 1, create: 2 } },
    { LanguageModel: { availability: () => 'available', create: () => ({ destroy: 5 }) } },
  ];
  for (const host of hosts) {
    const warmer = createDeviceWarmer(host as object);
    const result = await warmer.warm();
    expect(typeof result.ok).toBe('boolean');
    expect(() => {
      warmer.release();
    }).not.toThrow();
  }
});
