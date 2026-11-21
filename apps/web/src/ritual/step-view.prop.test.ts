// ui-calm-polish task 1.8 (R9.1, R9.2, R9.17, R9.18): Properties 10 and 11. Expected RED until task 3.9 (step-view.ts and
// step-stepper.tsx do not exist yet).
// Names the builder must follow (design.md Component 9 gives the helpers; these two are this test's choices):
//   - step-view.ts exports frontierIndex, maxViewIndex, shownIndex, stepBack, stepForward, reopen, stepStates and the
//     types StepState and StepViewInput, exactly as in the design.
//   - step-stepper.tsx exports StepStepper({ t, states, onOpen }); it is hook-free (the mini renderer calls it as a
//     plain function). Name text per dot: t('ritual.nav.step', { current: i + 1, total: n, state }) where state is
//     t('ritual.nav.state.done' | '.current' | '.notYet'). The name sits inside the dot's li (an li holds the button or span).
//   - The ol carries aria-label = t('ritual.nav.stepperLabel'). A done dot is a host `button` with an onClick that calls
//     onOpen(index). A current dot has aria-current="step". A not-yet dot has aria-disabled="true".
// Reference values are written here from the design rules, not copied from code: with a valid prefix of k completed
// steps out of n, the frontier is k, the highest shown index is min(k, n - 1), and only indexes below k are reopenable.
// Name text depends on catalog keys that arrive in task 3.16; the assertions compare against the translator output,
// and ui-calm-polish-nav-catalog.test.ts pins the English wording.
import { getPack, toMachineConfig } from '@clawback/packs';
import { createElement } from 'react';
import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { findAll, MiniRoot, textOf, type HostNode } from './mini-render.testkit';
import {
  frontierIndex,
  maxViewIndex,
  reopen,
  shownIndex,
  stepBack,
  stepForward,
  stepStates,
  type StepState,
  type StepViewInput,
} from './step-view';
import { StepStepper } from './step-stepper';

const T = createTranslator(CATALOGS, 'en');

const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const machine = toMachineConfig(loaded.value);
if (!machine.ok) throw new Error('the India pack has no machine config');
const IN_ORDER: readonly string[] = machine.value.steps.map((s) => s.id);

const ID_EDGE: readonly string[] = [
  '',
  '__proto__',
  'constructor',
  'toString',
  '\u{1F680}',
  '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41',
  'p'.repeat(5000),
];

const orderArb: fc.Arbitrary<readonly string[]> = fc.oneof(
  fc.constant(IN_ORDER),
  fc.uniqueArray(fc.oneof(fc.constantFrom(...ID_EDGE), fc.string({ maxLength: 8 })), {
    minLength: 1,
    maxLength: 8,
  }),
);

interface Case {
  readonly order: readonly string[];
  readonly k: number;
}
const caseArb: fc.Arbitrary<Case> = orderArb.chain((order) =>
  fc.integer({ min: 0, max: order.length }).map((k) => ({ order, k })),
);

function inputOf(c: Case): StepViewInput {
  return { stepIds: c.order, completed: c.order.slice(0, c.k), nextId: c.order[c.k] ?? null };
}

const indexArb: fc.Arbitrary<number> = fc.oneof(
  fc.constantFrom(-1, -0, 0, 1, 2, 5, 6, 7, 100, 0.5, -0.5, 2.5, NaN, Infinity, -Infinity),
  fc.integer({ min: -10, max: 20 }),
  fc.double({ noDefaultInfinity: false, noNaN: false }),
);
const pointerArb: fc.Arbitrary<number | null> = fc.oneof(fc.constant(null), indexArb);

type Op =
  | { readonly t: 'back' }
  | { readonly t: 'forward' }
  | { readonly t: 'reopen'; readonly index: number };
const opArb: fc.Arbitrary<Op> = fc.oneof(
  fc.constant<Op>({ t: 'back' }),
  fc.constant<Op>({ t: 'forward' }),
  indexArb.map<Op>((index) => ({ t: 'reopen', index })),
);

const FIXED: readonly Case[] = [
  { order: IN_ORDER, k: 0 },
  { order: IN_ORDER, k: 3 },
  { order: IN_ORDER, k: IN_ORDER.length },
  { order: ['__proto__'], k: 0 },
  { order: ['constructor', ''], k: 2 },
];

function checkSequence(c: Case, start: number | null, ops: readonly Op[]): void {
  const input = inputOf(c);
  const n = c.order.length;
  const maxView = Math.min(c.k, n - 1);
  expect(frontierIndex(input)).toBe(c.k);
  expect(maxViewIndex(input)).toBe(maxView);
  let pointer = start;
  for (const op of ops) {
    const shown = shownIndex(input, pointer);
    expect(Number.isInteger(shown)).toBe(true);
    expect(shown).toBeGreaterThanOrEqual(0);
    expect(shown).toBeLessThanOrEqual(maxView);
    if (op.t === 'back') {
      const back = stepBack(input, pointer);
      expect(back).toBe(Math.max(0, shown - 1));
      pointer = back;
    } else if (op.t === 'forward') {
      const forward = stepForward(input, pointer);
      if (shown + 1 >= c.k) expect(forward).toBeNull();
      else expect(forward).toBe(shown + 1);
      if (forward !== null) expect(forward).toBeLessThanOrEqual(c.k);
      pointer = forward;
    } else {
      const next = reopen(input, pointer, op.index);
      const reachable = Number.isInteger(op.index) && op.index >= 0 && op.index < c.k;
      if (reachable) expect(next === op.index).toBe(true);
      else expect(Object.is(next, pointer)).toBe(true);
      pointer = next;
    }
    const after = shownIndex(input, pointer);
    expect(Number.isInteger(after)).toBe(true);
    expect(after).toBeGreaterThanOrEqual(0);
    expect(after).toBeLessThanOrEqual(maxView);
  }
}

