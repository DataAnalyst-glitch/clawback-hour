// STUB (task 5.1). Implemented in task 5.5 (foundation R9.1 to R9.6).
import type { CaseLog } from './case-event';
import type { CaseState } from './case-state';
import type { CoreError } from './core-error';
import type { MachineConfig } from './machine-config';
import type { Result } from './result';

export function reduceCase(_log: CaseLog, _config: MachineConfig): Result<CaseState, CoreError> {
  throw new Error('not implemented');
}
