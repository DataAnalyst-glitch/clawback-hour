// The helpline is always reachable (foundation R10.6): the answer ignores phase and log.
import type { CaseState } from './case-state';
import type { Helpline, MachineConfig } from './machine-config';

export function selectHelpline(_state: CaseState, config: MachineConfig): Helpline {
  return config.helpline;
}
