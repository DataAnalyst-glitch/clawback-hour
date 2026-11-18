// evidence-extractor R9.1, R9.2 (example tests): ModelError carries a manual-path code.
import { expect, test } from 'vitest';
import { MANUAL_CODES } from '../ritual/extraction-port';
import { ModelError } from './model-port';

test('evidence-extractor R9.1: ModelError is an Error whose code equals its message', () => {
  for (const code of MANUAL_CODES) {
    const error = new ModelError(code);
    expect([code, error instanceof Error, error.code, error.message]).toEqual([
      code,
      true,
      code,
      code,
    ]);
  }
});

test('evidence-extractor R9.2: ModelError can be thrown and caught as a ModelError', () => {
  const caught = (() => {
    try {
      throw new ModelError('E-KILL-SWITCH');
    } catch (error: unknown) {
      return error;
    }
  })();
  expect(caught instanceof ModelError).toBe(true);
  expect(caught).toMatchObject({ code: 'E-KILL-SWITCH', message: 'E-KILL-SWITCH' });
});
