// golden-hour-ritual task 3.2 support (reliability rule 3): error code to message key.
import { CORE_ERROR_CODES } from '@clawback/core';
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import { MANUAL_CODES } from './extraction-port';
import { errorMessageKey } from './error-text';

test('golden-hour-ritual R2.3: every manual-path code and E-VALIDATION, E-STORAGE, E-TRANSITION-DENIED has its own message', () => {
  for (const code of [...MANUAL_CODES, 'E-VALIDATION', 'E-STORAGE', 'E-TRANSITION-DENIED']) {
    const key = errorMessageKey(code);
    expect(key).toBe(`ritual.error.${code}`);
    expect(Object.hasOwn(CATALOGS.en, key), `en ${key}`).toBe(true);
    expect(Object.hasOwn(CATALOGS.te, key), `te ${key}`).toBe(true);
  }
});

test('golden-hour-ritual R2.3: the other core codes and unknown text use the generic message', () => {
  const others = [
    ...CORE_ERROR_CODES.filter((c) => c !== 'E-TRANSITION-DENIED'),
    '',
    'E-SOMETHING',
    '__proto__',
    'constructor',
    'e-validation',
    ' E-VALIDATION',
    '\ud83d\ude00',
  ];
  for (const code of others) expect(errorMessageKey(code), code).toBe('ritual.error.generic');
});

test('golden-hour-ritual R2.3: any text gives a key that exists in both catalogs', () => {
  fc.assert(
    fc.property(fc.string({ unit: 'binary', maxLength: 40 }), (code) => {
      const key = errorMessageKey(code);
      expect(Object.hasOwn(CATALOGS.en, key)).toBe(true);
      expect(Object.hasOwn(CATALOGS.te, key)).toBe(true);
    }),
    fcConfig(),
  );
});
