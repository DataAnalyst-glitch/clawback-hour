// ui-calm-polish task 1.8 (R9.1, R9.6, R9.10, R9.16): Properties 12 and 15. Expected RED until tasks 3.9 and 3.10
// (step-view.ts is missing; StepScreen has no Back, Continue or Skip yet).
// Names the builder must follow (design.md leaves the StepScreen props open; this test picks them):
//   StepScreen props = ScreenProps & { step, reopened?: boolean, onBack?: () => void, onForward?: () => void,
//   onOpenCard?: () => void }.
//   - Back button (label ritual.nav.back): shown only when onBack is given (the owner passes it for step 2 and later).
//   - reopened === true: the primary button reads ritual.nav.forward ("Continue"), calls onForward, and never sends
//     completeStep. The line ritual.nav.reopened shows under the heading.
//   - Skip button (label ritual.nav.skip): shown only when !step.critical AND onOpenCard is given. It calls onOpenCard
//     and sends no command.
// The real StepScreen runs inside the stand-in renderer (effects off: the bodies need a browser for them).
// Reference lists are written here: only the last step of the IN order (portal-complaint) is optional.
import { toMachineConfig, getPack } from '@clawback/packs';
import { createElement } from 'react';
import * as fc from 'fast-check';
import { afterEach, expect, test, vi } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { buttonsLabelled, MiniRoot } from './mini-render.testkit';
import { buildContext } from './ritual-context';
import {
  restoreSession,
  sessionView,
  startSession,
  step,
  type Command,
  type Session,
} from './session';
import { StepScreen } from './step-screen';
import { frontierIndex, reopen, shownIndex, stepBack, stepForward } from './step-view';

vi.mock('react', async (importOriginal) => {
  const kit = await import('./mini-render.testkit');
  return kit.withMiniHooks(await importOriginal<typeof import('react')>());
});

const EN = CATALOGS.en;
const built = buildContext();
if (!built.ok) throw new Error('the bundled India pack did not load');
const CONTEXT = built.value;
const loaded = getPack('IN');
if (!loaded.ok) throw new Error('the bundled India pack did not load');
const machine = toMachineConfig(loaded.value);
if (!machine.ok) throw new Error('the India pack has no machine config');
const STEPS = machine.value.steps;
const IDS = STEPS.map((s) => s.id);
const OPTIONAL_IDS: readonly string[] = ['portal-complaint'];

