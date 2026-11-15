// Current case state (foundation R9.3). Holds only these fields; no raw text is ever kept.
// A fact value is one line of at most 64 characters, enforced by validateDraft.
import { GENESIS_HASH, type CloseReason, type Country, type FactKey } from './case-event';
import type { Phase } from './case-transitions';

export interface CaseState {
  readonly phase: Phase;
  readonly country: Country | null;
  readonly packVersion: string | null;
  readonly openedAt: number | null;
  readonly completedSteps: readonly string[];
  readonly facts: Readonly<Partial<Record<FactKey, string>>>;
  readonly deadlines: Readonly<Record<string, number>>;
  readonly closedReason: CloseReason | null;
  readonly eventCount: number;
  readonly headHash: string;
}

export function initialState(): CaseState {
  return {
    phase: 'NOT_STARTED',
    country: null,
    packVersion: null,
    openedAt: null,
    completedSteps: [],
    facts: {},
    deadlines: {},
    closedReason: null,
    eventCount: 0,
    headHash: GENESIS_HASH,
  };
}
