// evidence-extractor R9.1 (T-074, D100 a, b, c, m; D124): the only file that imports the Firebase SDK. It is
// loaded with import() from firebase-port.ts on the first AI request, so the SDK is never in the entry chunk
// (D120 budgets). API names are from the firebase 13.4.0 type definitions (firebase/app, firebase/app-check,
// firebase/ai, firebase/remote-config), read on 19 Nov 2026.
// - Trusted Types: the reCAPTCHA-only default policy is created before App Check starts (live test finding 2).
// - App Check: reCAPTCHA Enterprise provider with automatic token refresh. A debug token, when given, is set
//   on self.FIREBASE_APPCHECK_DEBUG_TOKEN before App Check starts (the global the SDK reads). appCheckReady()
//   gets one token, so a broken App Check is known before any cloud call (getToken throws on failure).
// - Remote Config: read at runtime start (live test finding 5), bounded to 3 s in total; any failure or
//   timeout keeps the defaults in code.
// - On-device: deviceAvailability() asks the Prompt API (LanguageModel.availability, feature-detected) with the
//   same English input and output languages the model is created with (live test findings 3 and 4). The SDK in
//   on-device-only mode waits for a download, and with no LanguageModel global it calls the cloud even in
//   on-device-only mode (callCloudOrDevice in @firebase/ai 3.1.0), so firebase-port.ts checks this first.
// - Hybrid inference: getGenerativeModel(ai, { mode, inCloudParams, onDeviceParams }); the answer says where it
//   ran through EnhancedGenerateContentResponse.inferenceSource ('on_device' or 'in_cloud').
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceSource,
  type GenerativeModel,
  type LanguageModelCreateCoreOptions,
} from 'firebase/ai';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getToken,
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from 'firebase/app-check';
import { fetchAndActivate, getBoolean, getRemoteConfig, getString } from 'firebase/remote-config';
import type { HybridMode } from './consent';
import type { FirebaseWebConfig } from './firebase-config';
import type { ModelRequest } from './model-port';
import { installRecaptchaDefaultPolicy } from '../recaptcha-trusted-types';

/** Remote Config keys and their defaults in code (D100(m): one default model name). */
export const REMOTE_KEYS = { killSwitch: 'ai_kill_switch', modelName: 'ai_model_name' } as const;
/** Stable model on the Gemini Developer API (Firebase AI Logic models page, read 19 Nov 2026; F29). */
export const DEFAULT_MODEL_NAME = 'gemini-3.8-flash';
/** The whole Remote Config read (storage, Installations and fetch) must finish within this time. */
export const REMOTE_READ_TIMEOUT_MS = 3000;
const REMOTE_MIN_FETCH_INTERVAL_MS = 60 * 60 * 1000;
/** Same limit as the ritual's 8 second timeout (EXTRACTION_TIMEOUT_MS). */
const REQUEST_TIMEOUT_MS = 8000;
const APP_NAME = 'clawback-ai';
const MODEL_NAME = /^gemini-[a-z0-9.-]+$/;

/**
 * English in and out for every on-device request (live test finding 4: Chrome supports de, en, es, fr and ja
 * output, not Telugu). The answer is JSON with values copied from the paste, so English output is right.
 */
export const DEVICE_LANGUAGES: LanguageModelCreateCoreOptions = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
};

export const DEFAULT_SETTINGS: RuntimeSettings = {
  killSwitch: false,
  modelName: DEFAULT_MODEL_NAME,
};

export interface RuntimeSettings {
  readonly killSwitch: boolean;
  readonly modelName: string;
}

export type AnswerSource = 'device' | 'cloud' | 'unknown';

/** Prompt API availability values, plus 'missing' when the browser has no LanguageModel API. */
export type DeviceAvailability =
  'available' | 'downloadable' | 'downloading' | 'unavailable' | 'missing';

export interface RuntimeAnswer {
  readonly text: string;
  readonly source: AnswerSource;
}

