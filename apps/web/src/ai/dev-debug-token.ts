// T-074, F26: development server only. appcheck-debug.ts loads this file with import() behind
// `import.meta.env.DEV`, and vite.config.ts replaces VITE_APPCHECK_DEBUG_TOKEN with undefined in every build,
// so no token value can reach a built bundle.
export function devDebugToken(): string | undefined {
  return import.meta.env.VITE_APPCHECK_DEBUG_TOKEN;
}
