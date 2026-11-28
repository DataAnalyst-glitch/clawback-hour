// evidence-extractor R9.1 (T-218, T-220; D124; 19 Nov 2026): the cloud-help consent panel, the source badge and the
// panel's accessibility, tested from the outside through the DetailsBody screen.
// No DOM library exists in this project (adding one needs the owner's yes), so the test uses a tiny stand-in for
// React's useState, useRef and useEffect (the same idea as a11y/use-screen-focus.test.tsx): state lives per hook
// position, a state change re-renders at once, effects run after a render when their dependencies changed, and a
// ref gets a fake element whose focus() calls are counted. DetailsBody itself runs for real. Buttons that are
// disabled ignore clicks, like a browser does. Clicking calls the onClick the screen gave the button.
// The AI port is a fake whose behaviour depends on the real cloud-consent module: before consent the "device" step
// answers; after consent the "cloud" step answers. The test counts every request and what it held.
// Assumptions, reported to the owner: the real catalogs (en, te) are used, so texts are checked as the user sees them.
import * as fc from 'fast-check';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { hasCloudConsent, recordCloudConsent, withdrawCloudConsent } from '../ai/consent';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator, type AppLocale } from '../i18n/translate';
import { PortError } from './ai-ports';
import { DetailsBody } from './details-body';
import {
  BOLD_TAG_WITH_NUMBER,
  HTML_ATTACK_TEXT,
  IMG_TAG_START,
  RAW_HTML_PROP,
  SCRIPT_TAG_START,
} from './details-body.consent.fixtures';
import { textForHelper, type ExtractionRequest } from './extraction-port';
import type { ScreenProps } from './screen-props';

// ---- the hook stand-in ---------------------------------------------------------------------------------------

