// evidence-extractor R9.1 (T-074, D100 a, b, c, m; D124): the only file that imports the Firebase SDK. It is
// loaded with import() from firebase-port.ts on the first AI request, so the SDK is never in the entry chunk
// (D120 budgets). API names are from the firebase 13.4.0 type definitions (firebase/app, firebase/app-check,
// firebase/ai, firebase/remote-config), read on 19 Nov 2026.
// - App Check: reCAPTCHA Enterprise provider with automatic token refresh. A debug token, when given, is set
//   on self.FIREBASE_APPCHECK_DEBUG_TOKEN before App Check starts (the global the SDK reads).
// - Remote Config: kill switch and model name, short fetch timeout; any failure keeps the defaults in code.
// - Hybrid inference: getGenerativeModel(ai, { mode, inCloudParams, onDeviceParams }); the answer says where it
//   ran through EnhancedGenerateContentResponse.inferenceSource ('on_device' or 'in_cloud').
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceSource,
  type GenerativeModel,
} from 'firebase/ai';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { fetchAndActivate, getBoolean, getRemoteConfig, getString } from 'firebase/remote-config';
import type { HybridMode } from './consent';
import type { FirebaseWebConfig } from './firebase-config';
import type { ModelRequest } from './model-port';

/** Remote Config keys and their defaults in code (D100(m): one default model name). */
export const REMOTE_KEYS = { killSwitch: 'ai_kill_switch', modelName: 'ai_model_name' } as const;
/** Stable model on the Gemini Developer API (Firebase AI Logic models page, read 19 Nov 2026; F29). */
export const DEFAULT_MODEL_NAME = 'gemini-3.8-flash';
const REMOTE_FETCH_TIMEOUT_MS = 3000;
const REMOTE_MIN_FETCH_INTERVAL_MS = 60 * 60 * 1000;
/** Same limit as the ritual's 8 second timeout (EXTRACTION_TIMEOUT_MS). */
const REQUEST_TIMEOUT_MS = 8000;
const APP_NAME = 'clawback-ai';
const MODEL_NAME = /^gemini-[a-z0-9.-]+$/;

export interface RuntimeSettings {
  readonly killSwitch: boolean;
  readonly modelName: string;
}

export type AnswerSource = 'device' | 'cloud' | 'unknown';

export interface RuntimeAnswer {
  readonly text: string;
  readonly source: AnswerSource;
}

export interface FirebaseRuntime {
  settings(): Promise<RuntimeSettings>;
  /** Starts the on-device model download if needed. Call only after a user interaction (SDK requirement). */
  prepareDeviceModel(mode: HybridMode, modelName: string): Promise<void>;
  generate(
    request: ModelRequest,
    mode: HybridMode,
    modelName: string,
    signal: AbortSignal,
  ): Promise<RuntimeAnswer>;
}

/** A model name from Remote Config is used only when it is an explicit gemini name, never a -latest alias. */
export function usableModelName(name: string): string {
  return MODEL_NAME.test(name) && !name.endsWith('-latest') ? name : DEFAULT_MODEL_NAME;
}

export function sourceOf(inferenceSource: unknown): AnswerSource {
  if (inferenceSource === InferenceSource.ON_DEVICE) return 'device';
  if (inferenceSource === InferenceSource.IN_CLOUD) return 'cloud';
  return 'unknown';
}

function startApp(config: FirebaseWebConfig, debugToken: string | null): FirebaseApp {
  if (debugToken !== null) Reflect.set(globalThis, 'FIREBASE_APPCHECK_DEBUG_TOKEN', debugToken);
  const app = initializeApp(
    {
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      appId: config.appId,
    },
    APP_NAME,
  );
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(config.appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
  return app;
}

async function readSettings(app: FirebaseApp): Promise<RuntimeSettings> {
  const remote = getRemoteConfig(app);
  remote.settings = {
    fetchTimeoutMillis: REMOTE_FETCH_TIMEOUT_MS,
    minimumFetchIntervalMillis: REMOTE_MIN_FETCH_INTERVAL_MS,
  };
  remote.defaultConfig = {
    [REMOTE_KEYS.killSwitch]: false,
    [REMOTE_KEYS.modelName]: DEFAULT_MODEL_NAME,
  };
  try {
    await fetchAndActivate(remote);
  } catch {
    // Remote Config could not be reached (offline, timeout, blocked): the defaults in code stay in force.
  }
  return {
    killSwitch: getBoolean(remote, REMOTE_KEYS.killSwitch),
    modelName: usableModelName(getString(remote, REMOTE_KEYS.modelName)),
  };
}

export function startRuntime(
  config: FirebaseWebConfig,
  debugToken: string | null,
): FirebaseRuntime {
  const app = startApp(config, debugToken);
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const models = new Map<string, GenerativeModel>();
  let settings: Promise<RuntimeSettings> | null = null;

  const modelFor = (
    request: ModelRequest | null,
    mode: HybridMode,
    modelName: string,
  ): GenerativeModel => {
    const systemInstruction = request?.systemInstruction ?? '';
    const key = `${mode}|${modelName}|${systemInstruction}`;
    const known = models.get(key);
    if (known !== undefined) return known;
    const schema = request?.responseSchema;
    const model = getGenerativeModel(
      ai,
      {
        mode,
        inCloudParams: {
          model: modelName,
          systemInstruction,
          generationConfig: {
            responseMimeType: 'application/json',
            ...(schema === undefined ? {} : { responseJsonSchema: { ...schema } }),
          },
        },
        onDeviceParams: {
          createOptions: {
            initialPrompts: [
              { role: 'system', content: [{ type: 'text', value: systemInstruction }] },
            ],
          },
          ...(schema === undefined ? {} : { promptOptions: { responseConstraint: schema } }),
        },
      },
      { timeout: REQUEST_TIMEOUT_MS },
    );
    models.set(key, model);
    return model;
  };

  return {
    settings() {
      settings ??= readSettings(app);
      return settings;
    },
    prepareDeviceModel(mode, modelName) {
      return modelFor(null, mode, modelName).initializeDeviceModel();
    },
    async generate(request, mode, modelName, signal) {
      const result = await modelFor(request, mode, modelName).generateContent(request.userContent, {
        signal,
      });
      return { text: result.response.text(), source: sourceOf(result.response.inferenceSource) };
    },
  };
}
