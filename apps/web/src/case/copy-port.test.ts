// hero-path R4.3 (task 7.1): copyText as examples. The clipboard is an argument; the unit under test is real.
// Contract assumed (see docs/evidence/hero-path-6-8-test-contract-2026-11-16.md):
//   copyText(text: string, clipboard: { writeText: (text: string) => Promise<void> } | undefined)
//     : Promise<{ ok: true } | { ok: false; code: 'E-COPY-FAILED' }>        (never rejects, never throws)
//   The screen passes the clipboard of the existing adapter (help/share-adapter.ts browserShareHost().clipboard).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { copyText } from './copy-port';

const FAILED = { ok: false, code: 'E-COPY-FAILED' } as const;

function recorder() {
  const calls: string[] = [];
  return {
    calls,
    clipboard: {
      writeText: (text: string): Promise<void> => {
        calls.push(text);
        return Promise.resolve();
      },
    },
  };
}

test('hero-path R4.3: a working clipboard gets the exact text once and the result is ok', async () => {
  const { calls, clipboard } = recorder();
  await expect(copyText('123456789012', clipboard)).resolves.toEqual({ ok: true });
  expect(calls).toEqual(['123456789012']);
});

test('hero-path R4.3: a rejecting clipboard gives E-COPY-FAILED and does not reject', async () => {
  const clipboard = { writeText: () => Promise.reject(new Error('blocked')) };
  await expect(copyText('value', clipboard)).resolves.toEqual(FAILED);
});

test('hero-path R4.3: a clipboard that throws at once gives E-COPY-FAILED and does not throw', async () => {
  const clipboard = {
    writeText: (): Promise<void> => {
      throw new Error('blocked');
    },
  };
  await expect(copyText('value', clipboard)).resolves.toEqual(FAILED);
});

test('hero-path R4.3: a missing clipboard gives E-COPY-FAILED', async () => {
  await expect(copyText('value', undefined)).resolves.toEqual(FAILED);
});

test('hero-path R4.3: a clipboard without writeText gives E-COPY-FAILED', async () => {
  const broken = {} as unknown as { writeText: (text: string) => Promise<void> };
  await expect(copyText('value', broken)).resolves.toEqual(FAILED);
});

test('hero-path R4.3: the failure result carries a code and no text', async () => {
  const clipboard = { writeText: () => Promise.reject(new Error('secret-looking-reason')) };
  const result = await copyText('CANARY-COPY-4471', clipboard);
  expect(Object.keys(result).sort()).toEqual(['code', 'ok']);
  expect(JSON.stringify(result)).not.toContain('CANARY-COPY-4471');
  expect(JSON.stringify(result)).not.toContain('secret-looking-reason');
});

test('hero-path R4.3: two taps write twice, give the same result and keep no state', async () => {
  const { calls, clipboard } = recorder();
  const first = await copyText('same', clipboard);
  const second = await copyText('same', clipboard);
  expect(second).toEqual(first);
  expect(calls).toEqual(['same', 'same']);
});

// The app has ONE file allowed to touch the browser clipboard: help/share-adapter.ts.
const CASE_DIR = fileURLToPath(new URL('.', import.meta.url));

function caseSources(): string[] {
  return readdirSync(CASE_DIR)
    .filter((n) => /\.(ts|tsx)$/.test(n) && !/\.test\.(ts|tsx)$/.test(n))
    .map((n) => join(CASE_DIR, n));
}

function code(file: string): string {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

test('hero-path R4.3: no file in case/ names navigator or navigator.clipboard', () => {
  const files = caseSources();
  expect(files.length).toBeGreaterThanOrEqual(6);
  for (const file of files) {
    expect(/navigator/.test(code(file)), file).toBe(false);
  }
});

test('hero-path R4.3: the packet screen gets its clipboard from the existing share adapter', () => {
  // The import may sit in the screen or in the file that holds the copy state; one of them must have it.
  const wiring = caseSources().map(code).join('\n');
  expect(wiring).toMatch(/from '\.\.\/help\/share-adapter'/);
  expect(code(join(CASE_DIR, 'packet-screen.tsx')).length).toBeGreaterThan(0);
});
