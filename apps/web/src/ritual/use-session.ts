// golden-hour-ritual R6.1, R1.3 (task 3.3): the hook that holds the session, restores it on load and saves it
// after every change. Thin glue: all rules live in session.ts and case-store.ts. The clock is read here, in the
// app layer, and passed in as `now` (core never reads it). Nothing is logged; a failure sets a flag with a code only.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clearCase, loadCase, saveCase, type KeyValueStorage } from './case-store';
import {
  restoreSession,
  sessionView,
  startSession,
  step,
  type Command,
  type Session,
  type SessionInit,
  type SessionView,
} from './session';

export interface RitualController {
  readonly session: Session;
  readonly view: SessionView;
  /** True when the last save failed (E-STORAGE). The case stays in memory. */
  readonly storageIssue: boolean;
  /** True when stored text could not be opened. It is kept until the person starts a new case. */
  readonly restoreFailed: boolean;
  /** ui-calm-polish R9.4: true when a saved case with events was loaded and restored. False on a fresh start, on a failed restore and after startNew. */
  readonly restored: boolean;
  readonly send: (command: Command) => void;
  readonly startNew: () => void;
}

export function useSession(init: SessionInit, storage: KeyValueStorage): RitualController {
  const [session, setSession] = useState<Session>(() => startSession(init));
  const [storageIssue, setStorageIssue] = useState(false);
  const [restoreFailed, setRestoreFailed] = useState(false);
  const [wasRestored, setRestored] = useState(false);
  const current = useRef(session);
  const canSave = useRef(true);

  useEffect(() => {
    const loaded = loadCase(storage);
    if (!loaded.ok) {
      if (loaded.error.code === 'E-STORAGE') {
        setStorageIssue(true);
      } else {
        canSave.current = false;
        setRestoreFailed(true);
      }
      return;
    }
    if (loaded.value.length === 0) return;
    const restored = restoreSession(init, loaded.value);
    if (restored.ok) {
      current.current = restored.value;
      setSession(restored.value);
      setRestored(true);
    } else {
      canSave.current = false;
      setRestoreFailed(true);
    }
  }, [init, storage]);

  const send = useCallback(
    (command: Command): void => {
      const previous = current.current;
      const next = step(previous, command, Date.now());
      current.current = next;
      setSession(next);
      if (canSave.current && next.log !== previous.log) {
        setStorageIssue(!saveCase(storage, next.log).ok);
      }
    },
    [storage],
  );

  const startNew = useCallback((): void => {
    // ui-calm-polish R3.4, R3.5: clear the stored case first. A failed removal still resets memory.
    const cleared = clearCase(storage);
    const fresh = startSession(init);
    canSave.current = true;
    current.current = fresh;
    setSession(fresh);
    setRestoreFailed(false);
    setRestored(false);
    setStorageIssue(!cleared.ok);
  }, [init, storage]);

  const view = useMemo(() => sessionView(session), [session]);
  return { session, view, storageIssue, restoreFailed, restored: wasRestored, send, startNew };
}
