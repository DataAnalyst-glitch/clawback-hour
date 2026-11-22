// ui-calm-polish R9.3, R9.11 (Component 9): pure model of the history rule. No I/O; the load id is passed in.
// Effects are `replace` and `push` only. Step 1 and the screens before the Ritual add no entry (owner decision:
// Phone_Back on the first screen is never intercepted). A pop to an earlier-load entry is ignored.
export type NavView =
  | { kind: 'before' }
  | { kind: 'step'; index: number; id: string }
  | { kind: 'after'; name: 'finale' | 'card' | 'packet' | 'seal' };

export interface HistoryEntry {
  cb: 1;
  load: string;
  key: string;
}

export type HistoryEffect =
  { type: 'replace'; entry: HistoryEntry } | { type: 'push'; entry: HistoryEntry };

export type HistoryEvent =
  | { type: 'view-changed'; view: NavView }
  // ui-final-polish R1.5 (owner decision 3): the top bar's Back ran the direct handler because no earlier in-app entry
  // exists. The entry on show is rewritten for the new view (replace only, never push), so Back twice never moves forward.
  | { type: 'view-replaced'; view: NavView }
  | { type: 'popped'; entry: unknown; maxIndex: number };

export interface HistoryModel {
  readonly load: string;
  readonly stepIds: readonly string[];
  /** True once this load has pushed an entry. */
  readonly pushed: boolean;
  /** The view the model believes is on show. */
  readonly current: NavView;
}

export interface HistoryPlan {
  readonly state: HistoryModel;
  readonly effects: readonly HistoryEffect[];
  readonly show: NavView | null;
}

const AFTER_NAMES = ['finale', 'card', 'packet', 'seal'] as const;
const STEP_PREFIX = 'step:';

export function initialHistoryModel(load: string, stepIds: readonly string[]): HistoryModel {
  return { load, stepIds, pushed: false, current: { kind: 'before' } };
}

/** The history key of a view; null for the views that never get an entry. */
function keyOf(view: NavView): string | null {
  if (view.kind === 'before') return null;
  return view.kind === 'step' ? `${STEP_PREFIX}${view.id}` : view.name;
}

/** A stable text for a view, used to tell whether the view changed. */
export function viewSignature(view: NavView): string {
  if (view.kind === 'before') return 'before';
  return view.kind === 'step' ? `step:${String(view.index)}:${view.id}` : `after:${view.name}`;
}

export function sameView(a: NavView, b: NavView): boolean {
  return viewSignature(a) === viewSignature(b);
}

function plainField(source: object, name: string): unknown {
  return Object.prototype.hasOwnProperty.call(source, name)
    ? (source as Record<string, unknown>)[name]
    : undefined;
}

function parsePop(state: HistoryModel, entry: unknown, maxIndex: number): NavView | null {
  if (typeof entry !== 'object' || entry === null) return null;
  if (plainField(entry, 'cb') !== 1) return null;
  if (plainField(entry, 'load') !== state.load) return null;
  const key = plainField(entry, 'key');
  if (typeof key !== 'string') return null;
  if (key.startsWith(STEP_PREFIX)) {
    const index = state.stepIds.indexOf(key.slice(STEP_PREFIX.length));
    if (index < 0) return null;
    const last = state.stepIds.length - 1;
    const cap = Number.isFinite(maxIndex)
      ? Math.min(last, Math.max(0, Math.floor(maxIndex)))
      : last;
    const clamped = Math.min(index, cap);
    const id = state.stepIds[clamped];
    return id === undefined ? null : { kind: 'step', index: clamped, id };
  }
  const name = AFTER_NAMES.find((n) => n === key);
  return name === undefined ? null : { kind: 'after', name };
}

export function historyPlan(state: HistoryModel, event: HistoryEvent): HistoryPlan {
  if (event.type === 'popped') {
    const show = parsePop(state, event.entry, event.maxIndex);
    if (show === null) return { state, effects: [], show: null };
    return { state: { ...state, current: show }, effects: [], show };
  }
  const view = event.view;
  const key = keyOf(view);
  if (event.type === 'view-replaced') {
    if (key === null) return { state: { ...state, current: view }, effects: [], show: null };
    return {
      state: { ...state, pushed: true, current: view },
      effects: [{ type: 'replace', entry: { cb: 1, load: state.load, key } }],
      show: null,
    };
  }
  const entersHistory = key !== null && !(view.kind === 'step' && view.index === 0);
  if (!entersHistory) {
    return { state: { ...state, current: view }, effects: [], show: null };
  }
  const effects: HistoryEffect[] = [];
  const previousKey = keyOf(state.current);
  if (!state.pushed && previousKey !== null) {
    effects.push({ type: 'replace', entry: { cb: 1, load: state.load, key: previousKey } });
  }
  effects.push({ type: 'push', entry: { cb: 1, load: state.load, key } });
  return { state: { ...state, pushed: true, current: view }, effects, show: null };
}
