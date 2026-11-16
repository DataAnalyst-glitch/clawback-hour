// judge-board R1.5, R2.3, R2.7, R5.3, R5.5, R5.6: a static scan of the non-test sources in apps/web/src/judge and
// of the judge rules in app.css. Same approach as hero-hygiene.test.ts. This is a first guard and not proof.
// Assumptions: comments are removed before the scan; "judge classes" are CSS rules whose selector has "judge".
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const JUDGE_DIR = fileURLToPath(new URL('.', import.meta.url));
const CSS_FILE = join(JUDGE_DIR, '..', 'app.css');

const isTest = (name: string): boolean => /\.(test|prop\.test|spec)\.tsx?$/.test(name);

function sources(): string[] {
  return readdirSync(JUDGE_DIR)
    .filter((name) => /\.tsx?$/.test(name) && !isTest(name))
    .map((name) => join(JUDGE_DIR, name));
}

function code(file: string): string {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function offenders(pattern: RegExp): string[] {
  return sources().filter((file) => pattern.test(code(file)));
}

test('judge-board R5.5: the scan sees the board sources', () => {
  const names = sources().map((f) => f.replaceAll('\\', '/'));
  for (const part of [
    'judge-board.tsx',
    'judge-route.ts',
    'lab-presets.ts',
    'preview-text.ts',
    'pack-check.ts',
    'tamper-sample.ts',
    'coven.ts',
  ]) {
    expect(
      names.some((n) => n.endsWith(`/${part}`)),
      part,
    ).toBe(true);
  }
});

test('judge-board R2.3: no inline style and no inline HTML in a board source', () => {
  expect(offenders(/\sstyle=/)).toEqual([]);
  expect(offenders(/dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML/)).toEqual([]);
});

test('judge-board R1.5: no board source makes a network call', () => {
  expect(offenders(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/)).toEqual([]);
  expect(offenders(/https?:\/\//)).toEqual([]);
});

test('judge-board R2.7: no board source stores, copies or logs anything', () => {
  expect(offenders(/localStorage|sessionStorage|indexedDB/)).toEqual([]);
  expect(offenders(/navigator\.clipboard/)).toEqual([]);
  expect(offenders(/console\./)).toEqual([]);
});

test('judge-board R2.3: no board source uses eval or new Function', () => {
  expect(offenders(/\beval\s*\(|new Function\b/)).toEqual([]);
});

test('judge-board R5.5: no board source holds a number typed into JSX text', () => {
  const found: string[] = [];
  for (const file of sources()) {
    for (const match of code(file).matchAll(/>\s*\d+\s*</g)) found.push(`${file}: ${match[0]}`);
  }
  expect(found).toEqual([]);
});

// ---- CSS: every judge animation sits inside prefers-reduced-motion: no-preference ----

interface Block {
  readonly header: string;
  readonly body: string;
}

/** Splits CSS text into its top-level blocks by matching braces. */
function blocks(css: string): Block[] {
  const out: Block[] = [];
  let depth = 0;
  let headerStart = 0;
  let bodyStart = 0;
  for (let i = 0; i < css.length; i += 1) {
    const ch = css.charAt(i);
    if (ch === '{') {
      if (depth === 0) {
        bodyStart = i + 1;
      }
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        out.push({
          header: css.slice(headerStart, bodyStart - 1).trim(),
          body: css.slice(bodyStart, i),
        });
        headerStart = i + 1;
      }
    }
  }
  return out;
}

const SAFE_MEDIA = /prefers-reduced-motion\s*:\s*no-preference/;

function violations(css: string, inSafe: boolean): string[] {
  const found: string[] = [];
  for (const block of blocks(css)) {
    const header = block.header;
    if (header.startsWith('@media') || header.startsWith('@supports')) {
      found.push(...violations(block.body, inSafe || SAFE_MEDIA.test(header)));
    } else if (/^@(-webkit-)?keyframes/.test(header)) {
      if (/judge/i.test(header) && !inSafe)
        found.push(`keyframes outside the motion block: ${header}`);
    } else if (/judge/i.test(header) && /\banimation(-name)?\s*:/.test(block.body) && !inSafe) {
      found.push(`animation outside the motion block: ${header}`);
    }
  }
  return found;
}

const CSS = existsSync(CSS_FILE)
  ? readFileSync(CSS_FILE, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  : '';

test('judge-board R5.6: app.css holds a prefers-reduced-motion: no-preference block', () => {
  expect(CSS).toMatch(SAFE_MEDIA);
});

test('judge-board R5.6: every animation and keyframes rule of the judge classes is inside that block', () => {
  expect(violations(CSS, false)).toEqual([]);
});

test('judge-board R5.6: the motion check finds an animation placed outside the block', () => {
  const bad = '.judge-moon { animation: float 3s infinite; }';
  expect(violations(bad, false)).toEqual(['animation outside the motion block: .judge-moon']);
  const good =
    '@media (prefers-reduced-motion: no-preference) { .judge-moon { animation: float 3s; } }';
  expect(violations(good, false)).toEqual([]);
  const keyframes = '@keyframes judge-twinkle { from { opacity: 1; } to { opacity: 0; } }';
  expect(violations(keyframes, false)).toEqual([
    'keyframes outside the motion block: @keyframes judge-twinkle',
  ]);
});
