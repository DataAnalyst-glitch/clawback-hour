// Hook H9 tests (foundation R1.5, D62). H9 blocks bare `npm` and `npx` at a command position in the Kiro
// sandbox on Windows. It fails OPEN on an unreadable payload (the opposite of H1). Written before the code:
// scripts/hooks/block-bare-npm.mjs does not exist yet. Every command below is a string; nothing is run.
import fc from 'fast-check';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../../test/fc';
import { NOTE_UNPARSED, REASON, evaluatePayload } from './block-bare-npm.mjs';

const SCRIPT = fileURLToPath(new URL('./block-bare-npm.mjs', import.meta.url));

const wrap = (command: string) =>
  evaluatePayload(JSON.stringify({ tool_name: 'execute_pwsh', tool_input: { command } }));

const BLOCKED = [
  'npm run check',
  'npx vitest',
  'NPM install',
  'Npx vitest',
  'npm',
  'npx',
  '  npm run x',
  '\tnpm run x',
  "$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm run check",
  'npm.cmd run lint && npx vitest',
  'a | npm x',
  'a || npm x',
  'a & npm x',
  'a;npm x',
  'a&&npm x',
  '(npm test)',
  '{ npm test }',
  '{npm test}',
  '& npm run x',
  '&  npx vitest',
  'echo hi\nnpm test',
  'echo hi\r\nnpm test',
  'echo hi\n   npx vitest',
  'npm;',
  'npm)',
  'npm}',
  'npm&&echo done',
  'npm|more',
  'git status; npm run check',
];

const ALLOWED = [
  'npm.cmd run check',
  'npx.cmd vitest',
  'NPM.CMD install',
  'pnpm install',
  'npm-run-all lint test',
  'node_modules/.bin/npm-run-all lint',
  'C:\\tools\\npm-cache\\x.exe',
  'echo npm',
  'echo npx',
  'Get-Content npm.txt',
  'npmx',
  'xnpm',
  'npm_config_x',
  'npxy run',
  '& npm.cmd run x',
  'a && npm.cmd run x',
  'node scripts/check.mjs',
  'git status',
  '',
  '   ',
];

describe('H9 command rule', () => {
  test('foundation R1.5: bare npm and npx at a command position are blocked with the fixed reason', () => {
    for (const command of BLOCKED) {
      const r = wrap(command);
      expect(r.exitCode, JSON.stringify(command)).toBe(2);
      expect(r.reason, JSON.stringify(command)).toBe(REASON);
      expect(r.note, JSON.stringify(command)).toBeUndefined();
    }
  });

  test('foundation R1.5: npm.cmd, npx.cmd, pnpm, npm-run-all, paths and plain words are allowed', () => {
    for (const command of ALLOWED) {
      const r = wrap(command);
      expect(r.exitCode, JSON.stringify(command)).toBe(0);
      expect(r.reason, JSON.stringify(command)).toBeUndefined();
      expect(r.note, JSON.stringify(command)).toBeUndefined();
    }
  });

  test('foundation R1.5: the reason text is fixed and the note is one line that starts with H9:', () => {
    expect(REASON).toBe(
      'H9: in the Kiro sandbox on Windows use npm.cmd and npx.cmd; bare npm and npx run PowerShell scripts that the sandbox blocks.',
    );
    expect(NOTE_UNPARSED.startsWith('H9:')).toBe(true);
    expect(NOTE_UNPARSED).not.toMatch(/[\r\n]/);
  });
});

