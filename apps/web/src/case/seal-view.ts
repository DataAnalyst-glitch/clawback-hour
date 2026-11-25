// hero-path R5.1, R5.2 (task 8.1): what the seal screen shows. The code of the last event, the number of events and
// the result of core verifyChain. Never any event contents, even when the check fails.
import { headHash, verifyChain, type CaseLog } from '@clawback/core';

export interface SealView {
  head: string;
  count: number;
  code: 'OK' | 'E-CHAIN-BROKEN' | 'E-EVENT-INVALID';
}

/** seal-crack R1.1, R1.3: the crack and stamp show only when the seal check failed. */
export function isBroken(view: SealView): boolean {
  return view.code !== 'OK';
}

export function sealView(log: CaseLog): SealView {
  const checked = verifyChain(log);
  let code: SealView['code'] = 'OK';
  if (!checked.ok) {
    code = checked.error.code === 'E-EVENT-INVALID' ? 'E-EVENT-INVALID' : 'E-CHAIN-BROKEN';
  }
  return { head: headHash(log), count: log.length, code };
}
