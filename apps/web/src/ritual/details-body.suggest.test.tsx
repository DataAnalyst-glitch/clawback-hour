// confirm-flow-silent-drop R2.1: a value the helper suggests is unconfirmed until the person taps "This is correct"
// in that field's group. Tested from the outside through the DetailsBody screen, with a fake model port.
// No DOM library exists in this project, so the test uses the same tiny stand-in for React's useState, useRef and
// useEffect as details-body.consent.test.tsx. The button is found inside the field's own group (the wrapper that
// holds that field's input), never by a guessed aria label.
// Assumptions, not checked in this session (the files were not read):
//  - the detail keys are 'amount' and 'reference' (DETAIL_KEYS in ./details was not read);
//  - the answer the fake port returns is accepted by runExtraction as a proposal (extraction-port.ts was not read).
// The catalogs (en) are used, so the texts are checked as the user sees them.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { getPack, toMachineConfig } from '@clawback/packs';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { DETAIL_KEYS } from './details';
import { DetailsBody } from './details-body';
import type { ScreenProps } from './screen-props';
import { sessionView, startSession, step } from './session';

// ---- the hook stand-in ---------------------------------------------------------------------------------------

const hooks = vi.hoisted(() => {
  const state = {
    slots: [] as unknown[],
    index: 0,
    pendingEffects: [] as (() => void)[],
    rerender: (): void => undefined,
  };
  const useState = (initial: unknown) => {
    const at = state.index;
    state.index += 1;
    if (!(at in state.slots)) {
      state.slots[at] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
    }
    const set = (next: unknown): void => {
      const value =
        typeof next === 'function' ? (next as (old: unknown) => unknown)(state.slots[at]) : next;
      if (Object.is(value, state.slots[at])) return;
      state.slots[at] = value;
      state.rerender();
    };
    return [state.slots[at], set] as const;
  };
  const useRef = (initial: unknown) => {
    const at = state.index;
    state.index += 1;
    if (!(at in state.slots)) state.slots[at] = { current: initial };
    return state.slots[at] as { current: unknown };
  };
  const useEffect = (effect: () => unknown, deps?: readonly unknown[]) => {
    const at = state.index;
    state.index += 1;
    const previous = state.slots[at] as { deps: readonly unknown[] | undefined } | undefined;
    const changed =
      previous === undefined ||
      deps === undefined ||
      previous.deps === undefined ||
      deps.length !== previous.deps.length ||
      deps.some((value, k) => !Object.is(value, previous.deps?.[k]));
    state.slots[at] = { deps };
    if (changed) state.pendingEffects.push(() => void effect());
  };
  const reset = (): void => {
    state.slots = [];
    state.index = 0;
    state.pendingEffects = [];
    state.rerender = () => undefined;
  };
  return { state, useState, useRef, useEffect, reset };
});

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useState: hooks.useState,
    useRef: hooks.useRef,
    useEffect: hooks.useEffect,
  };
});

// DetailsBody is called as a plain function here, so React's useContext has no dispatcher. The announcer
// (ui-calm-polish R6.6, task 3.7) is replaced by a no-op; these tests do not check announcements.
vi.mock('../a11y/announcer', () => ({ useAnnounce: () => () => undefined }));

// ---- the fake model port ---------------------------------------------------------------------------------------

const ports = vi.hoisted(() => ({ portFor: vi.fn(), grantCloudConsent: vi.fn() }));

vi.mock('./ai-ports', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./ai-ports')>();
  return { ...actual, portFor: ports.portFor, grantCloudConsent: ports.grantCloudConsent };
});

/** The one suggested value the fake port returns. Synthetic. */
const SUGGESTION = { amount: '4500' };

function installFakePort(): void {
  ports.portFor.mockImplementation(() => ({
    extract: (): Promise<unknown> => Promise.resolve(SUGGESTION),
  }));
  ports.grantCloudConsent.mockImplementation(() => Promise.resolve());
}

// ---- a tiny view of the rendered tree -------------------------------------------------------------------------

interface El {
  readonly type: unknown;
  readonly props: Record<string, unknown>;
}

function isEl(node: unknown): node is El {
  return typeof node === 'object' && node !== null && 'type' in node && 'props' in node;
}

function kids(node: unknown): unknown[] {
  if (!isEl(node)) return [];
  const children = node.props['children'];
  if (children === undefined || children === null) return [];
  return Array.isArray(children) ? (children.flat(Infinity) as unknown[]) : [children];
}

function allElements(node: unknown): El[] {
  const out: El[] = [];
  const visit = (current: unknown): void => {
    if (!isEl(current)) return;
    out.push(current);
    for (const child of kids(current)) visit(child);
  };
  visit(node);
  return out;
}

function textOf(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  return kids(node).map(textOf).join('');
}

type FieldStatus = 'edited' | 'proposed' | 'confirmed';
type Details = Record<string, { value: string; status: FieldStatus; unverified?: true }>;

