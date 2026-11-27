// evidence-extractor R23.6 (D146 (b)): while the on-device path waits, the status element also says how long it can
// take; the cloud path does not show that line. DetailsBody runs for real with a tiny stand-in for React's state
// hooks (same idea as details-body.consent.test.tsx). The AI port is a fake that never answers, so the screen stays busy.
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator, type AppLocale } from '../i18n/translate';
import { PortError } from './ai-ports';
import { DetailsBody } from './details-body';
import type { ScreenProps } from './screen-props';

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
    if (!(at in state.slots)) state.slots[at] = initial;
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
  const useEffect = (): void => {
    state.index += 1;
  };
  return { state, useState, useRef, useEffect };
});

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return { ...actual, useState: hooks.useState, useRef: hooks.useRef, useEffect: hooks.useEffect };
});
vi.mock('../a11y/announcer', () => ({ useAnnounce: () => () => undefined }));
// No timer is scheduled, so the 20 s and 8 s limits never fire in this test.
vi.mock('./scheduler', () => ({ browserScheduler: { after: () => () => undefined } }));

const ports = vi.hoisted(() => ({ portFor: vi.fn(), grantCloudConsent: vi.fn() }));
vi.mock('./ai-ports', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./ai-ports')>();
  return {
    ...actual,
    portFor: ports.portFor,
    grantCloudConsent: ports.grantCloudConsent,
    warmHelper: () => ({ release: () => undefined }),
  };
});

interface El {
  readonly type: unknown;
  readonly props: Record<string, unknown>;
}
const isEl = (node: unknown): node is El =>
  typeof node === 'object' && node !== null && 'type' in node && 'props' in node;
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

let tree: unknown = null;
let props: ScreenProps;

function render(): void {
  hooks.state.index = 0;
  tree = DetailsBody(props);
}

function mount(locale: AppLocale = 'en'): void {
  hooks.state.slots = [];
  hooks.state.index = 0;
  props = {
    t: createTranslator(CATALOGS, locale),
    locale,
    view: { details: {} } as unknown as ScreenProps['view'],
    pack: { refFormats: [] } as unknown as ScreenProps['pack'],
    send: () => undefined,
  } satisfies ScreenProps;
  hooks.state.rerender = render;
  render();
}

const byType = (type: string): El[] => allElements(tree).filter((element) => element.type === type);
const statusElements = (): El[] => byType('p').filter((p) => p.props['role'] === 'status');
const t = (key: string): string => props.t(key);
const settle = async (): Promise<void> => {
  for (let i = 0; i < 3; i += 1) await new Promise<void>((resolve) => setTimeout(resolve, 0));
};

async function click(label: string): Promise<void> {
  const button = byType('button').find((b) => textOf(b) === label);
  expect(button).toBeDefined();
  expect(button?.props['disabled']).not.toBe(true);
  (button?.props['onClick'] as () => void)();
  await settle();
}

async function startExtraction(): Promise<void> {
  const box = byType('textarea')[0];
  (box?.props['onChange'] as (event: { target: { value: string } }) => void)({
    target: { value: 'sample message' },
  });
  await click(t('ritual.details.extract'));
}

beforeEach(() => {
  ports.portFor.mockReset();
  ports.grantCloudConsent.mockReset();
  ports.grantCloudConsent.mockResolvedValue(undefined);
  vi.stubGlobal('window', { location: { search: '' } });
});

describe('evidence-extractor R23.6: the wait line', () => {
  test('evidence-extractor R23.6: a second status line shows while the on-device path is busy', async () => {
    ports.portFor.mockImplementation(() => ({
      extract: () => new Promise<unknown>(() => undefined),
    }));
    mount();
    await startExtraction();
    const statuses = statusElements();
    expect(statuses).toHaveLength(2);
    expect(textOf(statuses[0])).toBe(t('ritual.details.extracting.device'));
    expect(textOf(statuses[1])).toBe(t('ritual.details.extracting.wait'));
  });

  test('evidence-extractor R23.6: the line does not show on the cloud path', async () => {
    let calls = 0;
    ports.portFor.mockImplementation(() => ({
      extract: (): Promise<unknown> => {
        calls += 1;
        return calls === 1
          ? Promise.reject(new PortError('E-AI-NO-DEVICE'))
          : new Promise<unknown>(() => undefined);
      },
    }));
    mount();
    await startExtraction();
    await click(t('ritual.cloud.use'));
    expect(calls).toBe(2);
    const statuses = statusElements();
    expect(statuses).toHaveLength(1);
    const text = textOf(statuses[0]);
    expect(text).toContain(t('ritual.details.extracting'));
    expect(text).not.toContain(t('ritual.details.extracting.wait'));
  });

  test('evidence-extractor R23.6: no line shows before any extraction starts', () => {
    mount();
    expect(statusElements()).toHaveLength(0);
  });
});
