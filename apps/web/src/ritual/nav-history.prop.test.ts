// ui-calm-polish task 1.8 (R9.3, R9.11): Property 13. Expected RED until task 3.9 (nav-history.ts does not exist).
// design.md names historyPlan(state, event), the effects `replace` and `push`, and HistoryEntry { cb: 1, load, key }.
// It leaves the exact shapes open, so this test fixes them (the builder follows this header):
//   export type NavView =
//     | { kind: 'before' }                                  // Gate, Check, start screen, Resume_Choice
//     | { kind: 'step'; index: number; id: string }         // index 0 is step 1
//     | { kind: 'after'; name: 'finale' | 'card' | 'packet' | 'seal' };
//   export interface HistoryEntry { cb: 1; load: string; key: string }   // key: `step:<id>`, or the after-name
//   export type HistoryEffect = { type: 'replace'; entry: HistoryEntry } | { type: 'push'; entry: HistoryEntry };
//   export type HistoryEvent =
//     | { type: 'view-changed'; view: NavView }
//     | { type: 'popped'; entry: unknown; maxIndex: number };  // entry is the raw history.state; maxIndex = maxViewIndex
//   export function initialHistoryModel(load: string, stepIds: readonly string[]): HistoryModel;  // starts on view 'before'
//   export function historyPlan(state: HistoryModel, event: HistoryEvent):
//     { state: HistoryModel; effects: readonly HistoryEffect[]; show: NavView | null };
// show is the view the app must switch to after a pop (a step index is already clamped to [0, maxIndex]); null otherwise.
// A view-changed event with the view already on show is not sent by this test (the hook only reports changes).
// The reference model below is written from design.md Component 9 "The exact rule", not from code.
import { getPack, toMachineConfig } from '@clawback/packs';
import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import {
  historyPlan,
  initialHistoryModel,
  type HistoryEffect,
  type HistoryEntry,
  type HistoryModel,
  type NavView,
} from './nav-history';

const LOAD = 'load-A';
const OTHER_LOAD = 'load-B';
// The real IN order (6 steps after D138, 7 before it): read from the pack, never typed here.
const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const machine = toMachineConfig(loaded.value);
if (!machine.ok) throw new Error('the India pack has no machine config');
const IN_IDS: readonly string[] = machine.value.steps.map((s) => s.id);
function id(i: number): string {
  const found = IN_IDS[i];
  if (found === undefined) throw new Error('the India pack has too few steps');
  return found;
}
const ID_EDGE: readonly string[] = ['__proto__', 'constructor', '\u{1F680}', '', 'q'.repeat(3000)];
const AFTER = ['finale', 'card', 'packet', 'seal'] as const;

const idsArb: fc.Arbitrary<readonly string[]> = fc.oneof(
  fc.constant(IN_IDS),
  fc.uniqueArray(fc.oneof(fc.constantFrom(...ID_EDGE), fc.string({ maxLength: 6 })), {
    minLength: 1,
    maxLength: 7,
  }),
);

function viewsOf(ids: readonly string[]): readonly NavView[] {
  return [
    { kind: 'before' },
    ...ids.map((id, index): NavView => ({ kind: 'step', index, id })),
    ...AFTER.map((name): NavView => ({ kind: 'after', name })),
  ];
}
function keyOf(view: NavView): string | null {
  if (view.kind === 'before') return null;
  return view.kind === 'step' ? `step:${view.id}` : view.name;
}
function same(a: NavView, b: NavView): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

type Raw =
  | { readonly t: 'view'; readonly pick: number }
  | { readonly t: 'pop'; readonly kind: string; readonly pick: number; readonly maxPick: number };
const POP_KINDS = [
  'current',
  'earlier-load',
  'null',
  'undefined',
  'empty',
  'wrong-cb',
  'no-key',
  'unknown-key',
  'proto-key',
  'long-key',
  'number',
] as const;
const rawArb: fc.Arbitrary<Raw> = fc.oneof(
  fc.nat({ max: 40 }).map<Raw>((pick) => ({ t: 'view', pick })),
  fc
    .record({
      kind: fc.constantFrom(...POP_KINDS),
      pick: fc.nat({ max: 40 }),
      maxPick: fc.nat({ max: 40 }),
    })
    .map<Raw>((r) => ({ t: 'pop', ...r })),
);

function entryFor(kind: string, key: string): unknown {
  switch (kind) {
    case 'current':
      return { cb: 1, load: LOAD, key };
    case 'earlier-load':
      return { cb: 1, load: OTHER_LOAD, key };
    case 'null':
      return null;
    case 'undefined':
      return undefined;
    case 'empty':
      return {};
    case 'wrong-cb':
      return { cb: 2, load: LOAD, key };
    case 'no-key':
      return { cb: 1, load: LOAD };
    case 'unknown-key':
      return { cb: 1, load: LOAD, key: 'step:does-not-exist' };
    case 'proto-key':
      return { cb: 1, load: LOAD, key: '__proto__' };
    case 'long-key':
      return { cb: 1, load: LOAD, key: 'k'.repeat(10_000) };
    default:
      return 42;
  }
}

