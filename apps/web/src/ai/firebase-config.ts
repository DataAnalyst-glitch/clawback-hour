// evidence-extractor R9.1 (T-074, T-172): the five public client config values. Pure. If any is missing or empty,
// there is no config and the app uses the unavailable port (the manual path). The values are public client
// config, not secrets (D100(b)); the App Check debug token is not one of them.
export const PLANNED_CONFIG_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_APPCHECK_SITE_KEY',
] as const;

export type ConfigKey = (typeof PLANNED_CONFIG_KEYS)[number];
export type EnvValues = Readonly<Partial<Record<ConfigKey, unknown>>>;

export interface FirebaseWebConfig {
  readonly apiKey: string;
  readonly authDomain: string;
  readonly projectId: string;
  readonly appId: string;
  readonly appCheckSiteKey: string;
}

function value(env: EnvValues, key: ConfigKey): string | null {
  if (!Object.hasOwn(env, key)) return null;
  const raw = env[key];
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return trimmed === '' ? null : trimmed;
}

/** The config, or null when any of the five values is missing, not a string or empty. */
export function readFirebaseConfig(env: EnvValues): FirebaseWebConfig | null {
  const apiKey = value(env, 'VITE_FIREBASE_API_KEY');
  const authDomain = value(env, 'VITE_FIREBASE_AUTH_DOMAIN');
  const projectId = value(env, 'VITE_FIREBASE_PROJECT_ID');
  const appId = value(env, 'VITE_FIREBASE_APP_ID');
  const appCheckSiteKey = value(env, 'VITE_FIREBASE_APPCHECK_SITE_KEY');
  if (
    apiKey === null ||
    authDomain === null ||
    projectId === null ||
    appId === null ||
    appCheckSiteKey === null
  ) {
    return null;
  }
  return { apiKey, authDomain, projectId, appId, appCheckSiteKey };
}

/**
 * The five values as the build sees them. Each name is read on its own: reading `import.meta.env` as a whole
 * would put every VITE_ variable of the build machine into the bundle.
 */
export function buildEnv(): EnvValues {
  return {
    VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
    VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID,
    VITE_FIREBASE_APPCHECK_SITE_KEY: import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY,
  };
}
