// evidence-extractor R9.1, R9.3 (task 2.2): the three model ports: unavailable, drill and scripted fake, plus
// the placeholder that stands where the Firebase port will go on 19 Nov.
// Assumptions (design.md is the source of truth), reported to the owner:
//  - a 'throw' step throws at once from generate (like createFakePort), a 'reject' step rejects;
//  - a request given to the fake is recorded as the same object, and so is the signal;
//  - the slow drill is checked with a short flag race (a few milliseconds), never a real 8 second wait.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { buildRequest } from './build-request';
import { createFirebaseModel, FIREBASE_PORT_WIRED, PLANNED_CONFIG_KEYS } from './firebase-port';
import { ModelError, type ModelRequest } from './model-port';
import { createDrillModel, createFakeModel, createUnavailableModel } from './model-ports';

type Step = Parameters<typeof createFakeModel>[0][number];

const REQUEST: ModelRequest = buildRequest('Rs 10 sent to Demo Shop. Ref DEMO1001.', 'en');

const signal = (): AbortSignal => new AbortController().signal;

/** The ModelError code a promise rejects with, 'resolved' if it resolves, 'other' for any other error. */
async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return 'resolved';
  } catch (error: unknown) {
    return error instanceof ModelError ? error.code : 'other';
  }
}

/** 'pending' when the promise has not settled after a few milliseconds, else how it settled. */
async function settleState(
  promise: Promise<unknown>,
): Promise<'pending' | 'resolved' | 'rejected'> {
  const flag = new Promise<'pending'>((resolve) => {
    setTimeout(() => {
      resolve('pending');
    }, 5);
  });
  return Promise.race([
    promise.then(
      () => 'resolved' as const,
      () => 'rejected' as const,
    ),
    flag,
  ]);
}

// ---- unavailable and drill ports (R9.1, R9.3) ----

test('evidence-extractor R9.1: the unavailable port refuses with the kill-switch code, every time', async () => {
  const model = createUnavailableModel();
  expect(await codeOf(model.generate(REQUEST, signal()))).toBe('E-KILL-SWITCH');
  expect(await codeOf(model.generate(REQUEST, signal()))).toBe('E-KILL-SWITCH');
});

test('evidence-extractor R9.3: the ai-down drill refuses with the invalid-answer code, every time', async () => {
  const model = createDrillModel('ai-down');
  expect(await codeOf(model.generate(REQUEST, signal()))).toBe('E-AI-INVALID');
  expect(await codeOf(model.generate(REQUEST, signal()))).toBe('E-AI-INVALID');
});

test('evidence-extractor R9.3: the slow drill never settles', async () => {
  const model = createDrillModel('slow');
  expect(await settleState(model.generate(REQUEST, signal()))).toBe('pending');
  expect(await settleState(model.generate(REQUEST, signal()))).toBe('pending');
});

// ---- scripted fake (R9.1) ----

test('evidence-extractor R9.1: the fake answers step n on call n and repeats the last step', async () => {
  const model = createFakeModel([
    { kind: 'answer', text: 'first' },
    { kind: 'answer', text: 'second' },
  ]);
  expect(await model.generate(REQUEST, signal())).toBe('first');
  expect(await model.generate(REQUEST, signal())).toBe('second');
  expect(await model.generate(REQUEST, signal())).toBe('second');
  expect(await model.generate(REQUEST, signal())).toBe('second');
});

test('evidence-extractor R9.1: a reject step rejects with the scripted error itself', async () => {
  const error = new Error('demo failure');
  const model = createFakeModel([{ kind: 'reject', error }]);
  await expect(model.generate(REQUEST, signal())).rejects.toBe(error);
  await expect(model.generate(REQUEST, signal())).rejects.toBe(error);
});

test('evidence-extractor R9.1: a throw step throws the scripted error at once', () => {
  const error = new Error('demo throw');
  const model = createFakeModel([{ kind: 'throw', error }]);
  let caught: unknown;
  try {
    void model.generate(REQUEST, signal());
  } catch (thrown: unknown) {
    caught = thrown;
  }
  expect(caught).toBe(error);
});

test('evidence-extractor R9.1: a hold step and an empty script never settle', async () => {
  const held = createFakeModel([{ kind: 'hold' }]);
  expect(await settleState(held.generate(REQUEST, signal()))).toBe('pending');
  const empty = createFakeModel([]);
  expect(await settleState(empty.generate(REQUEST, signal()))).toBe('pending');
  expect(empty.requests).toHaveLength(1);
});

