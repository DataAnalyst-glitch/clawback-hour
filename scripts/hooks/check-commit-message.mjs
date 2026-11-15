// Conventional Commits check (foundation R18.3 to R18.7). Pure `checkCommitMessage` plus a small CLI:
//   --file <path>   --range <a>..<b>   --title "<text>"
// No git hook is installed and git configuration is never changed.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { gitOutput } from '../git-output.mjs';

export const TYPES = Object.freeze([
  'feat',
  'fix',
  'test',
  'docs',
  'chore',
  'refactor',
  'perf',
  'ci',
  'build',
  'revert',
]);
const NEEDS_ID = new Set(['feat', 'fix', 'test', 'refactor']);
const MAX_HEADER = 72;

const HEADER = /^([a-z]+)(?:\(([^()\s]+)\))?: (\S.*)$/;
const REQ_ID = /\b[a-z0-9]+(?:-[a-z0-9]+)* R\d+\.\d+\b/;
const SPEC_MARKER = /\(spec [a-z0-9]+(?:-[a-z0-9]+)*, task \d+(?:\.\d+)*\)/;
const GITHUB_MERGE = [
  /^Merge pull request #\d+ from \S+/,
  /^Merge [0-9a-f]{40} into [0-9a-f]{40}$/,
  /^Merge branch '[^']+'(?: of \S+)? into \S+$/,
];
const EXAMPLE = 'feat(core): hash chain (spec foundation, task 5.3)';

/**
 * @param {string} text full commit message
 * @returns {{ ok: true } | { ok: false, hint: string }}
 */
export function checkCommitMessage(text) {
  const first = (text.split(/\r?\n/)[0] ?? '').trimEnd();
  if (GITHUB_MERGE.some((re) => re.test(first))) return { ok: true };
  const m = HEADER.exec(first);
  const type = m?.[1];
  if (type === undefined) {
    return { ok: false, hint: `GATE-COMMIT: use "type(scope): subject", e.g. "${EXAMPLE}"` };
  }
  if (!TYPES.includes(type)) {
    return {
      ok: false,
      hint: `GATE-COMMIT: type "${type}" is not allowed; use one of ${TYPES.join(', ')}`,
    };
  }
  if (first.length > MAX_HEADER) {
    return {
      ok: false,
      hint: `GATE-COMMIT: first line is ${String(first.length)} characters; keep it to ${String(MAX_HEADER)}`,
    };
  }
  if (NEEDS_ID.has(type) && !REQ_ID.test(text) && !SPEC_MARKER.test(text)) {
    return {
      ok: false,
      hint: `GATE-COMMIT: ${type} needs a requirement ID like "foundation R8.4" or "(spec <slug>, task <id>)"`,
    };
  }
  return { ok: true };
}

const RANGE = /^[A-Za-z0-9_./~^-]+\.\.[A-Za-z0-9_./~^-]+$/;

/** @typedef {{ readFile: (path: string) => string, gitLog: (range: string) => string[], print: (line: string) => void }} CliIo */

/**
 * @param {readonly string[]} argv arguments after the script name
 * @param {CliIo} io
 * @returns {number} 0 all accepted, 1 a message was rejected, 2 usage error
 */
export function main(argv, io) {
  const [flag, value] = argv;
  /** @type {string[]} */
  let messages;
  if (flag === '--title' && value !== undefined) {
    messages = [value];
  } else if (flag === '--file' && value !== undefined) {
    const text = io
      .readFile(value)
      .split(/\r?\n/)
      .filter((l) => !l.startsWith('#'))
      .join('\n')
      .trim();
    messages = [text];
  } else if (flag === '--range' && value !== undefined && RANGE.test(value)) {
    messages = io.gitLog(value);
  } else {
    io.print('GATE-COMMIT usage: --title "<text>" | --file <path> | --range <a>..<b>');
    return 2;
  }
  let rejected = 0;
  for (const msg of messages) {
    const r = checkCommitMessage(msg);
    if (!r.ok) {
      rejected += 1;
      io.print(`FAIL "${(msg.split(/\r?\n/)[0] ?? '').slice(0, 72)}" ${r.hint}`);
    }
  }
  if (rejected === 0) io.print(`PASS commit-check ${String(messages.length)} message(s)`);
  return rejected === 0 ? 0 : 1;
}

/** @type {CliIo} */
const realIo = {
  readFile: (path) => readFileSync(path, 'utf8'),
  gitLog: (range) => {
    return gitOutput(['log', '--format=%B%x00', range], 'GATE-COMMIT')
      .split('\0')
      .map((s) => s.trim())
      .filter((s) => s !== '');
  },
  print: (line) => {
    process.stdout.write(`${line}\n`);
  },
};

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2), realIo);
}
