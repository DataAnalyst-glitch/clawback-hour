// Runs git without a shell and returns its stdout.
// Stdout goes to a temporary file descriptor, not a pipe: piped child stdio hangs inside the Kiro
// sandbox on Windows, while file descriptors work everywhere (local, sandbox, CI).
import { spawnSync } from 'node:child_process';
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * @param {readonly string[]} args git arguments (never a shell string)
 * @param {string} code error code prefix for failures, e.g. GATE-HYGIENE
 * @returns {string}
 */
export function gitOutput(args, code) {
  const dir = mkdtempSync(join(tmpdir(), 'clawback-git-'));
  const file = join(dir, 'out.txt');
  const fd = openSync(file, 'w');
  try {
    const r = spawnSync('git', [...args], { stdio: ['ignore', fd, 'inherit'], timeout: 60_000 });
    if (r.status !== 0) throw new Error(`${code}: git ${args[0] ?? ''} failed`);
    return readFileSync(file, 'utf8');
  } finally {
    closeSync(fd);
    rmSync(dir, { recursive: true, force: true });
  }
}
