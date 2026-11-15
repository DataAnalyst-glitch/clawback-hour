// Hook H1 logic (D62): blocks file-write tools whose target is a local secret file.
// Pure `isBlockedEnvPath` and `evaluatePayload`, plus a small CLI that reads the hook payload from stdin.
// It never opens any file and never prints file contents or the payload; it prints only a fixed reason.
// Shell commands are not covered here; agent permission deny rules cover the shell.
import { pathToFileURL } from 'node:url';

export const REASON =
  'H1: writes to .env files are blocked. Secrets never go in the repo. Only .env.example may be edited, and npm run check then confirms it still passes the env guard.';
export const REASON_UNPARSED =
  'H1: this write could not be checked because the hook payload was not readable JSON. It is blocked to be safe. Try the edit again, or edit the file yourself.';

const ALLOWED_NAME = '.env.example';

/**
 * Path-like keys a tool payload can carry. Compared in lower case. Values may be a string, an array
 * of strings, or an object that holds more of these keys.
 */
const PATH_KEYS = new Set([
  'path',
  'paths',
  'file',
  'files',
  'filepath',
  'file_path',
  'targetfile',
  'filename',
  'destination',
  'new_path',
  'old_path',
  'sourcepath',
  'destinationpath',
]);

/**
 * @param {string} name one file name, any case, not yet trimmed
 * @returns {boolean}
 */
function isBlockedName(name) {
  const lower = name.toLowerCase();
  if (lower === ALLOWED_NAME) return false;
  // Windows ignores trailing dots and spaces, so `.env.` and `.env ` are `.env`.
  const t = lower.replace(/[. ]+$/u, '');
  return (
    t === '.env' ||
    t === '.envrc' ||
    t.startsWith('.env.') ||
    t.endsWith('.env') ||
    t.endsWith(ALLOWED_NAME) // `x.env.example` is blocked; only the exact base name is allowed
  );
}

/**
 * True when writing to this path must be blocked: `.env`, `.env.<anything>` except exactly
 * `.env.example`, `.envrc`, names ending in `.env` or `.env.example` (such as `secrets.env`), trailing
 * dot or space forms, and NTFS stream forms like `.env::$DATA`. Case-insensitive; `/` and `\` both split.
 * @param {string} path
 * @returns {boolean}
 */
export function isBlockedEnvPath(path) {
  if (typeof path !== 'string') return false;
  const segments = path.split(/[\\/]/u).filter((s) => s !== '');
  const base = segments.at(-1);
  if (base === undefined) return false;
  // Colons: `.env::$DATA` (stream) and `C:.env` (drive-relative). Check every part.
  return base.split(':').some((part) => part !== '' && isBlockedName(part));
}

/**
 * Collects every string stored under a path-like key, at any depth.
 * @param {unknown} value
 * @param {string[]} out
 * @param {boolean} underPathKey
 * @param {number} depth
 */
function collect(value, out, underPathKey, depth) {
  if (depth > 20) return;
  if (typeof value === 'string') {
    if (underPathKey) out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const v of value) collect(v, out, underPathKey, depth + 1);
    return;
  }
  if (typeof value === 'object' && value !== null) {
    for (const [k, v] of Object.entries(value)) {
      collect(v, out, underPathKey || PATH_KEYS.has(k.toLowerCase()), depth + 1);
    }
  }
}

/**
 * Decides one hook call. Fails closed: text that is not JSON gives exit 2.
 * @param {string} payloadText raw stdin text
 * @returns {{ exitCode: 0 | 2, reason?: string }}
 */
export function evaluatePayload(payloadText) {
  /** @type {unknown} */
  let data;
  try {
    data = JSON.parse(payloadText.replace(/^\uFEFF/u, ''));
  } catch {
    return { exitCode: 2, reason: REASON_UNPARSED };
  }
  /** @type {string[]} */
  const paths = [];
  collect(data, paths, false, 0);
  return paths.some((p) => isBlockedEnvPath(p)) ? { exitCode: 2, reason: REASON } : { exitCode: 0 };
}

/** @returns {Promise<string>} */
async function readStdin() {
  /** @type {Buffer[]} */
  const chunks = [];
  for await (const chunk of process.stdin) {
    /** @type {unknown} */
    const piece = chunk;
    if (typeof piece === 'string') chunks.push(Buffer.from(piece, 'utf8'));
    else if (piece instanceof Uint8Array) chunks.push(Buffer.from(piece));
    // Any other chunk type is unreadable: return empty text so the caller fails closed (exit 2).
    else return '';
  }
  return Buffer.concat(chunks).toString('utf8');
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = evaluatePayload(await readStdin());
  if (result.reason !== undefined) process.stderr.write(`${result.reason}\n`);
  process.exitCode = result.exitCode;
}
