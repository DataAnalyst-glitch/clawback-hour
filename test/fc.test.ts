import { VerbosityLevel } from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig, parseRuns, parseSeed } from './fc';

describe('fast-check helper', () => {
  test('foundation R2.2: run count defaults to 100 and reads FC_NUM_RUNS', () => {
    expect(parseRuns(undefined)).toBe(100);
    expect(parseRuns('')).toBe(100);
    expect(parseRuns('250')).toBe(250);
    expect(parseRuns('abc')).toBe(100);
    expect(parseRuns('-3')).toBe(100);
  });

  test('foundation R2.2: seed is read from FC_SEED when present', () => {
    expect(parseSeed(undefined)).toBeUndefined();
    expect(parseSeed('42')).toBe(42);
    expect(parseSeed('-7')).toBe(-7);
    expect(parseSeed('x')).toBeUndefined();
  });

  test('foundation R11.7: config is verbose so failures print seed and path', () => {
    expect(fcConfig().verbose).toBe(VerbosityLevel.Verbose);
  });
});
