// Every runtime export of @clawback/core appears in a property test file that carries
// requirement-ID titles (foundation R11.4).
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import * as core from './index';

const TITLE_WITH_ID = /['"`]foundation R\d+\.\d+/;

/** Export names that are not mentioned as a whole word in any of the given texts. */
function missingNames(names: readonly string[], texts: readonly string[]): string[] {
  return names.filter((name) => !texts.some((t) => new RegExp(`\\b${name}\\b`).test(t)));
}

function propTestTexts(): string[] {
  return readdirSync(new URL('.', import.meta.url))
    .filter((f) => f.endsWith('.prop.test.ts'))
    .map((f) => readFileSync(new URL(f, import.meta.url), 'utf8'))
    .filter((t) => TITLE_WITH_ID.test(t));
}

describe('export coverage', () => {
  test('foundation R11.4: every runtime export is named in a property test file with R-ID titles', () => {
    const names = Object.keys(core);
    expect(names.length).toBeGreaterThan(0);
    const texts = propTestTexts();
    expect(texts.length).toBeGreaterThan(0);
    expect(missingNames(names, texts)).toEqual([]);
  });

  test('foundation R11.4: the checker reports a name that no property test mentions', () => {
    const texts = ["test('foundation R1.1: x', () => { useThing(); });"];
    expect(missingNames(['useThing', 'otherThing'], texts)).toEqual(['otherThing']);
  });

  test('foundation R11.4: the checker matches whole words only', () => {
    const texts = ["test('foundation R1.1: x', () => { okay(); });"];
    expect(missingNames(['ok', 'okay'], texts)).toEqual(['ok']);
  });
});
