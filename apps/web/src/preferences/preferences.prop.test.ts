// inclusive-ui R1.3, R1.4, P5 (tasks 2.1, 2.2): preferences parse, serialise, load and save.
// Assumptions (design 3 names the files and the functions, not every export), reported to the owner:
//   ./preferences      exports parsePreferences(raw: string | null), serialisePreferences(p), types TextSize, Preferences
//   ./use-preferences  exports loadPreferences(storage: KeyValueStorage): Preferences
//                      and savePreferences(storage: KeyValueStorage, p: Preferences): void
// KeyValueStorage is the existing interface of ritual/case-store.ts. Defaults are { locale: 'en', textSize: 'normal' }.
import fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import type { KeyValueStorage } from '../ritual/case-store';
import { parsePreferences, serialisePreferences, type Preferences } from './preferences';
import { loadPreferences, savePreferences } from './use-preferences';

const DEFAULTS: Preferences = { locale: 'en', textSize: 'normal' };
const LOCALES = ['en', 'te'] as const;
const SIZES = ['normal', 'large', 'largest'] as const;

const prefs = fc.record({
  locale: fc.constantFrom(...LOCALES),
  textSize: fc.constantFrom(...SIZES),
});

const longText = 'x'.repeat(100_000);
const EDGE_RAW: readonly (string | null)[] = [
  null,
  '',
  '{}',
  '[]',
  'null',
  'true',
  '0',
  '-0',
  'NaN',
  'Infinity',
  '"string"',
  '[[[[[[]]]]]]',
  '{"": 1}',
  '{"__proto__": {"locale": "te", "textSize": "largest"}}',
  '{"constructor": {"locale": "te"}}',
  '{"locale": "fr", "textSize": "huge"}',
  '{"locale": 1, "textSize": null}',
  '{"locale": "te", "textSize": "largest", "": 1, "constructor": {}, "extra": [1]}',
  '\u{1F680}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  longText,
  `{"locale":"${longText}"}`,
  '{"locale":"te","textSize":',
];

const rawText = fc.oneof(
  fc.constantFrom(...EDGE_RAW),
  fc.string({ unit: 'binary', maxLength: 80 }),
  fc.string({ maxLength: 80 }),
  fc.json(),
  // JSON.stringify gives undefined at run time for some values; parsePreferences must stay total for them too.
  fc.anything().map((v) => JSON.stringify(v)),
);

function isValid(p: Preferences): boolean {
  return (
    (LOCALES as readonly string[]).includes(p.locale) &&
    (SIZES as readonly string[]).includes(p.textSize)
  );
}