export interface FirebaseRuntime {
  settings(): Promise<RuntimeSettings>;
  /** The on-device model state, with the same languages the model is created with. Never throws. */
  deviceAvailability(): Promise<DeviceAvailability>;
  /** Resolves once an App Check token is held; rejects with the App Check error otherwise. */
  appCheckReady(): Promise<void>;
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

function isAvailability(value: unknown): value is Exclude<DeviceAvailability, 'missing'> {
  return (
    value === 'available' ||
    value === 'downloadable' ||
    value === 'downloading' ||
    value === 'unavailable'
  );
}

/** Reads the Prompt API state from a global object, feature-detected. Never throws. */
export async function readDeviceAvailability(host: object): Promise<DeviceAvailability> {
  let api: unknown;
  try {
    api = Reflect.get(host, 'LanguageModel');
  } catch {
    // A getter threw: treated like a browser without the API.
    return 'missing';
  }
  if ((typeof api !== 'object' && typeof api !== 'function') || api === null) return 'missing';
  const check: unknown = Reflect.get(api, 'availability');
  if (typeof check !== 'function') return 'missing';
  let value: unknown;
  try {
    value = await Reflect.apply(check, api, [DEVICE_LANGUAGES]);
  } catch {
    // The API refused the options or failed: not usable on this device now.
    return 'unavailable';
  }
  return isAvailability(value) ? value : 'unavailable';
}

/**
 * App Check per started app. initializeApp and initializeAppCheck may run only once per app name, so a second
 * start (a retry after a failed step, or a second port) reuses what the first one made.
 */
const appChecks = new WeakMap<FirebaseApp, AppCheck>();

function startApp(
  config: FirebaseWebConfig,
  debugToken: string | null,
): { app: FirebaseApp; appCheck: AppCheck } {
  installRecaptchaDefaultPolicy(globalThis);
  if (debugToken !== null) Reflect.set(globalThis, 'FIREBASE_APPCHECK_DEBUG_TOKEN', debugToken);
  const existing = getApps().find((candidate) => candidate.name === APP_NAME);
  const known = existing === undefined ? undefined : appChecks.get(existing);
  if (existing !== undefined && known !== undefined) return { app: existing, appCheck: known };
  const app =
    existing ??
    initializeApp(
      {
        apiKey: config.apiKey,
        authDomain: config.authDomain,
        projectId: config.projectId,
        appId: config.appId,
      },
      APP_NAME,
    );
  const appCheck = initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(config.appCheckSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
  appChecks.set(app, appCheck);
  return { app, appCheck };
}

async function readSettings(app: FirebaseApp): Promise<RuntimeSettings> {
  const remote = getRemoteConfig(app);
  remote.settings = {
    fetchTimeoutMillis: REMOTE_READ_TIMEOUT_MS,
    minimumFetchIntervalMillis: REMOTE_MIN_FETCH_INTERVAL_MS,
  };
  remote.defaultConfig = {
    [REMOTE_KEYS.killSwitch]: DEFAULT_SETTINGS.killSwitch,
    [REMOTE_KEYS.modelName]: DEFAULT_SETTINGS.modelName,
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

/** The settings, or the defaults when the read fails or takes longer than REMOTE_READ_TIMEOUT_MS. */
function boundedSettings(app: FirebaseApp): Promise<RuntimeSettings> {
  return new Promise<RuntimeSettings>((resolve) => {
    const timer = setTimeout(() => {
      resolve(DEFAULT_SETTINGS);
    }, REMOTE_READ_TIMEOUT_MS);
    readSettings(app).then(
      (settings) => {
        clearTimeout(timer);
        resolve(settings);
      },
      () => {
        // getRemoteConfig itself failed: the defaults in code stay in force.
        clearTimeout(timer);
        resolve(DEFAULT_SETTINGS);
      },
    );
  });
}

export function startRuntime(
  config: FirebaseWebConfig,
  debugToken: string | null,
): FirebaseRuntime {
  const { app, appCheck } = startApp(config, debugToken);
  const ai = getAI(app, { backend: new GoogleAIBackend() });
  const models = new Map<string, GenerativeModel>();
  // Read at start (live test finding 5), once per runtime.
  const settings = boundedSettings(app);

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
            ...DEVICE_LANGUAGES,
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
      return settings;
    },
    deviceAvailability() {
      return readDeviceAvailability(globalThis);
    },
    async appCheckReady() {
      await getToken(appCheck, false);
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
