// Hygiene stage of `npm run check` (foundation R1.5, R3.5, R6.3, R6.4).
// Also: test titles start with a requirement ID (R15.2) and the architecture diagrams exist
// in docs/ARCHITECTURE.md and README.md (R16.6). GATE-WORDS blocks planning wording (D117).
import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runEnvGuard } from './env-guard.mjs';
import { gitOutput } from './git-output.mjs';
import { listFilesFromDisk } from './list-files.mjs';

const DEP_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const EXACT = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

/**
 * GATE-PIN problems for one parsed package.json.
 * @param {Record<string, unknown>} pkg
 * @param {string} file
 * @returns {string[]}
 */
export function checkPins(pkg, file) {
  /** @type {string[]} */
  const problems = [];
  for (const field of DEP_FIELDS) {
    const deps = pkg[field];
    if (deps === undefined || deps === null || typeof deps !== 'object') continue;
    for (const [name, version] of Object.entries(deps)) {
      const v = typeof version === 'string' ? version : '';
      if (EXACT.test(v) || v.startsWith('workspace:') || v.startsWith('file:')) continue;
      problems.push(`GATE-PIN ${file}: ${field}.${name} is not an exact version; pin it`);
    }
  }
  return problems;
}

const KEBAB = /^\.?[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+)+$/;
const SOURCE_EXT = /\.(?:ts|tsx|mts|cts|mjs|cjs|js|jsx)$/;
const SKIP_DIRS = new Set(['node_modules', 'dist', 'coverage', '.git']);

/**
 * @param {string} name file name without directories
 * @returns {boolean}
 */
export function isKebabCase(name) {
  return KEBAB.test(name);
}

/**
 * @param {string} path repository-relative path with forward slashes
 * @returns {boolean}
 */
export function isSourceFile(path) {
  if (!SOURCE_EXT.test(path)) return false;
  return !path.split('/').some((segment) => SKIP_DIRS.has(segment));
}

/**
 * GATE-NAME problems for source files whose names are not kebab-case.
 * @param {readonly string[]} paths
 * @returns {string[]}
 */
export function checkFileNames(paths) {
  return paths
    .filter((p) => isSourceFile(p) && !isKebabCase(basename(p)))
    .map((p) => `GATE-NAME ${p}: use kebab-case`);
}

/**
 * Test files that do not need a "<spec-slug> R<x.y>:" title.
 * scripts/transcripts.test.ts is owned by D93b, not the foundation spec, and uses D93b-style
 * titles. T-070(4) tracks moving it to an ID format; remove it from this list then.
 * @type {readonly { path: string, reason: string }[]}
 */
export const TITLE_EXEMPT = [
  {
    path: 'scripts/transcripts.test.ts',
    reason: 'Owned by D93b, not the foundation spec; titles use D93b style (T-070 item 4)',
  },
];

