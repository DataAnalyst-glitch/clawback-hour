// Hook H1 tests (D62, T-004). H1 has no requirement of its own; it is the write-time companion of the
// tracked-file rule, so titles use foundation R6.4 (no `.env` file in the repo). Every path below is a
// string only: these tests never read, create or touch a real `.env` file.
import fc from 'fast-check';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../test/fc';
import { REASON, REASON_UNPARSED, evaluatePayload, isBlockedEnvPath } from './block-env-writes.mjs';

const SCRIPT = fileURLToPath(new URL('./block-env-writes.mjs', import.meta.url));

// Base names the rule blocks (from the rule text, not from the implementation).
const BLOCKED_BASES = [
  '.env',
  '.env.local',
  '.env.production',
  '.env.test',
  '.envrc',
  'secrets.env',
  'prod.env',
  'x.env.example',
  '.env.',
  '.env ',
  '.env::$DATA',
  '.env.local::$DATA',
];
const ALLOWED_BASES = [
  '.env.example',
  'package.json',
  'README.md',
  'environment.ts',
  'my.env.ts',
  'env.md',
  '.gitignore',
];

const caseStyle = fc.constantFrom(
  (s: string) => s,
  (s: string) => s.toUpperCase(),
  (s: string) => s.toLowerCase(),
  (s: string) =>
    Array.from(s)
      .map((c, i) => (i % 2 === 0 ? c.toUpperCase() : c.toLowerCase()))
      .join(''),
  (s: string) =>
    Array.from(s)
      .map((c, i) => (i % 2 === 1 ? c.toUpperCase() : c.toLowerCase()))
      .join(''),
);
const dirs = fc.array(fc.stringMatching(/^[a-z]{1,8}$/), { maxLength: 4 });
const sep = fc.constantFrom('/', '\\');

/** A path with a random directory prefix, random separators and a random-case base name. */
const pathOf = (bases: readonly string[]) =>
  fc
    .tuple(
      dirs,
      fc.array(sep, { minLength: 4, maxLength: 4 }),
      fc.constantFrom(...bases),
      caseStyle,
    )
    .map(
      ([d, seps, base, style]) => d.map((s, i) => `${s}${seps[i] ?? '/'}`).join('') + style(base),
    );

describe('H1 path rule', () => {
  test('foundation R6.4: every .env style name is blocked, in any case, with / or \\ separators', () => {
    fc.assert(
      fc.property(pathOf(BLOCKED_BASES), (p) => {
        expect(isBlockedEnvPath(p), p).toBe(true);
      }),
      fcConfig(),
    );
  });

  test('foundation R6.4: only the exact base name .env.example is allowed, in any case', () => {
    fc.assert(
      fc.property(pathOf(ALLOWED_BASES), (p) => {
        expect(isBlockedEnvPath(p), p).toBe(false);
      }),
      fcConfig(),
    );
  });

  test('foundation R6.4: named examples', () => {
    const blocked = [
      '.env',
      '.ENV',
      '.Env.Local',
      'a\\.env',
      'a/b/.env.production',
      'x.env.example',
      '.env.',
      '.env ',
      '.env::$DATA',
      '.ENV::$data',
      'secrets.env',
      '.envrc',
      'C:\\proj\\.ENV',
      'C:.env',
    ];
    for (const p of blocked) expect(isBlockedEnvPath(p), p).toBe(true);
    const allowed = ['.env.example', '.ENV.EXAMPLE', 'a/b/.env.example', 'a\\.Env.Example'];
    for (const p of allowed) expect(isBlockedEnvPath(p), p).toBe(false);
  });

  test('foundation R6.4: an empty or separator-only path is not blocked and does not throw', () => {
    expect(isBlockedEnvPath('')).toBe(false);
    expect(isBlockedEnvPath('/')).toBe(false);
    expect(isBlockedEnvPath('\\\\')).toBe(false);
  });
});

const PATH_KEYS = [
  'path',
  'paths',
  'file',
  'filePath',
  'file_path',
  'targetFile',
  'filename',
  'destination',
  'new_path',
];

