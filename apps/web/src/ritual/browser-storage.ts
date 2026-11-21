// golden-hour-ritual R6.1 (task 3.3), reliability rule 2: the device storage as a KeyValueStorage.
// The browser storage is reached only inside the two methods, because even reading `window.localStorage` can throw
// (private mode, blocked cookies). case-store.ts catches that and maps it to E-STORAGE.
import type { KeyValueStorage } from './case-store';

export interface StorageHost {
  readonly localStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
}

export function browserStorage(host: StorageHost): KeyValueStorage {
  return {
    getItem: (key) => host.localStorage.getItem(key),
    setItem: (key, value) => {
      host.localStorage.setItem(key, value);
    },
    removeItem: (key) => {
      host.localStorage.removeItem(key);
    },
  };
}