function text(key: string): string {
  const value = EN[key];
  if (value === undefined || value.trim() === '') throw new Error(`missing catalog key ${key}`);
  return value;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubBrowser(): void {
  vi.stubGlobal('window', {});
  vi.stubGlobal('document', {
    visibilityState: 'visible',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    documentElement: { setAttribute: () => undefined },
  });
}

const NOISE_VALUES: readonly string[] = [
  '',
  '5000',
  '__proto__',
  'constructor',
  '\u{1F680}',
  '\u0C24\u0C46',
  '9'.repeat(5000),
];

function build(k: number, noise: readonly string[]): Session {
  let session = step(startSession(CONTEXT.init), { type: 'open' }, 1000);
  noise.forEach((value, i) => {
    session = step(session, { type: 'enterField', key: 'amount', value }, 1100 + i);
  });
  session = step(session, { type: 'dismissError' }, 1500);
  for (let i = 0; i < k; i += 1) {
    const next = sessionView(session).next;
    if (next === null) break;
    session = step(session, { type: 'completeStep', stepId: next.id }, 2000 + i);
  }
  return session;
}

interface Spies {
  readonly sent: Command[];
  forward: number;
  back: number;
  card: number;
}

function renderStep(
  session: Session,
  stepIndex: number,
  options: { readonly reopened: boolean; readonly withBack: boolean; readonly withCard: boolean },
): { readonly root: MiniRoot; readonly spies: Spies } {
  stubBrowser();
  const def = STEPS[stepIndex];
  if (def === undefined) throw new Error('step index out of range');
  const spies: Spies = { sent: [], forward: 0, back: 0, card: 0 };
  const root = new MiniRoot(
    () =>
      createElement(StepScreen, {
        t: createTranslator(CATALOGS, 'en'),
        locale: 'en',
        pack: CONTEXT.pack,
        view: sessionView(session),
        send: (command: Command) => {
          spies.sent.push(command);
        },
        step: def,
        reopened: options.reopened,
        onForward: () => {
          spies.forward += 1;
        },
        ...(options.withBack
          ? {
              onBack: () => {
                spies.back += 1;
              },
            }
          : {}),
        ...(options.withCard
          ? {
              onOpenCard: () => {
                spies.card += 1;
              },
            }
          : {}),
      }),
    { effectsFor: () => false },
  );
  root.mount();
  return { root, spies };
}

function press(root: MiniRoot, label: string): void {
  const found = buttonsLabelled(root, label);
  expect(found).toHaveLength(1);
  const handler = found[0]?.props['onClick'];
  expect(typeof handler).toBe('function');
  root.act(() => {
    (handler as () => void)();
  });
}

type Op =
  | { readonly t: 'back' }
  | { readonly t: 'forward' }
  | { readonly t: 'reopen'; readonly index: number }
  | { readonly t: 'skip' };
const opArb: fc.Arbitrary<Op> = fc.oneof(
  fc.constant<Op>({ t: 'back' }),
  fc.constant<Op>({ t: 'forward' }),
  fc.constant<Op>({ t: 'skip' }),
  fc
    .oneof(fc.integer({ min: -3, max: 9 }), fc.constantFrom(NaN, Infinity, -Infinity, -0, 0.5))
    .map<Op>((index) => ({ t: 'reopen', index })),
);

function runOps(session: Session, ops: readonly Op[]): void {
  const log = structuredClone(session.log);
  const details = structuredClone(session.details);
  const before = sessionView(session);
  const input = {
    stepIds: IDS,
    completed: before.completedSteps,
    nextId: before.next?.id ?? null,
  };
  let pointer: number | null = null;
  const allSent: Command[] = [];
  for (const op of ops) {
    const shown = shownIndex(input, pointer);
    if (op.t === 'back') pointer = stepBack(input, pointer);
    else if (op.t === 'forward') pointer = stepForward(input, pointer);
    else if (op.t === 'reopen') pointer = reopen(input, pointer, op.index);
    else {
      const def = STEPS[shown];
      if (def !== undefined && !def.critical && shown === frontierIndex(input)) {
        const { root, spies } = renderStep(session, shown, {
          reopened: false,
          withBack: shown > 0,
          withCard: true,
        });
        press(root, text('ritual.nav.skip'));
        expect(spies.card).toBe(1);
        allSent.push(...spies.sent);
      }
    }
    const now = shownIndex(input, pointer);
    if (now < frontierIndex(input)) {
      // A reopened (done) step: pressing Continue must not send a command.
      const { root, spies } = renderStep(session, now, {
        reopened: true,
        withBack: now > 0,
        withCard: false,
      });
      press(root, text('ritual.nav.forward'));
      expect(spies.forward).toBe(1);
      allSent.push(...spies.sent);
    }
  }
  expect(allSent).toEqual([]);
  expect(session.log).toStrictEqual(log);
  expect(session.details).toStrictEqual(details);
  const after = sessionView(session);
  expect(after.completedSteps).toStrictEqual(before.completedSteps);
  for (const id of before.completedSteps) expect(after.completedSteps).toContain(id);
  const restored = restoreSession(CONTEXT.init, session.log);
  expect(restored.ok).toBe(true);
  if (restored.ok) {
    expect(sessionView(restored.value).completedSteps).toStrictEqual(before.completedSteps);
    expect(sessionView(restored.value).next?.id ?? null).toBe(before.next?.id ?? null);
    expect(sessionView(restored.value).bound).toBe(before.bound);
  }
}

test('ui-calm-polish R9.1: Feature: ui-calm-polish, Property 12: navigation never changes the case', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: IDS.length }),
      fc.array(fc.constantFrom(...NOISE_VALUES), { maxLength: 3 }),
      fc.array(opArb, { maxLength: 8 }),
      (k, noise, ops) => {
        runOps(build(k, noise), ops);
      },
    ),
    fcConfig<[number, string[], Op[]]>({
      examples: [
        [0, [], [{ t: 'back' }, { t: 'forward' }]],
        [3, ['5000'], [{ t: 'back' }, { t: 'reopen', index: 1 }, { t: 'forward' }]],
        [IDS.length, [], [{ t: 'reopen', index: IDS.length - 1 }, { t: 'skip' }]],
        [IDS.length - 1, ['__proto__'], [{ t: 'skip' }, { t: 'reopen', index: NaN }]],
      ],
    }),
  );
}, 120_000);

test('ui-calm-polish R9.16: Feature: ui-calm-polish, Property 15: Skip never completes the optional step', () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: IDS.length - 1 }),
      fc.array(fc.constantFrom(...NOISE_VALUES), { maxLength: 2 }),
      (k, noise) => {
        const session = build(k, noise);
        const view = sessionView(session);
        const next = view.next;
        if (next === null) throw new Error('the fixture has no next step');
        const log = structuredClone(session.log);
        const optional = OPTIONAL_IDS.includes(next.id);
        const { root, spies } = renderStep(
          session,
          STEPS.findIndex((s) => s.id === next.id),
          {
            reopened: false,
            withBack: k > 0,
            withCard: true,
          },
        );
        const skips = buttonsLabelled(root, text('ritual.nav.skip'));
        if (!optional) {
          expect(next.critical).toBe(true);
          expect(skips).toHaveLength(0);
          return;
        }
        expect(next.critical).toBe(false);
        expect(skips).toHaveLength(1);
        press(root, text('ritual.nav.skip'));
        expect(spies.card).toBe(1);
        expect(spies.sent).toEqual([]);
        expect(session.log).toStrictEqual(log);
        expect(sessionView(session).completedSteps).not.toContain(next.id);
        expect(sessionView(session).next?.id).toBe(next.id);
      },
    ),
    fcConfig<[number, string[]]>({
      examples: [
        [0, []],
        [IDS.length - 1, []],
        [IDS.length - 2, ['__proto__']],
      ],
    }),
  );
}, 120_000);

test('ui-calm-polish R9.16: the optional step is the last IN step and the only one (reference list check)', () => {
  expect(STEPS.filter((s) => !s.critical).map((s) => s.id)).toEqual(OPTIONAL_IDS);
  expect(IDS[IDS.length - 1]).toBe('portal-complaint');
});
