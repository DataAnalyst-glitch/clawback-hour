// isBound: true when every critical step is completed (golden-hour-ritual R6.2, R6.3).
import type { MachineConfig } from './machine-config';

export function isBound(completed: readonly string[], config: MachineConfig): boolean {
  const done = new Set(completed);
  return config.steps.every((s) => !s.critical || done.has(s.id));
}
