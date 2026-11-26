// smoke-fixes R4.1 to R4.4 (D144 c): the new-version logic, with fake registrations and containers (no browser).
import { expect, test } from 'vitest';
import { registerWorker } from './register-worker';
import { createUpdateStore, watchForUpdate, type WaitingWorker } from './update-ready';

type Listener = () => void;

class FakeTarget {
  private readonly listeners = new Map<string, Listener[]>();
  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  emit(type: string): void {
    for (const listener of this.listeners.get(type) ?? []) listener();
  }
}

class FakeWorker extends FakeTarget implements WaitingWorker {
  state = 'installing';
  readonly messages: unknown[] = [];
  postMessage(message: unknown): void {
    this.messages.push(message);
  }
}

class FakeRegistration extends FakeTarget {
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
}

class FakeHost extends FakeTarget {
  controller: unknown = null;
}

function collect(): { told: WaitingWorker[]; notify: (w: WaitingWorker) => void } {
  const told: WaitingWorker[] = [];
  return {
    told,
    notify: (w) => {
      told.push(w);
    },
  };
}

test('smoke-fixes R4.2: a worker that is already waiting, with an older worker in control, is announced once', () => {
  const registration = new FakeRegistration();
  registration.waiting = new FakeWorker();
  const host = new FakeHost();
  host.controller = {};
  const { told, notify } = collect();
  watchForUpdate(registration, host, notify);
  expect(told).toEqual([registration.waiting]);
  registration.emit('updatefound');
  expect(told).toHaveLength(1);
});

test('smoke-fixes R4.4: on the first visit (no older worker in control) nothing is announced', () => {
  const registration = new FakeRegistration();
  registration.waiting = new FakeWorker();
  const host = new FakeHost();
  const { told, notify } = collect();
  watchForUpdate(registration, host, notify);
  const installing = new FakeWorker();
  registration.installing = installing;
  registration.emit('updatefound');
  installing.state = 'installed';
  registration.waiting = installing;
  installing.emit('statechange');
  expect(told).toEqual([]);
});

test('smoke-fixes R4.2: a worker that finishes installing later is announced when it reaches "installed"', () => {
  const registration = new FakeRegistration();
  const host = new FakeHost();
  host.controller = {};
  const { told, notify } = collect();
  watchForUpdate(registration, host, notify);
  expect(told).toEqual([]);
  const installing = new FakeWorker();
  registration.installing = installing;
  registration.emit('updatefound');
  installing.emit('statechange');
  expect(told).toEqual([]);
  installing.state = 'installed';
  registration.waiting = installing;
  installing.emit('statechange');
  expect(told).toEqual([installing]);
  installing.emit('statechange');
  expect(told).toHaveLength(1);
});

test('smoke-fixes R4.2: odd registrations never throw', () => {
  const host = new FakeHost();
  host.controller = {};
  for (const registration of [undefined, null, 0, '', [], {}, { waiting: 5 }, { waiting: {} }]) {
    expect(() => {
      watchForUpdate(registration, host, () => undefined);
    }).not.toThrow();
  }
});

test('smoke-fixes R4.3: Reload posts SKIP_WAITING once and reloads once after the new worker takes control', () => {
  const store = createUpdateStore();
  const worker = new FakeWorker();
  store.markReady(worker);
  const host = new FakeHost();
  let reloads = 0;
  const reload = (): void => {
    reloads += 1;
  };
  expect(store.apply(host, reload)).toBe(true);
  expect(worker.messages).toEqual([{ type: 'SKIP_WAITING' }]);
  expect(reloads).toBe(0);
  expect(store.apply(host, reload)).toBe(false);
  expect(worker.messages).toHaveLength(1);
  host.emit('controllerchange');
  host.emit('controllerchange');
  expect(reloads).toBe(1);
});

test('smoke-fixes R4.4: the store never reloads on its own: marking a worker ready reloads nothing and posts nothing', () => {
  const store = createUpdateStore();
  const worker = new FakeWorker();
  let heard = 0;
  store.subscribe(() => {
    heard += 1;
  });
  expect(store.getSnapshot()).toBe(false);
  store.markReady(worker);
  expect(store.getSnapshot()).toBe(true);
  expect(heard).toBe(1);
  expect(worker.messages).toEqual([]);
  store.markReady(worker);
  expect(heard).toBe(1);
});

test('smoke-fixes R4.3: Reload with nothing waiting does nothing', () => {
  const store = createUpdateStore();
  let reloads = 0;
  expect(
    store.apply(new FakeHost(), () => {
      reloads += 1;
    }),
  ).toBe(false);
  expect(reloads).toBe(0);
});

test('smoke-fixes R4.2: a listener can stop listening', () => {
  const store = createUpdateStore();
  let heard = 0;
  const stop = store.subscribe(() => {
    heard += 1;
  });
  stop();
  store.markReady(new FakeWorker());
  expect(heard).toBe(0);
});

test('smoke-fixes R4.2: registerWorker passes the registration to the update watcher, and still reports "registered"', async () => {
  const registration = new FakeRegistration();
  registration.waiting = new FakeWorker();
  const container = {
    controller: {},
    register: () => Promise.resolve(registration),
  };
  const { told, notify } = collect();
  expect(await registerWorker(container, null, notify)).toBe('registered');
  expect(told).toEqual([registration.waiting]);
});

test('smoke-fixes R4.2: registerWorker without an update callback behaves as before', async () => {
  const container = { register: () => Promise.resolve(undefined) };
  expect(await registerWorker(container, null)).toBe('registered');
  expect(await registerWorker(undefined, null)).toBe('unsupported');
  const failing = { register: () => Promise.reject(new Error('blocked')) };
  expect(await registerWorker(failing, null, () => undefined)).toBe('E-SW-REGISTER');
});
