// evidence-extractor R9.4 (T-074, F26): the App Check debug token can never be compiled into a build.
// vite.config.ts has a build-only plugin that replaces the token name with undefined; the token is read in one
// development-only file that is loaded with import() behind import.meta.env.DEV. Written from the outside:
// the config is loaded and its plugin inspected; nothing is built and apps/web/dist is not needed.
// The token name is searched in non-test source files only; .d.ts files are skipped (types hold no value).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import config from './vite.config';

const WEB = fileURLToPath(new URL('.', import.meta.url));
const SRC = join(WEB, 'src');
const TOKEN_NAME = 'VITE_APPCHECK_DEBUG_TOKEN';
const DEFINE_KEY = `import.meta.env.${TOKEN_NAME}`;
const PLUGIN_NAME = 'clawback-no-debug-token-in-build';

const slash = (file: string): string => file.replaceAll('\\', '/');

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

/** Flattens nested plugin arrays and skips falsy values and promises. */
function flatten(value: unknown): unknown[] {
  if (Array.isArray(value)) return value.flatMap((item: unknown) => flatten(item));
  if (!value || value instanceof Promise) return [];
  return [value];
}

function pluginsOf(): unknown[] {
  return flatten(config.plugins);
}

function isNamed(plugin: unknown): boolean {
  return (
    typeof plugin === 'object' && plugin !== null && Reflect.get(plugin, 'name') === PLUGIN_NAME
  );
}

function findPlugin(): unknown {
  return pluginsOf().find(isNamed);
}

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(full));
    else if (/\.tsx?$/.test(entry.name) && !/\.d\.ts$/.test(entry.name)) out.push(full);
  }
  return out.filter((file) => !/\.(test|spec)\.tsx?$/.test(file));
}

describe('evidence-extractor R9.4: the build plugin', () => {
  test('evidence-extractor R9.4: the config has the no-debug-token plugin, once', () => {
    const found = pluginsOf().filter(isNamed);
    expect(found).toHaveLength(1);
  });

  test('evidence-extractor R9.4: the plugin applies to build only', () => {
    const plugin = findPlugin();
    expect(plugin).toBeDefined();
    expect(Reflect.get(plugin as object, 'apply')).toBe('build');
  });

  test('evidence-extractor R9.4: its config hook defines the token name as undefined', () => {
    const plugin = findPlugin();
    expect(plugin).toBeDefined();
    const hook: unknown = Reflect.get(plugin as object, 'config');
    const handler: unknown =
      typeof hook === 'object' && hook !== null ? Reflect.get(hook, 'handler') : hook;
    expect(typeof handler).toBe('function');
    const result: unknown = Reflect.apply(handler as (...args: unknown[]) => unknown, plugin, [
      {},
      { command: 'build', mode: 'production' },
    ]);
    expect(result).toBeTypeOf('object');
    const define: unknown = Reflect.get(result as object, 'define');
    expect(define).toBeTypeOf('object');
    expect(Reflect.get(define as object, DEFINE_KEY)).toBe('undefined');
  });

  test('evidence-extractor R9.4: the define holds the token name and nothing else about it', () => {
    const plugin = findPlugin();
    const hook: unknown = Reflect.get(plugin as object, 'config');
    const handler: unknown =
      typeof hook === 'object' && hook !== null ? Reflect.get(hook, 'handler') : hook;
    const result: unknown = Reflect.apply(handler as (...args: unknown[]) => unknown, plugin, [
      {},
      { command: 'build', mode: 'production' },
    ]);
    const define: unknown = Reflect.get(result as object, 'define');
    expect(Object.keys(define as object)).toEqual([DEFINE_KEY]);
  });
});

describe('evidence-extractor R9.4: the token is read only in development', () => {
  test('evidence-extractor R9.4: the token name appears (outside comments) only in dev-debug-token.ts', () => {
    const users = sourceFiles(SRC)
      .filter((file) => stripComments(readFileSync(file, 'utf8')).includes(TOKEN_NAME))
      .map(slash);
    expect(users).toHaveLength(1);
    expect(users[0]?.endsWith('apps/web/src/ai/dev-debug-token.ts')).toBe(true);
  });

  test('evidence-extractor R9.4: appcheck-debug.ts reaches dev-debug-token only through import() behind import.meta.env.DEV', () => {
    const text = stripComments(readFileSync(join(SRC, 'ai', 'appcheck-debug.ts'), 'utf8'));
    expect(text).not.toContain(TOKEN_NAME);
    expect(text).not.toMatch(/from\s*['"]\.\/dev-debug-token['"]/);
    expect(text).not.toMatch(/\bimport\s*['"]\.\/dev-debug-token['"]/);
    const dynamic = [...text.matchAll(/import\(\s*['"]\.\/dev-debug-token['"]\s*\)/g)];
    expect(dynamic).toHaveLength(1);
    expect(text).toMatch(
      /if\s*\(\s*import\.meta\.env\.DEV\s*\)\s*\{[^}]*import\(\s*['"]\.\/dev-debug-token['"]\s*\)/,
    );
  });

  test('evidence-extractor R9.4: no other source file imports dev-debug-token at all', () => {
    const offenders = sourceFiles(SRC)
      .filter((file) => !slash(file).endsWith('/ai/appcheck-debug.ts'))
      .filter((file) => /dev-debug-token/.test(stripComments(readFileSync(file, 'utf8'))))
      .map(slash);
    expect(offenders).toEqual([]);
  });
});
