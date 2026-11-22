// evidence-extractor R9.1, R9.2, R9.4 (T-074; D100 a, b, c, m; D124): the Firebase runtime, with the four
// Firebase packages replaced by fakes, so nothing touches the network. The fake Remote Config answers from its
// defaultConfig until a fetch has been activated, like the real SDK, so the defaults the code sets matter.
// firebase/ai keeps its real constants (InferenceSource) through importOriginal.
import * as fc from 'fast-check';
import { InferenceSource } from 'firebase/ai';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import type { FirebaseWebConfig } from './firebase-config';
import {
  DEFAULT_MODEL_NAME,
  REMOTE_KEYS,
  sourceOf,
  startRuntime,
  usableModelName,
} from './firebase-runtime';

interface FakeRemote {
  settings: unknown;
  defaultConfig: Record<string, unknown>;
}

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

// 19 Nov 2026: the runtime now reuses an app that was already started (getApps) and reads one App Check token
// before a cloud call (getToken), so the fakes have both.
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

const TOKEN_GLOBAL = 'FIREBASE_APPCHECK_DEBUG_TOKEN';
const FAKE_APP = { name: 'fake-app' };

let remote: FakeRemote;
let activated: Record<string, unknown> | null;

/** `fetch`: 'reject' makes fetchAndActivate reject; otherwise it activates the given remote values. */
function arrange(fetch: 'reject' | { killSwitch: unknown; modelName: unknown }): void {
  remote = { settings: undefined, defaultConfig: {} };
  activated = null;
  h.initializeApp.mockReturnValue(FAKE_APP);
  h.getApps.mockReturnValue([]);
  h.getRemoteConfig.mockReturnValue(remote);
  h.getAI.mockReturnValue({ name: 'fake-ai' });
  h.fetchAndActivate.mockImplementation(() => {
    if (fetch === 'reject') return Promise.reject(new Error('fake remote config failure'));
    activated = {
      [REMOTE_KEYS.killSwitch]: fetch.killSwitch,
      [REMOTE_KEYS.modelName]: fetch.modelName,
    };
    return Promise.resolve(true);
  });
  const read = (_remote: FakeRemote, key: string): unknown =>
    (activated ?? remote.defaultConfig)[key];
  h.getBoolean.mockImplementation(read);
  h.getString.mockImplementation(read);
}

beforeEach(() => {
  vi.resetAllMocks();
  Reflect.deleteProperty(globalThis, TOKEN_GLOBAL);
});
afterEach(() => {
  Reflect.deleteProperty(globalThis, TOKEN_GLOBAL);
});

// ---- usableModelName -----------------------------------------------------------------------------------------

describe('evidence-extractor R9.1: usableModelName (D100 m)', () => {
  test('evidence-extractor R9.1: the default is an explicit gemini name', () => {
    expect(DEFAULT_MODEL_NAME).toBe('gemini-3.5-flash-lite');
  });

  test('evidence-extractor R9.1: explicit gemini names are kept', () => {
    for (const name of [
      'gemini-3.8-flash',
      'gemini-3.5-flash-lite',
      'gemini-2.0-pro',
      'gemini-x',
    ]) {
      expect(usableModelName(name), name).toBe(name);
    }
  });

  test('evidence-extractor R9.1: -latest aliases and other names give the default', () => {
    const bad: readonly string[] = [
      'gemini-3.8-flash-latest',
      'gemini-latest',
      'gpt-4',
      '',
      ' ',
      'Gemini-3.8-flash',
      'GEMINI-3.8-FLASH',
      ' gemini-3.8-flash',
      'gemini-3.8-flash ',
      'gemini-3.8-flash\n',
      'gemini-',
      'gemini',
      '__proto__',
      'constructor',
      'gemini-3.8_flash',
      'gemini-3.8/flash',
      'gemini-😀',
      'models/gemini-3.8-flash',
      'x'.repeat(100_000),
    ];
    for (const name of bad)
      expect(usableModelName(name), JSON.stringify(name.slice(0, 20))).toBe(DEFAULT_MODEL_NAME);
  });

  test('evidence-extractor R9.1: property: a name that does not start with gemini- gives the default', () => {
    fc.assert(
      fc.property(
        fc.string().filter((name) => !name.startsWith('gemini-')),
        (name) => {
          expect(usableModelName(name)).toBe(DEFAULT_MODEL_NAME);
        },
      ),
      fcConfig(),
    );
  });

  test('evidence-extractor R9.1: property: a gemini- name with a character outside a-z 0-9 . - gives the default', () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.constantFrom(' ', '_', 'A', '/', '\n', '😀', '\u0000', 'é'),
        fc.string(),
        (head, bad, tail) => {
          const clean = (s: string): string => s.replace(/[^a-z0-9.-]/g, '');
          expect(usableModelName(`gemini-${clean(head)}${bad}${clean(tail)}`)).toBe(
            DEFAULT_MODEL_NAME,
          );
        },
      ),
      fcConfig(),
    );
  });

  test('evidence-extractor R9.1: property: gemini- plus lowercase letters, digits, dots and dashes is kept unless it ends in -latest', () => {
    const body = fc
      .array(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789.-'.split('')), {
        minLength: 1,
        maxLength: 30,
      })
      .map((chars) => chars.join(''));
    fc.assert(
      fc.property(body, (tail) => {
        const name = `gemini-${tail}`;
        expect(usableModelName(name)).toBe(name.endsWith('-latest') ? DEFAULT_MODEL_NAME : name);
      }),
      fcConfig(),
    );
  });
});

