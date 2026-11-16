// golden-hour-ritual task 2.4 (P9, R2.1 to R2.4, R3.1): the AI port, the fake port and runExtraction.
// API followed (design.md "AI port"): ExtractionPort.extract(request, signal): Promise<unknown>; Scheduler.after(ms, fn)
// returns a cancel function; runExtraction(port, text, locale, { scheduler, timeoutMs? }): Promise<ExtractionOutcome>;
// parseProposal(raw): Result<Details, ValidationError>; createFakePort(script) with `requests`, `signals` and `release`.
// Assumptions (design is silent), all reported to the owner:
//  - an answer with no key at all ({}) is an invalid answer, because nothing is proposed;
//  - a proposed value is dropped (with the whole answer) when maskSensitive would change it or it is card-like;
//  - a thrown or rejected value maps to its own `code` when that code is one of the five manual codes, else E-AI-INVALID;
//  - a value length is counted in UTF-16 units, as confirmField does.
// The scheduler is a manual fake written here, so the 8 second timeout is proved without waiting.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { DETAIL_KEYS, type DetailKey, type Details } from './details';
import {
  EXTRACTION_TIMEOUT_MS,
  createFakePort,
  parseProposal,
  runExtraction,
  type ExtractionOutcome,
  type Scheduler,
} from './extraction-port';

interface Timer {
  readonly at: number;
  readonly fn: () => void;
  cancelled: boolean;
}

function manualScheduler(): {
  readonly scheduler: Scheduler;
  readonly advance: (ms: number) => void;
  readonly pending: () => number;
  readonly scheduledMs: number[];
} {
  let now = 0;
  const timers: Timer[] = [];
  const scheduledMs: number[] = [];
  return {
    scheduler: {
      after(ms, fn) {
        const timer: Timer = { at: now + ms, fn, cancelled: false };
        timers.push(timer);
        scheduledMs.push(ms);
        return () => {
          timer.cancelled = true;
        };
      },
    },
    advance(ms) {
      now += ms;
      for (const timer of timers) {
        if (!timer.cancelled && timer.at <= now) {
          timer.cancelled = true;
          timer.fn();
        }
      }
    },
    pending: () => timers.filter((t) => !t.cancelled).length,
    scheduledMs,
  };
}

const flush = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

function watch(promise: Promise<ExtractionOutcome>): { value: ExtractionOutcome | undefined } {
  const box: { value: ExtractionOutcome | undefined } = { value: undefined };
  void promise.then((v) => {
    box.value = v;
  });
  return box;
}

/** 'proposed', 'unsettled', or the manual code: one string, so the assertion is never conditional. */
function describeOutcome(outcome: ExtractionOutcome | undefined): string {
  if (outcome === undefined) return 'unsettled';
  return outcome.kind === 'manual' ? outcome.code : 'proposed';
}

const LINE_BREAK = /[\n\r\u2028\u2029\u0085\v\f]/;

const SAFE_VALUES: readonly string[] = [
  '5,000',
  'Example Bank',
  '\u0c30\u0c35\u0c3f',
  '\ud83d\ude00 ok',
  '__proto__',
  'constructor',
  'UPI',
  '123456789012',
  '12 Mar 2026 10:30',
  'x'.repeat(64),
];

const validRawArb = fc
  .uniqueArray(fc.constantFrom(...DETAIL_KEYS), { minLength: 1, maxLength: DETAIL_KEYS.length })
  .chain((keys) =>
    fc
      .array(fc.constantFrom(...SAFE_VALUES), { minLength: keys.length, maxLength: keys.length })
      .map((values) => keys.map((key, i) => [key, values[i] ?? ''] as const)),
  );

function rawFrom(entries: readonly (readonly [string, string])[]): Record<string, string> {
  return Object.fromEntries(entries);
}

function asDetailKeys(raw: Record<string, string>): DetailKey[] {
  return DETAIL_KEYS.filter((key) => Object.hasOwn(raw, key));
}

// ---- fixed examples ----

test('golden-hour-ritual R2.1: a good answer gives Proposed fields, none confirmed', async () => {
  const port = createFakePort([
    {
      kind: 'answer',
      value: { amount: '5,000', reference: '123456789012', bankOrApp: 'Example Bank' },
    },
  ]);
  const clock = manualScheduler();
  const outcome = await runExtraction(port, 'I lost money', 'en', { scheduler: clock.scheduler });
  expect(outcome).toEqual({
    kind: 'proposed',
    fields: {
      amount: { value: '5,000', status: 'proposed' },
      reference: { value: '123456789012', status: 'proposed' },
      bankOrApp: { value: 'Example Bank', status: 'proposed' },
    },
  });
  expect(port.requests).toHaveLength(1);
  expect(port.signals[0]?.aborted).toBe(false);
  expect(clock.pending()).toBe(0);
});

