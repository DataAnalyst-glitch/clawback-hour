// evidence-extractor R9.1, R9.2 (T-074; D100 b, c, d, m; D124): the real model port, over Firebase AI Logic
// hybrid inference. AI proposes; the pipeline (mask first, then cut, schema check, cite-or-drop) and the person
// decide. This file imports no Firebase package: firebase-runtime.ts is loaded with import() on the first AI
// request, which only comes from the person's tap on the helper button, so the SDK is never in the entry chunk.
// - No config (any of the five public values missing) or no DOM: the unavailable port (manual path).
// - Remote Config kill switch on: E-KILL-SWITCH (manual path). Remote Config failure: defaults in code.
// - Before cloud consent the mode is on-device only; after consent, on-device first with cloud fallback.
// - initializeDeviceModel runs only inside a request (the tap path) and only once the page has had a user
//   interaction; it is not awaited, so a long download never blocks the 8 second limit.
// - Each answer reports where it ran (device or cloud, from the SDK's inferenceSource) and its latency.
// - Every SDK failure becomes an existing manual-path code (firebase-errors.ts).
import { appCheckDebugToken } from './appcheck-debug';
import { hasCloudConsent, inferenceModeFor } from './consent';
import {
  buildEnv,
  PLANNED_CONFIG_KEYS,
  readFirebaseConfig,
  type EnvValues,
} from './firebase-config';
import { mapFirebaseError } from './firebase-errors';
import type { AnswerSource, FirebaseRuntime } from './firebase-runtime';
import { ModelError, type ModelPort, type ModelRequest } from './model-port';
import { createUnavailableModel } from './model-ports';

export { PLANNED_CONFIG_KEYS };

export const FIREBASE_PORT_WIRED = true as const;

/** Where an answer came from and how long it took, for the source badge (D124, T-220). */
export interface AnswerMeta {
  readonly source: AnswerSource;
  readonly latencyMs: number;
}

type RuntimeModule = Pick<typeof import('./firebase-runtime'), 'startRuntime'>;

export interface FirebaseDeps {
  readonly env: EnvValues;
  /** App Check and the SDK need a browser document; without one the port is unavailable. */
  readonly hasDom: boolean;
  readonly online: () => boolean;
  readonly now: () => number;
  /** True once the page has had a user interaction (the SDK requires it for initializeDeviceModel). */
  readonly hasUserActivation: () => boolean;
  readonly loadRuntime: () => Promise<RuntimeModule>;
  readonly debugToken: () => Promise<string | null>;
  readonly onAnswer?: (meta: AnswerMeta) => void;
}

function browserActivation(): boolean {
  if (typeof navigator === 'undefined') return false;
  const activation: unknown = Reflect.get(navigator, 'userActivation');
  if (typeof activation !== 'object' || activation === null) return true;
  return Reflect.get(activation, 'hasBeenActive') === true;
}

function defaultDeps(): FirebaseDeps {
  return {
    env: buildEnv(),
    hasDom: typeof document !== 'undefined' && typeof window !== 'undefined',
    online: () => typeof navigator === 'undefined' || navigator.onLine,
    now: () => performance.now(),
    hasUserActivation: browserActivation,
    loadRuntime: () => import('./firebase-runtime'),
    debugToken: appCheckDebugToken,
  };
}

export function createFirebaseModel(overrides: Partial<FirebaseDeps> = {}): ModelPort {
  const deps: FirebaseDeps = { ...defaultDeps(), ...overrides };
  const config = readFirebaseConfig(deps.env);
  if (config === null || !deps.hasDom) return createUnavailableModel();

  let runtime: Promise<FirebaseRuntime> | null = null;
  let deviceStarted = false;

  const start = (): Promise<FirebaseRuntime> => {
    runtime ??= (async () => {
      const [module, token] = await Promise.all([deps.loadRuntime(), deps.debugToken()]);
      return module.startRuntime(config, token);
    })().catch((error: unknown) => {
      // A failed start (chunk not loaded, App Check refused to start) is tried again on the next request.
      runtime = null;
      throw error;
    });
    return runtime;
  };

  return {
    async generate(request: ModelRequest, signal: AbortSignal): Promise<string> {
      if (signal.aborted) throw new ModelError('E-AI-TIMEOUT');
      try {
        const rt = await start();
        const settings = await rt.settings();
        if (settings.killSwitch) throw new ModelError('E-KILL-SWITCH');
        const mode = inferenceModeFor(hasCloudConsent());
        if (!deviceStarted && deps.hasUserActivation()) {
          deviceStarted = true;
          // Not awaited: a download can take minutes. With on-device only, the request itself waits and the
          // 8 second limit ends it; with cloud fallback the cloud answers meanwhile. A failed start is tried
          // again on the next request.
          rt.prepareDeviceModel(mode, settings.modelName).catch(() => {
            deviceStarted = false;
          });
        }
        const began = deps.now();
        const answer = await rt.generate(request, mode, settings.modelName, signal);
        deps.onAnswer?.({ source: answer.source, latencyMs: Math.max(0, deps.now() - began) });
        return answer.text;
      } catch (error: unknown) {
        if (error instanceof ModelError) throw error;
        throw new ModelError(mapFirebaseError(error, deps.online()));
      }
    },
  };
}
