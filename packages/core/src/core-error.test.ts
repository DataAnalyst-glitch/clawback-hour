import { describe, expect, test } from 'vitest';
import { CORE_ERROR_CODES, coreError } from './core-error';
import { err, ok } from './result';

describe('CoreError and Result', () => {
  test('foundation R14.2: the error codes are exactly the closed set', () => {
    expect([...CORE_ERROR_CODES].sort()).toEqual(
      [
        'E-EVENT-INVALID',
        'E-EVENT-CONFLICT',
        'E-CHAIN-BROKEN',
        'E-TRANSITION-DENIED',
        'E-CONFIG-INVALID',
      ].sort(),
    );
  });

  test('foundation R14.3: a CoreError carries only code, index and path', () => {
    expect(Object.keys(coreError('E-CHAIN-BROKEN'))).toEqual(['code']);
    expect(coreError('E-CHAIN-BROKEN', { index: 3 })).toEqual({ code: 'E-CHAIN-BROKEN', index: 3 });
    expect(coreError('E-EVENT-INVALID', { path: 'payload.value' })).toEqual({
      code: 'E-EVENT-INVALID',
      path: 'payload.value',
    });
    expect(Object.keys(coreError('E-EVENT-INVALID', { index: 0, path: 'id' })).sort()).toEqual([
      'code',
      'index',
      'path',
    ]);
  });

  test('foundation R14.3: extra fields passed at runtime are dropped', () => {
    const sneaky = { index: 1, path: 'x', value: 'secret' } as unknown as { index: number };
    expect(coreError('E-EVENT-INVALID', sneaky)).toEqual({
      code: 'E-EVENT-INVALID',
      index: 1,
      path: 'x',
    });
  });

  test('foundation R14.3: a CoreError is frozen', () => {
    expect(Object.isFrozen(coreError('E-CONFIG-INVALID'))).toBe(true);
  });

  test('foundation R14.1: ok and err build the two Result shapes', () => {
    expect(ok(5)).toEqual({ ok: true, value: 5 });
    expect(err(coreError('E-EVENT-CONFLICT'))).toEqual({
      ok: false,
      error: { code: 'E-EVENT-CONFLICT' },
    });
  });
});
