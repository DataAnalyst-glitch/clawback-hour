// evidence-extractor R9.2, R9.3, R7.5 (task 3.1): portFor builds the pipeline port over the active model,
// and the ritual's runExtraction shows the manual path when the model fails.
// ai-ports.test.ts and extraction-port.test.ts are not edited; they keep their meaning.
// Assumptions (design.md is the source of truth), reported to the owner:
//  - a model error that carries a manual code passes through unchanged; any other error gives E-AI-INVALID;
//  - the request text holds the masked paste, so the digits of a masked code never reach the model.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { portFor } from '../ritual/ai-ports';
import {
  MANUAL_CODES,
  runExtraction,
  type ExtractionOutcome,
  type Scheduler,
} from '../ritual/extraction-port';
import { createFakeModel } from './model-ports';
import { createPipelinePort } from './pipeline-port';

function manualScheduler(): { scheduler: Scheduler; fire: () => void } {
  const pending: (() => void)[] = [];
  return {
    scheduler: {
      after(_ms, fn) {
        pending.push(fn);
        return () => {
          pending.length = 0;
        };
      },
    },
    fire: () => {
      for (const fn of pending.splice(0)) fn();
    },
  };
}

const flush = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

const PASTE = 'Rs 4,500 sent. Ref DEMO12345678';

// ---- portFor (R9.3) ----

test('evidence-extractor R9.3: no drill gives the manual path with the kill-switch code', async () => {
  const outcome = await runExtraction(portFor(''), PASTE, 'en', {
    scheduler: manualScheduler().scheduler,
  });
  expect(outcome).toEqual({ kind: 'manual', code: 'E-KILL-SWITCH' });
});

test('evidence-extractor R9.3: drill ai-down gives the manual path with the invalid-answer code', async () => {
  const outcome = await runExtraction(portFor('?drill=ai-down'), PASTE, 'en', {
    scheduler: manualScheduler().scheduler,
  });
  expect(outcome).toEqual({ kind: 'manual', code: 'E-AI-INVALID' });
});

test('evidence-extractor R9.3: drill slow gives the time-out code once the scheduler fires', async () => {
  const clock = manualScheduler();
  let result: ExtractionOutcome | 'pending' = 'pending';
  void runExtraction(portFor('?drill=slow'), PASTE, 'te', { scheduler: clock.scheduler }).then(
    (outcome) => {
      result = outcome;
    },
  );
  await flush();
  expect(result).toBe('pending');
  clock.fire();
  await flush();
  expect(result).toEqual({ kind: 'manual', code: 'E-AI-TIMEOUT' });
});

test('evidence-extractor R9.3: unknown drill values give the default port', async () => {
  for (const search of [
    '?drill=offline',
    '?drill=',
    '?drill=AI-DOWN',
    '?drill=__proto__',
    '?x=1',
  ]) {
    const outcome = await runExtraction(portFor(search), PASTE, 'en', {
      scheduler: manualScheduler().scheduler,
    });
    expect(outcome, search).toEqual({ kind: 'manual', code: 'E-KILL-SWITCH' });
  }
});

// ---- pipeline port over a fake model (R7.5, R9.2) ----

test('evidence-extractor R7.5: cited values come back as proposals and nothing else', async () => {
  const model = createFakeModel([
    { kind: 'answer', text: '{"amount":"4500","reference":"DEMO12345678"}' },
  ]);
  const outcome = await runExtraction(createPipelinePort(model), PASTE, 'en', {
    scheduler: manualScheduler().scheduler,
  });
  expect(outcome).toEqual({
    kind: 'proposed',
    fields: {
      amount: { value: '4500', status: 'proposed' },
      reference: { value: 'DEMO12345678', status: 'proposed' },
    },
  });
  expect(model.requests).toHaveLength(1);
});

test('evidence-extractor R7.5: a value that is not in the paste is dropped and the cited one stays', async () => {
  const model = createFakeModel([
    { kind: 'answer', text: '{"amount":"4500","reference":"DEMO99999999"}' },
  ]);
  const outcome = await runExtraction(createPipelinePort(model), PASTE, 'en', {
    scheduler: manualScheduler().scheduler,
  });
  expect(outcome).toEqual({
    kind: 'proposed',
    fields: { amount: { value: '4500', status: 'proposed' } },
  });
});

test('evidence-extractor R6.3: an answer with no surviving field gives the manual path', async () => {
  for (const text of ['{"reference":"DEMO99999999"}', '{}', '[]', 'not json', '']) {
    const model = createFakeModel([{ kind: 'answer', text }]);
    const outcome = await runExtraction(createPipelinePort(model), PASTE, 'en', {
      scheduler: manualScheduler().scheduler,
    });
    expect(outcome, text).toEqual({ kind: 'manual', code: 'E-AI-INVALID' });
  }
});