test('golden-hour-ritual R2.3: the default time limit is 8000 ms and a late answer is ignored', async () => {
  expect(EXTRACTION_TIMEOUT_MS).toBe(8000);
  const port = createFakePort([{ kind: 'hold' }]);
  const clock = manualScheduler();
  const box = watch(runExtraction(port, 'I lost money', 'en', { scheduler: clock.scheduler }));
  await flush();
  expect(describeOutcome(box.value)).toBe('unsettled');
  clock.advance(7999);
  await flush();
  expect(describeOutcome(box.value)).toBe('unsettled');
  clock.advance(1);
  await flush();
  expect(describeOutcome(box.value)).toBe('E-AI-TIMEOUT');
  expect(port.signals[0]?.aborted).toBe(true);
  port.release({ amount: '5,000' });
  await flush();
  expect(describeOutcome(box.value)).toBe('E-AI-TIMEOUT');
  expect(clock.scheduledMs).toEqual([8000]);
  expect(clock.pending()).toBe(0);
});

test('golden-hour-ritual R2.3: any timeoutMs fires exactly at that time', async () => {
  await fc.assert(
    fc.asyncProperty(fc.integer({ min: 1, max: 100_000 }), async (timeoutMs) => {
      const port = createFakePort([{ kind: 'hold' }]);
      const clock = manualScheduler();
      const box = watch(
        runExtraction(port, 'text', 'te', { scheduler: clock.scheduler, timeoutMs }),
      );
      clock.advance(timeoutMs - 1);
      await flush();
      expect(describeOutcome(box.value)).toBe('unsettled');
      clock.advance(1);
      await flush();
      expect(describeOutcome(box.value)).toBe('E-AI-TIMEOUT');
      expect(clock.scheduledMs).toEqual([timeoutMs]);
    }),
    fcConfig(),
  );
});

const ERROR_CASES: readonly (readonly [unknown, string])[] = [
  [new Error('boom'), 'E-AI-INVALID'],
  [null, 'E-AI-INVALID'],
  [undefined, 'E-AI-INVALID'],
  [0, 'E-AI-INVALID'],
  [NaN, 'E-AI-INVALID'],
  ['E-RATE-LIMIT', 'E-AI-INVALID'],
  [{ code: 'E-RATE-LIMIT' }, 'E-RATE-LIMIT'],
  [{ code: 'E-KILL-SWITCH' }, 'E-KILL-SWITCH'],
  [{ code: 'E-OFFLINE' }, 'E-OFFLINE'],
  [{ code: 'E-AI-TIMEOUT' }, 'E-AI-TIMEOUT'],
  [{ code: 'E-AI-INVALID' }, 'E-AI-INVALID'],
  [{ code: 'E-SOMETHING-ELSE' }, 'E-AI-INVALID'],
  [{ code: 42 }, 'E-AI-INVALID'],
  [{ code: '__proto__' }, 'E-AI-INVALID'],
  [{}, 'E-AI-INVALID'],
  [Object.assign(new Error('x'), { code: 'E-OFFLINE' }), 'E-OFFLINE'],
];

test('golden-hour-ritual R2.3: a rejected or thrown port gives the manual path with a code only', async () => {
  for (const [error, code] of ERROR_CASES) {
    for (const kind of ['reject', 'throw'] as const) {
      const port = createFakePort([{ kind, error }]);
      const clock = manualScheduler();
      const outcome = await runExtraction(port, 'text', 'en', { scheduler: clock.scheduler });
      expect(outcome).toEqual({ kind: 'manual', code });
      expect(clock.pending()).toBe(0);
    }
  }
});

test('golden-hour-ritual R2.3: an error with a throwing code getter still gives the manual path', async () => {
  const hostile = {
    get code(): string {
      throw new Error('getter');
    },
  };
  const port = createFakePort([{ kind: 'reject', error: hostile }]);
  const outcome = await runExtraction(port, 'text', 'en', {
    scheduler: manualScheduler().scheduler,
  });
  expect(outcome).toEqual({ kind: 'manual', code: 'E-AI-INVALID' });
});

