// Pure reducer (foundation R9.1 to R9.5): verifyChain first, then replay every event through `decide`.
import type { CaseEvent, CaseLog, EventDraft } from './case-event';
import { initialState, type CaseState } from './case-state';
import { coreError, type CoreError } from './core-error';
import { decide } from './decide';
import type { MachineConfig } from './machine-config';
import { err, ok, type Result } from './result';
import { verifyChain } from './verify-chain';

/** The state after `e`, given the phase `decide` allowed. Builds new objects; nothing is mutated. */
function step(state: CaseState, e: CaseEvent, phase: CaseState['phase']): CaseState {
  const base: CaseState = { ...state, phase, eventCount: state.eventCount + 1, headHash: e.hash };
  switch (e.type) {
    case 'CASE_OPENED':
      return {
        ...base,
        country: e.payload.country,
        packVersion: e.payload.packVersion,
        openedAt: e.at,
      };
    case 'STEP_COMPLETED':
      return { ...base, completedSteps: [...state.completedSteps, e.payload.stepId] };
    case 'FACT_CONFIRMED':
      return { ...base, facts: { ...state.facts, [e.payload.key]: e.payload.value } };
    case 'DEADLINE_SET':
      return {
        ...base,
        deadlines: { ...state.deadlines, [e.payload.deadlineId]: e.payload.dueAt },
      };
    case 'TRACKING_STARTED':
      return base;
    case 'CASE_CLOSED':
      return { ...base, closedReason: e.payload.reason };
  }
}

export function reduceCase(log: CaseLog, config: MachineConfig): Result<CaseState, CoreError> {
  const chain = verifyChain(log);
  if (!chain.ok) return err(chain.error);
  let state = initialState();
  for (let i = 0; i < log.length; i += 1) {
    const e = log[i] as CaseEvent; // i < log.length, and verifyChain read every event
    const draft = { id: e.id, type: e.type, payload: e.payload } as EventDraft;
    const next = decide(state, draft, config);
    if (!next.ok) return err(coreError('E-TRANSITION-DENIED', { index: i }));
    state = step(state, e, next.value);
  }
  return ok(state);
}
