// Every runtime export of @clawback/core appears in a property test file that carries
// requirement-ID titles (foundation R11.4).
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import * as core from './index';

const TITLE_WITH_ID = /['"`][a-z][a-z0-9]*(?:-[a-z0-9]+)* R\d+\.\d+/;

/** The text without comments, import lines and re-export lines, so a mention there does not count. */
function codeOnly(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1')
    .replace(/^\s*import\s[^;]*;/gm, ' ')
    .replace(/^\s*export\s+(?:type\s+)?(?:\{[^}]*\}|\*)\s*from\s*['"][^'"]+['"]\s*;/gm, ' ');
}

/** Export names that are not used as a whole word in the code of any of the given texts. */
function missingNames(names: readonly string[], texts: readonly string[]): string[] {
  const code = texts.map(codeOnly);
  return names.filter((name) => !code.some((t) => new RegExp(`\\b${name}\\b`).test(t)));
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

  test('foundation R11.4: a name only in a line comment or a block comment does not count', () => {
    const line = ["test('foundation R1.1: x', () => { run(); }); // covers useThing"];
    const block = ["/* useThing is tested below */ test('foundation R1.1: x', () => { run(); });"];
    const multi = ["/**\n * useThing\n */\ntest('foundation R1.1: x', () => { run(); });"];
    for (const texts of [line, block, multi]) {
      expect(missingNames(['useThing', 'run'], texts)).toEqual(['useThing']);
    }
  });

  test('foundation R11.4: a name only in an import or a re-export does not count', () => {
    const single = [
      "import { useThing } from './use-thing';\ntest('foundation R1.1: x', () => {});",
    ];
    const multi = [
      "import {\n  useThing,\n  other,\n} from './x';\ntest('foundation R1.1: x', () => {});",
    ];
    const typed = ["import type { useThing } from './x';\ntest('foundation R1.1: x', () => {});"];
    const reexport = ["export { useThing } from './x';\ntest('foundation R1.1: x', () => {});"];
    for (const texts of [single, multi, typed, reexport]) {
      expect(missingNames(['useThing'], texts)).toEqual(['useThing']);
    }
  });

  test('foundation R11.4: a name that is imported and also used in code counts', () => {
    const texts = [
      "import { useThing } from './x';\ntest('foundation R1.1: x', () => { useThing(); });",
    ];
    expect(missingNames(['useThing'], texts)).toEqual([]);
  });

  test('foundation R11.4: any kebab-case spec slug counts as a requirement-ID title', () => {
    const counted = ["test('country-packs R4.1: x', () => { useThing(); });"];
    const wrongCase = ["test('Country_Packs R4.1: x', () => { useThing(); });"];
    const noId = ["test('x', () => { useThing(); });"];
    const withId = (texts: string[]) => texts.filter((t) => TITLE_WITH_ID.test(t));
    expect(missingNames(['useThing'], withId(counted))).toEqual([]);
    expect(withId(wrongCase)).toEqual([]);
    expect(withId(noId)).toEqual([]);
    expect(missingNames(['useThing'], withId(wrongCase))).toEqual(['useThing']);
    expect(missingNames(['useThing'], withId(noId))).toEqual(['useThing']);
  });

  test('foundation R11.4: a URL in a string does not hide the code after it on the same line', () => {
    const texts = ["const u = 'https://example.org'; useThing(); // note"];
    expect(missingNames(['useThing'], texts)).toEqual([]);
  });
});
