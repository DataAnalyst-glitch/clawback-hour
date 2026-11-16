import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { fcConfig } from '../test/fc';
import {
  BANNED_PHRASES,
  checkBannedWords,
  checkFileNames,
  checkPins,
  isKebabCase,
  isSourceFile,
  keepExisting,
} from './hygiene.mjs';

const exactVersion = fc
  .tuple(fc.nat(30), fc.nat(30), fc.nat(30))
  .map(([a, b, c]) => `${String(a)}.${String(b)}.${String(c)}`);

const rangeVersion = fc.oneof(
  exactVersion.map((v) => `^${v}`),
  exactVersion.map((v) => `~${v}`),
  exactVersion.map((v) => `>=${v}`),
  exactVersion.map((v) => `${v} - 99.0.0`),
  fc.constantFrom('*', 'latest', 'x', '1.x', '1', '1.2', ''),
);

describe('hygiene: exact pins', () => {
  test('foundation R1.5: exact versions and workspace or file links pass', () => {
    fc.assert(
      fc.property(
        fc.dictionary(fc.stringMatching(/^[a-z@][a-z0-9/-]{0,20}$/), exactVersion),
        (deps) => {
          expect(
            checkPins({ dependencies: deps, devDependencies: deps }, 'p/package.json'),
          ).toEqual([]);
        },
      ),
      fcConfig(),
    );
    expect(checkPins({ dependencies: { a: 'workspace:*', b: 'file:../b' } }, 'x')).toEqual([]);
    expect(checkPins({ dependencies: { a: '1.2.3-beta.1' } }, 'x')).toEqual([]);
  });

  test('foundation R1.5: any version range fails with GATE-PIN', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(
          'dependencies',
          'devDependencies',
          'peerDependencies',
          'optionalDependencies',
        ),
        rangeVersion,
        (field, version) => {
          const problems = checkPins({ [field]: { dep: version } }, 'w/package.json');
          expect(problems).toHaveLength(1);
          expect(problems[0]).toContain('GATE-PIN');
          expect(problems[0]).toContain('w/package.json');
        },
      ),
      fcConfig(),
    );
  });
});

describe('hygiene: kebab-case names', () => {
  test('foundation R3.5: kebab-case names with dotted suffixes pass', () => {
    for (const name of [
      'sha256-hex.ts',
      'sha256-hex.prop.test.ts',
      'check-commit-message.mjs',
      'index.ts',
      'case-machine.model.prop.test.ts',
    ]) {
      expect(isKebabCase(name), name).toBe(true);
    }
  });

  test('foundation R3.5: camelCase, PascalCase, snake_case and spaces fail', () => {
    for (const name of [
      'shaHex.ts',
      'App.tsx',
      'case_state.ts',
      'my file.ts',
      '-x.ts',
      'a--b.ts',
    ]) {
      expect(isKebabCase(name), name).toBe(false);
    }
  });

  test('foundation R3.5: only source files are checked, and offenders are reported', () => {
    expect(isSourceFile('packages/core/src/Bad.ts')).toBe(true);
    expect(isSourceFile('scripts/hooks/x.mjs')).toBe(true);
    expect(isSourceFile('README.md')).toBe(false);
    expect(isSourceFile('packages/core/package.json')).toBe(false);
    expect(isSourceFile('node_modules/x/Bad.ts')).toBe(false);
    expect(
      checkFileNames([
        'packages/core/src/good-name.ts',
        'packages/core/src/BadName.ts',
        'apps/web/src/App.tsx',
        'docs/DECISIONS.md',
      ]),
    ).toEqual([
      'GATE-NAME packages/core/src/BadName.ts: use kebab-case',
      'GATE-NAME apps/web/src/App.tsx: use kebab-case',
    ]);
  });
});

describe('hygiene: deleted files', () => {
  test('foundation R1.5: a tracked file that is gone from disk is not read', () => {
    const listed = [
      'package.json',
      'netlify/functions/package.json',
      'mcp/pack-validator/package.json',
    ];
    const onDisk = new Set(['package.json', 'mcp/pack-validator/package.json']);
    const kept = keepExisting(listed, (p) => onDisk.has(p));
    expect(kept).toEqual(['package.json', 'mcp/pack-validator/package.json']);
  });

  test('foundation R1.5: keepExisting keeps exactly the paths that exist, in order (property)', () => {
    fc.assert(
      fc.property(fc.array(fc.string()), fc.array(fc.string()), (paths, present) => {
        const set = new Set(present);
        expect(keepExisting(paths, (p) => set.has(p))).toEqual(paths.filter((p) => set.has(p)));
      }),
      fcConfig(),
    );
  });
});

