// evidence-extractor R9.2, P6 (property tests): for any model rejection or throw, runExtraction with the
// pipeline port returns a manual outcome. The expected code is written here from the existing rule
// (an own `code` that is one of the five manual codes, else E-AI-INVALID). Edge values from the D105 list.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import {
  MANUAL_CODES,
  runExtraction,
  type ManualCode,
  type Scheduler,
} from '../ritual/extraction-port';
import { ModelError, type ModelPort } from './model-port';
import { createPipelinePort } from './pipeline-port';

const scheduler: Scheduler = {
  after() {
    return () => undefined;
  },
};

function expectedCode(reason: unknown): ManualCode {
  if (typeof reason !== 'object' || reason === null) return 'E-AI-INVALID';
  let code: unknown;
  try {
    code = Reflect.get(reason, 'code');
  } catch {
    // A getter that throws counts as "no code".
    return 'E-AI-INVALID';
  }
  return MANUAL_CODES.find((c) => c === code) ?? 'E-AI-INVALID';
}

const throwingGetter = (): object =>
  Object.defineProperty({}, 'code', {
    get() {
      throw new Error('demo getter');
    },
  });

const REASONS: readonly (() => unknown)[] = [
  () => new Error('demo'),
  () => new TypeError('demo'),
  () => 'E-KILL-SWITCH',
  () => 0,
  () => -0,
  () => Number.NaN,
  () => Number.POSITIVE_INFINITY,
  () => Number.NEGATIVE_INFINITY,
  () => '',
  () => null,
  () => undefined,
  () => ({}),
  () => ({ code: '' }),
  () => ({ code: 'E-UNKNOWN' }),
  () => ({ code: 'E-OFFLINE' }),
  () => ({ code: 'E-RATE-LIMIT', message: 'x' }),
  () => ({ __proto__: { code: 'E-KILL-SWITCH' } }),
  () => Object.fromEntries([['code', 'E-AI-TIMEOUT']]),
  () => [],
  () => [[[]]],
  () => throwingGetter(),
  ...MANUAL_CODES.map((code) => () => new ModelError(code)),
];

const reasonArb = fc.oneof(
  fc.constantFrom(...REASONS).map((make) => make()),
  fc.string({ maxLength: 20 }),
  fc.string({ maxLength: 12 }).map((s) => ({ code: s })),
  fc.constantFrom(...MANUAL_CODES).map((code) => ({ code })),
);

const pasteArb = fc.oneof(
  fc.constantFrom('', 'Rs 4,500', 'x'.repeat(100_000), '\u{1F47B}', '__proto__'),
  fc.string({ maxLength: 40 }),
);

const mode = fc.constantFrom<'reject' | 'throw'>('reject', 'throw');

function failingModel(kind: 'reject' | 'throw', reason: unknown): ModelPort {
  if (kind === 'throw') {
    return {
      generate: () => {
        throw reason;
      },
    };
  }
  return {
    generate: async () => {
      await Promise.resolve();
      throw reason;
    },
  };
}

test('evidence-extractor R9.2: fixed reasons give the expected manual code', async () => {
  for (const make of REASONS) {
    for (const kind of ['reject', 'throw'] as const) {
      const reason = make();
      const outcome = await runExtraction(
        createPipelinePort(failingModel(kind, reason)),
        'Rs 4,500',
        'en',
        { scheduler },
      );
      expect(outcome).toEqual({ kind: 'manual', code: expectedCode(reason) });
    }
  }
});

test('evidence-extractor R9.2: for any model rejection or throw, the ritual gets a manual outcome (P6)', async () => {
  await fc.assert(
    fc.asyncProperty(reasonArb, mode, pasteArb, async (reason, kind, paste) => {
      const outcome = await runExtraction(
        createPipelinePort(failingModel(kind, reason)),
        paste,
        'en',
        { scheduler },
      );
      expect(outcome).toEqual({ kind: 'manual', code: expectedCode(reason) });
    }),
    fcConfig(),
  );
}, 60_000);
