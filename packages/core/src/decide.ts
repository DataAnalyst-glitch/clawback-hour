// Transition guard (foundation R10.1 to R10.8). Returns the phase after the draft, or E-TRANSITION-DENIED.
import type { EventDraft } from './case-event';
import type { CaseState } from './case-state';
import { CASE_TRANSITIONS, type Phase } from './case-transitions';
import { coreError, type CoreError } from './core-error';
import type { MachineConfig } from './machine-config';
import { err, ok, type Result } from './result';

const denied = (): Result<never, CoreError> => err(coreError('E-TRANSITION-DENIED'));

export function decide(
  state: CaseState,
  draft: EventDraft,
  config: MachineConfig,
): Result<Phase, CoreError> {
  if (!CASE_TRANSITIONS[state.phase].includes(draft.type)) return denied();
  switch (draft.type) {
    case 'CASE_OPENED':
      return ok('GOLDEN_HOUR');
    case 'STEP_COMPLETED': {
      const stepId = draft.payload.stepId;
      const step = config.steps.find((s) => s.id === stepId);
      if (step === undefined || state.completedSteps.includes(step.id)) return denied();
      if (!step.requires.every((r) => state.completedSteps.includes(r))) return denied();
      const done = [...state.completedSteps, step.id];
      const allCritical = config.steps.filter((s) => s.critical).every((s) => done.includes(s.id));
      return ok(state.phase === 'GOLDEN_HOUR' && allCritical ? 'BOUND' : state.phase);
    }
    case 'FACT_CONFIRMED':
      return ok(state.phase);
    case 'DEADLINE_SET': {
      const { deadlineId, dueAt } = draft.payload;
      const current = Object.hasOwn(state.deadlines, deadlineId)
        ? state.deadlines[deadlineId]
        : undefined;
      if (current !== undefined && dueAt < current) return denied();
      return ok(state.phase);
    }
    case 'TRACKING_STARTED':
      return ok('TRACKING');
    case 'CASE_CLOSED':
      return ok('CLOSED');
  }
}
