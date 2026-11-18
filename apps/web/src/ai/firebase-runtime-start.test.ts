// evidence-extractor R9.1, R9.2 (T-074, 19 Nov 2026 live-test fixes; D100 m; D124): the Remote Config read at runtime
// start (read once, 3 s limit, failure keeps the defaults, kill switch, model-name fallback) and the on-device
// availability probe, tested with the four Firebase packages replaced by fakes (no network). Complements
// firebase-runtime.test.ts.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { FirebaseWebConfig } from './firebase-config';
import {
  DEFAULT_MODEL_NAME,
  DEFAULT_SETTINGS,
  DEVICE_LANGUAGES,
  readDeviceAvailability,
  REMOTE_KEYS,
  REMOTE_READ_TIMEOUT_MS,
  startRuntime,
} from './firebase-runtime';

const h = vi.hoisted(() => {
  class FakeProvider {
    readonly siteKey: string;
    constructor(siteKey: string) {
      this.siteKey = siteKey;
    }
  }
  class FakeBackend {
    readonly kind = 'fake-backend';
  }
  return {
    FakeProvider,
    FakeBackend,
    initializeApp: vi.fn(),
    initializeAppCheck: vi.fn(),
    getRemoteConfig: vi.fn(),
    fetchAndActivate: vi.fn(),
    getBoolean: vi.fn(),
    getString: vi.fn(),
    getAI: vi.fn(),
    getApps: vi.fn(),
    getToken: vi.fn(),
    getGenerativeModel: vi.fn(),
  };
});

vi.mock('firebase/app', () => ({ initializeApp: h.initializeApp, getApps: h.getApps }));
vi.mock('firebase/app-check', () => ({
  getToken: h.getToken,
  initializeAppCheck: h.initializeAppCheck,
  ReCaptchaEnterpriseProvider: h.FakeProvider,
}));
vi.mock('firebase/remote-config', () => ({
  getRemoteConfig: h.getRemoteConfig,
  fetchAndActivate: h.fetchAndActivate,
  getBoolean: h.getBoolean,
  getString: h.getString,
}));
vi.mock('firebase/ai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('firebase/ai')>();
  return {
    ...actual,
    getAI: h.getAI,
    getGenerativeModel: h.getGenerativeModel,
    GoogleAIBackend: h.FakeBackend,
  };
});

const CONFIG: FirebaseWebConfig = {
  apiKey: 'fake-api-key',
  authDomain: 'fake.example.test',
  projectId: 'fake-project',
  appId: 'fake-app-id',
  appCheckSiteKey: 'fake-site-key',
};

interface FakeRemote {
  settings: unknown;
  defaultConfig: Record<string, unknown>;
}

let remote: FakeRemote;

