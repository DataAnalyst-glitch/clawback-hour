// golden-hour-ritual R6.1 (owner decision, 16 Nov 2026): progress is plain text such as "Step 2 of 5".
// No countdown, no timer and no candle on a victim screen. `current` is the step being shown.
import type { RitualProgress } from '@clawback/core';

export function progressParams(progress: RitualProgress): { current: number; total: number } {
  return { current: Math.min(progress.done + 1, progress.total), total: progress.total };
}
