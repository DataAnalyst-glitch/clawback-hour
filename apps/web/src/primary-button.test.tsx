// ui-final-polish task 1.3 (R3.1, R3.2, R3.4): Feature: ui-final-polish, Property 9 (example form): one filled button
// per screen. The real HeroApp runs in the stand-in renderer (ritual/mini-render.testkit.ts), as in
// hero-app.resume.test.tsx. For each screen of design C3 the test expects exactly ONE element with the
// `button-primary` class, and that it carries the label written here (read from the current en catalog).
// The helpline bar (data-testid="helpline") is outside the count: its call link is the always-on 1930 control and
// design C3 lists no primary for it. If the owner wants it counted, that is a spec change (see the task note).
// Expected RED until task 3.7 for the screens whose primary is wrong today.
// **Validates: Requirements 3.1, 3.2, 3.4**
import { createElement } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { HeroApp } from './hero-app';
import { CATALOGS } from './i18n/catalogs';
import { createTranslator } from './i18n/translate';
import { saveCase, type KeyValueStorage } from './ritual/case-store';
import {
  allText,
  buttonsLabelled,
  click,
  findAll,
  MiniRoot,
  textOf,
  type HostNode,
  type Out,
} from './ritual/mini-render.testkit';
import { buildContext } from './ritual/ritual-context';
import { sessionView, startSession, step, type Session } from './ritual/session';

vi.mock('react', async (importOriginal) => {
  const kit = await import('./ritual/mini-render.testkit');
  return kit.withMiniHooks(await importOriginal<typeof import('react')>());
});

const built = buildContext();
if (!built.ok) throw new Error('the bundled India pack did not load');
const CONTEXT = built.value;
const TOTAL = CONTEXT.init.config.steps.length;

// The real primary labels, as they read in en today (apps/web/locales/en.json).
const PRIMARY = {
  gate: 'Yes, I have',
  resume: 'Continue where you left off',
  step: 'Done, next step',
  reopenedStep: 'Continue',
  finale: 'See your case card',
  caseCard: 'Open the complaint packet',
  packet: 'Back to your case card',
  seal: 'Check the seal',
  preview: 'Back to India',
} as const;

/** A saved case: the case opened, then the first k steps completed (a valid prefix of the IN order). */
function prefixSession(k: number): Session {
  let session = step(startSession(CONTEXT.init), { type: 'open' }, 1000);
  for (let i = 0; i < k; i += 1) {
    const next = sessionView(session).next;
    if (next === null) break;
    session = step(session, { type: 'completeStep', stepId: next.id }, 2000 + i);
  }
  return session;
}

