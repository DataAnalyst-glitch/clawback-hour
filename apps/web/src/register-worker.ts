// Registers the service worker through the Trusted Types policy (foundation R12.4, R13.9).
// Updates are prompt-style: the worker only skips waiting when the page posts SKIP_WAITING
// (the update prompt screen arrives with a later spec, R13.11).
import type { ScriptUrlPolicy } from './trusted-types';

export type RegisterOutcome = 'registered' | 'unsupported' | 'E-SW-REGISTER';

interface WorkerContainer {
  register(url: string, options: { scope: string }): Promise<unknown>;
}

export async function registerWorker(
  container: WorkerContainer | undefined,
  policy: ScriptUrlPolicy | null,
): Promise<RegisterOutcome> {
  if (container === undefined) return 'unsupported';
  // A TrustedScriptURL is accepted where the DOM types say string.
  const url = (policy === null ? '/sw.js' : policy.createScriptURL('/sw.js')) as string;
  try {
    await container.register(url, { scope: '/' });
    return 'registered';
  } catch {
    // The shell still works online without the worker; offline support is lost for this visit.
    return 'E-SW-REGISTER';
  }
}
