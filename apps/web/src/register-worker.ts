// Registers the service worker through the Trusted Types policy (foundation R12.4, R13.9).
// Updates are prompt-style: the worker only skips waiting when the page posts SKIP_WAITING
// (the update prompt screen arrives with a later spec, R13.11).
import type { ScriptUrlPolicy } from './trusted-types';
import { watchForUpdate, type WaitingWorker, type WorkerHost } from './update-ready';

export type RegisterOutcome = 'registered' | 'unsupported' | 'E-SW-REGISTER';

interface WorkerContainer extends WorkerHost {
  register(url: string, options: { scope: string }): Promise<unknown>;
}

/**
 * smoke-fixes R4.2 (D144 c): `onUpdate` hears when a new version is waiting. The page shows a banner; it never reloads
 * on its own.
 */
export async function registerWorker(
  container: WorkerContainer | undefined,
  policy: ScriptUrlPolicy | null,
  onUpdate?: (waiting: WaitingWorker) => void,
): Promise<RegisterOutcome> {
  if (container === undefined) return 'unsupported';
  // A TrustedScriptURL is accepted where the DOM types say string.
  const url = (policy === null ? '/sw.js' : policy.createScriptURL('/sw.js')) as string;
  try {
    const registration = await container.register(url, { scope: '/' });
    if (onUpdate !== undefined) watchForUpdate(registration, container, onUpdate);
    return 'registered';
  } catch {
    // The shell still works online without the worker; offline support is lost for this visit.
    return 'E-SW-REGISTER';
  }
}