describe('H1 payload', () => {
  test('foundation R6.4: a blocked path under any path-like key, at any depth or in an array, exits 2', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...PATH_KEYS),
        pathOf(BLOCKED_BASES),
        fc.constantFrom('bare', 'nested', 'array', 'deep'),
        (key, p, shape) => {
          const leaf = shape === 'array' ? { [key]: ['ok.txt', p] } : { [key]: p };
          const payload =
            shape === 'nested'
              ? { tool_name: 'fs_write', tool_input: leaf }
              : shape === 'deep'
                ? { a: { b: [{ c: leaf }] } }
                : leaf;
          const r = evaluatePayload(JSON.stringify(payload));
          expect(r.exitCode).toBe(2);
          expect(r.reason).toBe(REASON);
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R6.4: allowed paths, and .env text in non-path fields, exit 0', () => {
    fc.assert(
      fc.property(fc.constantFrom(...PATH_KEYS), pathOf(ALLOWED_BASES), (key, p) => {
        const payload = { tool_input: { [key]: p, text: 'see .env and SECRET=1 in .env.local' } };
        expect(evaluatePayload(JSON.stringify(payload))).toEqual({ exitCode: 0 });
      }),
      fcConfig(),
    );
  });

  test('foundation R6.4: JSON escapes are decoded before matching', () => {
    expect(evaluatePayload('{"path":"\\u002eenv"}').exitCode).toBe(2);
    expect(evaluatePayload('{"path":"a\\\\\\u002eENV.local"}').exitCode).toBe(2);
    expect(evaluatePayload('{"path":"\\u002eenv.example"}').exitCode).toBe(0);
  });

  test('foundation R6.4: a payload with a leading byte order mark is still read', () => {
    expect(evaluatePayload('\uFEFF{"path":".env"}').exitCode).toBe(2);
  });

  test('foundation R6.4: text that is not JSON fails closed with exit 2', () => {
    for (const text of ['', ' ', '{', 'not json', '{"path": ".env.example"', 'undefined']) {
      const r = evaluatePayload(text);
      expect(r.exitCode, text).toBe(2);
      expect(r.reason).toBe(REASON_UNPARSED);
    }
  });

  test('foundation R6.4: any valid payload cut short by one character fails closed', () => {
    fc.assert(
      fc.property(fc.constantFrom(...PATH_KEYS), pathOf(ALLOWED_BASES), (key, p) => {
        const text = JSON.stringify({ [key]: p });
        expect(evaluatePayload(text.slice(0, -1)).exitCode).toBe(2);
      }),
      fcConfig(),
    );
  });
});

describe('H1 command line', () => {
  const run = (input: string) =>
    spawnSync(process.execPath, [SCRIPT], { input, encoding: 'utf8', timeout: 20_000 });

  test('foundation R6.4: a blocked write exits 2 and prints only the reason', () => {
    const marker = 'FAKE-CONTENT-MARKER-7781';
    const r = run(JSON.stringify({ path: 'a/.env.test', text: marker }));
    expect(r.status).toBe(2);
    expect(r.stderr).toBe(`${REASON}\n`);
    expect(r.stdout).toBe('');
    expect(r.stderr).not.toContain(marker);
  });

  test('foundation R6.4: unreadable stdin exits 2 with the fixed reason and no payload text', () => {
    const marker = 'FAKE-CONTENT-MARKER-7782';
    const r = run(`{"text": "${marker}"`);
    expect(r.status).toBe(2);
    expect(r.stderr).toBe(`${REASON_UNPARSED}\n`);
    expect(r.stderr).not.toContain(marker);
  });

  test('foundation R6.4: an allowed write exits 0 and prints nothing', () => {
    const r = run(JSON.stringify({ tool_input: { path: '.env.example' } }));
    expect(r.status).toBe(0);
    expect(r.stdout).toBe('');
    expect(r.stderr).toBe('');
  });
});
