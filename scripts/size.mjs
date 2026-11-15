// Runs size-limit and adds the GATE-BUDGET code when it fails (foundation R17.3).
// size-limit prints the used and limit values itself; output is passed through unchanged.
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

function main() {
  const r = spawnSync(process.execPath, ['node_modules/size-limit/bin.js'], { stdio: 'inherit' });
  if (r.status === 0) return 0;
  console.error('GATE-BUDGET initial JS is over its limit or could not be measured (see above).');
  return 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main();
