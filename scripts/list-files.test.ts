// Tests for the disk file lister and the hygiene file-list switch (foundation R1.5).
// Written before the code: scripts/list-files.mjs and the exports NO_GIT_NOTICE and listFiles in
// scripts/hygiene.mjs do not exist yet. All data below is fictional and lives in temp folders.
import fc from 'fast-check';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { fcConfig } from '../test/fc';
import { gitOutput } from './git-output.mjs';
import { NO_GIT_NOTICE, listFiles, okMessage, skippedNotice } from './hygiene.mjs';
import { SKIPPABLE_FOLDERS, listFilesFromDisk, settingsBlockedBySandbox } from './list-files.mjs';

const REPO_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

// The real root rules of this repo, copied as literal text (the fixture must not read the real file).
const ROOT_RULES = [
  'node_modules/',
  'dist/',
  'coverage/',
  '.env',
  '.env.*',
  '!.env.example',
  '.kiro/agents/*.bak',
  'docs/evidence/transcripts/raw/*',
  '!docs/evidence/transcripts/raw/.gitkeep',
  '',
].join('\n');

const made: string[] = [];
function makeRoot(): string {
  const dir = mkdtempSync(join(tmpdir(), 'clawback-list-'));
  made.push(dir);
  return dir;
}
afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** Creates a file (and its folders) from a forward-slash relative path. */
function put(root: string, rel: string, text = 'x'): void {
  const full = join(root, ...rel.split('/'));
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, text);
}