describe('H9 payload shapes', () => {
  test('foundation R1.5: the command is found under command, cmd, commandline or script, in any case', () => {
    for (const key of [
      'command',
      'cmd',
      'commandline',
      'script',
      'Command',
      'CMD',
      'CommandLine',
      'SCRIPT',
    ]) {
      const bad = evaluatePayload(JSON.stringify({ [key]: 'npm run x' }));
      expect(bad.exitCode, key).toBe(2);
      expect(bad.reason, key).toBe(REASON);
      const good = evaluatePayload(JSON.stringify({ [key]: 'npm.cmd run x' }));
      expect(good.exitCode, key).toBe(0);
      expect(good.reason, key).toBeUndefined();
    }
  });

  test('foundation R1.5: nested objects and arrays are searched', () => {
    const shapes: unknown[] = [
      { tool_name: 'execute_pwsh', tool_input: { command: 'npm run x' } },
      { a: { b: [{ cmd: 'npx vitest' }] } },
      { command: ['echo hi', 'npm test'] },
      { list: [[{ deep: { script: 'ok; npm i' } }]] },
      [{ command: 'npm run x' }],
    ];
    for (const shape of structuredClone(shapes)) {
      const r = evaluatePayload(JSON.stringify(shape));
      expect(r.exitCode, JSON.stringify(shape)).toBe(2);
      expect(r.reason, JSON.stringify(shape)).toBe(REASON);
    }
  });

  test('foundation R1.5: one blocked string among allowed ones still blocks', () => {
    const r = evaluatePayload(
      JSON.stringify({
        a: { command: 'npm.cmd run x' },
        b: { cmd: 'echo hi' },
        c: { script: 'npx vitest' },
      }),
    );
    expect(r.exitCode).toBe(2);
    expect(r.reason).toBe(REASON);
  });

  test('foundation R1.5: npm text under other keys is not a command', () => {
    const r = evaluatePayload(
      JSON.stringify({ tool_input: { text: 'npm run x', path: 'npm', description: 'npx vitest' } }),
    );
    expect(r).toEqual({ exitCode: 0 });
    expect(r.reason).toBeUndefined();
    expect(r.note).toBeUndefined();
  });

  test('foundation R1.5: values under command keys that are not strings do not block', () => {
    for (const value of [1, true, null, {}, [], [1, null]]) {
      const r = evaluatePayload(JSON.stringify({ command: value }));
      expect(r.exitCode, JSON.stringify(value)).toBe(0);
      expect(r.reason, JSON.stringify(value)).toBeUndefined();
    }
  });

  test('foundation R1.5: valid JSON with no command string exits 0 with no reason and no note', () => {
    for (const text of [
      '{}',
      '[]',
      'null',
      '42',
      'true',
      '{"a":1}',
      '{"__proto__":{"command":1}}',
    ]) {
      const r = evaluatePayload(text);
      expect(r.exitCode, text).toBe(0);
      expect(r.reason, text).toBeUndefined();
      expect(r.note, text).toBeUndefined();
    }
  });

  test('foundation R1.5: JSON escapes are decoded before matching', () => {
    expect(evaluatePayload('{"command":"\\u006epm run x"}').exitCode).toBe(2);
    expect(evaluatePayload('{"command":"echo hi\\nnpm test"}').exitCode).toBe(2);
    expect(evaluatePayload('{"command":"\\u006epm.cmd run x"}').exitCode).toBe(0);
  });

  test('foundation R1.5: an own key named __proto__ holding a command is still read', () => {
    // JSON.parse creates an own "__proto__" property; the search must walk it like any other key.
    const r = evaluatePayload('{"__proto__":{"command":"npm run x"}}');
    expect(r.exitCode).toBe(2);
    expect(r.reason).toBe(REASON);
  });

  test('foundation R1.5: a leading byte order mark is tolerated', () => {
    expect(evaluatePayload('\uFEFF{"command":"npm run x"}').exitCode).toBe(2);
    const ok = evaluatePayload('\uFEFF{"command":"npm.cmd run x"}');
    expect(ok.exitCode).toBe(0);
    expect(ok.note).toBeUndefined();
  });

  test('foundation R1.5: an unreadable payload fails open with the fixed note', () => {
    for (const text of [
      '',
      ' ',
      '\n',
      '{',
      'not json',
      '{"command":"npm run x"',
      'undefined',
      '{"command":',
    ]) {
      const r = evaluatePayload(text);
      expect(r.exitCode, JSON.stringify(text)).toBe(0);
      expect(r.note, JSON.stringify(text)).toBe(NOTE_UNPARSED);
      expect(r.reason, JSON.stringify(text)).toBeUndefined();
    }
  });
});

// Safe commands: a safe first word plus arguments that hold no separator character, so a generated
// argument can never open a new command position by accident.
const SEPARATORS = [';', '&&', '||', '|', '&', '\n', ' ; ', ' && ', '\r\n', ';\n  '];
const SAFE_WORDS = [
  'echo',
  'Get-Content',
  'node',
  'npm.cmd',
  'npx.cmd',
  'pnpm',
  'git',
  'npm-run-all',
];
const noSeparator = (s: string) => !/[;&|(){}\r\n]/.test(s);
const safeArg = fc.oneof(
  fc.constantFrom(
    '',
    '__proto__',
    'constructor',
    'npm',
    'npx',
    'npm.txt',
    'é😀',
    '日本語',
    'x'.repeat(5000),
    '  ',
    '.hidden',
    'npm run check',
  ),
  fc.string().filter(noSeparator),
);
const safeCommand = fc
  .tuple(fc.constantFrom(...SAFE_WORDS), safeArg)
  .map(([word, arg]) => (arg === '' ? word : `${word} ${arg}`));
const separator = fc.constantFrom(...SEPARATORS);
const npmWord = fc.constantFrom('npm', 'npx', 'NPM', 'Npx', 'nPm', 'NPX');
const npmCommand = fc
  .tuple(npmWord, safeArg)
  .map(([word, arg]) => (arg === '' ? word : `${word} ${arg}`));

