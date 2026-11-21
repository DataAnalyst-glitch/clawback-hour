// F-046 (tech.md mobile budgets, judge-board R1.1 pattern; golden-hour-ritual R1.3, R6.1): the screens after the
// Pause Gate load as a separate chunk. Covered here: the retry rule, the loading view and the error view (both keep
// the 1930 call link), RitualApp drawing the step only when the step screen has arrived, and a source scan that keeps
// the after-gate modules out of the entry chunk. No DOM library exists, so views are rendered as static markup.
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { fcConfig } from '../../../test/fc';
import { CATALOGS } from './i18n/catalogs';
import { createTranslator } from './i18n/translate';
import {
  importWithRetry,
  notReady,
  ScreenLoadError,
  ScreenLoading,
  type AfterGateState,
} from './lazy-screens';
import { RitualApp } from './ritual/ritual-app';
import { buildContext } from './ritual/ritual-context';
import { sessionView, startSession, step } from './ritual/session';
import { StepScreen } from './ritual/step-screen';
import type { RitualController } from './ritual/use-session';

const EN = CATALOGS.en;
const T_EN = createTranslator(CATALOGS, 'en');
const T_TE = createTranslator(CATALOGS, 'te');

function esc(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#x27;');
}

// ---- retry rule (reliability steering: at most 2 retries, exponential backoff with jitter) ----

/** A loader that fails `failures` times, then gives `value`. */
function flaky(failures: number, value = 'ok') {
  let calls = 0;
  const errors: Error[] = [];
  return {
    load: () => {
      calls += 1;
      if (calls <= failures) {
        const error = new Error(`demo failure ${String(calls)}`);
        errors.push(error);
        return Promise.reject(error);
      }
      return Promise.resolve(value);
    },
    calls: () => calls,
    errors,
  };
}

test('foundation R17.2: a load that works at once is not retried and does not wait', async () => {
  const loader = flaky(0);
  const waits: number[] = [];
  await expect(
    importWithRetry(loader.load, (ms) => {
      waits.push(ms);
      return Promise.resolve();
    }),
  ).resolves.toBe('ok');
  expect(loader.calls()).toBe(1);
  expect(waits).toEqual([]);
});

test('foundation R17.2: two failures are retried with growing waits, then the load works', async () => {
  const loader = flaky(2);
  const waits: number[] = [];
  const value = await importWithRetry(
    loader.load,
    (ms) => {
      waits.push(ms);
      return Promise.resolve();
    },
    () => 0.5,
  );
  expect(value).toBe('ok');
  expect(loader.calls()).toBe(3);
  expect(waits).toEqual([300, 550]);
});

test('foundation R17.2: after three failures the last error is passed on, with no fourth try', async () => {
  const loader = flaky(10);
  let caught: unknown;
  try {
    await importWithRetry(loader.load, () => Promise.resolve());
  } catch (error: unknown) {
    caught = error;
  }
  expect(loader.errors).toHaveLength(3);
  expect(caught).toBe(loader.errors[2]);
  expect(loader.calls()).toBe(3);
});

test('foundation R17.2: for any failure count and jitter, calls and waits follow the rule', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.integer({ min: 0, max: 6 }),
      fc.double({ min: 0, max: 1, maxExcluded: true, noNaN: true }),
      async (failures, jitter) => {
        const loader = flaky(failures);
        const waits: number[] = [];
        const outcome = await importWithRetry(
          loader.load,
          (ms) => {
            waits.push(ms);
            return Promise.resolve();
          },
          () => jitter,
        ).then(
          () => 'ok',
          () => 'failed',
        );
        expect(outcome).toBe(failures <= 2 ? 'ok' : 'failed');
        expect(loader.calls()).toBe(Math.min(failures, 2) + 1);
        expect(waits).toHaveLength(Math.min(failures, 2));
        waits.forEach((ms, i) => {
          const base = 250 * 2 ** i;
          expect(ms).toBeGreaterThanOrEqual(base);
          expect(ms).toBeLessThan(base + 100);
        });
      },
    ),
    fcConfig<[number, number]>({
      examples: [
        [0, 0],
        [2, 0.999],
        [3, -0],
        [6, 0.5],
      ],
    }),
  );
});

// ---- the views keep 1930 in reach ----

test('golden-hour-ritual R1.3: the loading view shows the 1930 call link and nothing else', () => {
  const markup = renderToStaticMarkup(createElement(ScreenLoading, { t: T_EN }));
  expect(markup).toContain('href="tel:1930"');
  expect(markup).toContain(esc(T_EN('ritual.helpline.call', { number: '1930' })));
  expect(markup).toContain('role="status"');
  expect(markup).not.toContain('data-testid="helpline"');
  expect(markup).not.toContain('<button');
});