function expectPlainRelativePaths(paths: readonly string[]): void {
  for (const p of paths) {
    expect(p, p).not.toContain('\\');
    expect(p, p).not.toMatch(/^\//);
    expect(p, p).not.toMatch(/^[A-Za-z]:/);
    expect(p, p).not.toMatch(/\/$/);
    expect(p.split('/'), p).not.toContain('..');
    expect(p, p).not.toBe('');
  }
}

describe('disk lister on a fixture folder', () => {
  test('foundation R1.5: root and nested .gitignore rules decide which files are listed', () => {
    const root = makeRoot();
    put(root, '.gitignore', ROOT_RULES);
    put(root, 'README.md');
    put(root, 'node_modules/x/index.js');
    put(root, 'dist/a.js');
    put(root, 'packages/p/dist/b.js');
    put(root, 'packages/p/src/index.ts');
    put(root, 'coverage/c.json');
    put(root, '.env');
    put(root, '.env.local');
    put(root, '.env.example');
    put(root, '.kiro/agents/pumpkin-smith.json');
    put(root, '.kiro/agents/pumpkin-smith.json.bak');
    put(root, 'docs/evidence/transcripts/raw/chat.md');
    put(root, 'docs/evidence/transcripts/raw/.gitkeep');
    put(root, '.git/config');
    put(root, 'only-ignored/.env');
    put(root, 'only-ignored/.env.local');
    mkdirSync(join(root, 'empty-folder'));
    // Nested rules: apply only inside apps/web.
    put(root, 'apps/web/.gitignore', '*.tmp\n/local/\n');
    put(root, 'apps/web/a.tmp');
    put(root, 'apps/web/src/b.tmp');
    put(root, 'apps/web/local/x.txt');
    put(root, 'apps/web/src/local/y.txt');
    put(root, 'apps/web/keep.txt');
    put(root, 'other/a.tmp');
    put(root, 'local/z.txt');

    const expected = [
      '.env.example',
      '.gitignore',
      '.kiro/agents/pumpkin-smith.json',
      'README.md',
      'apps/web/.gitignore',
      'apps/web/keep.txt',
      'apps/web/src/local/y.txt',
      'docs/evidence/transcripts/raw/.gitkeep',
      'local/z.txt',
      'other/a.tmp',
      'packages/p/src/index.ts',
    ].sort();

    const result = listFilesFromDisk(root);
    expect(result).toEqual(expected);
    expectPlainRelativePaths(result);
    for (const p of result) {
      expect(statSync(join(root, ...p.split('/'))).isFile(), p).toBe(true);
    }
  });

  test('foundation R1.5: an ignored folder is pruned even when a deeper rule would re-include a file', () => {
    const root = makeRoot();
    put(root, '.gitignore', 'build/\n!build/keep.txt\n');
    put(root, 'build/keep.txt');
    put(root, 'build/sub/other.txt');
    put(root, 'src/a.ts');
    expect(listFilesFromDisk(root)).toEqual(['.gitignore', 'src/a.ts']);
  });

  test('foundation R1.5: with no .gitignore every file is listed, except inside .git', () => {
    const root = makeRoot();
    put(root, 'node_modules/x/index.js');
    put(root, 'dist/a.js');
    put(root, '.env');
    put(root, 'src/a.ts');
    put(root, '.git/config');
    put(root, '.git/objects/ab/cd');
    mkdirSync(join(root, 'empty-folder'));
    expect(listFilesFromDisk(root)).toEqual([
      '.env',
      'dist/a.js',
      'node_modules/x/index.js',
      'src/a.ts',
    ]);
  });

  test('foundation R1.5: an empty folder gives an empty list', () => {
    expect(listFilesFromDisk(makeRoot())).toEqual([]);
  });

  test('foundation R1.5: order is plain UTF-16 code-unit order, not locale order', () => {
    const root = makeRoot();
    // Code units: "-" (45) < "." (46) < "/" (47) < "B" (66) < "_" (95) < "a" (97) < "é" (233).
    const names = ['a/x', 'a-b/x', 'B.txt', 'a.txt', '_u.txt', 'é.txt', 'a_b.txt', 'Z.txt'];
    for (const n of names) put(root, n);
    expect(listFilesFromDisk(root)).toEqual([...names].sort());
  });
});

// Reference model for the property: written from the rules, not from the implementation.
const IGNORED_DIRS = ['node_modules', 'dist', 'coverage'];

type Tree = ReadonlyArray<readonly [readonly string[], string]>;

function expectedFor(tree: Tree): string[] {
  const out = new Set<string>(['.gitignore']);
  for (const [dirs, leaf] of tree) {
    if (dirs.some((d) => IGNORED_DIRS.includes(d))) continue;
    if (leaf === '.env' || (leaf.startsWith('.env.') && leaf !== '.env.example')) continue;
    out.add([...dirs, leaf].join('/'));
  }
  return [...out].sort();
}

function checkTree(tree: Tree): void {
  const root = mkdtempSync(join(tmpdir(), 'clawback-prop-'));
  try {
    put(root, '.gitignore', ROOT_RULES);
    for (const [dirs, leaf] of tree) put(root, [...dirs, leaf].join('/'));
    const result = listFilesFromDisk(root);
    expect(result).toEqual(expectedFor(tree));
    expect(result).toEqual([...result].sort());
    expect(new Set(result).size).toBe(result.length);
    for (const p of result) {
      const segments = p.split('/');
      expect(
        segments.some((s) => IGNORED_DIRS.includes(s)),
        p,
      ).toBe(false);
      expect(statSync(join(root, ...segments)).isFile(), p).toBe(true);
    }
    expectPlainRelativePaths(result);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// Directory names never start with "f_" and leaf names always do (or are .env style / dot files), so a
// generated tree never needs the same name to be both a file and a folder. The empty string cannot be a
// file name on disk, so it is covered by the env tests below instead.
const dirName = fc.oneof(
  fc.constantFrom(
    '__proto__',
    'constructor',
    '.hidden',
    'sp ace',
    'é',
    '😀',
    '日本語',
    'x'.repeat(40),
    ...IGNORED_DIRS,
  ),
  fc.stringMatching(/^[a-z]{1,6}$/),
);
const leafName = fc.oneof(
  fc.constantFrom(
    '.env',
    '.env.example',
    '.env.local',
    '.dotfile',
    'f_',
    'f_é😀',
    'f_constructor',
    'f___proto__',
    `f_${'y'.repeat(40)}`,
  ),
  fc.stringMatching(/^f_[a-z]{0,5}$/),
);
const treeArb = fc.array(fc.tuple(fc.array(dirName, { maxLength: 3 }), leafName), { maxLength: 8 });

describe('disk lister properties', () => {
  test('foundation R1.5: random trees list only non-ignored files, sorted, no duplicates, all real files', () => {
    fc.assert(
      fc.property(treeArb, (tree) => {
        checkTree(tree);
      }),
      fcConfig(),
    );
  }, 120_000);

  test('foundation R1.5: fixed examples of tricky trees', () => {
    const examples: Tree[] = [
      [],
      [[[], '.env']],
      [[[], '.env.example']],
      [[['node_modules'], 'f_a']],
      [[['a', 'dist', 'b'], 'f_a']],
      [[['coverage'], '.env.local']],
      [
        [['__proto__'], 'f___proto__'],
        [['constructor'], 'f_constructor'],
      ],
      [
        [['.hidden'], '.dotfile'],
        [[], '.dotfile'],
      ],
      [[['sp ace', 'é', '😀'], 'f_é😀']],
      [[['日本語'], 'f_']],
      [[['x'.repeat(40), 'x'.repeat(40)], `f_${'y'.repeat(40)}`]],
      [
        [['dist'], 'f_a'],
        [['dist'], '.env.example'],
        [[], 'f_a'],
      ],
    ];
    for (const tree of structuredClone(examples)) checkTree(tree);
  });

  test('foundation R1.5: a very long file name at the top of the folder is listed', () => {
    const root = makeRoot();
    put(root, '.gitignore', ROOT_RULES);
    const long = `${'n'.repeat(120)}.txt`;
    put(root, long);
    expect(listFilesFromDisk(root)).toEqual(['.gitignore', long].sort());
  });
});

// Parity with git on this repo. Probed once; the only thing the try/catch decides is a boolean.
let gitWorks = false;
try {
  gitOutput(['--version'], 'GATE-HYGIENE');
  gitWorks = true;
} catch {
  gitWorks = false;
}
if (!gitWorks) console.log('git cannot start in this environment');

describe('parity with git', () => {
  test.skipIf(!gitWorks)(
    'foundation R1.5: the disk lister returns the same set of files as git ls-files on this repo',
    () => {
      // gitOutput runs in the current folder, so the run must start at the repo root.
      expect(resolve(process.cwd()), 'run the tests from the repo root').toBe(REPO_ROOT);
      const fromGit = gitOutput(
        ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
        'GATE-HYGIENE',
      )
        .split('\0')
        .filter((p) => p !== '')
        .filter((p) => existsSync(join(REPO_ROOT, p)))
        .sort();
      const fromDisk = [...listFilesFromDisk(REPO_ROOT)].sort();
      const onlyDisk = fromDisk.filter((p) => !fromGit.includes(p));
      const onlyGit = fromGit.filter((p) => !fromDisk.includes(p));
      expect({ onlyDisk, onlyGit }).toEqual({ onlyDisk: [], onlyGit: [] });
      expect(new Set(fromDisk).size).toBe(fromDisk.length);
    },
    120_000,
  );
});

describe('hygiene file list switch', () => {
  const KEY = 'CLAWBACK_HYGIENE_NO_GIT';

  function readers(exists: (p: string) => boolean = () => true) {
    return {
      fromDisk: vi.fn(() => ['disk-1', 'disk-2']),
      fromGit: vi.fn(() => ['git-1', 'git-2']),
      exists: vi.fn(exists),
      log: vi.fn<(line: string) => void>(),
    };
  }

  test('foundation R1.5: the notice text is fixed', () => {
    expect(NO_GIT_NOTICE).toBe(
      'hygiene: file list read from disk using .gitignore rules; git not used (CLAWBACK_HYGIENE_NO_GIT=1)',
    );
  });

  test('foundation R1.5: the exact string "1" reads from disk, logs the notice once and never calls git', () => {
    const r = readers();
    expect(listFiles({ [KEY]: '1' }, r)).toEqual(['disk-1', 'disk-2']);
    expect(r.fromDisk).toHaveBeenCalledTimes(1);
    expect(r.fromGit).not.toHaveBeenCalled();
    expect(r.log).toHaveBeenCalledTimes(1);
    expect(r.log).toHaveBeenCalledWith(NO_GIT_NOTICE);
  });

  test('foundation R1.5: every other value reads from git, never reads the disk and never logs', () => {
    const others: Array<string | undefined> = [undefined, '', '0', 'true', ' 1', '1 ', 'yes', '01'];
    for (const value of others) {
      const r = readers();
      const env: Record<string, string | undefined> = { [KEY]: value };
      expect(listFiles(env, r), String(value)).toEqual(['git-1', 'git-2']);
      expect(r.fromGit, String(value)).toHaveBeenCalledTimes(1);
      expect(r.fromDisk, String(value)).not.toHaveBeenCalled();
      expect(r.log, String(value)).not.toHaveBeenCalled();
    }
  });

  test('foundation R1.5: a missing key and unrelated keys read from git', () => {
    for (const env of [{}, { OTHER: '1' }, { NO_GIT: '1', clawback_hygiene_no_git: '1' }]) {
      const r = readers();
      expect(listFiles(env, r)).toEqual(['git-1', 'git-2']);
      expect(r.fromDisk).not.toHaveBeenCalled();
      expect(r.log).not.toHaveBeenCalled();
    }
  });

  test('foundation R1.5: paths that do not exist are dropped, from either reader', () => {
    const keepA = (p: string) => p.endsWith('-1');
    const disk = readers(keepA);
    expect(listFiles({ [KEY]: '1' }, disk)).toEqual(['disk-1']);
    expect(disk.exists).toHaveBeenCalledWith('disk-1');
    expect(disk.exists).toHaveBeenCalledWith('disk-2');
    const git = readers(keepA);
    expect(listFiles({}, git)).toEqual(['git-1']);
    const none = readers(() => false);
    expect(listFiles({ [KEY]: '1' }, none)).toEqual([]);
    expect(listFiles({}, none)).toEqual([]);
  });

  test('foundation R1.5: without an injected exists, the real file system is checked', () => {
    const here = fileURLToPath(import.meta.url);
    const r = {
      fromDisk: vi.fn(() => [here, `${here}.does-not-exist`]),
      fromGit: vi.fn(() => []),
      log: vi.fn<(line: string) => void>(),
    };
    expect(listFiles({ [KEY]: '1' }, r)).toEqual([here]);
  });

  test('foundation R1.5: only the exact string "1" selects the disk reader, for any env value', () => {
    const value = fc.oneof(
      fc.string(),
      fc.constantFrom<string | undefined>(
        undefined,
        '',
        '1',
        '0',
        ' 1',
        '1 ',
        '01',
        '1\n',
        'true',
        '__proto__',
        'constructor',
        '１',
        '😀',
        'x'.repeat(5000),
      ),
    );
    const extra = fc.array(
      fc.tuple(
        fc.oneof(fc.string(), fc.constantFrom('', '__proto__', 'constructor', 'OTHER', '😀')),
        fc.option(fc.string(), { nil: undefined }),
      ),
      { maxLength: 4 },
    );
    fc.assert(
      fc.property(value, extra, (v, entries) => {
        const env: Record<string, string | undefined> = Object.fromEntries(
          entries.filter(([k]) => k !== KEY),
        );
        if (v !== undefined) env[KEY] = v;
        const before = structuredClone(env);
        const r = readers();
        const result = listFiles(env, r);
        const useDisk = v === '1';
        expect(result).toEqual(useDisk ? ['disk-1', 'disk-2'] : ['git-1', 'git-2']);
        expect(r.fromDisk).toHaveBeenCalledTimes(useDisk ? 1 : 0);
        expect(r.fromGit).toHaveBeenCalledTimes(useDisk ? 0 : 1);
        expect(r.log).toHaveBeenCalledTimes(useDisk ? 1 : 0);
        expect(env).toEqual(before);
      }),
      fcConfig(),
    );
  });
});

// ---------------------------------------------------------------------------------------------
// Narrow skip of .kiro/settings (owner decision, option A). Nothing below touches the real
// .kiro/settings folder: a wrapper around the real readdirSync throws chosen errors on temp folders.
// ---------------------------------------------------------------------------------------------

type ReaddirFn = typeof readdirSync;

/** Wraps the real readdirSync; throws `failures.get(rel)` for the folder whose relative path is rel. */
function failingReaddir(root: string, failures: ReadonlyMap<string, unknown>): ReaddirFn {
  const wrapper = (dir: string, opts: unknown) => {
    const rel = relative(root, dir).split(sep).join('/');
    if (failures.has(rel)) throw failures.get(rel);
    return (readdirSync as (d: string, o: unknown) => unknown)(dir, opts);
  };
  return wrapper as unknown as ReaddirFn;
}

function codeError(code: string): Error {
  return Object.assign(new Error('x'), { code });
}

/** A fixture with the folders the skip rules must tell apart. */
function skipFixture(): string {
  const root = makeRoot();
  put(root, 'top.txt');
  put(root, 'src/a.ts');
  put(root, 'docs/evidence/e.md');
  put(root, '.kiro/steering/s.md');
  put(root, '.kiro/settings/mcp.json');
  put(root, '.kiro/settings/sub/x.json');
  put(root, '.kiro/settings-x/a.txt');
  put(root, 'a/.kiro/settings/b.txt');
  return root;
}

const ALL_FILES = [
  '.kiro/settings-x/a.txt',
  '.kiro/settings/mcp.json',
  '.kiro/settings/sub/x.json',
  '.kiro/steering/s.md',
  'a/.kiro/settings/b.txt',
  'docs/evidence/e.md',
  'src/a.ts',
  'top.txt',
].sort();
const WITHOUT_SETTINGS = ALL_FILES.filter(
  (p) => p !== '.kiro/settings/mcp.json' && p !== '.kiro/settings/sub/x.json',
);

describe('disk lister: the one skippable folder', () => {
  test('foundation R1.5: the skip allowlist is exactly .kiro/settings', () => {
    expect(SKIPPABLE_FOLDERS).toEqual(['.kiro/settings']);
  });

  test('foundation R1.5: with no failures nothing is skipped and onSkip is not called', () => {
    const root = skipFixture();
    const onSkip = vi.fn();
    expect(listFilesFromDisk(root, { readdir: failingReaddir(root, new Map()), onSkip })).toEqual(
      ALL_FILES,
    );
    expect(onSkip).not.toHaveBeenCalled();
    expect(listFilesFromDisk(root)).toEqual(ALL_FILES);
  });

  test.each(['EPERM', 'EACCES'])(
    'foundation R1.5: %s on .kiro/settings skips only that folder and reports it once',
    (code) => {
      const root = skipFixture();
      const onSkip = vi.fn();
      const readdir = failingReaddir(root, new Map([['.kiro/settings', codeError(code)]]));
      const result = listFilesFromDisk(root, { readdir, onSkip });
      expect(result).toEqual(WITHOUT_SETTINGS);
      expect(result).toEqual([...result].sort());
      expectPlainRelativePaths(result);
      expect(onSkip).toHaveBeenCalledTimes(1);
      expect(onSkip).toHaveBeenCalledWith('.kiro/settings');
    },
  );

  test.each(['EPERM', 'EACCES'])(
    'foundation R1.5: %s on .kiro/settings without an onSkip still skips and does not throw',
    (code) => {
      const root = skipFixture();
      const readdir = failingReaddir(root, new Map([['.kiro/settings', codeError(code)]]));
      expect(listFilesFromDisk(root, { readdir })).toEqual(WITHOUT_SETTINGS);
    },
  );

  test('foundation R1.5: the real readdir is called with withFileTypes: true', () => {
    const root = skipFixture();
    const seen: unknown[] = [];
    const readdir = ((dir: string, opts: unknown) => {
      seen.push(opts);
      return (readdirSync as (d: string, o: unknown) => unknown)(dir, opts);
    }) as unknown as ReaddirFn;
    listFilesFromDisk(root, { readdir });
    expect(seen.length).toBeGreaterThan(0);
    for (const opts of seen) expect(opts).toEqual({ withFileTypes: true });
  });

  test.each([
    'src',
    'a/.kiro/settings',
    '.kiro',
    '.kiro/settings/sub',
    '.kiro/settings-x',
    '.kiro/steering',
    'docs/evidence',
    'a',
  ])('foundation R1.5: EPERM or EACCES on %s throws GATE-HYGIENE with its path', (folder) => {
    for (const code of ['EPERM', 'EACCES']) {
      const root = skipFixture();
      const onSkip = vi.fn();
      const readdir = failingReaddir(root, new Map([[folder, codeError(code)]]));
      let caught: unknown;
      try {
        listFilesFromDisk(root, { readdir, onSkip });
      } catch (err) {
        caught = err;
      }
      expect(caught, `${folder} ${code}`).toBeInstanceOf(Error);
      const message = (caught as Error).message;
      expect(message.startsWith('GATE-HYGIENE'), message).toBe(true);
      expect(message, message).toContain(folder);
      expect(onSkip, `${folder} ${code}`).not.toHaveBeenCalled();
    }
  });

  test('foundation R1.5: a different letter case of .kiro/settings is not skipped', () => {
    const root = makeRoot();
    put(root, 'top.txt');
    put(root, '.KIRO/settings/m.json');
    put(root, '.kiro2/Settings/n.json');
    for (const [folder, other] of [
      ['.KIRO/settings', '.kiro2/Settings'],
      ['.kiro2/Settings', '.KIRO/settings'],
    ] as const) {
      const onSkip = vi.fn();
      const readdir = failingReaddir(root, new Map([[folder, codeError('EPERM')]]));
      expect(() => listFilesFromDisk(root, { readdir, onSkip }), `${folder} vs ${other}`).toThrow(
        /^GATE-HYGIENE/,
      );
      expect(onSkip).not.toHaveBeenCalled();
    }
  });

  test('foundation R1.5: a failing .kiro/settings and a failing other folder together still throw', () => {
    const root = skipFixture();
    const readdir = failingReaddir(
      root,
      new Map([
        ['.kiro/settings', codeError('EPERM')],
        ['src', codeError('EACCES')],
      ]),
    );
    expect(() => listFilesFromDisk(root, { readdir })).toThrow(/^GATE-HYGIENE.*src/);
  });

  const OTHER_CODES: ReadonlyArray<string | undefined> = [
    'ENOENT',
    'EIO',
    'EMFILE',
    'ENOTDIR',
    undefined,
  ];
  const FOLDERS_FOR_OTHER = ['.kiro/settings', 'src', '.kiro', 'a/.kiro/settings'];

  test.each(
    OTHER_CODES.flatMap((code) => FOLDERS_FOR_OTHER.map((folder) => [code, folder] as const)),
  )('foundation R1.5: error code %s on %s always throws and never skips', (code, folder) => {
    const root = skipFixture();
    const onSkip = vi.fn();
    const original = code === undefined ? new Error('x') : codeError(code);
    const readdir = failingReaddir(root, new Map([[folder, original]]));
    let caught: unknown;
    try {
      listFilesFromDisk(root, { readdir, onSkip });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).cause).toBe(original);
    expect(onSkip).not.toHaveBeenCalled();
  });

  test.each(FOLDERS_FOR_OTHER)(
    'foundation R1.5: a non-Error throw from %s always throws an Error with the thrown value as cause',
    (folder) => {
      for (const thrown of ['EPERM', { code: 'EPERM' }, 42, null, undefined]) {
        const root = skipFixture();
        const onSkip = vi.fn();
        const readdir = failingReaddir(root, new Map([[folder, thrown]]));
        let caught: unknown;
        try {
          listFilesFromDisk(root, { readdir, onSkip });
        } catch (err) {
          caught = err;
        }
        expect(caught, typeof thrown).toBeInstanceOf(Error);
        expect((caught as Error).cause, typeof thrown).toBe(thrown);
        expect(onSkip).not.toHaveBeenCalled();
      }
    },
  );

  const codeArb = fc
    .oneof(
      fc.string(),
      fc.constantFrom(
        '',
        '__proto__',
        'constructor',
        'eperm',
        'Eperm',
        'EPERM ',
        ' EACCES',
        'EACCES\n',
        'ENOENT',
        '😀',
        'É',
        'E'.repeat(5000),
      ),
    )
    .filter((c) => c !== 'EPERM' && c !== 'EACCES');

  test('foundation R1.5: any error code other than EPERM or EACCES always throws, even on .kiro/settings', () => {
    fc.assert(
      fc.property(codeArb, fc.constantFrom(...FOLDERS_FOR_OTHER), (code, folder) => {
        const root = skipFixture();
        try {
          const onSkip = vi.fn();
          const original = codeError(code);
          const readdir = failingReaddir(root, new Map([[folder, original]]));
          let caught: unknown;
          try {
            listFilesFromDisk(root, { readdir, onSkip });
          } catch (err) {
            caught = err;
          }
          expect(caught).toBeInstanceOf(Error);
          expect((caught as Error).cause).toBe(original);
          expect(onSkip).not.toHaveBeenCalled();
        } finally {
          rmSync(root, { recursive: true, force: true });
        }
      }),
      fcConfig(),
    );
  }, 120_000);

  test('foundation R1.5: fixed examples of codes that must not skip .kiro/settings', () => {
    const examples = [
      '',
      '__proto__',
      'constructor',
      'eperm',
      'EPERM ',
      'ENOENT',
      '😀',
      'E'.repeat(5000),
    ];
    for (const code of structuredClone(examples)) {
      const root = skipFixture();
      const onSkip = vi.fn();
      const readdir = failingReaddir(root, new Map([['.kiro/settings', codeError(code)]]));
      expect(() => listFilesFromDisk(root, { readdir, onSkip }), code.slice(0, 20)).toThrow();
      expect(onSkip).not.toHaveBeenCalled();
    }
  });
});

describe('hygiene skip messages and wiring', () => {
  const KEY = 'CLAWBACK_HYGIENE_NO_GIT';

  test('foundation R1.5: the skipped notice for .kiro/settings is the exact line', () => {
    expect(skippedNotice('.kiro/settings')).toBe(
      "hygiene: skipped .kiro/settings (the Kiro sandbox does not allow reading it; CI and the owner's terminal check it in full)",
    );
  });

  test('foundation R1.5: the skipped notice names any folder it is given', () => {
    for (const folder of ['', '__proto__', 'constructor', '😀/é', 'x'.repeat(5000)]) {
      expect(skippedNotice(folder)).toBe(
        `hygiene: skipped ${folder} (the Kiro sandbox does not allow reading it; CI and the owner's terminal check it in full)`,
      );
    }
  });

  test('foundation R1.5: okMessage is plain "hygiene ok" when git mode is used', () => {
    for (const count of [0, 1, 2, 99]) expect(okMessage(false, count)).toBe('hygiene ok');
  });

  test.each([
    [0, 'hygiene ok (sandbox mode, 0 folder(s) skipped)'],
    [1, 'hygiene ok (sandbox mode, 1 folder(s) skipped)'],
    [2, 'hygiene ok (sandbox mode, 2 folder(s) skipped)'],
  ])('foundation R1.5: okMessage in disk mode with %s skipped', (count, expected) => {
    expect(okMessage(true, count)).toBe(expected);
  });

  test('foundation R1.5: okMessage follows the mode for any count', () => {
    fc.assert(
      fc.property(fc.nat(), (n) => {
        expect(okMessage(false, n)).toBe('hygiene ok');
        expect(okMessage(true, n)).toBe(
          `hygiene ok (sandbox mode, ${String(n)} folder(s) skipped)`,
        );
      }),
      fcConfig(),
    );
  });

  test('foundation R1.5: disk mode passes fromDisk one function; each skip is logged after the notice, then reported', () => {
    const log = vi.fn<(line: string) => void>();
    const onSkip = vi.fn<(folder: string) => void>();
    const fromDisk = vi.fn((report: (folder: string) => void) => {
      report('.kiro/settings');
      return ['disk-1', 'disk-2', 'gone'];
    });
    const exists = vi.fn((p: string) => p !== 'gone');
    const fromGit = vi.fn(() => ['git-1']);
    const result = listFiles({ [KEY]: '1' }, { fromDisk, fromGit, exists, log, onSkip });
    expect(result).toEqual(['disk-1', 'disk-2']);
    expect(fromDisk).toHaveBeenCalledTimes(1);
    expect(fromDisk.mock.calls[0]).toHaveLength(1);
    expect(typeof fromDisk.mock.calls[0]?.[0]).toBe('function');
    expect(fromGit).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenNthCalledWith(1, NO_GIT_NOTICE);
    expect(log).toHaveBeenNthCalledWith(2, skippedNotice('.kiro/settings'));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onSkip).toHaveBeenCalledWith('.kiro/settings');
    expect(log.mock.invocationCallOrder[1]).toBeLessThan(
      onSkip.mock.invocationCallOrder[0] as number,
    );
  });

  test('foundation R1.5: one log line and one onSkip call per reported folder', () => {
    const log = vi.fn<(line: string) => void>();
    const onSkip = vi.fn<(folder: string) => void>();
    const fromDisk = vi.fn((report: (folder: string) => void) => {
      report('.kiro/settings');
      report('.kiro/settings');
      return ['d'];
    });
    listFiles({ [KEY]: '1' }, { fromDisk, exists: () => true, log, onSkip });
    expect(log).toHaveBeenCalledTimes(3);
    expect(log).toHaveBeenNthCalledWith(1, NO_GIT_NOTICE);
    expect(log).toHaveBeenNthCalledWith(2, skippedNotice('.kiro/settings'));
    expect(log).toHaveBeenNthCalledWith(3, skippedNotice('.kiro/settings'));
    expect(onSkip).toHaveBeenCalledTimes(2);
  });

  test('foundation R1.5: disk mode without readers.onSkip still logs the skip and does not throw', () => {
    const log = vi.fn<(line: string) => void>();
    const fromDisk = vi.fn((report: (folder: string) => void) => {
      report('.kiro/settings');
      return ['d'];
    });
    expect(listFiles({ [KEY]: '1' }, { fromDisk, exists: () => true, log })).toEqual(['d']);
    expect(log).toHaveBeenNthCalledWith(2, skippedNotice('.kiro/settings'));
  });

  test('foundation R1.5: disk mode with no skips logs only the notice and never calls onSkip', () => {
    const log = vi.fn<(line: string) => void>();
    const onSkip = vi.fn();
    const fromDisk = vi.fn((_report: (folder: string) => void) => ['d']);
    listFiles({ [KEY]: '1' }, { fromDisk, exists: () => true, log, onSkip });
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(NO_GIT_NOTICE);
    expect(onSkip).not.toHaveBeenCalled();
  });

  test('foundation R1.5: git mode never calls fromDisk or onSkip and logs nothing', () => {
    for (const value of [undefined, '', '0', 'true', ' 1', '01']) {
      const log = vi.fn<(line: string) => void>();
      const onSkip = vi.fn();
      const fromDisk = vi.fn((_report: (folder: string) => void) => ['d']);
      const fromGit = vi.fn(() => ['g']);
      const env: Record<string, string | undefined> = { [KEY]: value };
      expect(listFiles(env, { fromDisk, fromGit, exists: () => true, log, onSkip })).toEqual(['g']);
      expect(fromDisk, String(value)).not.toHaveBeenCalled();
      expect(onSkip, String(value)).not.toHaveBeenCalled();
      expect(log, String(value)).not.toHaveBeenCalled();
    }
  });
});

describe('settingsBlockedBySandbox', () => {
  const failWith =
    (code: string): typeof readdirSync =>
    () => {
      throw Object.assign(new Error('x'), { code });
    };
  const succeed = (() => []) as unknown as typeof readdirSync;

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('foundation R1.5: sandbox mode and EPERM on .kiro/settings gives true', () => {
    vi.stubEnv('CLAWBACK_HYGIENE_NO_GIT', '1');
    expect(settingsBlockedBySandbox({ readdir: failWith('EPERM') })).toBe(true);
  });

  test('foundation R1.5: sandbox mode and EACCES on .kiro/settings gives true', () => {
    vi.stubEnv('CLAWBACK_HYGIENE_NO_GIT', '1');
    expect(settingsBlockedBySandbox({ readdir: failWith('EACCES') })).toBe(true);
  });

  test('foundation R1.5: EPERM without sandbox mode gives false', () => {
    vi.stubEnv('CLAWBACK_HYGIENE_NO_GIT', undefined);
    expect(settingsBlockedBySandbox({ readdir: failWith('EPERM') })).toBe(false);
  });

  test('foundation R1.5: sandbox mode and ENOENT gives false', () => {
    vi.stubEnv('CLAWBACK_HYGIENE_NO_GIT', '1');
    expect(settingsBlockedBySandbox({ readdir: failWith('ENOENT') })).toBe(false);
  });

  test('foundation R1.5: sandbox mode and a readable folder gives false', () => {
    vi.stubEnv('CLAWBACK_HYGIENE_NO_GIT', '1');
    expect(settingsBlockedBySandbox({ readdir: succeed })).toBe(false);
  });

  test('foundation R1.5: the folder read is .kiro/settings under the repo root', () => {
    vi.stubEnv('CLAWBACK_HYGIENE_NO_GIT', '1');
    const seen: string[] = [];
    const record = ((dir: string) => {
      seen.push(dir);
      return [];
    }) as unknown as typeof readdirSync;
    settingsBlockedBySandbox({ readdir: record });
    expect(seen).toEqual([join(REPO_ROOT, '.kiro', 'settings')]);
  });
});
