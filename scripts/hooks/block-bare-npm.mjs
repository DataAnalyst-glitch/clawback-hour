// Hook H9 logic (D62): blocks bare `npm` and `npx` at a command position in shell tool calls.
// In the Kiro sandbox on Windows they run PowerShell scripts that the sandbox blocks; npm.cmd and
// npx.cmd work. Pure `evaluatePayload` plus a small CLI that reads the hook payload from stdin.
// Fails OPEN on an unreadable payload (the opposite of H1). It never prints the payload.
import { pathToFileURL } from 'node:url';

export const REASON =
  'H9: in the Kiro sandbox on Windows use npm.cmd and npx.cmd; bare npm and npx run PowerShell scripts that the sandbox blocks.';
export const NOTE_UNPARSED =
  'H9: the hook payload was not readable JSON, so the command was allowed without a check.';

/** Keys that hold a shell command. Compared in lower case. */
const COMMAND_KEYS = new Set(['command', 'cmd', 'commandline', 'script']);

// A command position is the start of the string (optional spaces and an optional `& ` call operator)
// or right after ; & | ( { or a newline. The word ends at whitespace, end of string, or ; & | ) }.
const BARE_NPM = /(?:^\s*(?:&\s+)?|[;&|({\n]\s*)(?:npm|npx)(?=$|[\s;&|)}])/iu;

/**
 * Collects every string stored under a command-like key, at any depth.
 * @param {unknown} value
 * @param {string[]} out
 * @param {boolean} underCommandKey
 * @param {number} depth
 */
function collect(value, out, underCommandKey, depth) {
  if (depth > 20) return;
  if (typeof value === 'string') {
    if (underCommandKey) out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const v of value) collect(v, out, underCommandKey, depth + 1);
    return;
  }
  if (typeof value === 'object' && value !== null) {
    // Object.entries lists an own "__proto__" key from JSON.parse like any other key.
    for (const [k, v] of Object.entries(value)) {
      collect(v, out, underCommandKey || COMMAND_KEYS.has(k.toLowerCase()), depth + 1);
    }
  }
}

/**
 * Decides one hook call. Fails open: text that is not JSON gives exit 0 and a note.
 * @param {string} payloadText raw stdin text
 * @returns {{ exitCode: 0 | 2, reason?: string, note?: string }}
 */
export function evaluatePayload(payloadText) {
  /** @type {unknown} */
  let data;
  try {
    data = JSON.parse(payloadText.replace(/^\uFEFF/u, ''));
  } catch {
    return { exitCode: 0, note: NOTE_UNPARSED };
  }
  /** @type {string[]} */
  const commands = [];
  collect(data, commands, false, 0);
  return commands.some((c) => BARE_NPM.test(c)) ? { exitCode: 2, reason: REASON } : { exitCode: 0 };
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
    // Any other chunk type is unreadable: return empty text so the caller fails open with a note.
    else return '';
  }
  return Buffer.concat(chunks).toString('utf8');
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = evaluatePayload(await readStdin());
  const message = result.reason ?? result.note;
  if (message !== undefined) process.stderr.write(`${message}\n`);
  process.exitCode = result.exitCode;
}
