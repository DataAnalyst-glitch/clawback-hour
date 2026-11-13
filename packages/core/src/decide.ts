// STUB (task 6.1). Implemented in task 6.3 (foundation R10.3 to R10.8).
import type { EventDraft } from './case-event';
import type { CaseState } from './case-state';
import type { Phase } from './case-transitions';
import type { CoreError } from './core-error';
import type { MachineConfig } from './machine-config';
import type { Result } from './result';

export function decide(
  _state: CaseState,
  _draft: EventDraft,
  _config: MachineConfig,
): Result<Phase, CoreError> {
  throw new Error('not implemented');
}