// ---- sourceOf ------------------------------------------------------------------------------------------------

describe('evidence-extractor R9.1: sourceOf (D124, T-220)', () => {
  test('evidence-extractor R9.1: the SDK constants map to device and cloud', () => {
    expect(sourceOf(InferenceSource.ON_DEVICE)).toBe('device');
    expect(sourceOf(InferenceSource.IN_CLOUD)).toBe('cloud');
    expect(sourceOf('on_device')).toBe('device');
    expect(sourceOf('in_cloud')).toBe('cloud');
  });

  test('evidence-extractor R9.1: anything else gives unknown', () => {
    const others: readonly unknown[] = [
      undefined,
      null,
      '',
      'ON_DEVICE',
      'cloud',
      'device',
      ' on_device',
      0,
      -0,
      NaN,
      Infinity,
      {},
      [],
      ['on_device'],
      { toString: () => 'on_device' },
    ];
    for (const value of others) expect(sourceOf(value), String(value)).toBe('unknown');
  });

  test('evidence-extractor R9.1: property: any other value gives unknown', () => {
    fc.assert(
      fc.property(
        fc.anything().filter((v) => v !== 'on_device' && v !== 'in_cloud'),
        (value) => {
          expect(sourceOf(value)).toBe('unknown');
        },
      ),
      fcConfig(),
    );
  });
});

// ---- startRuntime with fake Firebase packages ------------------------------------------------------------------

