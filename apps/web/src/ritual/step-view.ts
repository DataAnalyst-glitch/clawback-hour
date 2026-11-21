// ui-calm-polish R9.1, R9.2, R9.17, R9.18 (Component 9): pure helpers for the View_Pointer.
// The pointer is the index of the step whose screen is on show. `null` means "follow the frontier".
// No I/O, no clock. Back and reopen move only this pointer; they never touch the case log.
export type StepState = 'done' | 'current' | 'not-yet';

export interface StepViewInput {
  /** Step ids in pack order. */
  readonly stepIds: readonly string[];
  /** Ids of the steps that are done (from sessionView). */
  readonly completed: readonly string[];
  /** The id of the next step to do, or null when there is none. */
  readonly nextId: string | null;
}

/** Index of the next step to do; stepIds.length when there is none. */
export function frontierIndex(input: StepViewInput): number {
  if (input.nextId !== null) {
    const at = input.stepIds.indexOf(input.nextId);
    if (at >= 0) return at;
  }
  const done = new Set(input.completed);
  const first = input.stepIds.findIndex((id) => !done.has(id));
  return first < 0 ? input.stepIds.length : first;
}

/** Highest index that can be shown: the frontier, or the last step when all are done. */
export function maxViewIndex(input: StepViewInput): number {
  return Math.max(0, Math.min(frontierIndex(input), input.stepIds.length - 1));
}

/** The index on show: the pointer clamped into [0, maxViewIndex]; a null or invalid pointer means maxViewIndex. */
export function shownIndex(input: StepViewInput, pointer: number | null): number {
  const max = maxViewIndex(input);
  if (pointer === null || Number.isNaN(pointer)) return max;
  const clamped = Math.min(max, Math.max(0, Math.floor(pointer)));
  // Math.floor(-0) is -0; return a plain 0 so the index is never negative zero.
  return clamped === 0 ? 0 : clamped;
}

export function stepBack(input: StepViewInput, pointer: number | null): number {
  return Math.max(0, shownIndex(input, pointer) - 1);
}

/** shown + 1, or null (follow the frontier) when that reaches the frontier. */
export function stepForward(input: StepViewInput, pointer: number | null): number | null {
  const next = shownIndex(input, pointer) + 1;
  return next >= frontierIndex(input) ? null : next;
}

/** `index` when that step is done; otherwise the pointer unchanged. */
export function reopen(input: StepViewInput, pointer: number | null, index: number): number | null {
  if (!Number.isInteger(index) || index < 0 || index >= input.stepIds.length) return pointer;
  const id = input.stepIds[index];
  if (id === undefined || !new Set(input.completed).has(id)) return pointer;
  return index;
}

export function stepStates(input: StepViewInput, pointer: number | null): readonly StepState[] {
  if (input.stepIds.length === 0) return [];
  const shown = shownIndex(input, pointer);
  const done = new Set(input.completed);
  return input.stepIds.map((id, i): StepState => {
    if (i === shown) return 'current';
    return done.has(id) ? 'done' : 'not-yet';
  });
}