test('ui-calm-polish R9.1: Feature: ui-calm-polish, Property 10: the shown step stays inside the reachable range', () => {
  fc.assert(
    fc.property(caseArb, pointerArb, fc.array(opArb, { maxLength: 25 }), (c, start, ops) => {
      checkSequence(c, start, ops);
    }),
    fcConfig<[Case, number | null, Op[]]>({
      examples: FIXED.map((c): [Case, number | null, Op[]] => [c, null, []]),
    }),
  );
}, 60_000);

test('ui-calm-polish R9.17: a step that is not done yet can never be reopened (fixed examples)', () => {
  const input = inputOf({ order: IN_ORDER, k: 2 });
  for (const index of [2, 3, 5, 99, -1, NaN, Infinity, 1.5]) {
    expect(Object.is(reopen(input, null, index), null)).toBe(true);
    expect(Object.is(reopen(input, 1, index), 1)).toBe(true);
  }
  expect(reopen(input, null, 0)).toBe(0);
  expect(reopen(input, null, 1)).toBe(1);
});

test('ui-calm-polish R9.1: stepBack at the first step stays at 0 and stepForward at the frontier hands back control', () => {
  const input = inputOf({ order: IN_ORDER, k: 3 });
  expect(stepBack(input, 0)).toBe(0);
  expect(stepBack(input, null)).toBe(2);
  expect(stepForward(input, null)).toBeNull();
  expect(stepForward(input, 1)).toBe(2);
  expect(stepForward(input, 2)).toBeNull();
});

const STATE_KEY: Readonly<Record<StepState, string>> = {
  done: 'ritual.nav.state.done',
  current: 'ritual.nav.state.current',
  'not-yet': 'ritual.nav.state.notYet',
};

function renderStepper(states: readonly StepState[], opened: number[]): MiniRoot {
  const root = new MiniRoot(() =>
    createElement(StepStepper, {
      t: T,
      states,
      onOpen: (index: number) => {
        opened.push(index);
      },
    }),
  );
  root.mount();
  return root;
}

function hasOnClickBelow(node: HostNode): boolean {
  if (typeof node.props['onClick'] === 'function') return true;
  return findAll(node.children, (n) => typeof n.props['onClick'] === 'function').length > 0;
}

function checkStepper(c: Case, pointer: number | null): void {
  const input = inputOf(c);
  const n = c.order.length;
  const states = stepStates(input, pointer);
  const shown = shownIndex(input, pointer);
  expect(states).toHaveLength(n);
  expect(states.filter((s) => s === 'current')).toHaveLength(1);
  states.forEach((state, i) => {
    if (i === shown) expect(state).toBe('current');
    else expect(state).toBe(i < c.k ? 'done' : 'not-yet');
  });

  const opened: number[] = [];
  const root = renderStepper(states, opened);
  const lists = findAll(root.tree, (node) => node.tag === 'ol');
  expect(lists).toHaveLength(1);
  expect(lists[0]?.props['aria-label']).toBe(T('ritual.nav.stepperLabel'));
  const items = findAll(root.tree, (node) => node.tag === 'li');
  expect(items).toHaveLength(n);
  items.forEach((item, i) => {
    const state = states[i] ?? 'not-yet';
    const name = T('ritual.nav.step', {
      current: i + 1,
      total: n,
      state: T(STATE_KEY[state]),
    });
    expect(textOf(item)).toContain(name);
    const buttons = findAll(item.children, (node) => node.tag === 'button');
    if (state === 'done') {
      expect(buttons).toHaveLength(1);
      expect(typeof buttons[0]?.props['onClick']).toBe('function');
    } else {
      expect(buttons).toHaveLength(0);
      expect(hasOnClickBelow(item)).toBe(false);
    }
    const current = findAll(item.children, (node) => node.props['aria-current'] === 'step');
    expect(current).toHaveLength(state === 'current' ? 1 : 0);
    if (state === 'not-yet') {
      expect(findAll(item.children, (node) => node.props['aria-disabled'] === 'true')).toHaveLength(
        1,
      );
    }
  });
  expect(findAll(root.tree, (node) => node.props['aria-current'] === 'step')).toHaveLength(1);

  items.forEach((item, i) => {
    if (states[i] !== 'done') return;
    const handler = findAll(item.children, (node) => node.tag === 'button')[0]?.props['onClick'];
    root.act(() => {
      (handler as () => void)();
    });
  });
  expect(opened).toEqual(states.flatMap((s, i) => (s === 'done' ? [i] : [])));
}

test('ui-calm-polish R9.2: Feature: ui-calm-polish, Property 11: stepper states are consistent with the case', () => {
  fc.assert(
    fc.property(caseArb, pointerArb, (c, pointer) => {
      checkStepper(c, pointer);
    }),
    fcConfig<[Case, number | null]>({
      examples: FIXED.map((c): [Case, number | null] => [c, null]),
    }),
  );
}, 60_000);

test('ui-calm-polish R9.18: the stepper count comes from the states, not from a literal 6', () => {
  for (const n of [1, 2, 9]) {
    const states: StepState[] = Array.from({ length: n }, (_, i) =>
      i === 0 ? 'current' : 'not-yet',
    );
    const root = renderStepper(states, []);
    expect(findAll(root.tree, (node) => node.tag === 'li')).toHaveLength(n);
  }
});

test('ui-calm-polish R9.2: no steps gives no states (empty array edge)', () => {
  expect(stepStates({ stepIds: [], completed: [], nextId: null }, null)).toEqual([]);
});
