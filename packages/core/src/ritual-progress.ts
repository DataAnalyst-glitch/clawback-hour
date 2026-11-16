// ritualProgress: how many pack steps are done, out of how many (golden-hour-ritual R6.1).
import type { MachineConfig } from './machine-config';

export interface RitualProgress {
  readonly done: number;
  readonly total: number;
}

export function ritualProgress(
  completed: readonly string[],
  config: MachineConfig,
): RitualProgress {
  const done = new Set(completed);
  let count = 0;
  for (const step of config.steps) if (done.has(step.id)) count += 1;
  return { done: count, total: config.steps.length };
}