const BAD_ANSWERS: readonly unknown[] = [
  undefined,
  null,
  0,
  -0,
  NaN,
  Infinity,
  -Infinity,
  '',
  'text',
  true,
  [],
  [['amount', '5']],
  {},
  { amount: 5 },
  { amount: '' },
  { amount: null },
  { amount: undefined },
  { amount: ['5'] },
  { amount: { value: '5' } },
  { amount: '5', extra: 'x' },
  { extra: 'x' },
  JSON.parse('{"__proto__":"x"}'),
  JSON.parse('{"__proto__":{"amount":"5"}}'),
  { constructor: 'x' },
  { '': 'x' },
  { amount: 'x'.repeat(65) },
  { amount: 'x'.repeat(100_000) },
  { amount: 'a\nb' },
  { amount: 'a\r' },
  { amount: 'a\u2028b' },
  { amount: '\ud83d\ude00'.repeat(33) },
  { reference: '4111 1111 1111 1111' },
  { reference: '12345678901234567' },
  { beneficiary: 'otp 481516' },
  { amount: '5,000', beneficiary: 'password hunter2' },
  new Map([['amount', '5']]),
  new Date(0),
  new (class Holder {
    amount = '5';
  })(),
];

test('golden-hour-ritual R2.3: every invalid answer gives the manual path, and the answer is not changed', async () => {
  for (const raw of BAD_ANSWERS) {
    const before = structuredClone(raw);
    expect(parseProposal(raw).ok, 'parseProposal').toBe(false);
    const port = createFakePort([{ kind: 'answer', value: raw }]);
    const clock = manualScheduler();
    const outcome = await runExtraction(port, 'text', 'en', { scheduler: clock.scheduler });
    expect(outcome).toEqual({ kind: 'manual', code: 'E-AI-INVALID' });
    expect(clock.pending()).toBe(0);
    expect(structuredClone(raw)).toEqual(before);
  }
});

test('golden-hour-ritual R2.3: an answer that throws while it is read gives the manual path', async () => {
  const getter = {
    get amount(): string {
      throw new Error('getter');
    },
  };
  const proxy = new Proxy(
    {},
    {
      ownKeys(): never {
        throw new Error('trap');
      },
    },
  );
  for (const raw of [getter, proxy]) {
    expect(parseProposal(raw).ok).toBe(false);
    const port = createFakePort([{ kind: 'answer', value: raw }]);
    const outcome = await runExtraction(port, 'text', 'en', {
      scheduler: manualScheduler().scheduler,
    });
    expect(outcome).toEqual({ kind: 'manual', code: 'E-AI-INVALID' });
  }
});

test('golden-hour-ritual R2.2: valid edge answers are accepted and stay Proposed', () => {
  const accepted: readonly Record<string, string>[] = [
    { amount: '5,000' },
    { beneficiary: '\u0c30\u0c35\u0c3f \ud83d\ude00' },
    { scamType: 'constructor' },
    { bankOrApp: '__proto__' },
    { reference: 'x'.repeat(64) },
    { reference: '123456789012', incidentTime: '12 Mar 2026 10:30' },
    Object.assign(Object.create(null) as Record<string, string>, { amount: '5' }),
  ];
  for (const raw of accepted) {
    const result = parseProposal(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      for (const key of asDetailKeys(raw)) {
        expect(result.value[key]?.status).toBe('proposed');
        expect(result.value[key]?.value).toBe(raw[key]);
      }
    }
  }
});

// ---- properties ----