describe('H9 properties', () => {
  test('foundation R1.5: safe commands joined with any separator are never blocked', () => {
    fc.assert(
      fc.property(
        fc.array(safeCommand, { minLength: 1, maxLength: 5 }),
        separator,
        (parts, sep) => {
          const r = wrap(parts.join(sep));
          expect(r.exitCode).toBe(0);
          expect(r.reason).toBeUndefined();
          expect(r.note).toBeUndefined();
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R1.5: a bare npm or npx inserted at a command position always blocks', () => {
    fc.assert(
      fc.property(
        fc.array(safeCommand, { maxLength: 4 }),
        npmCommand,
        fc.array(safeCommand, { maxLength: 4 }),
        separator,
        fc.constantFrom('', ' ', '  ', '& '),
        (before, bad, after, sep, lead) => {
          // The lead (spaces or the call operator) is only legal at the very start of the string.
          const command = before.length === 0 ? `${lead}${bad}` : bad;
          const text = [...before, command, ...after].join(sep);
          const r = wrap(text);
          expect(r.exitCode, text).toBe(2);
          expect(r.reason, text).toBe(REASON);
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R1.5: wrapping a command in ( ) or { } still blocks, and the key name does not matter', () => {
    const keys = ['command', 'cmd', 'commandline', 'script', 'Command', 'CMD'];
    fc.assert(
      fc.property(
        npmCommand,
        fc.constantFrom('(', '{', '( ', '{ '),
        fc.constantFrom(...keys),
        (bad, open, key) => {
          const r = evaluatePayload(JSON.stringify({ tool_input: { [key]: `${open}${bad}` } }));
          expect(r.exitCode).toBe(2);
          expect(r.reason).toBe(REASON);
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R1.5: any string that is not JSON fails open, never throws', () => {
    fc.assert(
      fc.property(
        fc.string().filter((s) => {
          try {
            JSON.parse(s.replace(/^\uFEFF/, ''));
            return false;
          } catch {
            return true;
          }
        }),
        (text) => {
          expect(evaluatePayload(text)).toEqual({ exitCode: 0, note: NOTE_UNPARSED });
        },
      ),
      fcConfig(),
    );
  });

  test('foundation R1.5: fixed examples from the rule text', () => {
    const blocked = [
      'npm run check',
      'npx vitest',
      'NPM install',
      'npm',
      "$env:CLAWBACK_HYGIENE_NO_GIT='1'; npm run check",
      'npm.cmd run lint && npx vitest',
      'a | npm x',
      '(npm test)',
      '& npm run x',
      'echo hi\nnpm test',
    ];
    const allowed = [
      'npm.cmd',
      'npx.cmd',
      'pnpm',
      'npm-run-all',
      'node_modules/.bin/npm-run-all',
      'C:\\tools\\npm-cache\\x.exe',
      'echo npm',
      'Get-Content npm.txt',
    ];
    for (const c of structuredClone(blocked)) expect(wrap(c).exitCode, c).toBe(2);
    for (const c of structuredClone(allowed)) expect(wrap(c).exitCode, c).toBe(0);
  });
});

describe('H9 command line', () => {
  const run = (input: string) =>
    spawnSync(process.execPath, [SCRIPT], { input, encoding: 'utf8', timeout: 20_000 });

  test('foundation R1.5: a blocked command exits 2, prints only the reason on stderr and echoes nothing else', () => {
    const marker = 'FAKE-CONTENT-MARKER-5531';
    const r = run(JSON.stringify({ tool_input: { command: 'npm run check', note: marker } }));
    expect(r.status).toBe(2);
    expect(r.stderr).toBe(`${REASON}\n`);
    expect(r.stdout).toBe('');
    expect(r.stderr).not.toContain(marker);
    expect(r.stderr).not.toContain('npm run check');
  });

  test('foundation R1.5: unreadable stdin exits 0 with only the note and no payload text', () => {
    const marker = 'FAKE-CONTENT-MARKER-5532';
    const r = run(`{"command": "npm run ${marker}"`);
    expect(r.status).toBe(0);
    expect(r.stderr).toBe(`${NOTE_UNPARSED}\n`);
    expect(r.stdout).toBe('');
    expect(r.stderr).not.toContain(marker);
  });

  test('foundation R1.5: empty stdin exits 0 with only the note', () => {
    const r = run('');
    expect(r.status).toBe(0);
    expect(r.stderr).toBe(`${NOTE_UNPARSED}\n`);
    expect(r.stdout).toBe('');
  });

  test('foundation R1.5: an allowed command exits 0 and prints nothing', () => {
    const r = run(JSON.stringify({ tool_input: { command: 'npm.cmd run check' } }));
    expect(r.status).toBe(0);
    expect(r.stdout).toBe('');
    expect(r.stderr).toBe('');
  });

  test('foundation R1.5: a valid payload with no command exits 0 and prints nothing', () => {
    const r = run(JSON.stringify({ tool_input: { path: 'README.md' } }));
    expect(r.status).toBe(0);
    expect(r.stdout).toBe('');
    expect(r.stderr).toBe('');
  });
});
