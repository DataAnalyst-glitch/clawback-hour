// Catches the browser's install offer at import time, before React mounts (ui-final-polish R8.3).
export interface InstallOffer {
  prompt: () => Promise<unknown>;
}

let saved: InstallOffer | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => {
    listener();
  });
}

export function getOffer(): InstallOffer | null {
  return saved;
}

export function clearOffer(): void {
  if (saved === null) return;
  saved = null;
  notify();
}

export function subscribeOffer(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// The window may be missing (tests, server) or be a small stand-in with no addEventListener.
const target = (globalThis as { window?: Partial<Pick<Window, 'addEventListener'>> }).window;
if (typeof target?.addEventListener === 'function') {
  target.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    saved = event as unknown as InstallOffer;
    notify();
  });
  target.addEventListener('appinstalled', clearOffer);
}
