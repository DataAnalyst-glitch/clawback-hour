// Hook H10 (spec h10-task-journal-hook, task 1.2): probe branch only.
// `--probe` saves the raw Hook_Input to a private file under os.tmpdir() and prints the file path and the
// top-level field names. Values are never printed (R8.4). The probe never writes a journal line (R8.2).
// Importing this file never reads stdin. The script always exits 0.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DEFAULT_JOURNAL = path.join('docs', 'kiro-journal.md');

/**
 * Journal path (R10.4). H10_JOURNAL_PATH is trimmed; empty or whitespace-only means unset.
 * A relative path resolves from the project root.
 * @param {NodeJS.ProcessEnv} env
 * @param {string} [root]
 * @returns {string}
 */
export function resolveJournalPath(env, root = PROJECT_ROOT) {
  const raw = env.H10_JOURNAL_PATH;
  const value = typeof raw === 'string' ? raw.trim() : '';
  return path.resolve(root, value === '' ? DEFAULT_JOURNAL : value);
}

/**
 * Writes the raw text to a new file under dirOfTmp, owner-only (0o600) on POSIX (R8.1, R8.3).
 * @param {string} dirOfTmp
 * @param {string} text
 * @returns {Promise<string>} the file path
 */
export async function writeProbeFile(dirOfTmp, text) {
  const dir = await fs.mkdtemp(path.join(dirOfTmp, 'h10-probe-'));
  const file = path.join(dir, 'hook-input.json');
  await fs.writeFile(file, text, { encoding: 'utf8', mode: 0o600 });
  return file;
}

/**
 * Lists top-level field names only. Values never enter the text (R8.4).
 * @param {unknown} input
 * @returns {{ fieldNames: string[], text: string }}
 */
export function buildProbeReport(input) {
  const fieldNames =
    typeof input === 'object' && input !== null && !Array.isArray(input) ? Object.keys(input) : [];
  const text =
    fieldNames.length === 0
      ? 'Top-level fields: none found.'
      : `Top-level fields:\n${fieldNames.map((n) => `- ${n}`).join('\n')}`;
  return { fieldNames, text };
}

/** @returns {Promise<string>} */
async function readStdin() {
  /** @type {Buffer[]} */
  const chunks = [];
  for await (const chunk of process.stdin) {
    if (typeof chunk === 'string') chunks.push(Buffer.from(chunk, 'utf8'));
    else if (chunk instanceof Uint8Array) chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * @param {string[]} argv arguments after the script name
 * @param {NodeJS.ProcessEnv} _env
 * @returns {Promise<void>}
 */
export async function main(argv, _env) {
  process.exitCode = 0;
  if (!argv.includes('--probe')) return;
  const text = (await readStdin()).replace(/^\uFEFF/u, '');
  /** @type {unknown} */
  let input;
  try {
    input = JSON.parse(text);
  } catch {
    input = undefined;
  }
  const file = await writeProbeFile(os.tmpdir(), text);
  const report = buildProbeReport(input);
  const notes = [
    `Probe file: ${file}`,
    report.text,
    'Please delete the probe file after you read it.',
  ];
  if (process.platform === 'win32') {
    notes.push('On Windows, file access is not restricted by this script.');
  }
  process.stdout.write(`${notes.join('\n')}\n`);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main(process.argv.slice(2), process.env);
  } catch {
    // The hook must never block the agent. Exit 0 with no output on any failure.
  }
  process.exitCode = 0;
}
