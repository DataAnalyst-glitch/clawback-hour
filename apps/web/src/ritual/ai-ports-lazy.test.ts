// evidence-extractor R9.3, R9.2 (F-046): the AI pipeline is not in the initial JS. ai-ports.ts may point at
// apps/web/src/ai/ only through `import type` lines and import(); the code loads on the first extract call.
// Written before the code. Assumptions, reported to the owner:
//  - portFor takes an optional second argument, the loader, so a failed chunk load can be tested;
//  - a failed load gives E-KILL-SWITCH (an existing manual code with a calm message), and the next call tries again.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { portFor, PortError } from './ai-ports';
import { runExtraction, type Scheduler } from './extraction-port';

/**
 * Removes // line comments and block comments. Quoted strings (' " `) are copied as they are, so a slash pair
 * inside a string, such as 'https://x', is not a comment. A simple scanner: it does not know regex literals.
 */
function stripComments(text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const c = text.charAt(i);
    const next = text.charAt(i + 1);
    if (c === '/' && next === '/') {
      while (i < text.length && text.charAt(i) !== '\n') i += 1;
      continue;
    }
    if (c === '/' && next === '*') {
      const end = text.indexOf('*/', i + 2);
      i = end === -1 ? text.length : end + 2;
      out += ' ';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < text.length && text.charAt(j) !== c) {
        if (text.charAt(j) === '\\') j += 1;
        else if (c !== '`' && text.charAt(j) === '\n') break;
        j += 1;
      }
      out += text.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    out += c;
    i += 1;
  }
  return out;
}

const SOURCE = stripComments(readFileSync(new URL('./ai-ports.ts', import.meta.url), 'utf8'));

const scheduler: Scheduler = {
  after: () => () => undefined,
};

/** Static import or export statements whose module path starts with ../ai/, with their clause. */
function staticAiImports(raw: string): { clause: string; path: string }[] {
  const text = stripComments(raw);
  const found: { clause: string; path: string }[] = [];
  for (const m of text.matchAll(
    /\b(import|export)\s+([^'";]*?)\s*from\s*['"](\.\.\/ai\/[^'"]+)['"]/g,
  )) {
    found.push({ clause: `${m[1] ?? ''} ${m[2] ?? ''}`, path: m[3] ?? '' });
  }
  for (const m of text.matchAll(/\bimport\s*['"](\.\.\/ai\/[^'"]+)['"]/g)) {
    found.push({ clause: 'import', path: m[1] ?? '' });
  }
  return found;
}

test('evidence-extractor R9.3: the import scan finds value and type imports in a sample', () => {
  const sample = [
    "import type { A } from '../ai/a';",
    "import { b } from '../ai/b';",
    "import '../ai/c';",
    "export { d } from '../ai/d';",
    "import { e } from './e';",
  ].join('\n');
  expect(staticAiImports(sample).map((i) => i.path)).toEqual([
    '../ai/a',
    '../ai/b',
    '../ai/d',
    '../ai/c',
  ]);
});

test('evidence-extractor R9.3: the import scan ignores comments and keeps quoted slashes', () => {
  const sample = [
    "// import type { X } from '../ai/line-comment';",
    "/* import { y } from '../ai/block-comment'; */",
    '/**',
    " * import type { Z } from '../ai/doc-comment';",
    ' */',
    "import { b } from '../ai/b'; const url = 'https://example.test/a';",
    "import { c } from '../ai/c';",
  ].join('\n');
  expect(staticAiImports(sample).map((i) => i.path)).toEqual(['../ai/b', '../ai/c']);
  expect(stripComments("const s = 'a // not a comment'; // real comment")).toBe(
    "const s = 'a // not a comment'; ",
  );
});

test('evidence-extractor R9.3: ai-ports.ts has no static non-type import from ../ai/', () => {
  const imports = staticAiImports(SOURCE);
  expect(imports.length).toBeGreaterThan(0);
  const valueImports = imports.filter((i) => !/^import type\s/.test(i.clause));
  expect(valueImports).toEqual([]);
  expect(SOURCE).toMatch(/import\(\s*['"]\.\.\/ai\/pipeline-port['"]\s*\)/);
  expect(SOURCE).toMatch(/import\(\s*['"]\.\.\/ai\/model-ports['"]\s*\)/);
});

test('evidence-extractor R9.3: portFor does not load the AI code until extract is called', async () => {
  let calls = 0;
  const port = portFor('', () => {
    calls += 1;
    return Promise.reject(new Error('demo chunk failure'));
  });
  expect(calls).toBe(0);
  await expect(
    port.extract({ text: 'x', locale: 'en' }, new AbortController().signal),
  ).rejects.toThrow();
  expect(calls).toBe(1);
});

test('evidence-extractor R9.2: when the AI code fails to load, extract rejects with a kill-switch PortError', async () => {
  const reasons: readonly unknown[] = [
    new Error('demo chunk failure'),
    new TypeError('x'),
    null,
    undefined,
    'x',
    { code: 'E-AI-INVALID' },
  ];
  for (const reason of reasons) {
    for (const search of ['', '?drill=ai-down', '?drill=slow']) {
      // A load that fails with any value, Error or not (a chunk load can reject with anything).
      const port = portFor(search, () =>
        Promise.resolve().then((): never => {
          throw reason;
        }),
      );
      let caught: unknown;
      try {
        await port.extract({ text: 'x', locale: 'en' }, new AbortController().signal);
      } catch (err) {
        caught = err;
      }
      expect(caught, `${search} ${typeof reason}`).toBeInstanceOf(PortError);
      expect((caught as PortError).code, search).toBe('E-KILL-SWITCH');
    }
  }
});

test('evidence-extractor R9.2: a failed load gives the manual path, and the next call loads again', async () => {
  let calls = 0;
  const port = portFor('', () => {
    calls += 1;
    return Promise.reject(new Error('demo chunk failure'));
  });
  for (let i = 0; i < 2; i += 1) {
    expect(await runExtraction(port, 'I lost money', 'en', { scheduler })).toEqual({
      kind: 'manual',
      code: 'E-KILL-SWITCH',
    });
  }
  expect(calls).toBe(2);
});
