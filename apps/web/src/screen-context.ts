// Neutral store: the id of the screen now shown. HeroApp writes it, the shell reads it. Web state only.
import { useSyncExternalStore } from 'react';

let current = '';
const listeners = new Set<() => void>();

export function setScreenId(id: string): void {
  if (id === current) return;
  current = id;
  listeners.forEach((listener) => {
    listener();
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The current screen id; an empty string until a screen reports (so nothing optional shows early). */
export function useScreenId(): string {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => '',
  );
}

/** The current screen id, read without a hook (used by tests). */
export function getScreenId(): string {
  return current;
}