/** Remote values are read from `remoteValues` once `fetchAndActivate` has resolved, else from defaultConfig. */
function arrange(
  fetchAndActivate: () => Promise<boolean>,
  remoteValues: { killSwitch: unknown; modelName: unknown } | null = null,
): void {
  remote = { settings: undefined, defaultConfig: {} };
  let activated = false;
  h.initializeApp.mockReturnValue({ name: 'fake-app' });
  h.getApps.mockReturnValue([]);
  h.getRemoteConfig.mockReturnValue(remote);
  h.getAI.mockReturnValue({ name: 'fake-ai' });
  h.fetchAndActivate.mockImplementation(async () => {
    const result = await fetchAndActivate();
    activated = true;
    return result;
  });
  const read = (_remote: FakeRemote, key: string): unknown => {
    if (activated && remoteValues !== null) {
      return key === REMOTE_KEYS.killSwitch ? remoteValues.killSwitch : remoteValues.modelName;
    }
    return remote.defaultConfig[key];
  };
  h.getBoolean.mockImplementation(read);
  h.getString.mockImplementation(read);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useRealTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('evidence-extractor R9.2: Remote Config read at runtime start', () => {
  test('evidence-extractor R9.2: the read is bounded to 3 seconds (constant and fetch timeout)', async () => {
    expect(REMOTE_READ_TIMEOUT_MS).toBe(3000);
    arrange(() => Promise.resolve(true));
    await startRuntime(CONFIG, null).settings();
    expect(remote.settings).toMatchObject({ fetchTimeoutMillis: 3000 });
  });

  test('evidence-extractor R9.2: a fetch that never ends gives the defaults at 3 s, not before', async () => {
    vi.useFakeTimers();
    arrange(() => new Promise<boolean>(() => undefined));
    const pending = startRuntime(CONFIG, null).settings();
    let done = false;
    void pending.then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(2999);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
    expect(await pending).toEqual(DEFAULT_SETTINGS);
  });

  test('evidence-extractor R9.2: a fetch that finishes after the 3 s limit does not change the answer', async () => {
    vi.useFakeTimers();
    let finish: (value: boolean) => void = () => undefined;
    arrange(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve;
        }),
      { killSwitch: true, modelName: 'gemini-3.5-flash-lite' },
    );
    const runtime = startRuntime(CONFIG, null);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await runtime.settings()).toEqual(DEFAULT_SETTINGS);
    finish(true);
    await vi.advanceTimersByTimeAsync(0);
    expect(await runtime.settings()).toEqual(DEFAULT_SETTINGS);
  });

  test('evidence-extractor R9.2: a fetch that works in time clears the timer', async () => {
    vi.useFakeTimers();
    arrange(() => Promise.resolve(true), { killSwitch: false, modelName: 'gemini-3.5-flash-lite' });
    const settings = await startRuntime(CONFIG, null).settings();
    expect(settings.modelName).toBe('gemini-3.5-flash-lite');
    expect(vi.getTimerCount()).toBe(0);
  });

  test('evidence-extractor R9.2: a rejected fetch keeps the defaults and still reads once', async () => {
    arrange(() => Promise.reject(new Error('fake remote config failure')));
    const runtime = startRuntime(CONFIG, null);
    expect(await runtime.settings()).toEqual({ killSwitch: false, modelName: DEFAULT_MODEL_NAME });
    expect(await runtime.settings()).toEqual(DEFAULT_SETTINGS);
    expect(h.fetchAndActivate).toHaveBeenCalledTimes(1);
  });

  test('evidence-extractor R9.2: getRemoteConfig throwing keeps the defaults and never throws at the caller', async () => {
    arrange(() => Promise.resolve(true));
    h.getRemoteConfig.mockImplementation(() => {
      throw new Error('fake storage failure');
    });
    const runtime = startRuntime(CONFIG, null);
    expect(await runtime.settings()).toEqual(DEFAULT_SETTINGS);
  });

  test('evidence-extractor R9.2: the read starts with the runtime and is not repeated by settings() calls', async () => {
    arrange(() => Promise.resolve(true));
    const runtime = startRuntime(CONFIG, null);
    expect(h.getRemoteConfig).toHaveBeenCalledTimes(1);
    await runtime.settings();
    await runtime.settings();
    await runtime.settings();
    expect(h.getRemoteConfig).toHaveBeenCalledTimes(1);
    expect(h.fetchAndActivate).toHaveBeenCalledTimes(1);
  });

  test('evidence-extractor R9.2: the kill switch from Remote Config is passed on and no model is created', async () => {
    arrange(() => Promise.resolve(true), { killSwitch: true, modelName: DEFAULT_MODEL_NAME });
    const settings = await startRuntime(CONFIG, null).settings();
    expect(settings.killSwitch).toBe(true);
    expect(h.getGenerativeModel).not.toHaveBeenCalled();
  });

  test('evidence-extractor R9.1: -latest aliases and malformed names fall back to the default model', async () => {
    const bad: readonly string[] = [
      'gemini-3.8-flash-latest',
      'gemini-flash-latest',
      'gpt-4',
      '',
      ' gemini-3.8-flash',
      'gemini-3.8-flash\n',
      'GEMINI-3.8-FLASH',
      'gemini-3.8 flash',
      'gemini-3.8/flash',
      'models/gemini-3.8-flash',
      '__proto__',
      'constructor',
      'gemini-\u{1F600}',
      `gemini-${'a'.repeat(100_000)}-latest`,
    ];
    for (const modelName of bad) {
      arrange(() => Promise.resolve(true), { killSwitch: false, modelName });
      const settings = await startRuntime(CONFIG, null).settings();
      expect(settings.modelName, JSON.stringify(modelName.slice(0, 40))).toBe(DEFAULT_MODEL_NAME);
    }
  });

  test('evidence-extractor R9.1: a good explicit model name from Remote Config is used', async () => {
    arrange(() => Promise.resolve(true), { killSwitch: false, modelName: 'gemini-3.5-flash-lite' });
    expect((await startRuntime(CONFIG, null).settings()).modelName).toBe('gemini-3.5-flash-lite');
  });
});

