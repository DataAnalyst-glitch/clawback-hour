// SHA-256 as lowercase hex (foundation R7.1). Thin wrapper over the audited @noble/hashes package;
// core contains no SHA-256 implementation of its own. Synchronous and free of I/O.
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

export function sha256Hex(input: string | Uint8Array): string {
  return bytesToHex(sha256(typeof input === 'string' ? utf8ToBytes(input) : input));
}
