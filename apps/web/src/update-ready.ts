// smoke-fixes R4.2 to R4.4 (D144 c): tell the page when a new version of the app is waiting, and apply it only when the
// person taps "Reload". Nothing here reloads on its own. The worker keeps `skipWaiting: false`, so a new version waits
// until the page posts SKIP_WAITING (register-worker.ts, vite.config.ts). The browser objects are passed in, so the
// logic is tested with small fakes and no browser.

/** The waiting service worker, as far as this file needs it. */
export interface WaitingWorker {
  postMessage(message: unknown): void;
}

/** The service worker container (navigator.serviceWorker), as far as this file needs it. */
export interface WorkerHost {
  readonly controller?: unknown;
  addEventListener?(type: 'controllerchange', listener: () => void): void;
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

function isWaitingWorker(value: unknown): value is WaitingWorker {
  return isObject(value) && typeof Reflect.get(value, 'postMessage') === 'function';
}

function listen(target: unknown, type: string, listener: () => void): void {
  if (!isObject(target)) return;
  const add: unknown = Reflect.get(target, 'addEventListener');
  if (typeof add === 'function') Reflect.apply(add, target, [type, listener]);
}

/**
 * Calls `notify` once for each waiting worker, but only when an older worker already controls the page (so never on the
 * first visit, R4.4). Looks at a worker that is already waiting, and at a worker that finishes installing later.
 */
export function watchForUpdate(
  registration: unknown,
  host: WorkerHost,
  notify: (waiting: WaitingWorker) => void,
): void {
  if (!isObject(registration)) return;
  const told = new WeakSet<object>();
  const check = (): void => {
    if (host.controller === undefined || host.controller === null) return;
    const waiting: unknown = Reflect.get(registration, 'waiting');
    if (!isWaitingWorker(waiting) || told.has(waiting)) return;
    told.add(waiting);
    notify(waiting);
  };
  check();
  listen(registration, 'updatefound', () => {
    const installing: unknown = Reflect.get(registration, 'installing');
    listen(installing, 'statechange', () => {
      if (isObject(installing) && Reflect.get(installing, 'state') === 'installed') check();
    });
  });
}

// Function-valued properties (not methods), so a member can be passed around without losing anything.
export interface UpdateStore {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => boolean;
  /** A new version is waiting: remember the worker and tell the banner. */
  readonly markReady: (waiting: WaitingWorker) => void;
  /**
   * The person tapped "Reload": ask the waiting worker to take over, and reload once it does. A second call does
   * nothing more. Returns true when this call started the update.
   */
  readonly apply: (host: WorkerHost, reload: () => void) => boolean;
}

export function createUpdateStore(): UpdateStore {
  const listeners = new Set<() => void>();
  let waiting: WaitingWorker | null = null;
  let applying = false;
  let reloaded = false;
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => waiting !== null,
    markReady(worker) {
      if (waiting === worker) return;
      waiting = worker;
      for (const listener of [...listeners]) listener();
    },
    apply(host, reload) {
      if (waiting === null || applying) return false;
      applying = true;
      host.addEventListener?.('controllerchange', () => {
        if (reloaded) return;
        reloaded = true;
        reload();
      });
      waiting.postMessage({ type: 'SKIP_WAITING' });
      return true;
    },
  };
}

/** The one store the app uses. main.tsx passes `markReady` to the worker registration. */
export const updateStore: UpdateStore = createUpdateStore();
