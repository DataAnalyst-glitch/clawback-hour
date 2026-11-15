import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { CORE_ERROR_CODES, coreError } from './core-error';
import { err, ok } from './result';

const ALLOWED_KEYS = new Set(['code', 'index', 'path']);

describe('CoreError and Result properties', () => {
  test('foundation R14.3: for any code and options, a CoreError has only code, index and path', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...CORE_ERROR_CODES),
        fc.option(fc.nat(), { nil: undefined }),
        fc.option(fc.string(), { nil: undefined }),
        // Junk keys stand for payload values a caller might leak; they must never be copied.
        fc.dictionary(
          fc.string().filter((k) => k !== 'index' && k !== 'path'),
          fc.string(),
        ),
        (code, index, path, junk) => {
          const opts: Record<string, unknown> = { ...junk };
          if (index !== undefined) opts['index'] = index;
          if (path !== undefined) opts['path'] = path;
          const e = coreError(code, opts);
          for (const key of Object.keys(e)) expect(ALLOWED_KEYS.has(key)).toBe(true);
          expect(e.code).toBe(code);
          expect(e.index).toBe(index);
          expect(e.path).toBe(path);
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R14.1: ok wraps any value and err wraps any error', () => {
    fc.assert(
      fc.property(fc.anything(), fc.constantFrom(...CORE_ERROR_CODES), (value, code) => {
        const good = ok(value);
        expect(good.ok).toBe(true);
        expect(good.value).toBe(value);
        const bad = err(coreError(code));
        expect(bad.ok).toBe(false);
        expect(bad.error.code).toBe(code);
      }),
      fcConfig(),
    );
  });
});