function stage(saved: { readonly k: number } | null): MiniRoot {
  const map = new Map<string, string>();
  const storage: KeyValueStorage = {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
  if (saved !== null) expect(saveCase(storage, prefixSession(saved.k).log).ok).toBe(true);
  vi.stubGlobal('window', { localStorage: storage });
  vi.stubGlobal('document', {
    visibilityState: 'visible',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    documentElement: { setAttribute: () => undefined },
  });
  const root = new MiniRoot(
    () =>
      createElement(HeroApp, {
        t: createTranslator(CATALOGS, 'en'),
        locale: 'en',
        context: CONTEXT,
      }),
    { effectsFor: (name) => name === 'HeroApp' },
  );
  root.mount();
  return root;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Every element with the `button-primary` class, outside the helpline bar. */
function primaries(root: MiniRoot): HostNode[] {
  const found: HostNode[] = [];
  const walk = (list: readonly Out[]): void => {
    for (const item of list) {
      if (typeof item === 'string') continue;
      if (item.props['data-testid'] === 'helpline') continue;
      const className = item.props['className'];
      if (typeof className === 'string' && className.split(/\s+/).includes('button-primary')) {
        found.push(item);
      }
      walk(item.children);
    }
  };
  walk(root.tree);
  return found;
}

function expectOnePrimary(root: MiniRoot, label: string): void {
  const found = primaries(root);
  expect(
    found.map((n) => textOf(n).trim()),
    `primary buttons on this screen`,
  ).toEqual([label]);
}

async function waitForButton(root: MiniRoot, label: string): Promise<void> {
  await vi.waitFor(() => {
    expect(buttonsLabelled(root, label)).toHaveLength(1);
  });
}

function anyStepHeading(root: MiniRoot): boolean {
  return (
    findAll(
      root.tree,
      (n) => typeof n.props['id'] === 'string' && /^step-.+-title$/.test(n.props['id']),
    ).length > 0
  );
}

/** Saved case with k steps done, Continue tapped, waiting for the step screen from the lazy chunk. */
async function onStep(k: number): Promise<MiniRoot> {
  const root = stage({ k });
  click(root, 'Continue where you left off');
  await vi.waitFor(() => {
    expect(anyStepHeading(root)).toBe(true);
  });
  return root;
}

/** Finished case, Continue tapped: the finale. */
function onFinale(): MiniRoot {
  const root = stage({ k: TOTAL });
  click(root, 'Continue where you left off');
  return root;
}

async function onCaseCard(): Promise<MiniRoot> {
  const root = onFinale();
  click(root, PRIMARY.finale);
  await waitForButton(root, PRIMARY.caseCard);
  return root;
}

test('ui-final-polish R3.1: the Pause Gate has one primary button, "Yes, I have"', () => {
  const root = stage(null);
  expect(allText(root)).toContain(CATALOGS.en['gate.question.title']);
  expectOnePrimary(root, PRIMARY.gate);
});

test('ui-final-polish R3.1: the Resume_Choice has one primary button, "Continue where you left off"', () => {
  const root = stage({ k: 2 });
  expect(allText(root)).toContain(CATALOGS.en['ritual.resume.title']);
  expectOnePrimary(root, PRIMARY.resume);
});

test('ui-final-polish R3.1: a ritual step has one primary button, "Done, next step"', async () => {
  const root = await onStep(0);
  expect(allText(root)).not.toContain(CATALOGS.en['ritual.nav.reopened']);
  expectOnePrimary(root, PRIMARY.step);
});

test('ui-final-polish R3.1: a reopened step has one primary button, "Continue"', async () => {
  const root = await onStep(2);
  click(root, 'Back');
  await vi.waitFor(() => {
    expect(allText(root)).toContain(CATALOGS.en['ritual.nav.reopened']);
  });
  expectOnePrimary(root, PRIMARY.reopenedStep);
});

test('ui-final-polish R3.1: the Finale has one primary button, "See your case card"', () => {
  const root = onFinale();
  expect(allText(root)).toContain(CATALOGS.en['ritual.finale.title']);
  expectOnePrimary(root, PRIMARY.finale);
});

test('ui-final-polish R3.1: the Case_Card has one primary button, "Open the complaint packet"', async () => {
  const root = await onCaseCard();
  expectOnePrimary(root, PRIMARY.caseCard);
});

test('ui-final-polish R3.1: the Complaint_Packet has one primary button, "Back to your case card"', async () => {
  const root = await onCaseCard();
  click(root, PRIMARY.caseCard);
  await waitForButton(root, PRIMARY.packet);
  expectOnePrimary(root, PRIMARY.packet);
});

test('ui-final-polish R3.1: the Case_Seal has one primary button, "Check the seal"', async () => {
  const root = await onCaseCard();
  click(root, 'Open the case seal');
  await waitForButton(root, PRIMARY.seal);
  expectOnePrimary(root, PRIMARY.seal);
});

test('ui-final-polish R3.1: a country preview has one primary button, "Back to India"', async () => {
  const root = stage(null);
  // The picker is a pressed-button group today and a radio group after task 3.5; this finds either.
  const button = findAll(
    root.tree,
    (n) => n.tag === 'button' && textOf(n).includes('United States'),
  )[0];
  const radio = findAll(
    root.tree,
    (n) => n.tag === 'input' && n.props['type'] === 'radio' && n.props['value'] === 'US',
  )[0];
  const handler = button?.props['onClick'] ?? radio?.props['onChange'];
  if (typeof handler !== 'function') throw new Error('no United States control in the picker');
  root.act(() => {
    (handler as (event?: unknown) => void)({ target: { value: 'US' } });
  });
  await waitForButton(root, PRIMARY.preview);
  expectOnePrimary(root, PRIMARY.preview);
});

test('ui-final-polish R3.4: with the New_Case_Dialog open the screen still has one primary button', () => {
  const root = stage({ k: 2 });
  click(root, 'Start a new case');
  expect(allText(root)).toContain(CATALOGS.en['ritual.newCase.body']);
  // Both dialog buttons are present and neither is the filled one.
  const confirm = buttonsLabelled(root, 'Clear it and start again');
  const cancel = buttonsLabelled(root, 'No, keep my case');
  expect(confirm).toHaveLength(1);
  expect(cancel).toHaveLength(1);
  const classes = [...confirm, ...cancel].map((n) => String(n.props['className']));
  for (const className of classes) expect(className.split(/\s+/)).not.toContain('button-primary');
  expectOnePrimary(root, PRIMARY.resume);
});

test('ui-final-polish R3.4: the New_Case_Dialog confirm button is an Outline_Button (secondary)', () => {
  const root = stage({ k: 2 });
  click(root, 'Start a new case');
  const confirm = buttonsLabelled(root, 'Clear it and start again')[0];
  expect(String(confirm?.props['className']).split(/\s+/)).toContain('button-secondary');
});
