// evidence-extractor R9.1, R9.2 (T-074; D100 b, c, d, m; D124): the Firebase model port, tested from the
// outside. Every dependency is injected: no network, no Firebase SDK call. Only the SDK's two constant
// tables (InferenceMode) are imported, to check that the strings in consent.ts match them.
// Cloud consent is module state, so each test starts and ends with it withdrawn.
import * as fc from 'fast-check';
import { InferenceMode } from 'firebase/ai';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { MANUAL_CODES } from '../ritual/extraction-port';
import {
  hasCloudConsent,
  inferenceModeFor,
  MODE_ONLY_ON_DEVICE,
  MODE_PREFER_ON_DEVICE,
  recordCloudConsent,
  withdrawCloudConsent,
  type HybridMode,
} from './consent';
import {
  PLANNED_CONFIG_KEYS,
  type ConfigKey,
  type EnvValues,
  type FirebaseWebConfig,
} from './firebase-config';
import { createFirebaseModel, type AnswerMeta, type FirebaseDeps } from './firebase-port';
import type {
  DeviceAvailability,
  FirebaseRuntime,
  RuntimeAnswer,
  RuntimeSettings,
  AnswerSource,
} from './firebase-runtime';
import { ModelError, type ModelRequest } from './model-port';
import { RESPONSE_SCHEMA } from './schema';

beforeEach(() => {
  withdrawCloudConsent();
});
afterEach(() => {
  withdrawCloudConsent();
});

// ---- helpers -------------------------------------------------------------------------------------------

const FULL_ENV: EnvValues = {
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

const OK_ANSWER: RuntimeAnswer = { text: '{"ok":true}', source: 'device' };
const OK_SETTINGS: RuntimeSettings = { killSwitch: false, modelName: 'gemini-fake-model' };

type RuntimeModule = Awaited<ReturnType<FirebaseDeps['loadRuntime']>>;

interface Script {
  settings: () => Promise<RuntimeSettings>;
  availability: () => Promise<DeviceAvailability>;
  appCheck: () => Promise<void>;
  prepare: (call: number) => Promise<void>;
  generate: (call: number) => Promise<RuntimeAnswer>;
}

/** A promise that rejects with any value, including non-Error values. */
function rejectWith(reason: unknown): Promise<never> {
  return (async (): Promise<never> => {
    await Promise.resolve();
    throw reason;
  })();
}

function makeRuntime(script: Partial<Script> = {}) {
  const generateCalls: { mode: HybridMode; modelName: string }[] = [];
  const prepareCalls: { mode: HybridMode; modelName: string }[] = [];
  const signals: AbortSignal[] = [];
  let settingsCalls = 0;
  const runtime: FirebaseRuntime = {
    settings() {
      settingsCalls += 1;
      return script.settings === undefined ? Promise.resolve(OK_SETTINGS) : script.settings();
    },
    // 19 Nov 2026 (T-074 live-test fixes): the runtime now also reports on-device readiness and App Check.
    // The default fake has the on-device model ready, so the cases above keep their meaning; the readiness
    // gate itself is in the web-weaver list.
    deviceAvailability() {
      return script.availability === undefined
        ? Promise.resolve('available')
        : script.availability();
    },
    appCheckReady() {
      return script.appCheck === undefined ? Promise.resolve() : script.appCheck();
    },
    prepareDeviceModel(mode, modelName) {
      prepareCalls.push({ mode, modelName });
      return script.prepare === undefined ? Promise.resolve() : script.prepare(prepareCalls.length);
    },
    generate(_request, mode, modelName, signal) {
      generateCalls.push({ mode, modelName });
      signals.push(signal);
      return script.generate === undefined
        ? Promise.resolve(OK_ANSWER)
        : script.generate(generateCalls.length);
    },
  };
  return { runtime, generateCalls, prepareCalls, signals, settingsCalls: () => settingsCalls };
}

function harness(script: Partial<Script> = {}, overrides: Partial<FirebaseDeps> = {}) {
  const rt = makeRuntime(script);
  const loads = { count: 0 };
  const starts: { config: FirebaseWebConfig; token: string | null }[] = [];
  const deps: Partial<FirebaseDeps> = {
    env: FULL_ENV,
    hasDom: true,
    online: () => true,
    now: () => 0,
    hasUserActivation: () => true,
    loadRuntime: (): Promise<RuntimeModule> => {
      loads.count += 1;
      return Promise.resolve({
        startRuntime: (config: FirebaseWebConfig, token: string | null): FirebaseRuntime => {
          starts.push({ config, token });
          return rt.runtime;
        },
      });
    },
    debugToken: () => Promise.resolve(null),
    ...overrides,
  };
  return { port: createFirebaseModel(deps), rt, loads, starts };
}

/** The manual code of a rejection, 'resolved' if it resolved, or a note if it was not a ModelError. */
async function outcomeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error: unknown) {
    return error instanceof ModelError ? error.code : 'not-a-ModelError';
  }
  return 'resolved';
}

