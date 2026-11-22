// evidence-extractor R9.4 (T-074, F26): the App Check debug token can never be compiled into a build.
// vite.config.ts has a build-only plugin that replaces the token name with undefined; the token is read in one
// development-only file that is loaded with import() behind import.meta.env.DEV. Written from the outside:
// the config is loaded and its plugin inspected; nothing is built and apps/web/dist is not needed.
// The token name is searched in non-test source files only; .d.ts files are skipped (types hold no value).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test, vi } from 'vitest';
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

// ui-final-polish R5.5, design C5: socialMetaPlugin fills the image meta tags. Link previews need an absolute
// image URL, so the plugin builds one from URL (set by Netlify at build) or VITE_SITE_URL. With neither set it keeps
// the relative path and prints one calm warning line. The config is imported again after the environment is set,
// so the test holds whether the plugin reads the environment when it is created or when the hook runs.
// Expected red until task 3.4 adds the plugin.
describe('ui-final-polish R5.5: socialMetaPlugin', () => {
  const SAVED = { URL: process.env.URL, VITE_SITE_URL: process.env.VITE_SITE_URL };
  const PAGE = [
    '<!doctype html><html><head>',
    '<meta property="og:image" content="/share.png" />',
    '<meta name="twitter:image" content="/share.png" />',
    '<meta property="og:url" content="/" />',
    '</head><body></body></html>',
  ].join('\n');

  afterEach(() => {
    for (const [key, value] of Object.entries(SAVED)) {
      if (value === undefined) Reflect.deleteProperty(process.env, key);
      else process.env[key] = value;
    }
    vi.restoreAllMocks();
    vi.resetModules();
  });

  function setEnv(url: string | undefined, siteUrl: string | undefined): void {
    for (const [key, value] of [
      ['URL', url],
      ['VITE_SITE_URL', siteUrl],
    ] as const) {
      if (value === undefined) Reflect.deleteProperty(process.env, key);
      else process.env[key] = value;
    }
  }

  async function runPlugin(): Promise<{ html: string; lines: number }> {
    vi.resetModules();
    const fresh = (await import('./vite.config')).default;
    const plugin = flatten(fresh.plugins).find(
      (p) =>
        typeof p === 'object' && p !== null && /social/i.test(String(Reflect.get(p, 'name') ?? '')),
    );
    expect(plugin, 'a plugin whose name holds "social"').toBeDefined();
    const hook: unknown = Reflect.get(plugin as object, 'transformIndexHtml');
    const handler: unknown =
      typeof hook === 'object' && hook !== null ? Reflect.get(hook, 'handler') : hook;
    expect(typeof handler).toBe('function');
    const warn = vi.fn();
    const spies = (['warn', 'log', 'info', 'error'] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => undefined),
    );
    const ctx = { warn, error: vi.fn(), info: vi.fn() };
    const result: unknown = await Reflect.apply(
      handler as (...args: unknown[]) => unknown,
      Object.assign(Object.create(null) as object, ctx),
      [PAGE, { path: '/index.html', filename: 'index.html' }],
    );
    const html =
      typeof result === 'string'
        ? result
        : typeof result === 'object' && result !== null && 'html' in result
          ? String(result.html)
          : PAGE + JSON.stringify(result ?? []);
    const lines =
      warn.mock.calls.length + spies.reduce((sum, spy) => sum + spy.mock.calls.length, 0);
    return { html, lines };
  }

  const content = (html: string, key: string): string | undefined => {
    for (const m of html.matchAll(/<meta\b([^>]*)>/gi)) {
      const attrs = m[1] ?? '';
      if (new RegExp(`(property|name)="${key}"`).test(attrs))
        return /content="([^"]*)"/.exec(attrs)?.[1];
    }
    return undefined;
  };

  test('ui-final-polish R5.5: URL set gives an absolute og:image and twitter:image, and no warning', async () => {
    setEnv('https://clawback.example.test', undefined);
    const { html, lines } = await runPlugin();
    expect(content(html, 'og:image')).toBe('https://clawback.example.test/share.png');
    expect(content(html, 'twitter:image')).toBe('https://clawback.example.test/share.png');
    expect(lines).toBe(0);
  });

  test('ui-final-polish R5.5: a trailing slash on URL does not double the slash', async () => {
    setEnv('https://clawback.example.test/', undefined);
    const { html } = await runPlugin();
    expect(content(html, 'og:image')).toBe('https://clawback.example.test/share.png');
  });

  test('ui-final-polish R5.5: VITE_SITE_URL is used when URL is not set', async () => {
    setEnv(undefined, 'https://site.example.test');
    const { html, lines } = await runPlugin();
    expect(content(html, 'og:image')).toBe('https://site.example.test/share.png');
    expect(lines).toBe(0);
  });

  test('ui-final-polish R5.5: neither set keeps the relative path and prints exactly one warning line', async () => {
    setEnv(undefined, undefined);
    const { html, lines } = await runPlugin();
    expect(content(html, 'og:image')).toBe('/share.png');
    expect(content(html, 'twitter:image')).toBe('/share.png');
    expect(lines).toBe(1);
  });
});
