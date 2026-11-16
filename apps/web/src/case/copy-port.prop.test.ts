// hero-path R4.3 (task 7.1): property tests for copyText. The clipboard is a recorder passed in as an argument.
// Edge values from the factory-line D105 list are mixed into every text.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { copyText } from './copy-port';

const longText = 'x'.repeat(100_000);
const EDGE: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  '\u{1F680}\u{1F47B}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  longText,
  '-0',
  'NaN',
  'Infinity',
  '<img src=x onerror=1>',
  '$&',
];

const text = fc.oneof(
  fc.constantFrom(...EDGE),
  fc.string({ maxLength: 60 }),
  fc.string({ unit: 'binary', maxLength: 40 }),
);

test('hero-path R4.3: any text reaches a working clipboard exactly once and unchanged', async () => {
  await fc.assert(
    fc.asyncProperty(text, async (value) => {
      const calls: string[] = [];
      const result = await copyText(value, {
        writeText: (t) => {
          calls.push(t);
          return Promise.resolve();
        },
      });
      expect(result).toEqual({ ok: true });
      expect(calls).toHaveLength(1);
      expect(calls[0] === value).toBe(true);
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R4.3: for any text, a failing clipboard of any kind gives E-COPY-FAILED', async () => {
  const failing = fc.constantFrom<'reject' | 'throw' | 'missing' | 'no-method'>(
    'reject',
    'throw',
    'missing',
    'no-method',
  );
  await fc.assert(
    fc.asyncProperty(text, failing, async (value, kind) => {
      let clipboard: { writeText: (t: string) => Promise<void> } | undefined;
      if (kind === 'reject') clipboard = { writeText: () => Promise.reject(new Error('no')) };
      else if (kind === 'throw') {
        clipboard = {
          writeText: (): Promise<void> => {
            throw new Error('no');
          },
        };
      } else if (kind === 'no-method') {
        clipboard = {} as unknown as { writeText: (t: string) => Promise<void> };
      } else clipboard = undefined;
      const result = await copyText(value, clipboard);
      expect(result).toEqual({ ok: false, code: 'E-COPY-FAILED' });
    }),
    fcConfig(),
  );
}, 60_000);

test('hero-path R4.3: the same call twice gives the same result (idempotent view of the outcome)', async () => {
  await fc.assert(
    fc.asyncProperty(text, fc.boolean(), async (value, works) => {
      const clipboard = {
        writeText: (): Promise<void> =>
          works ? Promise.resolve() : Promise.reject(new Error('x')),
      };
      expect(await copyText(value, clipboard)).toEqual(await copyText(value, clipboard));
    }),
    fcConfig(),
  );
}, 60_000);

test.each(EDGE.map((value, index) => [index, value] as const))(
  'hero-path R4.3: fixed edge text %i is copied unchanged',
  async (_index, value) => {
    const calls: string[] = [];
    const result = await copyText(value, {
      writeText: (t) => {
        calls.push(t);
        return Promise.resolve();
      },
    });
    expect(result).toEqual({ ok: true });
    expect(calls[0] === value).toBe(true);
  },
  60_000,
);