const signalOf = (): AbortSignal => new AbortController().signal;

/** Lets queued promise callbacks run (a rejected, un-awaited prepareDeviceModel resets its flag). */
async function flush(): Promise<void> {
  for (let i = 0; i < 5; i += 1) await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

function envWithout(key: ConfigKey): EnvValues {
  return Object.fromEntries(Object.entries(FULL_ENV).filter(([name]) => name !== key));
}

function envWith(key: ConfigKey, value: unknown): EnvValues {
  const record: Partial<Record<ConfigKey, unknown>> = { ...FULL_ENV };
  record[key] = value;
  return record;
}

// ---- case 1: no usable config or no DOM -> unavailable port -------------------------------------------

describe('evidence-extractor R9.1: config and DOM gate', () => {
  test('evidence-extractor R9.1: a missing key gives E-KILL-SWITCH and never loads the runtime', async () => {
    for (const key of PLANNED_CONFIG_KEYS) {
      const { port, loads } = harness({}, { env: envWithout(key) });
      expect(await outcomeOf(port.generate(REQUEST, signalOf())), key).toBe('E-KILL-SWITCH');
      expect(loads.count, key).toBe(0);
    }
  });

  test('evidence-extractor R9.1: an empty, blank or non-string value gives E-KILL-SWITCH', async () => {
    const bad: readonly unknown[] = [
      '',
      ' ',
      '\t\n ',
      42,
      0,
      -0,
      NaN,
      null,
      undefined,
      true,
      {},
      [],
      ['fake-api-key'],
    ];
    for (const key of PLANNED_CONFIG_KEYS) {
      for (const value of bad) {
        const { port, loads } = harness({}, { env: envWith(key, value) });
        expect(await outcomeOf(port.generate(REQUEST, signalOf())), `${key} ${String(value)}`).toBe(
          'E-KILL-SWITCH',
        );
        expect(loads.count, key).toBe(0);
      }
    }
  });

  test('evidence-extractor R9.1: a key that is only inherited from a prototype does not count', async () => {
    const inherited: EnvValues = Object.create(FULL_ENV) as EnvValues;
    const { port, loads } = harness({}, { env: inherited });
    expect(await outcomeOf(port.generate(REQUEST, signalOf()))).toBe('E-KILL-SWITCH');
    expect(loads.count).toBe(0);
  });

  test('evidence-extractor R9.1: no DOM with a full config gives E-KILL-SWITCH and never loads', async () => {
    const { port, loads } = harness({}, { hasDom: false });
    expect(await outcomeOf(port.generate(REQUEST, signalOf()))).toBe('E-KILL-SWITCH');
    expect(loads.count).toBe(0);
  });

  test('evidence-extractor R9.1: a full config with a DOM works and passes trimmed config to startRuntime', async () => {
    const padded: EnvValues = {
      VITE_FIREBASE_API_KEY: '  fake-api-key ',
      VITE_FIREBASE_AUTH_DOMAIN: '\tfake.example.test',
      VITE_FIREBASE_PROJECT_ID: 'fake-project\n',
      VITE_FIREBASE_APP_ID: ' fake-app-id ',
      VITE_FIREBASE_APPCHECK_SITE_KEY: ' fake-site-key',
    };
    const { port, starts } = harness({}, { env: padded });
    expect(await port.generate(REQUEST, signalOf())).toBe(OK_ANSWER.text);
    expect(starts).toEqual([
      {
        config: {
          apiKey: 'fake-api-key',
          authDomain: 'fake.example.test',
          projectId: 'fake-project',
          appId: 'fake-app-id',
          appCheckSiteKey: 'fake-site-key',
        },
        token: null,
      },
    ]);
  });

  test('evidence-extractor R9.2: an already aborted signal gives E-AI-TIMEOUT and loads nothing', async () => {
    const { port, loads, rt } = harness();
    const controller = new AbortController();
    controller.abort();
    expect(await outcomeOf(port.generate(REQUEST, controller.signal))).toBe('E-AI-TIMEOUT');
    expect(loads.count).toBe(0);
    expect(rt.generateCalls).toHaveLength(0);
  });
});

// ---- case 2: kill switch ---------------------------------------------------------------------------------

describe('evidence-extractor R9.2: Remote Config kill switch', () => {
  test('evidence-extractor R9.2: killSwitch true gives E-KILL-SWITCH and touches neither generate nor prepare', async () => {
    const { port, rt } = harness({
      settings: () => Promise.resolve({ killSwitch: true, modelName: 'gemini-fake-model' }),
    });
    for (let i = 0; i < 3; i += 1) {
      expect(await outcomeOf(port.generate(REQUEST, signalOf()))).toBe('E-KILL-SWITCH');
    }
    expect(rt.generateCalls).toHaveLength(0);
    expect(rt.prepareCalls).toHaveLength(0);
  });

  test('evidence-extractor R9.2: the kill switch wins even when the device is offline', async () => {
    const { port } = harness(
      { settings: () => Promise.resolve({ killSwitch: true, modelName: 'gemini-fake-model' }) },
      { online: () => false },
    );
    expect(await outcomeOf(port.generate(REQUEST, signalOf()))).toBe('E-KILL-SWITCH');
  });

  test('evidence-extractor R9.1: the model name from settings is passed to generate and prepare', async () => {
    const { port, rt } = harness({
      settings: () => Promise.resolve({ killSwitch: false, modelName: 'gemini-fake-other' }),
    });
    await port.generate(REQUEST, signalOf());
    expect(rt.generateCalls.map((c) => c.modelName)).toEqual(['gemini-fake-other']);
    expect(rt.prepareCalls.map((c) => c.modelName)).toEqual(['gemini-fake-other']);
  });
});

// ---- case 3: consent and inference mode --------------------------------------------------------------

describe('evidence-extractor R9.1: consent decides the inference mode (D124 b)', () => {
  test('evidence-extractor R9.1: the mode strings equal the SDK InferenceMode values', () => {
    expect(MODE_ONLY_ON_DEVICE).toBe(InferenceMode.ONLY_ON_DEVICE);
    expect(MODE_PREFER_ON_DEVICE).toBe(InferenceMode.PREFER_ON_DEVICE);
  });

  test('evidence-extractor R9.1: inferenceModeFor(false) is on-device only and (true) prefers on-device', () => {
    expect(inferenceModeFor(false)).toBe(InferenceMode.ONLY_ON_DEVICE);
    expect(inferenceModeFor(true)).toBe(InferenceMode.PREFER_ON_DEVICE);
  });

  test('evidence-extractor R9.1: consent starts withdrawn, and record and withdraw toggle it', () => {
    expect(hasCloudConsent()).toBe(false);
    recordCloudConsent();
    expect(hasCloudConsent()).toBe(true);
    recordCloudConsent();
    expect(hasCloudConsent()).toBe(true);
    withdrawCloudConsent();
    expect(hasCloudConsent()).toBe(false);
  });

  test('evidence-extractor R9.1: before consent generate runs on-device only; after consent it prefers on-device', async () => {
    const { port, rt } = harness();
    await port.generate(REQUEST, signalOf());
    expect(rt.generateCalls.map((c) => c.mode)).toEqual([InferenceMode.ONLY_ON_DEVICE]);
    expect(rt.prepareCalls.map((c) => c.mode)).toEqual([InferenceMode.ONLY_ON_DEVICE]);
    recordCloudConsent();
    await port.generate(REQUEST, signalOf());
    expect(rt.generateCalls.map((c) => c.mode)).toEqual([
      InferenceMode.ONLY_ON_DEVICE,
      InferenceMode.PREFER_ON_DEVICE,
    ]);
    withdrawCloudConsent();
    await port.generate(REQUEST, signalOf());
    expect(rt.generateCalls.map((c) => c.mode).at(-1)).toBe(InferenceMode.ONLY_ON_DEVICE);
  });

  test('evidence-extractor R9.1: the person abort signal reaches runtime.generate', async () => {
    const { port, rt } = harness();
    const controller = new AbortController();
    await port.generate(REQUEST, controller.signal);
    expect(rt.signals[0]).toBe(controller.signal);
  });
});

// ---- cases 5, 6, 7 (error part): mapping at port level ------------------------------------------------

describe('evidence-extractor R9.2: runtime failures become manual codes', () => {
  const cases: readonly [string, unknown, string][] = [
    ['appCheck fetch status error', { code: 'appCheck/fetch-status-error' }, 'E-KILL-SWITCH'],
    ['HTTP 401', { code: 'request-error', customErrorData: { status: 401 } }, 'E-KILL-SWITCH'],
    ['HTTP 403', { code: 'request-error', customErrorData: { status: 403 } }, 'E-KILL-SWITCH'],
    ['api-not-enabled', { code: 'api-not-enabled' }, 'E-KILL-SWITCH'],
    ['HTTP 429', { code: 'request-error', customErrorData: { status: 429 } }, 'E-RATE-LIMIT'],
    ['fetch-error', { code: 'fetch-error' }, 'E-OFFLINE'],
    ['AbortError', { name: 'AbortError' }, 'E-AI-TIMEOUT'],
    ['plain Error', new Error('fake failure'), 'E-AI-INVALID'],
    ['string', 'fake failure', 'E-AI-INVALID'],
    ['null', null, 'E-AI-INVALID'],
    ['undefined', undefined, 'E-AI-INVALID'],
    ['numeric code', { code: 42 }, 'E-AI-INVALID'],
    ['response-error', { code: 'response-error' }, 'E-AI-INVALID'],
  ];

  test.each(cases)('evidence-extractor R9.2: online, %s -> %s', async (_name, reason, expected) => {
    const { port } = harness({ generate: () => rejectWith(reason) });
    expect(await outcomeOf(port.generate(REQUEST, signalOf()))).toBe(expected);
  });

  test.each(cases)('evidence-extractor R9.2: offline, %s -> E-OFFLINE', async (_name, reason) => {
    const { port } = harness({ generate: () => rejectWith(reason) }, { online: () => false });
    expect(await outcomeOf(port.generate(REQUEST, signalOf()))).toBe('E-OFFLINE');
  });

  test('evidence-extractor R9.2: a ModelError thrown by the runtime passes through unchanged', async () => {
    for (const code of MANUAL_CODES) {
      for (const online of [true, false]) {
        const { port } = harness(
          { generate: () => rejectWith(new ModelError(code)) },
          { online: () => online },
        );
        expect(
          await outcomeOf(port.generate(REQUEST, signalOf())),
          `${code} ${String(online)}`,
        ).toBe(code);
      }
    }
  });

  test('evidence-extractor R9.2: a failing settings() read is mapped, never thrown raw', async () => {
    const { port } = harness({ settings: () => rejectWith(new Error('fake settings failure')) });
    const outcome = await outcomeOf(port.generate(REQUEST, signalOf()));
    expect(MANUAL_CODES as readonly string[]).toContain(outcome);
  });

  test('evidence-extractor R9.2: property: any rejection value gives exactly one manual code', async () => {
    await fc.assert(
      fc.asyncProperty(fc.anything(), fc.boolean(), async (reason, online) => {
        const { port } = harness({ generate: () => rejectWith(reason) }, { online: () => online });
        const outcome = await outcomeOf(port.generate(REQUEST, signalOf()));
        expect(MANUAL_CODES as readonly string[]).toContain(outcome);
        if (!online) expect(outcome).toBe('E-OFFLINE');
      }),
      fcConfig(),
    );
  });
});

// ---- case 7: device model preparation ----------------------------------------------------------------------

describe('evidence-extractor R9.1: on-device model preparation (D124)', () => {
  test('evidence-extractor R9.1: prepareDeviceModel runs exactly once over several requests', async () => {
    const { port, rt } = harness();
    for (let i = 0; i < 4; i += 1) await port.generate(REQUEST, signalOf());
    expect(rt.prepareCalls).toHaveLength(1);
    expect(rt.generateCalls).toHaveLength(4);
  });

  test('evidence-extractor R9.1: prepareDeviceModel never runs while there is no user activation', async () => {
    const { port, rt } = harness({}, { hasUserActivation: () => false });
    for (let i = 0; i < 3; i += 1) await port.generate(REQUEST, signalOf());
    expect(rt.prepareCalls).toHaveLength(0);
    expect(rt.generateCalls).toHaveLength(3);
  });

  test('evidence-extractor R9.1: a request after activation becomes true starts it once', async () => {
    let active = false;
    const { port, rt } = harness({}, { hasUserActivation: () => active });
    await port.generate(REQUEST, signalOf());
    await port.generate(REQUEST, signalOf());
    expect(rt.prepareCalls).toHaveLength(0);
    active = true;
    await port.generate(REQUEST, signalOf());
    await port.generate(REQUEST, signalOf());
    expect(rt.prepareCalls).toHaveLength(1);
  });

  test('evidence-extractor R9.1: a rejected prepareDeviceModel allows one more start on the next request', async () => {
    const { port, rt } = harness({
      prepare: (call) =>
        call === 1 ? rejectWith(new Error('fake download failure')) : Promise.resolve(),
    });
    await port.generate(REQUEST, signalOf());
    await flush();
    expect(rt.prepareCalls).toHaveLength(1);
    await port.generate(REQUEST, signalOf());
    expect(rt.prepareCalls).toHaveLength(2);
    await flush();
    await port.generate(REQUEST, signalOf());
    expect(rt.prepareCalls).toHaveLength(2);
  });

  test('evidence-extractor R9.2: a rejected prepareDeviceModel does not fail or change the answer', async () => {
    const { port } = harness({ prepare: () => rejectWith(new Error('fake download failure')) });
    expect(await port.generate(REQUEST, signalOf())).toBe(OK_ANSWER.text);
    await flush();
  });

  test('evidence-extractor R9.2: generate is not delayed by a prepareDeviceModel that never settles', async () => {
    const { port } = harness({ prepare: () => new Promise<void>(() => undefined) });
    const result = await Promise.race([
      port.generate(REQUEST, signalOf()),
      new Promise<string>((resolve) => {
        setTimeout(() => {
          resolve('stuck');
        }, 1000);
      }),
    ]);
    expect(result).toBe(OK_ANSWER.text);
  });
});

// ---- case 8: answer meta ---------------------------------------------------------------------------------------

describe('evidence-extractor R9.1: answer source and latency (D124, T-220)', () => {
  function metaHarness(times: readonly number[], source: AnswerSource, text: string) {
    const metas: AnswerMeta[] = [];
    let i = 0;
    const built = harness(
      { generate: () => Promise.resolve({ text, source }) },
      {
        now: () => times[i++] ?? 0,
        onAnswer: (meta) => {
          metas.push(meta);
        },
      },
    );
    return { ...built, metas };
  }

  test('evidence-extractor R9.1: onAnswer gets the runtime source and the fake-clock latency', async () => {
    const sources: readonly AnswerSource[] = ['device', 'cloud', 'unknown'];
    for (const source of sources) {
      const { port, metas } = metaHarness([1000, 1250], source, 'answer');
      expect(await port.generate(REQUEST, signalOf())).toBe('answer');
      expect(metas).toEqual([{ source, latencyMs: 250 }]);
    }
  });

  test('evidence-extractor R9.1: a clock that goes backwards gives latency 0, never negative', async () => {
    const { port, metas } = metaHarness([500, 100], 'cloud', 'answer');
    await port.generate(REQUEST, signalOf());
    expect(metas).toEqual([{ source: 'cloud', latencyMs: 0 }]);
  });

  test('evidence-extractor R9.1: property: latency is the clock difference, or 0 when it is negative', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: -1_000_000_000, max: 1_000_000_000 }),
        fc.integer({ min: -1_000_000_000, max: 1_000_000_000 }),
        async (start, end) => {
          const { port, metas } = metaHarness([start, end], 'device', 'answer');
          await port.generate(REQUEST, signalOf());
          expect(metas).toHaveLength(1);
          const latency = metas[0]?.latencyMs;
          expect(latency).toBeGreaterThanOrEqual(0);
          expect(latency).toBe(end >= start ? end - start : 0);
        },
      ),
      fcConfig(),
    );
  });

  test('evidence-extractor R9.1: the returned text equals the runtime text, edge values included', async () => {
    const texts: readonly string[] = [
      '',
      '{"a":1}',
      '__proto__',
      'constructor',
      '😀 మీరు',
      'x'.repeat(100_000),
      '\u0000',
    ];
    for (const text of texts) {
      const { port } = metaHarness([0, 1], 'device', text);
      expect(await port.generate(REQUEST, signalOf())).toBe(text);
    }
  });

  test('evidence-extractor R9.1: no onAnswer callback is fine', async () => {
    const { port } = harness();
    expect(await port.generate(REQUEST, signalOf())).toBe(OK_ANSWER.text);
  });

  test('evidence-extractor R9.2: a failed request reports no answer meta', async () => {
    const metas: AnswerMeta[] = [];
    const { port } = harness(
      { generate: () => rejectWith(new Error('fake failure')) },
      {
        onAnswer: (meta) => {
          metas.push(meta);
        },
      },
    );
    await outcomeOf(port.generate(REQUEST, signalOf()));
    expect(metas).toEqual([]);
  });
});

