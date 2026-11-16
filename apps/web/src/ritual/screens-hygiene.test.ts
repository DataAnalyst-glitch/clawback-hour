// golden-hour-ritual tasks 3.2 and 3.3 (R7.1, R1.4; tech.md browser hardening): a static scan of the screen code.
// This is a first guard, like no-submit.test.ts, and not proof. It checks the source text of the screen files for
// things the strict CSP and the victim-safety rules forbid. Assumptions (design is silent), reported to the owner:
//  - the scan covers every .tsx file here, app.tsx, use-session.ts and scheduler.ts;
//  - a network call is any `fetch(`, XMLHttpRequest, WebSocket, EventSource or sendBeacon: the ritual screens make none
//    (the real AI adapter lives in apps/web/src/ai/ and is not scanned here).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const SRC = fileURLToPath(new URL('..', import.meta.url));
const RITUAL = join(SRC, 'ritual');

function files(): string[] {
  const out = [join(SRC, 'app.tsx'), join(RITUAL, 'use-session.ts'), join(RITUAL, 'scheduler.ts')];
  for (const name of readdirSync(RITUAL)) if (name.endsWith('.tsx')) out.push(join(RITUAL, name));
  return out;
}

function code(file: string): string {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function offenders(pattern: RegExp): string[] {
  return files().filter((file) => pattern.test(code(file)));
}

test('golden-hour-ritual P6: the scan sees the screen files', () => {
  expect(files().length).toBeGreaterThan(10);
});

test('tech.md: no inline style, no inline HTML, no eval, no form element in a screen', () => {
  expect(offenders(/\sstyle=/)).toEqual([]);
  expect(offenders(/dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML/)).toEqual([]);
  expect(offenders(/\beval\s*\(|new Function\s*\(/)).toEqual([]);
  expect(offenders(/<form[\s>]/)).toEqual([]);
});

test('golden-hour-ritual R7.1: no screen makes a network call or submits anything', () => {
  expect(offenders(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon/)).toEqual([]);
  expect(offenders(/\.submit\s*\(|requestSubmit/)).toEqual([]);
});

test('golden-hour-ritual R1.4: no screen uses a timer for the person, a countdown or a candle', () => {
  expect(offenders(/ritualTimer|RITUAL_DURATION_MS|countdown|candle/i)).toEqual([]);
  expect(offenders(/setInterval/)).toEqual([]);
});

test('reliability rule 6: no screen writes to the console', () => {
  expect(offenders(/console\./)).toEqual([]);
});

test('golden-hour-ritual R6.1: the clock is read only in use-session.ts', () => {
  const readers = files().filter((file) => /\bDate\.now\s*\(|new Date\s*\(/.test(code(file)));
  expect(readers).toEqual([join(RITUAL, 'use-session.ts')]);
});
