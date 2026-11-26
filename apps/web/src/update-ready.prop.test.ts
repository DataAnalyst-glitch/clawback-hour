// smoke-fixes R4.3, R4.4 (D144 c): property 5. Any number of taps on "Reload", in any order with worker events,
// gives exactly one SKIP_WAITING message and at most one reload, and nothing happens before the first tap.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { createUpdateStore, type WaitingWorker } from './update-ready';

const STEPS = fc.array(fc.constantFrom('tap', 'controllerchange', 'markReady'), { maxLength: 20 });

test('smoke-fixes R4.3: any taps and events give one SKIP_WAITING and at most one reload', () => {
  fc.assert(
    fc.property(STEPS, (steps) => {
      const messages: unknown[] = [];
      const worker: WaitingWorker = {
        postMessage(message) {
          messages.push(message);
        },
      };
      const listeners: (() => void)[] = [];
      const host = {
        addEventListener(_type: 'controllerchange', listener: () => void) {
          listeners.push(listener);
        },
      };
      let reloads = 0;
      const store = createUpdateStore();
      store.markReady(worker);
      let tapped = false;
      for (const step of steps) {
        if (step === 'tap') {
          store.apply(host, () => {
            reloads += 1;
          });
          tapped = true;
        } else if (step === 'controllerchange') {
          for (const listener of listeners) listener();
        } else {
          store.markReady(worker);
        }
        // Before the first tap nothing was posted and nothing reloaded.
        if (!tapped) {
          expect(messages).toHaveLength(0);
          expect(reloads).toBe(0);
        }
      }
      expect(messages).toHaveLength(tapped ? 1 : 0);
      expect(reloads).toBeLessThanOrEqual(1);
      if (!tapped) expect(reloads).toBe(0);
    }),
    fcConfig(),
  );
});

test('smoke-fixes R4.3: pinned examples: events with no tap, and many taps', () => {
  const messages: unknown[] = [];
  const worker: WaitingWorker = {
    postMessage(message) {
      messages.push(message);
    },
  };
  const store = createUpdateStore();
  store.markReady(worker);
  const listeners: (() => void)[] = [];
  const host = {
    addEventListener(_type: 'controllerchange', listener: () => void) {
      listeners.push(listener);
    },
  };
  let reloads = 0;
  for (let i = 0; i < 50; i += 1) {
    store.apply(host, () => {
      reloads += 1;
    });
  }
  for (const listener of listeners) listener();
  expect(messages).toHaveLength(1);
  expect(listeners).toHaveLength(1);
  expect(reloads).toBe(1);
});
