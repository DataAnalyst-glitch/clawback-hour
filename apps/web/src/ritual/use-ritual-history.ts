// ui-calm-polish R9.3, R9.11 (Component 9): runs the pure history plan with window.history and popstate.
// It reads window only inside effects. It does nothing when window, history or addEventListener is missing.
// It never calls history.back or history.go and never calls preventDefault (the first screen is not intercepted).
import { useEffect, useRef } from 'react';
import {
  historyPlan,
  initialHistoryModel,
  sameView,
  viewSignature,
  type HistoryEffect,
  type HistoryModel,
  type NavView,
} from './nav-history';

interface HistoryLike {
  pushState(state: unknown, unused: string): void;
  replaceState(state: unknown, unused: string): void;
}
interface WindowLike {
  readonly history?: HistoryLike;
  addEventListener?(type: string, listener: (event: { readonly state?: unknown }) => void): void;
  removeEventListener?(type: string, listener: (event: { readonly state?: unknown }) => void): void;
}

export interface RitualHistoryOptions {
  readonly load: string;
  readonly stepIds: readonly string[];
  readonly view: NavView;
  readonly maxIndex: number;
  readonly onShow: (view: NavView) => void;
}

/** The browser window when it can hold history entries and listen to popstate; otherwise null. */
function usableWindow(): (WindowLike & { history: HistoryLike }) | null {
  const candidate = (globalThis as { window?: unknown }).window;
  if (typeof candidate !== 'object' || candidate === null) return null;
  const win = candidate as WindowLike;
  const history: unknown = win.history;
  if (typeof history !== 'object' || history === null) return null;
  if (typeof win.addEventListener !== 'function') return null;
  return win as WindowLike & { history: HistoryLike };
}

function run(win: { history: HistoryLike }, effect: HistoryEffect): void {
  if (effect.type === 'replace') win.history.replaceState(effect.entry, '');
  else win.history.pushState(effect.entry, '');
}

export function useRitualHistory(options: RitualHistoryOptions): void {
  const model = useRef<HistoryModel | null>(null);
  if (model.current === null) model.current = initialHistoryModel(options.load, options.stepIds);
  const latest = useRef(options);
  latest.current = options;

  useEffect(() => {
    const win = usableWindow();
    if (win === null) return undefined;
    const listener = (event: { readonly state?: unknown }): void => {
      const state = model.current;
      if (state === null) return;
      const plan = historyPlan(state, {
        type: 'popped',
        entry: event.state,
        maxIndex: latest.current.maxIndex,
      });
      model.current = plan.state;
      if (plan.show !== null) latest.current.onShow(plan.show);
    };
    win.addEventListener?.('popstate', listener);
    return () => {
      win.removeEventListener?.('popstate', listener);
    };
  }, []);

  const signature = viewSignature(options.view);
  useEffect(() => {
    const win = usableWindow();
    const state = model.current;
    if (win === null || state === null) return;
    const view = latest.current.view;
    if (sameView(view, state.current)) return;
    const plan = historyPlan(state, { type: 'view-changed', view });
    model.current = plan.state;
    for (const effect of plan.effects) run(win, effect);
  }, [signature]);
}
