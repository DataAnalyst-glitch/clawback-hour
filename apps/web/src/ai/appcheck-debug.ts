// T-074, F26: the App Check debug token. It is never compiled into a build.
// - Development server (import.meta.env.DEV): VITE_APPCHECK_DEBUG_TOKEN from apps/web/.env.local, if set.
// - Production and preview builds: only a value the owner sets by hand in the owner's own browser under
//   DEBUG_TOKEN_STORAGE_KEY (docs/RUNBOOK.md). Read only, never written.
// Without a token, App Check uses reCAPTCHA Enterprise, which works on the production domain only.
export const DEBUG_TOKEN_STORAGE_KEY = 'clawback.appcheck.debugToken';

function storedToken(): string | null {
  let value: string | null;
  try {
    value = globalThis.localStorage.getItem(DEBUG_TOKEN_STORAGE_KEY);
  } catch {
    // E-STORAGE: storage is blocked (private mode). No debug token; App Check uses reCAPTCHA Enterprise.
    return null;
  }
  return value === null || value.trim() === '' ? null : value.trim();
}

export async function appCheckDebugToken(): Promise<string | null> {
  if (import.meta.env.DEV) {
    const dev = await import('./dev-debug-token');
    const token = dev.devDebugToken()?.trim();
    if (token !== undefined && token !== '') return token;
  }
  return storedToken();
}
