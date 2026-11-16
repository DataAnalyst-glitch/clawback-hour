// nextStep: the first step in pack order that is not done and whose prerequisites are done
// (golden-hour-ritual R1.2). Pure; the completed list is treated as a set of ids.
import type { MachineConfig, StepDef } from './machine-config';

export function nextStep(completed: readonly string[], config: MachineConfig): StepDef | null {
  const done = new Set(completed);
  for (const step of config.steps) {
    if (!done.has(step.id) && step.requires.every((r) => done.has(r))) return step;
  }
  return null;
}
