// ui-calm-polish R9.1 (Component 9): holds the View_Pointer. `null` means "follow the frontier".
// It is web state only: never saved and never a core event.
import { useCallback, useState } from 'react';

export interface StepViewPointer {
  readonly pointer: number | null;
  readonly setPointer: (next: number | null) => void;
}

export function useStepView(): StepViewPointer {
  const [pointer, set] = useState<number | null>(null);
  const setPointer = useCallback((next: number | null) => {
    set(next);
  }, []);
  return { pointer, setPointer };
}
