// evidence-extractor R9.1, R9.2 (T-074, 19 Nov 2026 live-test fixes; D124): the on-device availability gate, the
// download rule, the kill switch and the bounded setup steps of the Firebase port, tested from the outside with
// every dependency injected (no Firebase SDK, no network). Cloud consent is module state, so each test starts and
// ends with it withdrawn. Complements firebase-port.test.ts, which covers the earlier behaviour.
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { MANUAL_CODES } from '../ritual/extraction-port';
import {
  MODE_ONLY_ON_DEVICE,
  MODE_PREFER_ON_DEVICE,
  recordCloudConsent,
  withdrawCloudConsent,
} from './consent';
import type { EnvValues, FirebaseWebConfig } from './firebase-config';
import { createFirebaseModel, type FirebaseDeps } from './firebase-port';
import type {
  DeviceAvailability,
  FirebaseRuntime,
  RuntimeAnswer,
  RuntimeSettings,
} from './firebase-runtime';
import { ModelError, type ModelRequest } from './model-port';
import { RESPONSE_SCHEMA } from './schema';

beforeEach(() => {
  withdrawCloudConsent();
});
afterEach(() => {
  withdrawCloudConsent();
});

const ENV: EnvValues = {
  VITE_FIREBASE_API_KEY: 'fake-api-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'fake.example.test',
  VITE_FIREBASE_PROJECT_ID: 'fake-project',
  VITE_FIREBASE_APP_ID: 'fake-app-id',
  VITE_FIREBASE_APPCHECK_SITE_KEY: 'fake-site-key',
};
const REQUEST: ModelRequest = {
  systemInstruction: 'fake system instruction',
  userContent: '{"text":"fake masked text"}',
  locale: 'en',
  responseSchema: RESPONSE_SCHEMA,
};
const OK_SETTINGS: RuntimeSettings = { killSwitch: false, modelName: 'gemini-fake-model' };
const OK_ANSWER: RuntimeAnswer = { text: '{"ok":true}', source: 'cloud' };
const SETUP_MS = 15;
const NEVER = (): Promise<never> => new Promise<never>(() => undefined);

type RuntimeModule = Awaited<ReturnType<FirebaseDeps['loadRuntime']>>;

interface Script {
  settings: () => Promise<RuntimeSettings>;
  availability: () => Promise<DeviceAvailability>;
  appCheck: () => Promise<void>;
  generate: () => Promise<RuntimeAnswer>;
  prepare: () => Promise<void>;
}

function rejectWith(reason: unknown): Promise<never> {
  return (async (): Promise<never> => {
    await Promise.resolve();
    throw reason;
  })();
}

function build(script: Partial<Script> = {}, overrides: Partial<FirebaseDeps> = {}) {
  const calls = { availability: 0, appCheck: 0, generate: [] as string[], prepare: [] as string[] };
  const runtime: FirebaseRuntime = {
    settings: () => (script.settings ?? (() => Promise.resolve(OK_SETTINGS)))(),
    deviceAvailability: () => {
      calls.availability += 1;
      return (script.availability ?? (() => Promise.resolve('available' as const)))();
    },
    appCheckReady: () => {
      calls.appCheck += 1;
      return (script.appCheck ?? (() => Promise.resolve()))();
    },
    prepareDeviceModel: (mode) => {
      calls.prepare.push(mode);
      return (script.prepare ?? (() => Promise.resolve()))();
    },
    generate: (_request, mode) => {
      calls.generate.push(mode);
      return (script.generate ?? (() => Promise.resolve(OK_ANSWER)))();
    },
  };
  const port = createFirebaseModel({
    env: ENV,
    hasDom: true,
    online: () => true,
    now: () => 0,
    hasUserActivation: () => true,
    debugToken: () => Promise.resolve(null),
    setupTimeoutMs: SETUP_MS,
    loadRuntime: (): Promise<RuntimeModule> =>
      Promise.resolve({
        startRuntime: (_config: FirebaseWebConfig, _token: string | null): FirebaseRuntime =>
          runtime,
      }),
    ...overrides,
  });
  return { port, calls };
}

async function outcomeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: unknown) {
    return error instanceof ModelError ? error.code : 'not-a-ModelError';
  }
  return 'resolved';
}

const signal = (): AbortSignal => new AbortController().signal;
const generateOnce = (port: ReturnType<typeof build>['port']): Promise<string> =>
  outcomeOf(port.generate(REQUEST, signal()));