const hooks = vi.hoisted(() => {
  interface Fake {
    readonly tag: string;
    readonly id: string;
    focusCalls: number;
    focus(): void;
  }
  const state = {
    slots: [] as unknown[],
    index: 0,
    pendingEffects: [] as (() => void)[],
    rerender: (): void => undefined,
    refs: [] as { current: Fake | null }[],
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
    if (!(at in state.slots)) {
      const ref = { current: initial as Fake | null };
      state.slots[at] = ref;
      state.refs.push(ref);
    }
    return state.slots[at] as { current: Fake | null };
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
    if (changed) {
      state.pendingEffects.push(() => {
        effect();
      });
    }
  };
  const reset = (): void => {
    state.slots = [];
    state.index = 0;
    state.pendingEffects = [];
    state.rerender = () => undefined;
    state.refs = [];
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

// ---- the fake AI port and consent ---------------------------------------------------------------------------

const ports = vi.hoisted(() => ({ portFor: vi.fn(), grantCloudConsent: vi.fn() }));

vi.mock('./ai-ports', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./ai-ports')>();
  return { ...actual, portFor: ports.portFor, grantCloudConsent: ports.grantCloudConsent };
});

type Step =
  | { readonly kind: 'no-device' }
  | { readonly kind: 'device-invalid'; readonly latencyMs?: number }
  | { readonly kind: 'cloud-invalid' }
  | { readonly kind: 'invalid-no-meta' }
  | {
      readonly kind: 'fail';
      readonly code: 'E-AI-TIMEOUT' | 'E-OFFLINE' | 'E-RATE-LIMIT' | 'E-KILL-SWITCH';
    }
  | {
      readonly kind: 'ok';
      readonly source: 'device' | 'cloud' | 'unknown';
      readonly latencyMs: number;
    }
  | {
      readonly kind: 'hold';
      /** Reported when the held request is released, like a real model reports where it ran. */
      readonly meta?: {
        readonly source: 'device' | 'cloud' | 'unknown';
        readonly latencyMs: number;
      };
    };

interface Seen {
  readonly text: string;
  readonly locale: string;
  readonly consent: boolean;
}

const sim = {
  seen: [] as Seen[],
  events: [] as string[],
  grants: 0,
  held: [] as ((value: unknown) => void)[],
  /** Chooses the answer for a request, from whether consent was recorded and the request number (1-based). */
  script: (_consent: boolean, _n: number): Step => ({ kind: 'no-device' }),
};

const PROPOSAL = { scamType: 'fake scam kind' };

function installFakePort(): void {
  ports.portFor.mockImplementation(
    (_search: string, _load: unknown, portHooks?: { onAnswer?: (m: unknown) => void }) => ({
      extract: (request: ExtractionRequest): Promise<unknown> => {
        const consent = hasCloudConsent();
        sim.seen.push({ text: request.text, locale: request.locale, consent });
        sim.events.push(`request:consent=${String(consent)}`);
        const step = sim.script(consent, sim.seen.length);
        switch (step.kind) {
          case 'no-device':
            return Promise.reject(new PortError('E-AI-NO-DEVICE'));
          case 'device-invalid':
            portHooks?.onAnswer?.({ source: 'device', latencyMs: step.latencyMs ?? 900 });
            return Promise.resolve({});
          case 'cloud-invalid':
            portHooks?.onAnswer?.({ source: 'cloud', latencyMs: 900 });
            return Promise.resolve({});
          case 'invalid-no-meta':
            return Promise.resolve({});
          case 'fail':
            return Promise.reject(new PortError(step.code));
          case 'ok':
            portHooks?.onAnswer?.({ source: step.source, latencyMs: step.latencyMs });
            return Promise.resolve(PROPOSAL);
          case 'hold':
            return new Promise<unknown>((resolve) => {
              sim.held.push((value) => {
                if (step.meta !== undefined) portHooks?.onAnswer?.(step.meta);
                resolve(value);
              });
            });
        }
      },
    }),
  );
  ports.grantCloudConsent.mockImplementation(() => {
    sim.grants += 1;
    sim.events.push('consent');
    recordCloudConsent();
    return Promise.resolve();
  });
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

let current: { tree: unknown; props: ScreenProps } | null = null;
const sent: unknown[] = [];

function render(): void {
  if (current === null) return;
  hooks.state.index = 0;
  hooks.state.pendingEffects = [];
  current.tree = DetailsBody(current.props);
  // Refs: give the element a fake node while it is on screen, none when it is gone.
  const onScreen = new Set<unknown>();
  for (const element of allElements(current.tree)) {
    const ref = element.props['ref'];
    if (typeof ref === 'object' && ref !== null && 'current' in ref) {
      onScreen.add(ref);
      const holder = ref;
      if (holder.current === null) {
        const rawId: unknown = element.props['id'];
        const fake = {
          tag: String(element.type),
          id: typeof rawId === 'string' ? rawId : '',
          focusCalls: 0,
          focus() {
            fake.focusCalls += 1;
          },
        };
        holder.current = fake;
      }
    }
  }
  for (const ref of hooks.state.refs) if (!onScreen.has(ref)) ref.current = null;
  const effects = hooks.state.pendingEffects;
  hooks.state.pendingEffects = [];
  for (const run of effects) run();
}

function mount(locale: AppLocale = 'en'): void {
  hooks.reset();
  sent.length = 0;
  const props = {
    t: createTranslator(CATALOGS, locale),
    locale,
    // Only view.details is read by the screen; the rest of a session view is not needed here.
    view: { details: {} } as unknown as ScreenProps['view'],
    // The merged screen reads pack.refFormats (ui-calm-polish task 3.7); an empty list means no digit rule.
    pack: { refFormats: [] } as unknown as ScreenProps['pack'],
    send: (command: unknown) => {
      sent.push(command);
    },
  } satisfies ScreenProps;
  current = { tree: null, props };
  hooks.state.rerender = render;
  render();
}

const tree = (): unknown => current?.tree;
const t = (key: string, params?: Record<string, string | number>): string =>
  (current?.props.t ?? createTranslator(CATALOGS, 'en'))(key, params);

function byType(type: string): El[] {
  return allElements(tree()).filter((element) => element.type === type);
}
function buttonLabelled(key: string): El | undefined {
  const label = t(key);
  return byType('button').find((button) => textOf(button) === label);
}
function panel(): El | undefined {
  return byType('section').find(
    (section) => section.props['aria-labelledby'] === 'cloud-offer-title',
  );
}
function previewText(): string | undefined {
  const pre = byType('pre').find((element) => element.props['data-testid'] === 'cloud-preview');
  return pre === undefined ? undefined : textOf(pre);
}
function badgeText(): string | undefined {
  const element = byType('p').find((p) => p.props['data-testid'] === 'ai-source');
  return element === undefined ? undefined : textOf(element);
}
function statusTexts(): string[] {
  return byType('p')
    .filter((p) => p.props['role'] === 'status')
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

function typeText(value: string): void {
  const box = byType('textarea')[0];
  expect(box).toBeDefined();
  (box?.props['onChange'] as (event: { target: { value: string } }) => void)({ target: { value } });
}

async function fillAndExtract(value: string): Promise<void> {
  typeText(value);
  await click(buttonLabelled('ritual.details.extract'));
}

function cloudRequests(): Seen[] {
  return sim.seen.filter((request) => request.consent);
}

function heading(): { tag: string; id: string; focusCalls: number } | null {
  const ref = hooks.state.refs[0];
  return ref?.current ?? null;
}

beforeEach(() => {
  withdrawCloudConsent();
  hooks.reset();
  ports.portFor.mockReset();
  ports.grantCloudConsent.mockReset();
  sim.seen = [];
  sim.events = [];
  sim.grants = 0;
  sim.held = [];
  sim.script = () => ({ kind: 'no-device' });
  installFakePort();
  vi.stubGlobal('window', { location: { search: '' } });
});
afterEach(() => {
  for (const release of sim.held.splice(0)) release(PROPOSAL);
  withdrawCloudConsent();
  vi.unstubAllGlobals();
  current = null;
});

const MESSAGE = 'Money left my account to reference 1234567890123 yesterday evening';

/** Device is not ready; after consent the cloud answers. */
function deviceThenCloud(latencyMs = 1200): void {
  sim.script = (consent) =>
    consent ? { kind: 'ok', source: 'cloud', latencyMs } : { kind: 'no-device' };
}

// ---- 4: the consent panel -------------------------------------------------------------------------------------

describe('evidence-extractor R9.1: the consent panel shows exactly what would be sent (D124)', () => {
  test('evidence-extractor R9.1: the preview equals the masked helper text and shows no 13-digit number', async () => {
    mount();
    await fillAndExtract(MESSAGE);
    expect(panel()).toBeDefined();
    const preview = previewText();
    expect(preview).toBe(textForHelper(MESSAGE));
    expect(preview).not.toMatch(/\d{13}/);
    expect(preview).not.toContain('1234567890123');
    expect(sim.seen[0]?.text).toBe(preview);
  });

  test('evidence-extractor R9.1: edge texts: the preview is always the helper text, cut and masked', async () => {
    const texts: readonly string[] = [
      '__proto__',
      'constructor',
      '\u{1F600} \u0C2E\u0C40\u0C30\u0C41 1234567890123',
      'x'.repeat(5000),
      `${'a '.repeat(900)}1234567890123`,
      BOLD_TAG_WITH_NUMBER,
      '1234567890123',
      'amount 5000 paid via bank',
    ];
    for (const text of texts) {
      mount();
      await fillAndExtract(text);
      expect(previewText(), text.slice(0, 20)).toBe(textForHelper(text));
      expect(previewText()?.length).toBeLessThanOrEqual(2000);
      expect(previewText()).not.toMatch(/\d{13}/);
    }
  });

  test('evidence-extractor R9.1: property: any message with a 13-digit number gives a preview without it', async () => {
    const words = fc.stringMatching(/^[a-z ]{0,30}$/);
    const digits = fc.stringMatching(/^[1-9][0-9]{12}$/);
    await fc.assert(
      fc.asyncProperty(words, digits, words, async (before, number, after) => {
        const text = `${before} ${number} ${after}`;
        mount();
        await fillAndExtract(text);
        const preview = previewText();
        expect(preview).toBe(textForHelper(text));
        expect(preview).not.toMatch(/\d{13}/);
      }),
      fcConfig(),
    );
  });

  test('evidence-extractor R9.1: no cloud request is made before the person taps the cloud button', async () => {
    mount();
    await fillAndExtract(MESSAGE);
    await settle();
    expect(panel()).toBeDefined();
    expect(sim.seen).toHaveLength(1);
    expect(cloudRequests()).toHaveLength(0);
    expect(sim.grants).toBe(0);
    expect(hasCloudConsent()).toBe(false);
  });

  test('evidence-extractor R9.1: declining keeps manual entry and sends nothing', async () => {
    mount();
    await fillAndExtract(MESSAGE);
    expect(await click(buttonLabelled('ritual.cloud.decline'))).toBe(true);
    expect(panel()).toBeUndefined();
    expect(statusTexts()).toContain(t('ritual.details.manual'));
    expect(byType('input').length).toBeGreaterThan(0);
    expect(byType('textarea')[0]?.props['value']).toBe(MESSAGE);
    expect(buttonLabelled('ritual.details.extract')?.props['disabled']).toBe(false);
    expect(sim.seen).toHaveLength(1);
    expect(cloudRequests()).toHaveLength(0);
    expect(sim.grants).toBe(0);
    expect(hasCloudConsent()).toBe(false);
  });

  test('evidence-extractor R9.1: after consent the retry sends the same text the panel showed', async () => {
    deviceThenCloud();
    mount();
    await fillAndExtract(MESSAGE);
    const shown = previewText();
    expect(await click(buttonLabelled('ritual.cloud.use'))).toBe(true);
    expect(sim.grants).toBe(1);
    expect(sim.seen).toHaveLength(2);
    expect(sim.seen[1]?.text).toBe(shown);
    expect(sim.seen[1]?.text).toBe(sim.seen[0]?.text);
    expect(sim.seen[1]?.consent).toBe(true);
    expect(sim.events).toEqual(['request:consent=false', 'consent', 'request:consent=true']);
    expect(panel()).toBeUndefined();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ type: 'proposeFields' });
  });

  test('evidence-extractor R9.1: a second extract after consent skips the panel', async () => {
    deviceThenCloud();
    mount();
    await fillAndExtract(MESSAGE);
    await click(buttonLabelled('ritual.cloud.use'));
    await fillAndExtract('Another message about a payment of 2500');
    expect(panel()).toBeUndefined();
    expect(sim.grants).toBe(1);
    expect(sim.seen).toHaveLength(3);
    expect(sim.seen[2]?.consent).toBe(true);
    expect(sent).toHaveLength(2);
  });

  test('evidence-extractor R9.1: after consent a device failure shows the manual message, not the panel again', async () => {
    sim.script = (consent, n) =>
      n === 2 && consent ? { kind: 'ok', source: 'cloud', latencyMs: 500 } : { kind: 'no-device' };
    mount();
    await fillAndExtract(MESSAGE);
    await click(buttonLabelled('ritual.cloud.use'));
    await fillAndExtract('A third message');
    expect(panel()).toBeUndefined();
    expect(statusTexts()).toContain(t('ritual.error.E-AI-NO-DEVICE'));
  });

  test('evidence-extractor R9.2: if the consent code cannot load, E-KILL-SWITCH shows and nothing is sent', async () => {
    ports.grantCloudConsent.mockImplementation(() =>
      Promise.reject(new Error('fake chunk failure')),
    );
    mount();
    await fillAndExtract(MESSAGE);
    await click(buttonLabelled('ritual.cloud.use'));
    expect(panel()).toBeUndefined();
    expect(statusTexts()).toContain(t('ritual.error.E-KILL-SWITCH'));
    expect(sim.seen).toHaveLength(1);
    expect(cloudRequests()).toHaveLength(0);
    expect(hasCloudConsent()).toBe(false);
  });

  test('evidence-extractor R9.1: a device answer that fails the checks (E-AI-INVALID) opens the panel', async () => {
    sim.script = (consent) =>
      consent ? { kind: 'ok', source: 'cloud', latencyMs: 700 } : { kind: 'device-invalid' };
    mount();
    await fillAndExtract(MESSAGE);
    expect(panel()).toBeDefined();
    expect(previewText()).toBe(textForHelper(MESSAGE));
    expect(sim.seen).toHaveLength(1);
    await click(buttonLabelled('ritual.cloud.use'));
    expect(sim.seen).toHaveLength(2);
    expect(sim.seen[1]?.consent).toBe(true);
  });

  test('evidence-extractor R9.1: E-AI-INVALID from the cloud, or with no source known, does not open the panel', async () => {
    for (const kind of ['cloud-invalid', 'invalid-no-meta'] as const) {
      sim.script = () => ({ kind });
      mount();
      await fillAndExtract(MESSAGE);
      expect(panel(), kind).toBeUndefined();
      expect(statusTexts(), kind).toContain(t('ritual.error.E-AI-INVALID'));
    }
  });

  test('evidence-extractor R9.1: other failures show their calm message and never the panel', async () => {
    for (const code of ['E-AI-TIMEOUT', 'E-OFFLINE', 'E-RATE-LIMIT', 'E-KILL-SWITCH'] as const) {
      sim.script = () => ({ kind: 'fail', code });
      mount();
      await fillAndExtract(MESSAGE);
      expect(panel(), code).toBeUndefined();
      expect(statusTexts(), code).toContain(t(`ritual.error.${code}`));
    }
  });

  test('evidence-extractor R9.2: a double tap on the cloud button gives one consent and one request', async () => {
    deviceThenCloud();
    mount();
    await fillAndExtract(MESSAGE);
    expect(await click(buttonLabelled('ritual.cloud.use'))).toBe(true);
    expect(await click(buttonLabelled('ritual.cloud.use'))).toBe(false);
    expect(sim.grants).toBe(1);
    expect(cloudRequests()).toHaveLength(1);
    expect(sim.seen).toHaveLength(2);
  });

  test('evidence-extractor R9.2: a double tap on the extract button gives one request', async () => {
    sim.script = () => ({ kind: 'hold' });
    mount();
    typeText(MESSAGE);
    const first = await click(buttonLabelled('ritual.details.extract'));
    const second = await click(buttonLabelled('ritual.details.extract'));
    expect([first, second]).toEqual([true, false]);
    expect(sim.seen).toHaveLength(1);
  });
});

// ---- 5: the source badge --------------------------------------------------------------------------------------

describe('evidence-extractor R9.1: the source badge (D124, T-220)', () => {
  const EN: readonly (readonly ['device' | 'cloud' | 'unknown', number, string])[] = [
    ['device', 1234, 'Filled by on-device AI in 1.2 s'],
    ['cloud', 800, 'Filled by cloud AI (masked text) in 0.8 s'],
    ['unknown', 12000, 'Filled by AI in 12.0 s'],
    ['device', 0, 'Filled by on-device AI in 0.0 s'],
  ];

  test.each(EN)(
    'evidence-extractor R9.1: en, %s, %i ms -> %s',
    async (source, latencyMs, expected) => {
      sim.script = () => ({ kind: 'ok', source, latencyMs });
      mount('en');
      await fillAndExtract(MESSAGE);
      expect(badgeText()).toBe(expected);
    },
  );

  test('evidence-extractor R9.1: te: the Telugu text is used, with seconds to one decimal', async () => {
    const te = CATALOGS.te;
    const cases = [
      ['device', 1234, '1.2', 'ritual.details.badge.device'],
      ['cloud', 800, '0.8', 'ritual.details.badge.cloud'],
      ['unknown', 12000, '12.0', 'ritual.details.badge.unknown'],
    ] as const;
    for (const [source, latencyMs, seconds, key] of cases) {
      sim.script = () => ({ kind: 'ok', source, latencyMs });
      mount('te');
      await fillAndExtract(MESSAGE);
      const template = te[key];
      expect(template).toBeDefined();
      expect(badgeText(), key).toBe((template ?? '').replace('{seconds}', seconds));
      expect(badgeText()).not.toContain('{seconds}');
      expect(badgeText()).not.toBe(CATALOGS.en[key]?.replace('{seconds}', seconds));
    }
  });

  test('evidence-extractor R9.1: property: the seconds always have exactly one decimal', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 600_000 }),
        fc.constantFrom('en', 'te'),
        fc.constantFrom('device', 'cloud', 'unknown'),
        async (latencyMs, locale, source) => {
          sim.script = () => ({ kind: 'ok', source, latencyMs });
          mount(locale);
          await fillAndExtract(MESSAGE);
          const text = badgeText() ?? '';
          expect(text).not.toContain('{seconds}');
          expect(text).toMatch(/\d[\d,]*\.\d(?!\d)/);
        },
      ),
      fcConfig(),
    );
  });

  test('evidence-extractor R9.1: there is no badge before any answer, or after a failed extract', async () => {
    mount();
    expect(badgeText()).toBeUndefined();
    await fillAndExtract(MESSAGE);
    expect(badgeText()).toBeUndefined();
  });

  test('evidence-extractor R9.1: the badge is cleared when a new extract starts, and shown again for its answer', async () => {
    sim.script = (_consent, n) =>
      n === 1
        ? { kind: 'ok', source: 'device', latencyMs: 1000 }
        : { kind: 'hold', meta: { source: 'cloud', latencyMs: 2000 } };
    mount();
    await fillAndExtract(MESSAGE);
    expect(badgeText()).toBe('Filled by on-device AI in 1.0 s');
    await fillAndExtract('A second message about 3000');
    expect(badgeText()).toBeUndefined();
    for (const release of sim.held.splice(0)) release(PROPOSAL);
    await settle();
    expect(badgeText()).toBe('Filled by cloud AI (masked text) in 2.0 s');
  });

  test('evidence-extractor R9.1: a new extract that fails leaves no old badge', async () => {
    sim.script = (_consent, n) =>
      n === 1
        ? { kind: 'ok', source: 'device', latencyMs: 1000 }
        : { kind: 'fail', code: 'E-OFFLINE' };
    mount();
    await fillAndExtract(MESSAGE);
    expect(badgeText()).toBeDefined();
    await fillAndExtract('A second message');
    expect(badgeText()).toBeUndefined();
    expect(statusTexts()).toContain(t('ritual.error.E-OFFLINE'));
  });

  test('evidence-extractor R9.1: a badge appears after the consent retry, naming the cloud', async () => {
    deviceThenCloud(1500);
    mount();
    await fillAndExtract(MESSAGE);
    expect(badgeText()).toBeUndefined();
    await click(buttonLabelled('ritual.cloud.use'));
    expect(badgeText()).toBe('Filled by cloud AI (masked text) in 1.5 s');
  });
});