function check(ids: readonly string[], raws: readonly Raw[]): void {
  const views = viewsOf(ids);
  let model: HistoryModel = initialHistoryModel(LOAD, ids);
  let current: NavView = { kind: 'before' };
  let pushed = 0;
  let replaced = 0;
  let firstPushDone = false;

  for (const raw of raws) {
    if (raw.t === 'view') {
      const view = views[raw.pick % views.length];
      if (view === undefined || same(view, current)) continue;
      const before = structuredClone(model);
      const plan = historyPlan(model, { type: 'view-changed', view });
      // The model is pure: the same input gives the same output and leaves the old state untouched.
      expect(model).toStrictEqual(before);
      expect(historyPlan(model, { type: 'view-changed', view })).toStrictEqual(plan);
      expect(plan.show).toBeNull();
      for (const effect of plan.effects) expect(['replace', 'push']).toContain(effect.type);

      const key = keyOf(view);
      const entersHistory = key !== null && !(view.kind === 'step' && view.index === 0);
      if (!entersHistory) {
        expect(plan.effects).toEqual([]);
      } else {
        const pushes = plan.effects.filter((e) => e.type === 'push');
        const replaces = plan.effects.filter((e) => e.type === 'replace');
        expect(pushes).toHaveLength(1);
        expect(pushes[0]?.entry).toEqual({ cb: 1, load: LOAD, key });
        expect(plan.effects[plan.effects.length - 1]?.type).toBe('push');
        if (firstPushDone) {
          expect(replaces).toHaveLength(0);
        } else {
          expect(replaces.length).toBeLessThanOrEqual(1);
          const previousKey = keyOf(current);
          if (previousKey !== null) {
            expect(replaces).toHaveLength(1);
            expect(replaces[0]?.entry).toEqual({ cb: 1, load: LOAD, key: previousKey });
            expect(plan.effects[0]?.type).toBe('replace');
          }
        }
        firstPushDone = true;
        pushed += pushes.length;
        replaced += replaces.length;
      }
      model = plan.state;
      current = view;
    } else {
      const stepViews = views.filter((v) => v.kind === 'step' || v.kind === 'after');
      const target = stepViews[raw.pick % stepViews.length];
      const key = target === undefined ? 'x' : (keyOf(target) ?? 'x');
      const maxIndex = raw.maxPick % ids.length;
      const entry = entryFor(raw.kind, key);
      const plan = historyPlan(model, { type: 'popped', entry, maxIndex });
      expect(plan.effects).toEqual([]);
      const valid = raw.kind === 'current' && target !== undefined;
      if (!valid) {
        expect(plan.show).toBeNull();
        model = plan.state;
        continue;
      }
      if (target.kind === 'step') {
        const index = Math.min(target.index, maxIndex);
        expect(plan.show).toEqual({ kind: 'step', index, id: ids[index] });
        current = { kind: 'step', index, id: ids[index] ?? '' };
      } else {
        expect(plan.show).toEqual(target);
        current = target;
      }
      model = plan.state;
    }
  }
  // At most one replace per load, and never more pushes than screen changes that were reported.
  expect(replaced).toBeLessThanOrEqual(1);
  expect(pushed).toBeGreaterThanOrEqual(replaced);
}

test('ui-calm-polish R9.3: Feature: ui-calm-polish, Property 13: history adds entries only after step 1 and never intercepts the first screen', () => {
  fc.assert(
    fc.property(idsArb, fc.array(rawArb, { maxLength: 30 }), (ids, raws) => {
      check(ids, raws);
    }),
    fcConfig<[readonly string[], Raw[]]>({
      examples: [
        [IN_IDS, []],
        [
          IN_IDS,
          [
            { t: 'view', pick: 1 },
            { t: 'view', pick: 2 },
            { t: 'view', pick: 0 },
          ],
        ],
        [
          IN_IDS,
          [
            { t: 'view', pick: 2 },
            { t: 'view', pick: 3 },
            { t: 'pop', kind: 'current', pick: 0, maxPick: 5 },
            { t: 'pop', kind: 'earlier-load', pick: 3, maxPick: 5 },
          ],
        ],
        [
          ['__proto__'],
          [
            { t: 'view', pick: 1 },
            { t: 'pop', kind: 'proto-key', pick: 0, maxPick: 0 },
          ],
        ],
      ],
    }),
  );
}, 60_000);

test('ui-calm-polish R9.11: step 1 and the screens before the Ritual yield no effect (fixed example)', () => {
  let model = initialHistoryModel(LOAD, IN_IDS);
  for (const view of [
    { kind: 'before' },
    { kind: 'step', index: 0, id: id(0) },
    { kind: 'before' },
  ] as const) {
    const plan = historyPlan(model, { type: 'view-changed', view });
    expect(plan.effects).toEqual([]);
    expect(plan.show).toBeNull();
    model = plan.state;
  }
});

test('ui-calm-polish R9.11: the first push is preceded by one replace that tags step 1; later pushes have none (fixed example)', () => {
  let model = initialHistoryModel(LOAD, IN_IDS);
  const effects: HistoryEffect[] = [];
  const views: readonly NavView[] = [
    { kind: 'step', index: 0, id: id(0) },
    { kind: 'step', index: 1, id: id(1) },
    { kind: 'step', index: 2, id: id(2) },
    { kind: 'after', name: 'card' },
  ];
  for (const view of views) {
    const plan = historyPlan(model, { type: 'view-changed', view });
    effects.push(...plan.effects);
    model = plan.state;
  }
  const entry = (key: string): HistoryEntry => ({ cb: 1, load: LOAD, key });
  expect(effects).toEqual([
    { type: 'replace', entry: entry(`step:${id(0)}`) },
    { type: 'push', entry: entry(`step:${id(1)}`) },
    { type: 'push', entry: entry(`step:${id(2)}`) },
    { type: 'push', entry: entry('card') },
  ]);
});

test('ui-calm-polish R9.3: a pop to a current-load entry beyond the reachable range is clamped (fixed example)', () => {
  const model = initialHistoryModel(LOAD, IN_IDS);
  const plan = historyPlan(model, {
    type: 'popped',
    entry: { cb: 1, load: LOAD, key: `step:${id(4)}` },
    maxIndex: 2,
  });
  expect(plan.show).toEqual({ kind: 'step', index: 2, id: id(2) });
  expect(plan.effects).toEqual([]);
});