// The ID must open a string that is the first argument of a call, as in test('country-packs R1.1: x').
// The slug is kebab-case. A string in a variable, array or object does not count.
const TITLE_ID = /\(\s*['"`][a-z][a-z0-9]*(?:-[a-z0-9]+)* R\d+\.\d+(?: R\d+\.\d+)*:/;
const UNIT_TEST = /\.test\.tsx?$/;
const E2E_SPEC = /(?:^|\/)e2e\/(?:.*\/)?[^/]+\.spec\.tsx?$/;

/**
 * @param {string} path repository-relative path with forward slashes
 * @returns {boolean}
 */
function isTestFile(path) {
  if (path.split('/').some((segment) => SKIP_DIRS.has(segment))) return false;
  return UNIT_TEST.test(path) || E2E_SPEC.test(path);
}

/**
 * GATE-TITLE problems for test files with no title that starts with "<spec-slug> R<x.y>".
 * @param {readonly { path: string, text: string }[]} files
 * @returns {string[]}
 */
export function checkTestTitles(files) {
  return files
    .filter(
      (f) =>
        isTestFile(f.path) &&
        !TITLE_EXEMPT.some((e) => e.path === f.path) &&
        !TITLE_ID.test(f.text),
    )
    .map((f) => `GATE-TITLE ${f.path}: add a test title that starts with "<spec-slug> R<x.y>:"`);
}

/**
 * @param {string | null} text
 * @returns {string[]} bodies of fenced mermaid blocks
 */
function mermaidBlocks(text) {
  if (text === null) return [];
  return [...text.matchAll(/^```mermaid[^\n]*\n([\s\S]*?)^```/gm)].map((m) => m[1] ?? '');
}

/**
 * One problem per required C4 keyword with no mermaid block that has it, plus one if no mermaid
 * flowchart block shows the Device.
 * @param {string} file
 * @param {readonly string[]} blocks bodies of mermaid blocks
 * @param {readonly string[]} words C4 keywords that must each appear in some block
 * @returns {string[]}
 */
function missingDiagrams(file, blocks, words) {
  const problems = words
    .filter((word) => !blocks.some((b) => b.includes(word)))
    .map((word) => `GATE-DIAGRAM ${file}: add a mermaid block with ${word}`);
  const hasFlow = blocks.some(
    (b) =>
      (b.split('\n').find((line) => line.trim() !== '') ?? '').trim().startsWith('flowchart') &&
      /\bDevice\b/.test(b),
  );
  if (!hasFlow) {
    problems.push(`GATE-DIAGRAM ${file}: add a mermaid flowchart block that shows the Device`);
  }
  return problems;
}

/**
 * GATE-DIAGRAM problems for the architecture document and the README.
 * @param {string | null} architectureText
 * @param {string | null} readmeText
 * @returns {string[]}
 */
export function checkDiagrams(architectureText, readmeText) {
  /** @type {string[]} */
  const problems = [];
  if (architectureText === null) {
    problems.push('GATE-DIAGRAM docs/ARCHITECTURE.md: file is missing');
  } else {
    problems.push(
      ...missingDiagrams('docs/ARCHITECTURE.md', mermaidBlocks(architectureText), [
        'C4Context',
        'C4Container',
        'C4Component',
      ]),
    );
  }
  if (readmeText === null) {
    problems.push('GATE-DIAGRAM README.md: file is missing');
  } else {
    // The README embeds the context diagram, the container diagram and flow A (tasks.md 9.1).
    problems.push(
      ...missingDiagrams('README.md', mermaidBlocks(readmeText), ['C4Context', 'C4Container']),
    );
    if (!readmeText.includes('docs/ARCHITECTURE.md')) {
      problems.push('GATE-DIAGRAM README.md: link to docs/ARCHITECTURE.md');
    }
  }
  return problems;
}

// GATE-WORDS: planning wording that must not reach the public repo. Generic phrases only, never
// project or person names. Official-rule notes (docs/evidence/rules/) quote the rules and are
// skipped. This script and its test file hold the phrases themselves and are skipped too.
/** @type {readonly string[]} */
export const BANNED_PHRASES = [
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
const WORDS_SKIP_PREFIX = 'docs/evidence/rules/';
const WORDS_SKIP_FILES = new Set(['scripts/hygiene.mjs', 'scripts/hygiene.test.ts']);
const TEXT_EXT = /\.(?:md|json|ts|tsx|mts|cts|mjs|cjs|js|jsx|yml|yaml|html|css|txt|toml|svg)$/;

/**
 * GATE-WORDS problems: one per banned phrase per file, in list order, matched without case.
 * @param {readonly { path: string, text: string }[]} files
 * @returns {string[]}
 */
export function checkBannedWords(files) {
  return files
    .filter((f) => !f.path.startsWith(WORDS_SKIP_PREFIX) && !WORDS_SKIP_FILES.has(f.path))
    .flatMap((f) => {
      const lower = f.text.toLowerCase();
      return BANNED_PHRASES.filter((phrase) => lower.includes(phrase)).map(
        (phrase) => `GATE-WORDS ${f.path}: remove the phrase "${phrase}"`,
      );
    });
}

/**
 * @param {string} path
 * @returns {{ text: string | null, problem: string | null }} text is null when the file is missing
 */
function readOptional(path) {
  try {
    return { text: readFileSync(path, 'utf8'), problem: null };
  } catch (err) {
    if (err instanceof Error && 'code' in err && err.code === 'ENOENT') {
      return { text: null, problem: null };
    }
    return { text: null, problem: `GATE-HYGIENE ${path}: cannot read` };
  }
}

/**
 * @param {readonly string[]} files
 * @returns {string[]}
 */
function checkAllTitles(files) {
  /** @type {string[]} */
  const problems = [];
  /** @type {{ path: string, text: string }[]} */
  const read = [];
  for (const path of files.filter(isTestFile)) {
    const { text, problem } = readOptional(path);
    if (problem !== null) problems.push(problem);
    else if (text !== null) read.push({ path, text });
  }
  return [...problems, ...checkTestTitles(read)];
}

/**
 * @param {readonly string[]} files
 * @returns {string[]}
 */
function checkAllWords(files) {
  /** @type {string[]} */
  const problems = [];
  /** @type {{ path: string, text: string }[]} */
  const read = [];
  const textFiles = files.filter(
    (p) => TEXT_EXT.test(p) && !p.split('/').some((segment) => SKIP_DIRS.has(segment)),
  );
  for (const path of textFiles) {
    const { text, problem } = readOptional(path);
    if (problem !== null) problems.push(problem);
    else if (text !== null) read.push({ path, text });
  }
  return [...problems, ...checkBannedWords(read)];
}

/** @returns {string[]} */
function checkAllDiagrams() {
  const arch = readOptional('docs/ARCHITECTURE.md');
  const readme = readOptional('README.md');
  const readProblems = [arch.problem, readme.problem].filter((p) => p !== null);
  if (readProblems.length > 0) return readProblems;
  return checkDiagrams(arch.text, readme.text);
}

/**
 * Drops paths that are not on disk. `git ls-files --cached` still lists a tracked file that was
 * deleted but not yet staged, and no check can read it.
 * @param {readonly string[]} paths
 * @param {(path: string) => boolean} exists
 * @returns {string[]}
 */
export function keepExisting(paths, exists) {
  return paths.filter((p) => exists(p));
}

export const NO_GIT_NOTICE =
  'hygiene: file list read from disk using .gitignore rules; git not used (CLAWBACK_HYGIENE_NO_GIT=1)';

/**
 * @param {string} folder
 * @returns {string}
 */
export function skippedNotice(folder) {
  return `hygiene: skipped ${folder} (the Kiro sandbox does not allow reading it; CI and the owner's terminal check it in full)`;
}

/**
 * @param {boolean} diskMode
 * @param {number} skippedCount
 * @returns {string}
 */
export function okMessage(diskMode, skippedCount) {
  return diskMode
    ? `hygiene ok (sandbox mode, ${String(skippedCount)} folder(s) skipped)`
    : 'hygiene ok';
}

/**
 * Tracked and untracked (not ignored) files that exist on disk. Only the exact value "1" in
 * CLAWBACK_HYGIENE_NO_GIT reads the disk instead of git.
 * @param {Record<string, string | undefined>} env
 * @param {{
 *   fromDisk?: (onSkip: (folder: string) => void) => string[],
 *   fromGit?: () => string[],
 *   exists?: (path: string) => boolean,
 *   log?: (line: string) => void,
 *   onSkip?: (folder: string) => void,
 * }} [readers]
 * @returns {string[]}
 */
export function listFiles(env, readers = {}) {
  const {
    fromDisk = (onSkip) => listFilesFromDisk('.', { onSkip }),
    fromGit = () =>
      gitOutput(['ls-files', '--cached', '--others', '--exclude-standard', '-z'], 'GATE-HYGIENE')
        .split('\0')
        .filter((p) => p !== ''),
    exists = existsSync,
    log = (line) => process.stdout.write(`${line}\n`),
  } = readers;
  if (env.CLAWBACK_HYGIENE_NO_GIT === '1') {
    log(NO_GIT_NOTICE);
    return keepExisting(
      fromDisk((folder) => {
        log(skippedNotice(folder));
        readers.onSkip?.(folder);
      }),
      exists,
    );
  }
  return keepExisting(fromGit(), exists);
}

/**
 * @param {readonly string[]} files
 * @returns {string[]}
 */
function checkAllPins(files) {
  return files
    .filter((p) => basename(p) === 'package.json')
    .flatMap((p) => {
      /** @type {unknown} */
      let pkg;
      try {
        pkg = JSON.parse(readFileSync(p, 'utf8'));
      } catch {
        return [`GATE-PIN ${p}: cannot read or parse`];
      }
      return typeof pkg === 'object' && pkg !== null
        ? checkPins(/** @type {Record<string, unknown>} */ (pkg), p)
        : [`GATE-PIN ${p}: not a JSON object`];
    });
}

/** @returns {number} exit code */
export function main() {
  /** @type {string[]} */
  const skipped = [];
  const files = listFiles(process.env, { onSkip: (folder) => skipped.push(folder) });
  const problems = [
    ...checkAllPins(files),
    ...checkFileNames(files),
    ...runEnvGuard(files),
    ...checkAllTitles(files),
    ...checkAllWords(files),
    ...checkAllDiagrams(),
  ];
  for (const p of problems) process.stderr.write(`${p}\n`);
  if (problems.length === 0) {
    const diskMode = process.env.CLAWBACK_HYGIENE_NO_GIT === '1';
    process.stdout.write(`${okMessage(diskMode, skipped.length)}\n`);
  }
  return problems.length === 0 ? 0 : 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
