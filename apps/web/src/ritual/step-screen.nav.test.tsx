// ui-calm-polish task 1.8 (R9.1, R9.6, R9.10, R9.16): Back, Continue and Skip on the real StepScreen. Expected RED until
// task 3.10. Prop names are the ones recorded in step-nav.model.prop.test.ts:
//   StepScreen props = ScreenProps & { step, reopened?, onBack?, onForward?, onOpenCard? }
//   Back (ritual.nav.back) only when onBack is given; reopened: "Continue" (ritual.nav.forward) instead of "Done"
//   (ritual.step.done), shows ritual.nav.reopened, sends no completeStep; Skip (ritual.nav.skip) only for an optional
//   step when onOpenCard is given, sends no command.
// The real StepScreen runs in the stand-in renderer (ritual/mini-render.testkit.ts); effects are off.
import { toMachineConfig, getPack } from '@clawback/packs';
import { createElement } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { allText, buttonsLabelled, MiniRoot } from './mini-render.testkit';
import { buildContext } from './ritual-context';
import { sessionView, startSession, step, type Command, type Session } from './session';
import { StepScreen } from './step-screen';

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
const LAST = STEPS.length - 1;

function text(key: string): string {
  const value = EN[key];
  if (value === undefined || value.trim() === '') throw new Error(`missing catalog key ${key}`);
  return value;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

function sessionAt(k: number): Session {
  let session = step(startSession(CONTEXT.init), { type: 'open' }, 1000);
  for (let i = 0; i < k; i += 1) {
    const next = sessionView(session).next;
    if (next === null) break;
    session = step(session, { type: 'completeStep', stepId: next.id }, 2000 + i);
  }
  return session;
}

interface Spies {
  readonly sent: Command[];
  back: number;
  forward: number;
  card: number;
}

function render(
  index: number,
  over: { reopened?: boolean; onBack?: boolean; onOpenCard?: boolean; k?: number } = {},
): { root: MiniRoot; spies: Spies } {
  vi.stubGlobal('window', {});
  vi.stubGlobal('document', {
    visibilityState: 'visible',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    documentElement: { setAttribute: () => undefined },
  });
  const def = STEPS[index];
  if (def === undefined) throw new Error('step index out of range');
  const session = sessionAt(over.k ?? index);
  const spies: Spies = { sent: [], back: 0, forward: 0, card: 0 };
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
        ...(over.reopened === undefined ? {} : { reopened: over.reopened }),
        onForward: () => {
          spies.forward += 1;
        },
        ...(over.onBack === true
          ? {
              onBack: () => {
                spies.back += 1;
              },
            }
          : {}),
        ...(over.onOpenCard === true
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

test('ui-calm-polish R9.1: step 1 has no Back button', () => {
  const { root } = render(0);
  expect(buttonsLabelled(root, text('ritual.nav.back'))).toHaveLength(0);
});

// ui-final-polish task 1.9 (R1.1, design C1): Back moved to the top bar (nav.top-bar, named by ritual.nav.back),
// so StepScreen itself draws no Back button, even when an onBack handler is passed. The Back behaviour (no command,
// same landing as Phone_Back) is covered through the real HeroApp in hero-app.home.test.tsx.
test('ui-final-polish R1.1: no step shows an in-screen Back button; Back is in the top bar', () => {
  for (const index of [0, 1, 3, LAST]) {
    const { root, spies } = render(index, { onBack: true });
    expect(
      buttonsLabelled(root, text('ritual.nav.back')),
      `step ${String(index + 1)}`,
    ).toHaveLength(0);
    expect(spies.back).toBe(0);
    expect(spies.sent).toEqual([]);
  }
});

test('ui-calm-polish R9.10: a reopened step shows "Continue", not "Done", and sends no completeStep', () => {
  const { root, spies } = render(1, { reopened: true, onBack: true, k: 3 });
  expect(buttonsLabelled(root, text('ritual.step.done'))).toHaveLength(0);
  expect(allText(root)).toContain(text('ritual.nav.reopened'));
  press(root, text('ritual.nav.forward'));
  expect(spies.forward).toBe(1);
  expect(spies.sent).toEqual([]);
});

test('ui-calm-polish R9.10: a step that is not reopened shows "Done" and no "Continue"', () => {
  const { root } = render(1);
  expect(buttonsLabelled(root, text('ritual.step.done'))).toHaveLength(1);
  expect(buttonsLabelled(root, text('ritual.nav.forward'))).toHaveLength(0);
  expect(allText(root)).not.toContain(text('ritual.nav.reopened'));
});

test('ui-calm-polish R9.16: Skip shows only on the optional step, sends no command and calls onOpenCard', () => {
  const { root, spies } = render(LAST, { onOpenCard: true, onBack: true });
  press(root, text('ritual.nav.skip'));
  expect(spies.card).toBe(1);
  expect(spies.sent).toEqual([]);
  expect(buttonsLabelled(root, text('ritual.step.done'))).toHaveLength(1);
});

test('ui-calm-polish R9.6: no step before the optional one has a Skip button', () => {
  for (let index = 0; index < LAST; index += 1) {
    const { root } = render(index, { onOpenCard: true, onBack: index > 0 });
    expect(
      buttonsLabelled(root, text('ritual.nav.skip')),
      `step ${String(index + 1)}`,
    ).toHaveLength(0);
  }
});
