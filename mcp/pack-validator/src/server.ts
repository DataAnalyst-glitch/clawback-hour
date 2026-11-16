// MCP server over stdio: newline-delimited JSON-RPC 2.0. The only file here that touches I/O.
// stdout carries protocol lines only. Fatal problems go to stderr as a code, never as pasted text.
import { createInterface } from 'node:readline';
import { getPack } from '@clawback/packs';
import { handleLine } from './handle';

const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });

lines.on('line', (line) => {
  const out = handleLine(line, { loadPack: getPack });
  if (out !== null) process.stdout.write(`${out}\n`);
});

process.stdin.on('error', () => {
  process.stderr.write('E-MCP-STDIN: could not read input. Restart the server.\n');
  process.exitCode = 1;
});