test('inclusive-ui R1.3: parsePreferences is total and always returns a valid pair', () => {
  fc.assert(
    fc.property(rawText, (raw) => {
      const result = parsePreferences(raw);
      expect(isValid(result)).toBe(true);
      expect(Object.keys(result).sort()).toEqual(['locale', 'textSize']);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R1.3: text that is not a JSON object gives the defaults', () => {
  for (const raw of [
    null,
    '',
    'null',
    'true',
    '0',
    '"string"',
    '[]',
    '[[[[[[]]]]]]',
    'NaN',
    '-0',
  ]) {
    expect(parsePreferences(raw), String(raw)).toEqual(DEFAULTS);
  }
  expect(parsePreferences('{"locale":"te","textSize":')).toEqual(DEFAULTS);
  expect(parsePreferences(longText)).toEqual(DEFAULTS);
});

test('inclusive-ui R1.3: inherited keys never count (__proto__ and constructor)', () => {
  expect(parsePreferences('{"__proto__": {"locale": "te", "textSize": "largest"}}')).toEqual(
    DEFAULTS,
  );
  expect(parsePreferences('{"constructor": {"locale": "te", "textSize": "large"}}')).toEqual(
    DEFAULTS,
  );
});

test('inclusive-ui R1.3: unknown or wrongly typed values give the defaults', () => {
  expect(parsePreferences('{"locale":"fr","textSize":"huge"}')).toEqual(DEFAULTS);
  expect(parsePreferences('{"locale":1,"textSize":null}')).toEqual(DEFAULTS);
});

test('inclusive-ui R1.3: a valid saved pair is read back, and unknown extra keys are ignored', () => {
  expect(
    parsePreferences('{"locale":"te","textSize":"largest","":1,"constructor":{},"extra":[1]}'),
  ).toEqual({ locale: 'te', textSize: 'largest' });
});

test('inclusive-ui R1.3: parse after serialise gives back the same pair', () => {
  fc.assert(
    fc.property(prefs, (p) => {
      const copy = structuredClone(p);
      const text = serialisePreferences(p);
      expect(p).toEqual(copy);
      expect(parsePreferences(text)).toEqual(p);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R1.3: the saved text holds the two known fields and nothing else', () => {
  fc.assert(
    fc.property(prefs, (p) => {
      const parsed: unknown = JSON.parse(serialisePreferences(p));
      expect(typeof parsed).toBe('object');
      expect(Object.keys(parsed as object).sort()).toEqual(['locale', 'textSize']);
    }),
    fcConfig(),
  );
});

// A storage that throws whatever value the browser might throw (Error, DOMException-like, string, undefined).
const thrown = fc.constantFrom<unknown>(
  new Error('blocked'),
  { name: 'SecurityError' },
  'denied',
  undefined,
  null,
  0,
  -0,
  NaN,
  '',
);

// The browser may throw any value; the cast only satisfies the lint rule for thrown types.
function raise(value: unknown): never {
  throw value as Error;
}

function throwing(onRead: boolean, onWrite: boolean, value: unknown): KeyValueStorage {
  return {
    getItem: () => {
      if (onRead) raise(value);
      return null;
    },
    setItem: () => {
      if (onWrite) raise(value);
    },
    removeItem: () => undefined,
  };
}

test('inclusive-ui R1.3: P5 a storage that throws on read gives the defaults and never throws', () => {
  fc.assert(
    fc.property(thrown, (value) => {
      expect(loadPreferences(throwing(true, false, value))).toEqual(DEFAULTS);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R1.3: P5 a storage that throws on write makes save return without throwing', () => {
  fc.assert(
    fc.property(prefs, thrown, (p, value) => {
      expect(() => {
        savePreferences(throwing(false, true, value), p);
      }).not.toThrow();
      expect(() => {
        savePreferences(throwing(true, true, value), p);
      }).not.toThrow();
    }),
    fcConfig(),
  );
});

test('inclusive-ui R1.3: P5 whatever text the storage returns, load gives a valid pair', () => {
  fc.assert(
    fc.property(rawText, (raw) => {
      const storage: KeyValueStorage = {
        getItem: () => raw,
        setItem: () => undefined,
        removeItem: () => undefined,
      };
      expect(isValid(loadPreferences(storage))).toBe(true);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R1.3: save then load on a working storage gives the same pair back', () => {
  fc.assert(
    fc.property(prefs, (p) => {
      const memory = new Map<string, string>();
      const storage: KeyValueStorage = {
        getItem: (key) => memory.get(key) ?? null,
        setItem: (key, value) => {
          memory.set(key, value);
        },
        removeItem: (key) => {
          memory.delete(key);
        },
      };
      savePreferences(storage, p);
      expect(loadPreferences(storage)).toEqual(p);
      expect(memory.size).toBe(1);
    }),
    fcConfig(),
  );
});

test('inclusive-ui R1.3: the preferences are saved under one key that holds no case data', () => {
  const keys: string[] = [];
  const storage: KeyValueStorage = {
    getItem: () => null,
    setItem: (key, value) => {
      keys.push(key);
      expect(value).not.toMatch(/\d{6,}/);
    },
    removeItem: () => undefined,
  };
  savePreferences(storage, { locale: 'te', textSize: 'large' });
  expect(keys).toEqual(['clawback.prefs.v1']);
});
