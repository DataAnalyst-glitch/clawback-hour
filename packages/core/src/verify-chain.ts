// Hash chain check (foundation R8.8): schema, contiguous seq from 0, prevHash links, recomputed hash.
// The first bad event gives E-CHAIN-BROKEN with its index.
import { GENESIS_HASH, type CaseLog } from './case-event';
import { coreError, type CoreError } from './core-error';
import { hashEvent } from './event-hash';
import { readEvent } from './read-event';
import { err, ok, type Result } from './result';

export function verifyChain(log: CaseLog): Result<true, CoreError> {
  let expectedPrev = GENESIS_HASH;
  for (let i = 0; i < log.length; i += 1) {
    const broken = err(coreError('E-CHAIN-BROKEN', { index: i }));
    const e = readEvent(log[i]);
    if (e === null || e.seq !== i || e.prevHash !== expectedPrev) return broken;
    const h = hashEvent({
      v: e.v,
      seq: e.seq,
      id: e.id,
      at: e.at,
      type: e.type,
      payload: e.payload,
      prevHash: e.prevHash,
    });
    if (!h.ok || h.value !== e.hash) return broken;
    expectedPrev = e.hash;
  }
  return ok(true);
}
