// STUB (task 6.1). Implemented in task 5.5 (foundation R10.2, R10.9).
import type { CaseLog, EventDraft } from './case-event';
import type { CoreError } from './core-error';
import type { MachineConfig } from './machine-config';
import type { Result } from './result';

export function applyAction(
  _log: CaseLog,
  _draft: EventDraft,
  _now: number,
  _config: MachineConfig,
): Result<CaseLog, CoreError> {
  throw new Error('not implemented');
}
