/// <reference types="vite/client" />
// evidence-extractor R9.1 (T-074): the public Firebase client config names (D100(b), T-172) and the development-only
// App Check debug token name. Values come from apps/web/.env.local or Netlify settings; none is committed.
interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  readonly VITE_FIREBASE_APPCHECK_SITE_KEY?: string;
  /** Development server only (import.meta.env.DEV); the build replaces it with undefined (vite.config.ts). */
  readonly VITE_APPCHECK_DEBUG_TOKEN?: string;
}
