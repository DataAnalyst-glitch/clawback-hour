// evidence-extractor R9.1, R9.2 (T-074; D100 b, c, d, m; D124): the real model port, over Firebase AI Logic
// hybrid inference. AI proposes; the pipeline (mask first, then cut, schema check, cite-or-drop) and the person
// decide. This file imports no Firebase package: firebase-runtime.ts is loaded with import() on the first AI
// request, which only comes from the person's tap on the helper button, so the SDK is never in the entry chunk.
// - No config (any of the five public values missing) or no DOM: the unavailable port (manual path).
// - Remote Config kill switch on: E-KILL-SWITCH (manual path). Remote Config failure: defaults in code.
// - Before cloud consent the mode is on-device only; after consent, on-device first with cloud fallback.
// - On-device readiness is checked first (19 Nov 2026 live test). If the model is not 'available', the download
//   is started once (after a user interaction) and, without consent, the request ends at once with
//   E-AI-NO-DEVICE, so the screen can offer cloud help. No SDK call is made then: the SDK would wait for the
//   download, or call the cloud when the browser has no Prompt API.
// - Each setup step is bounded (SETUP_TIMEOUT_MS) and ends in E-KILL-SWITCH ("not available"), so only a real
//   model wait can end in E-AI-TIMEOUT ("slow"). Before a cloud answer, App Check must give a token.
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
import type { ManualCode } from '../ritual/extraction-port';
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
  /** Longest wait for each setup step before the helper is "not available" (well inside the 8 s limit). */
  readonly setupTimeoutMs: number;
}

/** Default bound for each setup step; the Remote Config read is also bounded to 3 s inside the runtime. */
export const SETUP_TIMEOUT_MS = 3500;

/**
 * Resolves like `promise`, or rejects with ModelError(code) when it takes longer than `ms`. A rejection of
 * `promise` becomes a ModelError with its mapped code, so a non-Error value keeps its meaning.
 */
function within<T>(
  promise: Promise<T>,
  ms: number,
  code: ManualCode,
  online: () => boolean,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new ModelError(code));
    }, ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(
          error instanceof ModelError ? error : new ModelError(mapFirebaseError(error, online())),
        );
      },
    );
  });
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
    setupTimeoutMs: SETUP_TIMEOUT_MS,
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
        // Setup that hangs (chunk, App Check, Remote Config) must say "not available", never "slow" (finding 6).
        const bound = <T>(promise: Promise<T>): Promise<T> =>
          within(promise, deps.setupTimeoutMs, 'E-KILL-SWITCH', deps.online);
        const rt = await bound(start());
        const settings = await bound(rt.settings());
        if (settings.killSwitch) throw new ModelError('E-KILL-SWITCH');
        const consented = hasCloudConsent();
        const mode = inferenceModeFor(consented);
        const availability = await bound(rt.deviceAvailability());
        const canDownload = availability === 'downloadable' || availability === 'downloading';
        if (
          !deviceStarted &&
          deps.hasUserActivation() &&
          (availability === 'available' || canDownload)
        ) {
          deviceStarted = true;
          // Not awaited: a download can take minutes. A failed start is tried again on the next request.
          rt.prepareDeviceModel(mode, settings.modelName).catch(() => {
            deviceStarted = false;
          });
        }
        if (availability !== 'available') {
          // Without consent nothing may go to the cloud, and the SDK would wait for the download (on-device only)
          // or call the cloud when the browser has no Prompt API at all: stop here (findings 3 and 4).
          if (!consented) throw new ModelError('E-AI-NO-DEVICE');
          // With consent the cloud answers; make sure App Check works first, so a failure says "not available".
          await bound(rt.appCheckReady());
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
