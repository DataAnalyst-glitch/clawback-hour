// Case phases (foundation R10.1). Task 6.1 adds the CASE_TRANSITIONS table and phaseRank here.

export const PHASES = ['NOT_STARTED', 'GOLDEN_HOUR', 'BOUND', 'TRACKING', 'CLOSED'] as const;
export type Phase = (typeof PHASES)[number];
