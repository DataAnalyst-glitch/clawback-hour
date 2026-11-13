// STUB (task 5.1). Implemented in task 5.3 (foundation R8.4 to R8.7).
import type { CaseLog, EventDraft } from './case-event';
import type { CoreError } from './core-error';
import type { Result } from './result';

export function appendEvent(
  _log: CaseLog,
  _draft: EventDraft,
  _now: number,
): Result<CaseLog, CoreError> {
  throw new Error('not implemented');
}