const screen: { tree: unknown; props: ScreenProps } = {
  tree: null,
  props: {} as ScreenProps,
};
const sent: { type: string; key?: string; value?: string }[] = [];

function render(): void {
  hooks.state.index = 0;
  hooks.state.pendingEffects = [];
  screen.tree = DetailsBody(screen.props);
  const effects = hooks.state.pendingEffects;
  hooks.state.pendingEffects = [];
  for (const run of effects) run();
}

function mount(details: Details = {}): void {
  hooks.reset();
  sent.length = 0;
  const locale = 'en' as const;
  screen.props = {
    t: createTranslator(CATALOGS, locale),
    locale,
    view: { details } as unknown as ScreenProps['view'],
    // The merged screen reads pack.refFormats (ui-calm-polish task 3.7); an empty list means no digit rule.
    pack: { refFormats: [] } as unknown as ScreenProps['pack'],
    send: (command: unknown) => {
      sent.push(command as { type: string; key?: string; value?: string });
    },
  } satisfies ScreenProps;
  hooks.state.rerender = render;
  render();
}

/** Replaces the view the parent holds, as the parent does after a command, then re-renders. */
function setDetails(details: Details): void {
  screen.props = { ...screen.props, view: { details } as unknown as ScreenProps['view'] };
  render();
}

const t = (key: string): string => screen.props.t(key);

/** The wrapper that holds one field's input. Found by what it contains, not by a class name. */
function fieldGroup(key: string): El | undefined {
  return allElements(screen.tree).find(
    (element) =>
      element.type === 'div' &&
      kids(element).some((child) => isEl(child) && child.props['id'] === `field-${key}`),
  );
}

function groupButton(key: string, label: string): El | undefined {
  const group = fieldGroup(key);
  if (group === undefined) return undefined;
  return allElements(group).find(
    (element) => element.type === 'button' && textOf(element) === label,
  );
}

function groupParagraphTexts(key: string): string[] {
  const group = fieldGroup(key);
  if (group === undefined) return [];
  return allElements(group)
    .filter((element) => element.type === 'p')
    .map(textOf);
}