// ---- on-device availability probe -----------------------------------------------------------------------------

describe('evidence-extractor R9.1: readDeviceAvailability (D124)', () => {
  test('evidence-extractor R9.1: the four Prompt API values pass through', async () => {
    for (const value of ['available', 'downloadable', 'downloading', 'unavailable'] as const) {
      const host = { LanguageModel: { availability: () => Promise.resolve(value) } };
      expect(await readDeviceAvailability(host), value).toBe(value);
    }
  });

  test('evidence-extractor R9.1: a browser without the API is "missing"', async () => {
    const hosts: readonly object[] = [
      {},
      Object.create(null) as object,
      { LanguageModel: undefined },
      { LanguageModel: null },
      { LanguageModel: 'yes' },
      { LanguageModel: 42 },
      { LanguageModel: {} },
      { LanguageModel: { availability: 'not a function' } },
      { LanguageModel: { availability: null } },
      { LanguageModel: function Plain() {} },
    ];
    for (const host of hosts) expect(await readDeviceAvailability(host)).toBe('missing');
  });

  test('evidence-extractor R9.1: a getter that throws counts as "missing" and never throws', async () => {
    const host = Object.defineProperty({}, 'LanguageModel', {
      get() {
        throw new Error('fake getter failure');
      },
    });
    expect(await readDeviceAvailability(host)).toBe('missing');
  });

  test('evidence-extractor R9.1: an API that throws or rejects is "unavailable"', async () => {
    const throwing = {
      LanguageModel: {
        availability: () => {
          throw new Error('fake sync failure');
        },
      },
    };
    const rejecting = {
      LanguageModel: { availability: () => Promise.reject(new Error('fake async failure')) },
    };
    expect(await readDeviceAvailability(throwing)).toBe('unavailable');
    expect(await readDeviceAvailability(rejecting)).toBe('unavailable');
  });

  test('evidence-extractor R9.1: an unknown value is "unavailable"', async () => {
    const odd: readonly unknown[] = [
      'maybe',
      '',
      'AVAILABLE',
      ' available',
      null,
      undefined,
      0,
      -0,
      NaN,
      Infinity,
      {},
      [],
      ['available'],
      'missing',
      '__proto__',
      'constructor',
    ];
    for (const value of odd) {
      const host = { LanguageModel: { availability: () => Promise.resolve(value) } };
      expect(await readDeviceAvailability(host), String(value)).toBe('unavailable');
    }
  });

  test('evidence-extractor R9.1: availability is asked with English in and out, on the API object itself', async () => {
    const seen: { options: unknown; self: unknown }[] = [];
    const api = {
      availability(this: unknown, options: unknown) {
        seen.push({ options, self: this });
        return Promise.resolve('available');
      },
    };
    await readDeviceAvailability({ LanguageModel: api });
    expect(seen).toHaveLength(1);
    expect(seen[0]?.self).toBe(api);
    expect(seen[0]?.options).toEqual(DEVICE_LANGUAGES);
    expect(DEVICE_LANGUAGES).toEqual({
      expectedInputs: [{ type: 'text', languages: ['en'] }],
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
    });
  });

  test('evidence-extractor R9.1: a function-style API (class with a static method) works', async () => {
    class FakeLanguageModel {
      readonly kind = 'fake';

      static availability(): Promise<string> {
        return Promise.resolve('downloadable');
      }
    }
    expect(await readDeviceAvailability({ LanguageModel: FakeLanguageModel })).toBe('downloadable');
  });

  test('evidence-extractor R9.1: the runtime reads the global LanguageModel when asked', async () => {
    arrange(() => Promise.resolve(true));
    const runtime = startRuntime(CONFIG, null);
    expect(await runtime.deviceAvailability()).toBe('missing');
    Reflect.set(globalThis, 'LanguageModel', {
      availability: () => Promise.resolve('downloading'),
    });
    try {
      expect(await runtime.deviceAvailability()).toBe('downloading');
    } finally {
      Reflect.deleteProperty(globalThis, 'LanguageModel');
    }
    expect(await runtime.deviceAvailability()).toBe('missing');
  });
});