// ---- 7: accessibility ----------------------------------------------------------------------------------------

describe('evidence-extractor R9.1: the consent panel is accessible', () => {
  test('evidence-extractor R9.1: focus moves to the panel heading when the panel opens', async () => {
    mount();
    expect(heading()).toBeNull();
    await fillAndExtract(MESSAGE);
    const node = heading();
    expect(node).not.toBeNull();
    expect(node?.tag).toBe('h3');
    expect(node?.id).toBe('cloud-offer-title');
    expect(node?.focusCalls).toBe(1);
    await settle();
    expect(node?.focusCalls).toBe(1);
  });

  test('evidence-extractor R9.1: the heading is focusable by script (tabindex -1) and the panel points at it', async () => {
    mount();
    await fillAndExtract(MESSAGE);
    const element = byType('h3').find((h3) => h3.props['id'] === 'cloud-offer-title');
    expect(element).toBeDefined();
    expect(element?.props['tabIndex']).toBe(-1);
    expect(textOf(element)).toBe(t('ritual.cloud.title'));
    expect(panel()?.props['aria-labelledby']).toBe(element?.props['id']);
    expect(byType('h3').filter((h3) => h3.props['id'] === 'cloud-offer-title')).toHaveLength(1);
  });

  test('evidence-extractor R9.1: the panel opens again after a decline and a new extract, and focuses again', async () => {
    mount();
    await fillAndExtract(MESSAGE);
    await click(buttonLabelled('ritual.cloud.decline'));
    expect(heading()).toBeNull();
    await click(buttonLabelled('ritual.details.extract'));
    expect(panel()).toBeDefined();
    expect(heading()?.focusCalls).toBe(1);
  });

  test('evidence-extractor R9.1: the extract button is disabled while the helper works and while the panel is open', async () => {
    sim.script = (_consent, n) => (n === 1 ? { kind: 'hold' } : { kind: 'no-device' });
    mount();
    typeText(MESSAGE);
    expect(buttonLabelled('ritual.details.extract')?.props['disabled']).toBe(false);
    await click(buttonLabelled('ritual.details.extract'));
    expect(buttonLabelled('ritual.details.extract')?.props['disabled']).toBe(true);
    // Before consent the on-device path is used, so the device line shows (R23.5).
    expect(statusTexts()).toContain(t('ritual.details.extracting.device'));
    for (const release of sim.held.splice(0)) release(PROPOSAL);
    await settle();
    // The answer arrived: busy is over, the box was cleared, so a new message enables the button again.
    expect(statusTexts()).not.toContain(t('ritual.details.extracting'));
    typeText('A new message');
    expect(buttonLabelled('ritual.details.extract')?.props['disabled']).toBe(false);
  });

  test('evidence-extractor R9.1: with the panel open the extract button is disabled and both panel buttons work', async () => {
    mount();
    await fillAndExtract(MESSAGE);
    expect(panel()).toBeDefined();
    expect(buttonLabelled('ritual.details.extract')?.props['disabled']).toBe(true);
    expect(buttonLabelled('ritual.cloud.use')?.props['disabled']).toBe(false);
    expect(buttonLabelled('ritual.cloud.decline')?.props['disabled']).toBe(false);
    for (const button of [
      buttonLabelled('ritual.cloud.use'),
      buttonLabelled('ritual.cloud.decline'),
    ]) {
      expect(button?.props['type']).toBe('button');
    }
  });

  test('evidence-extractor R9.1: the extract button is disabled for an empty or blank message', async () => {
    mount();
    expect(buttonLabelled('ritual.details.extract')?.props['disabled']).toBe(true);
    typeText('   \n\t ');
    expect(buttonLabelled('ritual.details.extract')?.props['disabled']).toBe(true);
    expect(await click(buttonLabelled('ritual.details.extract'))).toBe(false);
    expect(sim.seen).toHaveLength(0);
  });

  test('evidence-extractor R9.1: the preview is plain text, never HTML', async () => {
    const attack = HTML_ATTACK_TEXT;
    mount();
    await fillAndExtract(attack);
    const pre = byType('pre').find((element) => element.props['data-testid'] === 'cloud-preview');
    expect(pre).toBeDefined();
    expect(pre?.props[RAW_HTML_PROP]).toBeUndefined();
    expect(pre?.props['children']).toBe(textForHelper(attack));
    for (const element of allElements(tree())) {
      expect(element.props[RAW_HTML_PROP]).toBeUndefined();
    }
    const markup = renderToStaticMarkup(pre as unknown as ReactElement);
    expect(markup).not.toContain(IMG_TAG_START);
    expect(markup).not.toContain(SCRIPT_TAG_START);
    expect(markup).toContain('&lt;');
  });
});