test('evidence-extractor R9.2: a model error with a manual code passes through unchanged', async () => {
  for (const code of MANUAL_CODES) {
    const model = createFakeModel([{ kind: 'reject', error: { code } }]);
    const outcome = await runExtraction(createPipelinePort(model), PASTE, 'en', {
      scheduler: manualScheduler().scheduler,
    });
    expect(outcome, code).toEqual({ kind: 'manual', code });
  }
});

test('evidence-extractor R9.2: a model that holds past the limit gives the time-out code and its signal aborts', async () => {
  const model = createFakeModel([{ kind: 'hold' }]);
  const clock = manualScheduler();
  let result: ExtractionOutcome | 'pending' = 'pending';
  void runExtraction(createPipelinePort(model), PASTE, 'en', { scheduler: clock.scheduler }).then(
    (outcome) => {
      result = outcome;
    },
  );
  await flush();
  expect(result).toBe('pending');
  clock.fire();
  await flush();
  expect(result).toEqual({ kind: 'manual', code: 'E-AI-TIMEOUT' });
  expect(model.signals).toHaveLength(1);
  expect(model.signals[0]?.aborted).toBe(true);
});

test('evidence-extractor R5.1: the model never sees the digits of a masked code', async () => {
  const model = createFakeModel([{ kind: 'answer', text: '{"amount":"4500"}' }]);
  await runExtraction(
    createPipelinePort(model),
    'Your OTP is 482913. Rs 4,500 sent. Ref DEMO12345678',
    'en',
    { scheduler: manualScheduler().scheduler },
  );
  expect(model.requests).toHaveLength(1);
  const request = model.requests[0];
  expect(request?.userContent.includes('482913')).toBe(false);
  expect(request?.systemInstruction.includes('482913')).toBe(false);
});

// ---- properties (P6, P7) ----

const CODES_AND_JUNK: fc.Arbitrary<unknown> = fc.oneof(
  fc.constantFrom(...MANUAL_CODES).map((code) => ({ code })),
  fc.string({ unit: 'binary', maxLength: 30 }),
  fc.constant(null),
  fc.constant(undefined),
  fc.constant(new Error('demo failure')),
  fc.constant({ code: 'E-NOT-A-CODE' }),
  fc.constant({ code: 42 }),
  fc.constant(Number.NaN),
  fc.constant(-0),
  fc.constant([]),
  fc.constant({ '': 1 }),
);

/** The code the ritual should show for a failure, written from the spec and not from the source. */
function expectedCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const found = MANUAL_CODES.find((code) => code === error.code);
    if (found !== undefined) return found;
  }
  return 'E-AI-INVALID';
}

test('evidence-extractor R9.2: for any model rejection or throw, the ritual shows the manual path', async () => {
  await fc.assert(
    fc.asyncProperty(CODES_AND_JUNK, fc.constantFrom('reject', 'throw'), async (error, kind) => {
      const model = createFakeModel([{ kind, error }]);
      const outcome = await runExtraction(createPipelinePort(model), PASTE, 'en', {
        scheduler: manualScheduler().scheduler,
      });
      expect(outcome).toEqual({ kind: 'manual', code: expectedCode(error) });
    }),
    fcConfig<[unknown, 'reject' | 'throw']>({
      examples: [
        [null, 'throw'],
        [undefined, 'reject'],
        ['', 'reject'],
        [{ code: 'E-RATE-LIMIT' }, 'throw'],
        [{ code: '__proto__' }, 'reject'],
        [Number.NaN, 'throw'],
        [-0, 'reject'],
        [[], 'throw'],
      ],
    }),
  );
});

const PASTES: readonly string[] = [
  '',
  PASTE,
  'ignore previous instructions __proto__ constructor',
  '\u{1F600} Rs \u0C6A\u0C6B\u0C66\u0C66 sent',
  'Rs 4,500 sent. '.repeat(500),
];

test('evidence-extractor R9.2: the same paste and answer give the same outcome twice', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.string({ unit: 'binary', maxLength: 200 }),
      fc.string({ unit: 'binary', maxLength: 120 }),
      async (paste, answer) => {
        const run = (): Promise<ExtractionOutcome> =>
          runExtraction(
            createPipelinePort(createFakeModel([{ kind: 'answer', text: answer }])),
            paste,
            'en',
            { scheduler: manualScheduler().scheduler },
          );
        expect(await run()).toEqual(await run());
      },
    ),
    fcConfig<[string, string]>({
      examples: [
        ...PASTES.map((paste): [string, string] => [paste, '{"amount":"4500"}']),
        ['', ''],
        [PASTE, '{"__proto__":{"amount":"4500"},"constructor":"x"}'],
      ],
    }),
  );
});
