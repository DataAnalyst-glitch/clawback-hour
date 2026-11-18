// evidence-extractor R9.1, R9.4 (task 2.2): the place where the real model port goes on 19 Nov.
// Nothing is wired yet: no AI package is imported and no network is used. Until then the app asks
// for the unavailable port, which sends the person to the manual path (E-KILL-SWITCH).
//
// Planned work (D100b), in this file only:
// - Hybrid inference: use the on-device model first, with a cloud fallback.
// - App Check with a development debug token. The token is never committed.
// - Read the five public client names below from import.meta.env.
// - Take the model name from Remote Config, with a default in code.
// - Map every SDK error to a ModelError code (timeout, rate limit, offline, invalid answer).
// - The inference-source badge field name is checked against docs/facts.json on 19 Nov.
import type { ModelPort } from './model-port';
import { createUnavailableModel } from './model-ports';

export const FIREBASE_PORT_WIRED = false as const;

export const PLANNED_CONFIG_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_APPCHECK_SITE_KEY',
] as const;

/** Placeholder: refuses like the unavailable port until the real adapter is wired. */
export function createFirebaseModel(): ModelPort {
  return createUnavailableModel();
}
