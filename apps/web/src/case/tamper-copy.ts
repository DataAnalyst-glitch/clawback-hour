// hero-path R5.3, R5.4 (task 8.2): the "try to change the case" demo. It works on a copy made in memory. The real log
// is never changed, never passed on, and nothing is written to any storage.
import { verifyChain, type CaseLog } from '@clawback/core';

export type TamperDemo =
  { kind: 'empty' } | { kind: 'done'; copyPasses: boolean; originalPasses: boolean };

/** A disposable copy whose first event time is one later, so the seal check on it fails. */
export function tamperCopy(log: CaseLog): CaseLog {
  const copy = structuredClone(log);
  const [first, ...rest] = copy;
  if (first === undefined) return copy;
  return [{ ...first, at: first.at + 1 }, ...rest];
}

export function runTamperDemo(log: CaseLog): TamperDemo {
  if (log.length === 0) return { kind: 'empty' };
  return {
    kind: 'done',
    copyPasses: verifyChain(tamperCopy(log)).ok,
    originalPasses: verifyChain(log).ok,
  };
}