describe('evidence-extractor R9.1, R9.2: Remote Config settings', () => {
  test('evidence-extractor R9.2: a failing fetch keeps the defaults in code', async () => {
    arrange('reject');
    const runtime = startRuntime(CONFIG, null);
    expect(await runtime.settings()).toEqual({ killSwitch: false, modelName: DEFAULT_MODEL_NAME });
    expect(h.fetchAndActivate).toHaveBeenCalledTimes(1);
  });

  test('evidence-extractor R9.2: the code sets defaultConfig with the kill switch off and the default model', async () => {
    arrange('reject');
    await startRuntime(CONFIG, null).settings();
    expect(remote.defaultConfig).toEqual({
      [REMOTE_KEYS.killSwitch]: false,
      [REMOTE_KEYS.modelName]: DEFAULT_MODEL_NAME,
    });
  });

  test('evidence-extractor R9.1: remote values are used when the fetch works', async () => {
    arrange({ killSwitch: true, modelName: 'gemini-3.5-flash-lite' });
    expect(await startRuntime(CONFIG, null).settings()).toEqual({
      killSwitch: true,
      modelName: 'gemini-3.5-flash-lite',
    });
    arrange({ killSwitch: false, modelName: 'gemini-3.5-flash-lite' });
    expect(await startRuntime(CONFIG, null).settings()).toEqual({
      killSwitch: false,
      modelName: 'gemini-3.5-flash-lite',
    });
  });

  test('evidence-extractor R9.1: a bad remote model name gives the default', async () => {
    for (const modelName of ['gpt-4', 'gemini-3.8-flash-latest', '', 'Gemini-3.8-flash']) {
      arrange({ killSwitch: false, modelName });
      expect(await startRuntime(CONFIG, null).settings(), modelName).toEqual({
        killSwitch: false,
        modelName: DEFAULT_MODEL_NAME,
      });
    }
  });

  test('evidence-extractor R9.1: settings are computed once per runtime', async () => {
    arrange({ killSwitch: false, modelName: 'gemini-3.5-flash-lite' });
    const runtime = startRuntime(CONFIG, null);
    const [first, second] = await Promise.all([runtime.settings(), runtime.settings()]);
    const third = await runtime.settings();
    expect(second).toEqual(first);
    expect(third).toEqual(first);
    expect(h.fetchAndActivate).toHaveBeenCalledTimes(1);
  });

  // 19 Nov 2026 (live test finding 5): the read now starts at runtime start, once; settings() returns it.
  test('evidence-extractor R9.1: the Remote Config read starts at runtime start, once', async () => {
    arrange('reject');
    const runtime = startRuntime(CONFIG, null);
    await Promise.resolve();
    expect(h.getRemoteConfig).toHaveBeenCalledTimes(1);
    await runtime.settings();
    await runtime.settings();
    expect(h.fetchAndActivate).toHaveBeenCalledTimes(1);
  });
});

describe('evidence-extractor R9.4: App Check start', () => {
  test('evidence-extractor R9.4: no debug token leaves the global untouched', () => {
    arrange('reject');
    startRuntime(CONFIG, null);
    expect(Object.hasOwn(globalThis, TOKEN_GLOBAL)).toBe(false);
  });

  test('evidence-extractor R9.4: a debug token is set on the global before App Check starts', () => {
    arrange('reject');
    let seenAtStart: unknown;
    h.initializeAppCheck.mockImplementation(() => {
      seenAtStart = Reflect.get(globalThis, TOKEN_GLOBAL);
    });
    startRuntime(CONFIG, 'fake-debug-token');
    expect(Reflect.get(globalThis, TOKEN_GLOBAL)).toBe('fake-debug-token');
    expect(seenAtStart).toBe('fake-debug-token');
  });

  test('evidence-extractor R9.4: an empty-string token is still a token that is passed on', () => {
    arrange('reject');
    startRuntime(CONFIG, '');
    expect(Reflect.get(globalThis, TOKEN_GLOBAL)).toBe('');
  });

  test('evidence-extractor R9.1: initializeAppCheck gets auto refresh and a provider built with the site key', () => {
    arrange('reject');
    startRuntime(CONFIG, null);
    expect(h.initializeAppCheck).toHaveBeenCalledTimes(1);
    const [app, options] = h.initializeAppCheck.mock.calls[0] as [unknown, Record<string, unknown>];
    expect(app).toBe(FAKE_APP);
    expect(options['isTokenAutoRefreshEnabled']).toBe(true);
    expect(options['provider']).toBeInstanceOf(h.FakeProvider);
    expect((options['provider'] as InstanceType<typeof h.FakeProvider>).siteKey).toBe(
      'fake-site-key',
    );
  });

  test('evidence-extractor R9.1: the app is started with the four public values only', () => {
    arrange('reject');
    startRuntime(CONFIG, 'fake-debug-token');
    expect(h.initializeApp).toHaveBeenCalledTimes(1);
    const [appOptions] = h.initializeApp.mock.calls[0] as [Record<string, unknown>];
    expect(appOptions).toEqual({
      apiKey: 'fake-api-key',
      authDomain: 'fake.example.test',
      projectId: 'fake-project',
      appId: 'fake-app-id',
    });
    expect(JSON.stringify(appOptions)).not.toContain('fake-debug-token');
    expect(JSON.stringify(appOptions)).not.toContain('fake-site-key');
  });
});