test('golden-hour-ritual R2.2 R3.4: any valid answer is proposed, never confirmed, key for key', async () => {
  await fc.assert(
    fc.asyncProperty(validRawArb, async (entries) => {
      const raw = rawFrom(entries);
      const before = structuredClone(raw);
      const port = createFakePort([{ kind: 'answer', value: raw }]);
      const clock = manualScheduler();
      const outcome = await runExtraction(port, 'text', 'en', { scheduler: clock.scheduler });
      expect(outcome.kind).toBe('proposed');
      if (outcome.kind === 'proposed') {
        const keys = asDetailKeys(raw);
        const fields: Details = outcome.fields;
        expect(DETAIL_KEYS.filter((k) => fields[k] !== undefined)).toEqual(keys);
        for (const key of keys) {
          expect(fields[key]).toEqual({ value: raw[key], status: 'proposed' });
        }
      }
      expect(port.requests).toHaveLength(1);
      expect(structuredClone(raw)).toEqual(before);
      expect(clock.pending()).toBe(0);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R2.3: any answer at all never throws, and a proposal holds only known one-line values', () => {
  const junk = fc.oneof(
    fc.anything({ withNullPrototype: true, withBigInt: true, withDate: true, withMap: true }),
    fc.dictionary(
      fc.constantFrom(...DETAIL_KEYS, '__proto__', 'constructor', 'x', ''),
      fc.oneof(fc.string({ unit: 'binary', maxLength: 80 }), fc.integer(), fc.constant(null)),
    ),
  );
  fc.assert(
    fc.property(junk, (raw) => {
      const result = parseProposal(raw);
      if (!result.ok) {
        expect(result.error.code).toBe('E-VALIDATION');
        return;
      }
      const present = DETAIL_KEYS.filter((k) => result.value[k] !== undefined);
      expect(present.length).toBeGreaterThan(0);
      expect(Object.keys(result.value)).toHaveLength(present.length);
      for (const key of present) {
        const field = result.value[key];
        expect(field?.status).toBe('proposed');
        const value = field?.value ?? '';
        expect(value.length).toBeGreaterThanOrEqual(1);
        expect(value.length).toBeLessThanOrEqual(64);
        expect(LINE_BREAK.test(value)).toBe(false);
      }
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R2.2: running twice with the same answer gives equal outcomes', async () => {
  await fc.assert(
    fc.asyncProperty(validRawArb, async (entries) => {
      const raw = rawFrom(entries);
      const run = (): Promise<ExtractionOutcome> =>
        runExtraction(createFakePort([{ kind: 'answer', value: raw }]), 'text', 'hi', {
          scheduler: manualScheduler().scheduler,
        });
      expect(await run()).toEqual(await run());
    }),
    fcConfig(),
  );
});

// ---- masking and the size cap (R2.4) ----

const MASK_EXAMPLES: readonly (readonly [string, string])[] = [
  ['My OTP is 481516, please help', '481516'],
  ['card 4111 1111 1111 1111 was used', '4111'],
  ['PIN number 4821', '4821'],
  ['password hunter2', 'hunter2'],
  ['\u0c13\u0c1f\u0c40\u0c2a\u0c40 481516', '481516'],
  ['account 1234567890 debited', '1234567890'],
];

test('golden-hour-ritual R2.4: the text sent to the port never holds the secret', async () => {
  for (const [input, secret] of MASK_EXAMPLES) {
    const port = createFakePort([{ kind: 'answer', value: { amount: '5' } }]);
    await runExtraction(port, input, 'en', { scheduler: manualScheduler().scheduler });
    const sent = port.requests[0]?.text ?? '';
    expect(sent.includes(secret), input).toBe(false);
  }
});

test('golden-hour-ritual R2.4: a plain message and a 12-digit reference reach the port unchanged', async () => {
  for (const input of ['I lost money', 'UTR 123456789012 was sent', '', '\ud83d\ude00 x']) {
    const port = createFakePort([{ kind: 'answer', value: { amount: '5' } }]);
    await runExtraction(port, input, 'en', { scheduler: manualScheduler().scheduler });
    expect(port.requests[0]?.text).toBe(input);
  }
});

test('golden-hour-ritual R2.4: OTP 481516 becomes the mask token, and the locale is passed on', async () => {
  for (const locale of ['en', 'te', 'hi'] as const) {
    const port = createFakePort([{ kind: 'answer', value: { amount: '5' } }]);
    await runExtraction(port, 'OTP 481516', locale, { scheduler: manualScheduler().scheduler });
    expect(port.requests[0]).toEqual({ text: 'OTP \u2022\u2022\u2022\u2022', locale });
  }
});

test('golden-hour-ritual R2.4: no run of 13 or more digits is ever sent', async () => {
  const words = fc.stringMatching(/^[a-z ]{0,40}$/);
  const digits = fc
    .integer({ min: 13, max: 19 })
    .chain((n) => fc.stringMatching(new RegExp(`^[0-9]{${String(n)}}$`)));
  await fc.assert(
    fc.asyncProperty(words, digits, words, async (before, run, after) => {
      const port = createFakePort([{ kind: 'answer', value: { amount: '5' } }]);
      await runExtraction(port, `${before} ${run} ${after}`, 'en', {
        scheduler: manualScheduler().scheduler,
      });
      expect(/[0-9]{13}/.test(port.requests[0]?.text ?? '')).toBe(false);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R2.4: the text sent is cut to 2000 characters, for any input', async () => {
  await fc.assert(
    fc.asyncProperty(fc.string({ unit: 'binary', maxLength: 3000 }), async (text) => {
      const port = createFakePort([{ kind: 'answer', value: { amount: '5' } }]);
      await runExtraction(port, text, 'en', { scheduler: manualScheduler().scheduler });
      expect((port.requests[0]?.text ?? '').length).toBeLessThanOrEqual(2000);
    }),
    fcConfig(),
  );
});

test('golden-hour-ritual R2.4: a 100,000 character message is cut, with no split emoji at the end', async () => {
  const inputs = ['x'.repeat(100_000), '1'.repeat(100_000), 'a' + '\ud83d\ude00'.repeat(60_000)];
  for (const input of inputs) {
    const port = createFakePort([{ kind: 'answer', value: { amount: '5' } }]);
    await runExtraction(port, input, 'en', { scheduler: manualScheduler().scheduler });
    const sent = port.requests[0]?.text ?? '';
    expect(sent.length).toBeLessThanOrEqual(2000);
    expect(/[\ud800-\udbff]$/.test(sent)).toBe(false);
  }
}, 60_000);
