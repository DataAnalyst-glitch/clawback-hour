// ui-final-polish R8.3, R8.4: the install offer as a pure model plus a hook over the capture store.
import { useCallback, useSyncExternalStore } from 'react';
import { clearOffer, getOffer, subscribeOffer } from './install-capture';

export interface InstallState {
  readonly offered: boolean;
}

export interface InstallEvent {
  readonly type: 'offered' | 'installed' | 'prompted' | 'dismissed';
}

export function installModel(state: InstallState, event: InstallEvent): InstallState {
  switch (event.type) {
    case 'offered':
      return { offered: true };
    case 'installed':
    case 'prompted':
    case 'dismissed':
      return { offered: false };
    default:
      return state;
  }
}

function isStandalone(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(display-mode: standalone)').matches;
}

export function useInstallPrompt(): {
  canInstall: boolean;
  standalone: boolean;
  install: () => void;
} {
  const offer = useSyncExternalStore(subscribeOffer, getOffer, () => null);
  const install = useCallback((): void => {
    const saved = getOffer();
    if (saved === null) return;
    clearOffer();
    void saved.prompt();
  }, []);
  return { canInstall: offer !== null, standalone: isStandalone(), install };
}
