// Machine config: the pack-derived input to core (foundation R10.11). Core never reads packs.
// Task 6.1 adds validateMachineConfig here.

export interface StepDef {
  readonly id: string;
  readonly critical: boolean;
  readonly requires: readonly string[];
}

export interface Helpline {
  readonly label: string;
  readonly number: string;
  readonly sourceUrl: string;
  readonly asOf: string;
}

export interface MachineConfig {
  readonly steps: readonly StepDef[];
  readonly helpline: Helpline;
}