test('golden-hour-ritual R1.3: a failed load shows the generic error, the 1930 link and Continue safely', () => {
  for (const t of [T_EN, T_TE]) {
    const markup = renderToStaticMarkup(
      createElement(ScreenLoadError, { t, onRetry: () => undefined }),
    );
    expect(markup).toContain(esc(t('ritual.error.generic')));
    expect(markup).toContain('href="tel:1930"');
    const buttons = [...markup.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)];
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.[1]).toBe(esc(t('ritual.error.continue')));
    expect(markup).not.toMatch(/Error:|undefined|\[object|E-/);
  }
});

test('golden-hour-ritual R1.3: notReady picks the error view only for a failed load', () => {
  const states: readonly AfterGateState[] = [{ status: 'loading' }, { status: 'failed' }];
  const [loading, failed] = states.map((state) =>
    renderToStaticMarkup(notReady(state, T_EN, () => undefined)),
  );
  expect(loading).toContain('data-testid="screen-loading"');
  expect(loading).not.toContain(esc(EN['ritual.error.generic'] ?? '#'));
  expect(failed).toContain('data-testid="screen-load-error"');
  expect(failed).toContain(esc(EN['ritual.error.generic'] ?? '#'));
  for (const markup of [loading, failed]) expect(markup).toContain('href="tel:1930"');
});

// ---- RitualApp draws the step only when the step screen is there ----

const built = buildContext();
if (!built.ok) throw new Error('the bundled India pack did not load');
const CONTEXT = built.value;
const OPENED = step(startSession(CONTEXT.init), { type: 'open' }, 1000);

function controller(): RitualController {
  return {
    session: OPENED,
    view: sessionView(OPENED),
    storageIssue: false,
    restoreFailed: false,
    restored: false,
    send: () => undefined,
    startNew: () => undefined,
  };
}

test('golden-hour-ritual R1.2: an opened case shows the step once the step screen has loaded', () => {
  const markup = renderToStaticMarkup(
    createElement(RitualApp, {
      t: T_EN,
      locale: 'en',
      context: CONTEXT,
      controller: controller(),
      preOpen: () => null,
      StepView: StepScreen,
    }),
  );
  expect(markup).toContain('data-testid="ritual-progress"');
  expect(markup).not.toContain('data-testid="screen-loading"');
  expect(markup.split('data-testid="helpline"').length - 1).toBe(1);
});

test('golden-hour-ritual R1.3: before the step screen loads, the helpline bar and the 1930 link stay', () => {
  const markup = renderToStaticMarkup(
    createElement(RitualApp, {
      t: T_EN,
      locale: 'en',
      context: CONTEXT,
      controller: controller(),
      preOpen: () => null,
    }),
  );
  expect(markup).not.toContain('data-testid="ritual-progress"');
  expect(markup).toContain('data-testid="screen-loading"');
  expect(markup).toContain('href="tel:1930"');
  expect(markup.split('data-testid="helpline"').length - 1).toBe(1);
});

// ---- the after-gate modules stay out of the entry chunk ----

const AFTER_GATE = [
  './after-gate-screens',
  '../after-gate-screens',
  './case/',
  './country/country-preview',
  './gate/pause-check-screen',
  './ritual/step-screen',
  './step-screen',
];

/** Module paths of static imports and exports that are not `import type` or `export type`. */
function staticValueImports(text: string): string[] {
  const found: string[] = [];
  for (const m of text.matchAll(/\b(import|export)\s+([^'";]*?)\s*from\s*['"]([^'"]+)['"]/g)) {
    if (!/^type\s/.test(m[2] ?? '')) found.push(m[3] ?? '');
  }
  for (const m of text.matchAll(/^\s*import\s*['"]([^'"]+)['"]/gm)) found.push(m[1] ?? '');
  return found;
}

test('foundation R17.2: the scan sees value imports and skips type imports', () => {
  const sample = [
    "import type { A } from './case/a';",
    "import { b } from './case/b';",
    "import { type C, d } from './ritual/step-screen';",
    "import './x.css';",
  ].join('\n');
  expect(staticValueImports(sample)).toEqual(['./case/b', './ritual/step-screen', './x.css']);
});

test('foundation R17.2: hero-app, ritual-app and lazy-screens import no after-gate module statically', () => {
  for (const file of ['./hero-app.tsx', './ritual/ritual-app.tsx', './lazy-screens.tsx']) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8');
    const bad = staticValueImports(text).filter((path) =>
      AFTER_GATE.some((prefix) => path === prefix || path.startsWith(prefix)),
    );
    expect(bad, file).toEqual([]);
  }
  const loader = readFileSync(new URL('./lazy-screens.tsx', import.meta.url), 'utf8');
  expect(loader).toMatch(/import\(\s*['"]\.\/after-gate-screens['"]\s*\)/);
});