// ---- 8: the source badge is a visible badge with an icon (D147) ------------------------------------------------

describe('evidence-extractor R23.7: the source badge is a visible badge with an icon (D147)', () => {
  const SOURCES = ['device', 'cloud', 'unknown'] as const;

  test.each(SOURCES)(
    'evidence-extractor R23.7: %s: the badge has the ai-badge class, the real source value and one matching icon',
    async (source) => {
      sim.script = () => ({ kind: 'ok', source, latencyMs: 1000 });
      mount('en');
      await fillAndExtract(MESSAGE);
      const badge = badgeElement();
      expect(badge).toBeDefined();
      expect(String(badge?.props['className'])).toContain('ai-badge');
      expect(badge?.props['data-source']).toBe(source);
      const icons = allElements(badge).filter(
        (element) => element.props['data-icon'] !== undefined,
      );
      expect(icons).toHaveLength(1);
      expect(icons[0]?.props['data-icon']).toBe(source);
      expect(icons[0]?.props['aria-hidden']).toBe(true);
      expect(textOf(icons[0])).toBe('');
    },
  );

  test('evidence-extractor R23.7: the icon is decoration only; the badge text is unchanged', async () => {
    sim.script = () => ({ kind: 'ok', source: 'cloud', latencyMs: 800 });
    mount('en');
    await fillAndExtract(MESSAGE);
    expect(badgeText()).toBe('Filled by cloud AI (masked text) in 0.8 s');
  });

  test('evidence-extractor R23.7: te: the Telugu badge also carries the icon and the real source value', async () => {
    sim.script = () => ({ kind: 'ok', source: 'device', latencyMs: 1234 });
    mount('te');
    await fillAndExtract(MESSAGE);
    const badge = badgeElement();
    expect(badge?.props['data-source']).toBe('device');
    expect(allElements(badge).filter((e) => e.props['data-icon'] === 'device')).toHaveLength(1);
  });

  test('evidence-extractor R23.7: property: the icon and data-source always equal the answered source', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 0, max: 600_000 }),
        fc.constantFrom('en', 'te'),
        fc.constantFrom('device', 'cloud', 'unknown'),
        async (latencyMs, locale, source) => {
          sim.script = () => ({ kind: 'ok', source, latencyMs });
          mount(locale);
          await fillAndExtract(MESSAGE);
          const badge = badgeElement();
          expect(badge?.props['data-source']).toBe(source);
          const icons = allElements(badge).filter(
            (element) => element.props['data-icon'] !== undefined,
          );
          expect(icons.map((element) => element.props['data-icon'])).toEqual([source]);
        },
      ),
      fcConfig(),
    );
  });
});

function badgeElement(): El | undefined {
  return byType('p').find((p) => p.props['data-testid'] === 'ai-source');
}