test('evidence-extractor R9.1: a mixed script runs in order and then repeats its last step', async () => {
  const rejection = new Error('demo reject');
  const thrown = new Error('demo throw');
  const model = createFakeModel([
    { kind: 'reject', error: rejection },
    { kind: 'answer', text: '{}' },
    { kind: 'throw', error: thrown },
  ]);
  await expect(model.generate(REQUEST, signal())).rejects.toBe(rejection);
  expect(await model.generate(REQUEST, signal())).toBe('{}');
  for (let call = 0; call < 2; call += 1) {
    let caught: unknown;
    try {
      void model.generate(REQUEST, signal());
    } catch (error: unknown) {
      caught = error;
    }
    expect(caught).toBe(thrown);
  }
  expect(model.requests).toHaveLength(4);
});

test('evidence-extractor R9.1: the fake records every request and signal as given', async () => {
  const model = createFakeModel([{ kind: 'answer', text: 'ok' }]);
  const other = buildRequest('Rs 20 sent. Ref DEMO2002.', 'te');
  const first = signal();
  const second = signal();
  await model.generate(REQUEST, first);
  await model.generate(other, second);
  expect(model.requests).toHaveLength(2);
  expect(model.requests[0]).toBe(REQUEST);
  expect(model.requests[1]).toBe(other);
  expect(model.signals[0]).toBe(first);
  expect(model.signals[1]).toBe(second);
});

const EDGE_TEXTS: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '{"amount":"1"}',
  '\u{1F600}\u0C2A\u200B',
  'x'.repeat(70_000),
];

test('evidence-extractor R9.1: for any script of answers, call n gets step n and the last step repeats', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.array(fc.string({ unit: 'binary', maxLength: 40 }), { minLength: 1, maxLength: 4 }),
      fc.integer({ min: 1, max: 8 }),
      async (texts, calls) => {
        const steps: Step[] = texts.map((text) => ({ kind: 'answer', text }));
        const model = createFakeModel(steps);
        for (let n = 0; n < calls; n += 1) {
          const expected = texts[Math.min(n, texts.length - 1)];
          expect(await model.generate(REQUEST, signal())).toBe(expected);
        }
        expect(model.requests).toHaveLength(calls);
        expect(model.signals).toHaveLength(calls);
      },
    ),
    fcConfig<[string[], number]>({
      examples: [
        [[...EDGE_TEXTS], 8],
        [[''], 3],
        [['__proto__', 'constructor'], 5],
        [['\u{1F600}'], 1],
      ],
    }),
  );
});

// ---- the placeholder for the real Firebase port (R9.1, R9.4) ----

// T-074 (19 Nov 2026): the real port is wired; without config or a browser document it is still the
// unavailable port (next test).
test('evidence-extractor R9.1: the Firebase port is wired', () => {
  expect(FIREBASE_PORT_WIRED).toBe(true);
});

test('evidence-extractor R9.1: the planned config names are exactly the five public client names', () => {
  expect([...PLANNED_CONFIG_KEYS]).toEqual([
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_APP_ID',
    'VITE_FIREBASE_APPCHECK_SITE_KEY',
  ]);
});

test('evidence-extractor R9.1: the placeholder Firebase model refuses like the unavailable port', async () => {
  const model = createFirebaseModel();
  expect(await codeOf(model.generate(REQUEST, signal()))).toBe('E-KILL-SWITCH');
});

test('evidence-extractor R9.4: firebase-port.ts imports only relative files and no Firebase package', () => {
  const source = readFileSync(
    fileURLToPath(new URL('./firebase-port.ts', import.meta.url)),
    'utf8',
  );
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  expect(code).not.toMatch(/from\s*['"]@?firebase/);
  const specifiers = [
    ...code.matchAll(
      /\bfrom\s*['"]([^'"]+)['"]|\bimport\s*\(?\s*['"]([^'"]+)['"]|\brequire\(\s*['"]([^'"]+)['"]/g,
    ),
  ].map((match) => match[1] ?? match[2] ?? match[3] ?? '');
  for (const specifier of specifiers) {
    expect(specifier.startsWith('./') || specifier.startsWith('../'), specifier).toBe(true);
  }
});