async function flush(): Promise<void> {
  for (let i = 0; i < 5; i += 1) await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

const NOT_READY: readonly DeviceAvailability[] = [
  'downloadable',
  'downloading',
  'unavailable',
  'missing',
];

describe('evidence-extractor R9.1: availability gate without consent (D124)', () => {
  test('evidence-extractor R9.1: available -> the on-device request runs and nothing else is needed', async () => {
    const { port, calls } = build({ availability: () => Promise.resolve('available') });
    expect(await port.generate(REQUEST, signal())).toBe(OK_ANSWER.text);
    expect(calls.generate).toEqual([MODE_ONLY_ON_DEVICE]);
    expect(calls.appCheck).toBe(0);
  });

  test.each(NOT_READY)(
    'evidence-extractor R9.1: %s without consent -> E-AI-NO-DEVICE and no generate call',
    async (state) => {
      const { port, calls } = build({ availability: () => Promise.resolve(state) });
      expect(await generateOnce(port)).toBe('E-AI-NO-DEVICE');
      expect(calls.generate).toEqual([]);
      expect(calls.appCheck).toBe(0);
    },
  );

  test('evidence-extractor R9.1: an unknown availability value is treated as not ready', async () => {
    const odd: readonly unknown[] = [
      'maybe',
      '',
      'AVAILABLE',
      null,
      undefined,
      0,
      {},
      ['available'],
    ];
    for (const value of odd) {
      const { port, calls } = build({
        availability: () => Promise.resolve(value as DeviceAvailability),
      });
      expect(await generateOnce(port), String(value)).toBe('E-AI-NO-DEVICE');
      expect(calls.generate).toEqual([]);
    }
  });

  test('evidence-extractor R9.2: an availability check that rejects gives a manual code and no generate call', async () => {
    const { port, calls } = build({
      availability: () => rejectWith(new Error('fake api failure')),
    });
    const outcome = await generateOnce(port);
    expect(MANUAL_CODES as readonly string[]).toContain(outcome);
    expect(calls.generate).toEqual([]);
  });

  test('evidence-extractor R9.1: the state is read again on every request', async () => {
    let state: DeviceAvailability = 'downloading';
    const { port, calls } = build({ availability: () => Promise.resolve(state) });
    expect(await generateOnce(port)).toBe('E-AI-NO-DEVICE');
    state = 'available';
    expect(await port.generate(REQUEST, signal())).toBe(OK_ANSWER.text);
    expect(calls.availability).toBe(2);
    expect(calls.generate).toHaveLength(1);
  });
});

describe('evidence-extractor R9.1: availability gate with consent (D124)', () => {
  test.each(NOT_READY)(
    'evidence-extractor R9.1: %s with consent -> App Check first, then the request prefers on-device',
    async (state) => {
      recordCloudConsent();
      const { port, calls } = build({ availability: () => Promise.resolve(state) });
      expect(await port.generate(REQUEST, signal())).toBe(OK_ANSWER.text);
      expect(calls.appCheck).toBe(1);
      expect(calls.generate).toEqual([MODE_PREFER_ON_DEVICE]);
    },
  );

  test('evidence-extractor R9.1: available with consent does not ask App Check', async () => {
    recordCloudConsent();
    const { port, calls } = build({ availability: () => Promise.resolve('available') });
    await port.generate(REQUEST, signal());
    expect(calls.appCheck).toBe(0);
    expect(calls.generate).toEqual([MODE_PREFER_ON_DEVICE]);
  });

  test('evidence-extractor R9.2: a broken App Check ends in E-KILL-SWITCH and nothing is sent', async () => {
    recordCloudConsent();
    const { port, calls } = build({
      availability: () => Promise.resolve('unavailable'),
      appCheck: () => rejectWith({ code: 'appCheck/fetch-status-error' }),
    });
    expect(await generateOnce(port)).toBe('E-KILL-SWITCH');
    expect(calls.generate).toEqual([]);
  });

  test('evidence-extractor R9.2: any other App Check failure is a manual code and nothing is sent', async () => {
    recordCloudConsent();
    const { port, calls } = build({
      availability: () => Promise.resolve('missing'),
      appCheck: () => rejectWith(new Error('fake app check failure')),
    });
    expect(MANUAL_CODES as readonly string[]).toContain(await generateOnce(port));
    expect(calls.generate).toEqual([]);
  });
});

describe('evidence-extractor R9.1: the on-device download starts once, after user activation (D124)', () => {
  test.each(['downloadable', 'downloading'] as const)(
    'evidence-extractor R9.1: %s with activation starts one download over many requests',
    async (state) => {
      const { port, calls } = build({ availability: () => Promise.resolve(state) });
      for (let i = 0; i < 4; i += 1) expect(await generateOnce(port)).toBe('E-AI-NO-DEVICE');
      expect(calls.prepare).toEqual([MODE_ONLY_ON_DEVICE]);
    },
  );

  test('evidence-extractor R9.1: no download starts while the page has had no user activation', async () => {
    const { port, calls } = build(
      { availability: () => Promise.resolve('downloadable') },
      { hasUserActivation: () => false },
    );
    for (let i = 0; i < 3; i += 1) await generateOnce(port);
    expect(calls.prepare).toEqual([]);
  });

  test('evidence-extractor R9.1: the download starts once when activation turns on later', async () => {
    let active = false;
    const { port, calls } = build(
      { availability: () => Promise.resolve('downloadable') },
      { hasUserActivation: () => active },
    );
    await generateOnce(port);
    await generateOnce(port);
    expect(calls.prepare).toEqual([]);
    active = true;
    await generateOnce(port);
    await generateOnce(port);
    expect(calls.prepare).toEqual([MODE_ONLY_ON_DEVICE]);
  });

  test('evidence-extractor R9.1: unavailable and missing never start a download', async () => {
    for (const state of ['unavailable', 'missing'] as const) {
      const { port, calls } = build({ availability: () => Promise.resolve(state) });
      for (let i = 0; i < 3; i += 1) await generateOnce(port);
      expect(calls.prepare, state).toEqual([]);
    }
  });

  test('evidence-extractor R9.1: after consent the download uses the prefer-on-device mode', async () => {
    recordCloudConsent();
    const { port, calls } = build({ availability: () => Promise.resolve('downloadable') });
    await generateOnce(port);
    expect(calls.prepare).toEqual([MODE_PREFER_ON_DEVICE]);
  });

  test('evidence-extractor R9.1: a download that never settles does not hold up the answer', async () => {
    const { port, calls } = build({
      availability: () => Promise.resolve('downloadable'),
      prepare: NEVER,
    });
    recordCloudConsent();
    const result = await Promise.race([
      port.generate(REQUEST, signal()),
      new Promise<string>((resolve) =>
        setTimeout(() => {
          resolve('stuck');
        }, 500),
      ),
    ]);
    expect(result).toBe(OK_ANSWER.text);
    expect(calls.prepare).toHaveLength(1);
    await flush();
  });
});

describe('evidence-extractor R9.2: kill switch from Remote Config', () => {
  test('evidence-extractor R9.2: the kill switch gives E-KILL-SWITCH and no model, download or App Check call', async () => {
    for (const consent of [false, true]) {
      withdrawCloudConsent();
      if (consent) recordCloudConsent();
      const { port, calls } = build({
        settings: () => Promise.resolve({ killSwitch: true, modelName: 'gemini-fake-model' }),
        availability: () => Promise.resolve('downloadable'),
      });
      expect(await generateOnce(port), String(consent)).toBe('E-KILL-SWITCH');
      expect(calls.generate).toEqual([]);
      expect(calls.prepare).toEqual([]);
      expect(calls.appCheck).toBe(0);
      expect(calls.availability).toBe(0);
    }
  });

  test('evidence-extractor R9.2: the kill switch wins over E-AI-NO-DEVICE', async () => {
    const { port } = build({
      settings: () => Promise.resolve({ killSwitch: true, modelName: 'gemini-fake-model' }),
      availability: () => Promise.resolve('unavailable'),
    });
    expect(await generateOnce(port)).toBe('E-KILL-SWITCH');
  });
});

describe('evidence-extractor R9.2: a hanging setup step is "not available", never "slow"', () => {
  test('evidence-extractor R9.2: loadRuntime that never settles -> E-KILL-SWITCH', async () => {
    const { port } = build({}, { loadRuntime: NEVER });
    expect(await generateOnce(port)).toBe('E-KILL-SWITCH');
  });

  test('evidence-extractor R9.2: debugToken that never settles -> E-KILL-SWITCH', async () => {
    const { port } = build({}, { debugToken: NEVER });
    expect(await generateOnce(port)).toBe('E-KILL-SWITCH');
  });

  test('evidence-extractor R9.2: settings that never settle -> E-KILL-SWITCH and no model call', async () => {
    const { port, calls } = build({ settings: NEVER });
    expect(await generateOnce(port)).toBe('E-KILL-SWITCH');
    expect(calls.generate).toEqual([]);
  });

  test('evidence-extractor R9.2: an availability check that never settles -> E-KILL-SWITCH and no model call', async () => {
    const { port, calls } = build({ availability: NEVER });
    expect(await generateOnce(port)).toBe('E-KILL-SWITCH');
    expect(calls.generate).toEqual([]);
  });

  test('evidence-extractor R9.2: an App Check token that never arrives -> E-KILL-SWITCH and nothing is sent', async () => {
    recordCloudConsent();
    const { port, calls } = build({
      availability: () => Promise.resolve('unavailable'),
      appCheck: NEVER,
    });
    expect(await generateOnce(port)).toBe('E-KILL-SWITCH');
    expect(calls.generate).toEqual([]);
  });

  test('evidence-extractor R9.2: none of the hanging steps can end in E-AI-TIMEOUT', async () => {
    const hangs: readonly (() => Promise<string>)[] = [
      () => generateOnce(build({}, { loadRuntime: NEVER }).port),
      () => generateOnce(build({}, { debugToken: NEVER }).port),
      () => generateOnce(build({ settings: NEVER }).port),
      () => generateOnce(build({ availability: NEVER }).port),
    ];
    for (const run of hangs) expect(await run()).not.toBe('E-AI-TIMEOUT');
  });

  test('evidence-extractor R9.2: a real model wait is not cut by the setup limit', async () => {
    const { port } = build({ generate: NEVER });
    const result = await Promise.race([
      generateOnce(port),
      new Promise<string>((resolve) =>
        setTimeout(() => {
          resolve('still waiting');
        }, SETUP_MS * 6),
      ),
    ]);
    expect(result).toBe('still waiting');
  });
});