// ---- case 9: start failures are retried --------------------------------------------------------------------------

describe('evidence-extractor R9.2: a failed start is tried again on the next request', () => {
  test('evidence-extractor R9.2: loadRuntime rejecting once, then resolving', async () => {
    const rt = makeRuntime();
    let loads = 0;
    const port = createFirebaseModel({
      env: FULL_ENV,
      hasDom: true,
      online: () => true,
      now: () => 0,
      hasUserActivation: () => true,
      debugToken: () => Promise.resolve(null),
      loadRuntime: (): Promise<RuntimeModule> => {
        loads += 1;
        if (loads === 1) return rejectWith(new Error('fake chunk failure'));
        return Promise.resolve({ startRuntime: () => rt.runtime });
      },
    });
    const first = await outcomeOf(port.generate(REQUEST, signalOf()));
    expect(MANUAL_CODES as readonly string[]).toContain(first);
    expect(first).not.toBe('resolved');
    expect(await port.generate(REQUEST, signalOf())).toBe(OK_ANSWER.text);
    expect(loads).toBe(2);
  });

  test('evidence-extractor R9.2: startRuntime throwing once, then working', async () => {
    const rt = makeRuntime();
    let loads = 0;
    let starts = 0;
    const port = createFirebaseModel({
      env: FULL_ENV,
      hasDom: true,
      online: () => true,
      now: () => 0,
      hasUserActivation: () => true,
      debugToken: () => Promise.resolve(null),
      loadRuntime: (): Promise<RuntimeModule> => {
        loads += 1;
        return Promise.resolve({
          startRuntime: (): FirebaseRuntime => {
            starts += 1;
            if (starts === 1) throw new Error('fake app check refusal');
            return rt.runtime;
          },
        });
      },
    });
    const first = await outcomeOf(port.generate(REQUEST, signalOf()));
    expect(MANUAL_CODES as readonly string[]).toContain(first);
    expect(first).not.toBe('resolved');
    expect(await port.generate(REQUEST, signalOf())).toBe(OK_ANSWER.text);
    expect(loads).toBe(2);
    expect(starts).toBe(2);
  });

  test('evidence-extractor R9.2: a successful start is kept; later requests do not load again', async () => {
    const { port, loads, starts } = harness();
    for (let i = 0; i < 3; i += 1) await port.generate(REQUEST, signalOf());
    expect(loads.count).toBe(1);
    expect(starts).toHaveLength(1);
  });

  test('evidence-extractor R9.2: two requests at the same time share one start', async () => {
    const rt = makeRuntime();
    let loads = 0;
    let release: (module: RuntimeModule) => void = () => undefined;
    const gate = new Promise<RuntimeModule>((resolve) => {
      release = resolve;
    });
    const port = createFirebaseModel({
      env: FULL_ENV,
      hasDom: true,
      online: () => true,
      now: () => 0,
      hasUserActivation: () => true,
      debugToken: () => Promise.resolve(null),
      loadRuntime: () => {
        loads += 1;
        return gate;
      },
    });
    const a = port.generate(REQUEST, signalOf());
    const b = port.generate(REQUEST, signalOf());
    release({ startRuntime: () => rt.runtime });
    expect(await a).toBe(OK_ANSWER.text);
    expect(await b).toBe(OK_ANSWER.text);
    expect(loads).toBe(1);
  });

  test('evidence-extractor R9.4: the debug token is passed to startRuntime, null when there is none', async () => {
    const withToken = harness({}, { debugToken: () => Promise.resolve('fake-debug-token') });
    await withToken.port.generate(REQUEST, signalOf());
    expect(withToken.starts.map((s) => s.token)).toEqual(['fake-debug-token']);
    const without = harness();
    await without.port.generate(REQUEST, signalOf());
    expect(without.starts.map((s) => s.token)).toEqual([null]);
  });

  test('evidence-extractor R9.2: a debugToken() that rejects is mapped to a manual code and retried', async () => {
    let calls = 0;
    const { port } = harness(
      {},
      {
        debugToken: () => {
          calls += 1;
          return calls === 1 ? rejectWith(new Error('fake token failure')) : Promise.resolve(null);
        },
      },
    );
    const first = await outcomeOf(port.generate(REQUEST, signalOf()));
    expect(MANUAL_CODES as readonly string[]).toContain(first);
    expect(await port.generate(REQUEST, signalOf())).toBe(OK_ANSWER.text);
  });
});
