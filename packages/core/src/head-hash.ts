// Head hash of a log (foundation R8.9): the last event hash, or the genesis hash for an empty log.
import { GENESIS_HASH, type CaseLog } from './case-event';

export function headHash(log: CaseLog): string {
  const last = log[log.length - 1];
  return last === undefined ? GENESIS_HASH : last.hash;
}