describe('hygiene: GATE-WORDS planning wording', () => {
  const EXPECTED_PHRASES = [
    'competitor',
    '2025 winner',
    'critic-judge',
    'critic review',
    'critic fixes',
    'benchmark against',
    'bonus prize',
    '2025-winner',
    'winners-lessons',
  ];

  test('foundation R1.5: the banned phrase list is the nine generic phrases', () => {
    expect([...BANNED_PHRASES]).toEqual(EXPECTED_PHRASES);
  });

  test('foundation R1.5: a fixture with a banned phrase fails with GATE-WORDS and the path', () => {
    for (const phrase of EXPECTED_PHRASES) {
      const problems = checkBannedWords([
        { path: 'docs/notes.md', text: `Some text, then ${phrase}, then more.` },
      ]);
      expect(problems, phrase).toEqual([`GATE-WORDS docs/notes.md: remove the phrase "${phrase}"`]);
    }
  });

  test('foundation R1.5: the hyphenated forms in a file name or link fail', () => {
    expect(checkBannedWords([{ path: 'a.md', text: 'See notes/2025-winner-notes.md' }])).toEqual([
      'GATE-WORDS a.md: remove the phrase "2025-winner"',
    ]);
    expect(checkBannedWords([{ path: 'b.md', text: 'Link: x/Winners-Lessons.md' }])).toEqual([
      'GATE-WORDS b.md: remove the phrase "winners-lessons"',
    ]);
  });

  test('foundation R1.5: the match ignores case', () => {
    const problems = checkBannedWords([
      { path: 'a.md', text: 'A Competitor row and a CRITIC-JUDGE agent and a Bonus Prize.' },
    ]);
    expect(problems).toEqual([
      'GATE-WORDS a.md: remove the phrase "competitor"',
      'GATE-WORDS a.md: remove the phrase "critic-judge"',
      'GATE-WORDS a.md: remove the phrase "bonus prize"',
    ]);
  });

  test('foundation R1.5: a clean fixture passes, and product words do not match', () => {
    const clean = [
      { path: 'docs/ok.md', text: 'The bank step stays critical. See the Seance Ring.' },
      { path: 'README.md', text: 'A bonus of credits. A winner of nothing. Critic.' },
      { path: 'empty.md', text: '' },
    ];
    expect(checkBannedWords(clean)).toEqual([]);
    expect(checkBannedWords([])).toEqual([]);
  });

  test('foundation R1.5: files under docs/evidence/rules/ are skipped, near paths are not', () => {
    const text = 'competitor and bonus prize';
    expect(
      checkBannedWords([
        { path: 'docs/evidence/rules/2026-11-15-official-rules.md', text },
        { path: 'docs/evidence/rules/deep/dir/notes.md', text },
      ]),
    ).toEqual([]);
    for (const path of [
      'docs/evidence/reviews/wave.md',
      'docs/evidence/rulesx/notes.md',
      'docs/evidence/rules.md',
      'other/docs/evidence/rules/notes.md',
    ]) {
      expect(checkBannedWords([{ path, text }]), path).toHaveLength(2);
    }
  });

  test('foundation R1.5: the hygiene script and its own test file are not scanned', () => {
    const text = 'competitor 2025 winner critic-judge';
    expect(
      checkBannedWords([
        { path: 'scripts/hygiene.mjs', text },
        { path: 'scripts/hygiene.test.ts', text },
      ]),
    ).toEqual([]);
    expect(checkBannedWords([{ path: 'scripts/other.mjs', text }])).toHaveLength(3);
  });

  test('foundation R1.5: one problem per phrase per file, in list order, for any surrounding text (property)', () => {
    const filler = fc.oneof(
      fc.constantFrom(
        '',
        '__proto__',
        'constructor',
        '\u{1F383}',
        '-0',
        'NaN',
        'Infinity',
        'x'.repeat(5000),
      ),
      fc.stringMatching(/^[0-9 \n.,]{0,30}$/),
      fc.string().filter((s) => !/competitor|winner|critic|benchmark|bonus/i.test(s)),
    );
    fc.assert(
      fc.property(
        fc.subarray([...EXPECTED_PHRASES]),
        filler,
        filler,
        fc.boolean(),
        (chosen, before, after, upper) => {
          const joined = chosen.join(' | ');
          const body = upper ? joined.toUpperCase() : joined;
          const problems = checkBannedWords([
            { path: 'p/file.md', text: `${before}${body}${after}` },
          ]);
          const expected = EXPECTED_PHRASES.filter((p) => chosen.includes(p)).map(
            (p) => `GATE-WORDS p/file.md: remove the phrase "${p}"`,
          );
          expect(problems).toEqual(expected);
        },
      ),
      fcConfig(),
    );
  });
});
