// evidence-extractor R19.1 to R19.6 (T-242; D127; P13, P14): the default cloud model name. The documented
// value is the one recorded in D127 in docs/DECISIONS.md (R19.5), not docs/facts.json. Synthetic data only.
import { readFileSync } from 'node:fs';
import * as fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { EXTRACTION_TIMEOUT_MS, runExtraction, type Scheduler } from '../ritual/extraction-port';
import { DEFAULT_MODEL_NAME, DEFAULT_SETTINGS, usableModelName } from './firebase-runtime';
import { mapFirebaseError } from './firebase-errors';
import type { ModelPort } from './model-port';
import { createPipelinePort } from './pipeline-port';

const DOCUMENTED = 'gemini-3.5-flash-lite';
const NAME_RULE = /^gemini-[a-z0-9.-]+$/;

function decisionD127(): string {
  const text = readFileSync(new URL('../../../../docs/DECISIONS.md', import.meta.url), 'utf8');
  const line = text.split('\n').find((l) => l.startsWith('D127 '));
  if (line === undefined) throw new Error('D127 entry not found in docs/DECISIONS.md');
  return line;
}

const EDGE_STRINGS: readonly string[] = [
  '',
  ' ',
  '__proto__',
  'constructor',
  'gemini-',
  'gemini-latest',
  'gemini-3.8-flash-latest',
  'gemini-😀',
  'models/gemini-3.5-flash-lite',
  'x'.repeat(100_000),
  'gemini-' + 'a'.repeat(100_000),
];

describe('evidence-extractor R19.1, R19.5: the default model name (P13)', () => {
  test('evidence-extractor R19.1: the default is gemini-3.5-flash-lite', () => {
    expect(DEFAULT_MODEL_NAME).toBe(DOCUMENTED);
    expect(DEFAULT_SETTINGS.modelName).toBe(DOCUMENTED);
  });

  test('evidence-extractor R19.5: the default equals the value recorded in D127 of docs/DECISIONS.md', () => {
    const line = decisionD127();
    expect(line).toContain(`\`${DEFAULT_MODEL_NAME}\``);
  });

  test('evidence-extractor R19.1: the default is itself an accepted name and is kept', () => {
    expect(NAME_RULE.test(DEFAULT_MODEL_NAME)).toBe(true);
    expect(DEFAULT_MODEL_NAME.endsWith('-latest')).toBe(false);
    expect(usableModelName(DEFAULT_MODEL_NAME)).toBe(DEFAULT_MODEL_NAME);
  });
});

describe('evidence-extractor R19.2: any raw value gives a valid name or the default (P14)', () => {
  const valid = (name: string): boolean => NAME_RULE.test(name) && !name.endsWith('-latest');

  test('evidence-extractor R19.2: fixed edge values give a valid name; invalid ones give the default', () => {
    for (const raw of EDGE_STRINGS) {
      const result = usableModelName(raw);
      expect(valid(result), raw.slice(0, 20)).toBe(true);
      if (!valid(raw)) expect(result, raw.slice(0, 20)).toBe(DEFAULT_MODEL_NAME);
    }
  });

  test('evidence-extractor R19.2: any string gives a valid name, and the default when the input is not valid', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.string(), fc.string({ unit: 'binary' }), fc.constantFrom(...EDGE_STRINGS)),
        (raw) => {
          const result = usableModelName(raw);
          expect(valid(result)).toBe(true);
          expect(result).toBe(valid(raw) ? raw : DEFAULT_MODEL_NAME);
        },
      ),
      fcConfig(),
    );
  });

  test('evidence-extractor R19.2: gemini-prefixed strings follow the same rule', () => {
    fc.assert(
      fc.property(fc.string(), (tail) => {
        const raw = `gemini-${tail}`;
        const result = usableModelName(raw);
        expect(valid(result)).toBe(true);
        expect(result).toBe(valid(raw) ? raw : DEFAULT_MODEL_NAME);
      }),
      fcConfig(),
    );
  });
});

describe('evidence-extractor R19.6: an 8 second wait still ends in the manual path', () => {
  test('evidence-extractor R19.6: the limit is 8 seconds', () => {
    expect(EXTRACTION_TIMEOUT_MS).toBe(8000);
  });

  test('evidence-extractor R19.6: a model that does not answer in time gives manual E-AI-TIMEOUT', async () => {
    let fire: () => void = () => undefined;
    let waited = -1;
    const scheduler: Scheduler = {
      after(ms, fn) {
        waited = ms;
        fire = fn;
        return () => undefined;
      },
    };
    const silent: ModelPort = {
      generate: () =>
        new Promise<string>(() => {
          // never settles
        }),
    };
    const pending = runExtraction(
      createPipelinePort(silent),
      'Demo Bank: Rs 4,500 sent on 12 Nov 2026. Ref 123456789012.',
      'en',
      { scheduler },
    );
    await Promise.resolve();
    fire();
    expect(await pending).toEqual({ kind: 'manual', code: 'E-AI-TIMEOUT' });
    expect(waited).toBe(EXTRACTION_TIMEOUT_MS);
  });

  test('evidence-extractor R19.6: an abort while online still maps to E-AI-TIMEOUT', () => {
    expect(mapFirebaseError({ name: 'AbortError' }, true)).toBe('E-AI-TIMEOUT');
  });
});
