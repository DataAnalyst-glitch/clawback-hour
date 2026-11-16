// inclusive-ui R1.3, R1.4 (task 2.2): load and save the preferences, and keep `data-text-size` on html.
// A storage that throws gives the defaults in memory; nothing is shown or logged (E-STORAGE, design 10).
import { useLayoutEffect, useState } from 'react';
import type { AppLocale } from '../i18n/translate';
import { browserStorage } from '../ritual/browser-storage';
import type { KeyValueStorage } from '../ritual/case-store';
import {
  DEFAULT_PREFERENCES,
  parsePreferences,
  serialisePreferences,
  type Preferences,
  type TextSize,
} from './preferences';

export const PREFERENCES_KEY = 'clawback.prefs.v1';

export function loadPreferences(storage: KeyValueStorage): Preferences {
  let raw: string | null;
  try {
    raw = storage.getItem(PREFERENCES_KEY);
  } catch {
    // E-STORAGE: the browser refused the read. Defaults, no message, no log.
    return DEFAULT_PREFERENCES;
  }
  return parsePreferences(raw);
}

export function savePreferences(storage: KeyValueStorage, preferences: Preferences): void {
  try {
    storage.setItem(PREFERENCES_KEY, serialisePreferences(preferences));
  } catch {
    // E-STORAGE: the choice stays in memory only. No message, no log.
  }
}

// The browser storage is reached only inside the two methods (even reading `window.localStorage` can throw).
const deviceStorage: KeyValueStorage = browserStorage({
  get localStorage() {
    return window.localStorage;
  },
});

export interface PreferencesController extends Preferences {
  readonly setLocale: (locale: AppLocale) => void;
  readonly setTextSize: (size: TextSize) => void;
}

export function usePreferences(): PreferencesController {
  const [preferences, setPreferences] = useState<Preferences>(() => loadPreferences(deviceStorage));

  // Before paint, so no frame shows the wrong size.
  useLayoutEffect(() => {
    document.documentElement.setAttribute('data-text-size', preferences.textSize);
  }, [preferences.textSize]);

  const change = (next: Preferences): void => {
    setPreferences(next);
    savePreferences(deviceStorage, next);
  };

  return {
    ...preferences,
    setLocale: (locale) => {
      change({ ...preferences, locale });
    },
    setTextSize: (textSize) => {
      change({ ...preferences, textSize });
    },
  };
}
