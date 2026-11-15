// Case phases and the legal-transition table (foundation R10.1, R10.10).
// Guards that depend on data (prerequisites, deadline order, critical steps) live in `decide`.
import type { EventType } from './case-event';

export const PHASES = ['NOT_STARTED', 'GOLDEN_HOUR', 'BOUND', 'TRACKING', 'CLOSED'] as const;
export type Phase = (typeof PHASES)[number];

const LIVE: readonly EventType[] = [
  'STEP_COMPLETED',
  'FACT_CONFIRMED',
  'DEADLINE_SET',
  'CASE_CLOSED',
];

/** Which event types are legal in each phase. */
export const CASE_TRANSITIONS: Readonly<Record<Phase, readonly EventType[]>> = {
  NOT_STARTED: ['CASE_OPENED'],
  GOLDEN_HOUR: LIVE,
  BOUND: [...LIVE, 'TRACKING_STARTED'],
  TRACKING: LIVE,
  CLOSED: [],
};

/** Position in the forward-only order NOT_STARTED < GOLDEN_HOUR < BOUND < TRACKING < CLOSED. */
export function phaseRank(phase: Phase): number {
  return PHASES.indexOf(phase);
}
