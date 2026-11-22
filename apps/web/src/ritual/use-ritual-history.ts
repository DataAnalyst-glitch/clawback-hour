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

export interface RitualHistoryControl {
  /**
   * ui-final-polish R1.5 (task 3.3): calls history.back() when this load holds an earlier in-app entry, so the bar's
   * Back runs the popstate path of Phone_Back. Returns false when it did nothing and the caller uses its direct handler;
   * that handler's view change then calls history.replaceState and never pushState, so Back twice never moves forward.
   */
  readonly goBack: () => boolean;
}

export function useRitualHistory(options: RitualHistoryOptions): RitualHistoryControl {
  const model = useRef<HistoryModel | null>(null);
  if (model.current === null) model.current = initialHistoryModel(options.load, options.stepIds);
  const latest = useRef(options);
  latest.current = options;
  // Number of earlier in-app entries below the one on show. A first push without a replace sits on a foreign entry.
  const depth = useRef(0);
  // Set by goBack() when it found no earlier in-app entry: the next view change rewrites the entry, never pushes.
  const directBackArmed = useRef(false);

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
      depth.current = plan.show === null ? 0 : Math.max(0, depth.current - 1);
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
    // The bar's Back ran its direct handler: rewrite the entry on show and add none (depth stays as it is).
    const replaceOnly = directBackArmed.current;
    directBackArmed.current = false;
    const plan = historyPlan(state, { type: replaceOnly ? 'view-replaced' : 'view-changed', view });
    model.current = plan.state;
    if (!replaceOnly) {
      const replaced = plan.effects.some((effect) => effect.type === 'replace');
      if (plan.effects.length > 0) depth.current = replaced || state.pushed ? depth.current + 1 : 0;
      if (replaced) depth.current = 1;
    }
    for (const effect of plan.effects) run(win, effect);
  }, [signature]);

  return {
    goBack: () => {
      const win = usableWindow();
      const back = (win?.history as { back?: () => void } | undefined)?.back;
      if (win === null || depth.current <= 0 || typeof back !== 'function') {
        // The caller runs its direct handler next. Its view change uses replaceState only (owner decision 3).
        directBackArmed.current = win !== null;
        return false;
      }
      directBackArmed.current = false;
      back.call(win.history);
      return true;
    },
  };
}