async function settle(): Promise<void> {
  for (let i = 0; i < 3; i += 1) await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

/** Clicks like a browser: a disabled or missing button does nothing. Returns whether a click happened. */
async function click(button: El | undefined): Promise<boolean> {
  if (button === undefined || button.props['disabled'] === true) return false;
  (button.props['onClick'] as () => void)();
  await settle();
  return true;
}

// ---- tests ------------------------------------------------------------------------------------------------------

const DETAILS_SUGGESTED: Details = {
  amount: { value: '4500', status: 'proposed' },
  reference: { value: '912345678901', status: 'proposed' },
};

beforeEach(() => {
  hooks.reset();
  ports.portFor.mockReset();
  ports.grantCloudConsent.mockReset();
  installFakePort();
  vi.stubGlobal('window', { location: { search: '' } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('confirm-flow-silent-drop R2.1: a suggested value is unconfirmed until the person confirms it', () => {
  test('confirm-flow-silent-drop R2.1: a value from the model port is sent as a proposal, and the screen does not confirm it', async () => {
    mount();
    const box = allElements(screen.tree).find((element) => element.type === 'textarea');
    expect(box).toBeDefined();
    (box?.props['onChange'] as (event: { target: { value: string } }) => void)({
      target: { value: 'Synthetic message: paid 4500 by UPI' },
    });
    const extract = allElements(screen.tree).find(
      (element) => element.type === 'button' && textOf(element) === t('ritual.details.extract'),
    );
    expect(await click(extract)).toBe(true);
    expect(ports.portFor).toHaveBeenCalledTimes(1);
    expect(sent.map((command) => command.type)).toEqual(['proposeFields']);
    expect(sent.some((command) => command.type === 'confirmField')).toBe(false);
  });

  test('confirm-flow-silent-drop R2.1: a suggested value shows "Suggested. Please check it." and no confirmed text', () => {
    mount(DETAILS_SUGGESTED);
    expect(t('ritual.details.proposed')).toBe('Suggested. Please check it.');
    expect(groupParagraphTexts('amount')).toContain('Suggested. Please check it.');
    expect(groupParagraphTexts('reference')).toContain('Suggested. Please check it.');
    expect(groupParagraphTexts('amount')).not.toContain(t('ritual.details.confirmed'));
    expect(sent).toHaveLength(0);
  });

  test('confirm-flow-silent-drop R2.1: "This is correct" inside the amount group confirms only the amount', async () => {
    mount(DETAILS_SUGGESTED);
    expect(t('ritual.details.confirm')).toBe('This is correct');
    expect(await click(groupButton('amount', t('ritual.details.confirm')))).toBe(true);
    expect(sent).toEqual([{ type: 'confirmField', key: 'amount', value: '4500' }]);
    expect(groupButton('reference', t('ritual.details.confirm'))).toBeDefined();
  });

  test('confirm-flow-silent-drop R2.1: the value is confirmed only after the parent state says so, not on render', () => {
    mount(DETAILS_SUGGESTED);
    expect(sent).toHaveLength(0);
    expect(groupButton('amount', t('ritual.details.confirm'))).toBeDefined();

    setDetails({
      amount: { value: '4500', status: 'confirmed' },
      reference: { value: '912345678901', status: 'proposed' },
    });

    expect(groupParagraphTexts('amount')).toContain(t('ritual.details.confirmed'));
    expect(groupParagraphTexts('amount')).not.toContain('Suggested. Please check it.');
    expect(groupButton('amount', t('ritual.details.confirm'))).toBeUndefined();
    expect(groupParagraphTexts('reference')).toContain('Suggested. Please check it.');
    expect(sent).toHaveLength(0);
  });
});

// ---- ui-calm-polish: the merged details screen (no mode prop) ----

function inputOf(key: string): El | undefined {
  return allElements(screen.tree).find(
    (element) => element.type === 'input' && element.props['id'] === `field-${key}`,
  );
}

describe('ui-calm-polish R2.2: the merged screen keeps everything the two old screens showed', () => {
  test('ui-calm-polish R2.2: all seven fields, the describe box and the extract button show with no values', () => {
    mount();
    expect(DETAIL_KEYS).toHaveLength(7);
    for (const key of DETAIL_KEYS) expect(inputOf(key), key).toBeDefined();
    expect(allElements(screen.tree).some((e) => e.type === 'textarea')).toBe(true);
    expect(textOf(screen.tree)).toContain(t('ritual.details.extract'));
    expect(textOf(screen.tree)).not.toContain(t('ritual.confirm.empty'));
    expect(
      allElements(screen.tree).some(
        (e) => e.type === 'button' && textOf(e) === t('ritual.details.confirm'),
      ),
    ).toBe(false);
  });

  test('ui-calm-polish R2.2: the rupee line, the suggested hint and the unverified note show on the one screen', () => {
    mount({
      amount: { value: '4500', status: 'proposed' },
      reference: { value: 'AB-12-cd', status: 'confirmed', unverified: true },
    });
    const rupees = new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(4500);
    expect(groupParagraphTexts('amount')).toContain(rupees);
    expect(groupParagraphTexts('amount')).toContain(t('ritual.details.proposed'));
    expect(groupParagraphTexts('reference')).toContain(t('ritual.details.unverified'));
    expect(groupParagraphTexts('reference')).toContain(t('ritual.details.confirmed'));
  });
});

describe('ui-calm-polish R2.4: tapping "This is correct" confirms the suggested value', () => {
  test('ui-calm-polish R2.4: the tap sends one confirmField, and the confirmed state replaces the button', async () => {
    mount(DETAILS_SUGGESTED);
    expect(await click(groupButton('reference', t('ritual.details.confirm')))).toBe(true);
    expect(sent).toEqual([{ type: 'confirmField', key: 'reference', value: '912345678901' }]);
    setDetails({
      amount: { value: '4500', status: 'proposed' },
      reference: { value: '912345678901', status: 'confirmed' },
    });
    expect(groupButton('reference', t('ritual.details.confirm'))).toBeUndefined();
    expect(groupParagraphTexts('reference')).toContain(t('ritual.details.confirmed'));
    expect(groupButton('amount', t('ritual.details.confirm'))).toBeDefined();
  });
});

describe('ui-calm-polish R2.5 (D132): a typed value is confirmed on entry', () => {
  test('ui-calm-polish R2.5: typing sends enterField, and no "This is correct" button is needed', () => {
    mount();
    const onChange = inputOf('bankOrApp')?.props['onChange'] as (e: {
      target: { value: string };
    }) => void;
    onChange({ target: { value: 'Example Bank' } });
    expect(sent).toEqual([{ type: 'enterField', key: 'bankOrApp', value: 'Example Bank' }]);
    expect(sent.some((c) => c.type === 'confirmField')).toBe(false);
  });

  test('ui-calm-polish R2.5: the session confirms an entered value at once', () => {
    const pack = getPack('IN');
    if (!pack.ok) throw new Error('IN pack must load');
    const machine = toMachineConfig(pack.value);
    if (!machine.ok) throw new Error('IN machine config must build');
    const init = {
      config: machine.value,
      formats: pack.value.refFormats,
      country: 'IN',
      packVersion: pack.value.meta.version,
    } as const;
    const opened = step(startSession(init), { type: 'open' }, 1_700_000_000_000);
    const entered = step(
      opened,
      { type: 'enterField', key: 'bankOrApp', value: 'Example Bank' },
      1_700_000_000_010,
    );
    expect(entered.error).toBeUndefined();
    expect(sessionView(entered).details.bankOrApp).toEqual({
      value: 'Example Bank',
      status: 'confirmed',
    });
  });
});
