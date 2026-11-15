// Apply one action (foundation R10.2, R10.9): validate the draft, verify the chain, check the duplicate id,
// then reduce, apply the transition guard and append.
// On any error the input log is returned unchanged by the caller (nothing is mutated).
import { appendEvent, classifyId } from './append-event';
import type { CaseLog, EventDraft } from './case-event';
import { coreError, type CoreError } from './core-error';
import { decide } from './decide';
import type { MachineConfig } from './machine-config';
import { reduceCase } from './reduce-case';
import { err, ok, type Result } from './result';
import { validateDraft } from './validate-draft';
import { verifyChain } from './verify-chain';

export function applyAction(
  log: CaseLog,
  draft: EventDraft,
  now: number,
  config: MachineConfig,
): Result<CaseLog, CoreError> {
  const checked = validateDraft(draft);
  if (!checked.ok) return err(checked.error);
  const chain = verifyChain(log);
  if (!chain.ok) return err(chain.error);
  const dup = classifyId(log, checked.value);
  if (dup === 'same') return ok(log);
  if (dup === 'conflict') return err(coreError('E-EVENT-CONFLICT'));

  const state = reduceCase(log, config);
  if (!state.ok) return err(state.error);
  const next = decide(state.value, checked.value, config);
  if (!next.ok) return err(next.error);
  return appendEvent(log, checked.value, now);
}
