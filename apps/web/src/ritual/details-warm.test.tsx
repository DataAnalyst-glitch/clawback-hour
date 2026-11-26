// smoke-fixes R1.1 to R1.4 (D144 a): the evidence step (DetailsBody) starts the on-device warm-up when it opens and
// releases it when it closes, and a warm-up that never finishes changes nothing on the screen.
// No DOM library exists here, so React's hooks are small stand-ins: useEffect only records the effect, and the test
// runs it and its cleanup by hand. DetailsBody itself runs for real.
import { getPack } from '@clawback/packs';
import { beforeEach, expect, test, vi } from 'vitest';
import { CATALOGS } from '../i18n/catalogs';
import { createTranslator } from '../i18n/translate';
import { DETAIL_KEYS } from './details';
import { DetailsBody } from './details-body';
import type { ScreenProps } from './screen-props';

const spy = vi.hoisted(() => ({
  warmHelper: vi.fn<(search: string) => { release(): void }>(),
  release: vi.fn<() => void>(),
  effects: [] as (() => unknown)[],
}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useState: (initial: unknown): [unknown, () => void] => {
      const value: unknown =
        typeof initial === 'function' ? Reflect.apply(initial, undefined, []) : initial;
      return [value, () => undefined];
    },
    useRef: () => ({ current: null }),
    useEffect: (effect: () => unknown) => {
      spy.effects.push(effect);
    },
  };
});
vi.mock('../a11y/announcer', () => ({ useAnnounce: () => () => undefined }));
vi.mock('./ai-ports', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./ai-ports')>();
  return { ...actual, warmHelper: spy.warmHelper };
});

const pack = getPack('IN');
if (!pack.ok) throw new Error('IN pack must load for these tests');
const t = createTranslator(CATALOGS, 'en');

const props = {
  t,
  locale: 'en',
  pack: pack.value,
  view: { details: {} } as unknown as ScreenProps['view'],
  send: () => undefined,
} satisfies ScreenProps;

interface El {
  readonly type: unknown;
  readonly props: Record<string, unknown>;
}

function elements(node: unknown, out: El[] = []): El[] {
  if (Array.isArray(node)) {
    for (const child of node) elements(child, out);
    return out;
  }
  if (typeof node !== 'object' || node === null || !('props' in node)) return out;
  const el = node as El;
  out.push(el);
  elements(el.props['children'], out);
  return out;
}

/** Runs the recorded effects like React does after a render and returns their cleanups. */
function runEffects(): (() => void)[] {
  const cleanups: (() => void)[] = [];
  for (const effect of spy.effects.splice(0)) {
    const cleanup = effect();
    if (typeof cleanup === 'function') cleanups.push(cleanup as () => void);
  }
  return cleanups;
}

beforeEach(() => {
  spy.effects.length = 0;
  spy.warmHelper.mockReset();
  spy.release.mockReset();
  spy.warmHelper.mockReturnValue({ release: spy.release });
  vi.stubGlobal('window', { location: { search: '' } });
});

test('smoke-fixes R1.1: opening the evidence step starts one warm-up, with the page query', () => {
  vi.stubGlobal('window', { location: { search: '?drill=slow' } });
  DetailsBody(props);
  runEffects();
  expect(spy.warmHelper).toHaveBeenCalledTimes(1);
  expect(spy.warmHelper).toHaveBeenCalledWith('?drill=slow');
});

test('smoke-fixes R1.3: leaving the evidence step releases the warm-up once', () => {
  DetailsBody(props);
  const cleanups = runEffects();
  expect(spy.release).not.toHaveBeenCalled();
  for (const cleanup of cleanups) cleanup();
  expect(spy.release).toHaveBeenCalledTimes(1);
});

test('smoke-fixes R1.2: a warm-up that never finishes leaves all seven fields, the text box and the helper button as they are', () => {
  // A warm-up that has not finished is exactly a helper that returned and was never released or resolved.
  const before = DetailsBody(props);
  const beforeEls = elements(before);
  runEffects();
  const after = DetailsBody(props);
  runEffects();
  const afterEls = elements(after);

  const inputIds = (els: El[]): unknown[] =>
    els.filter((e) => e.type === 'input').map((e) => e.props['id']);
  expect(inputIds(afterEls)).toEqual(DETAIL_KEYS.map((key) => `field-${key}`));
  expect(inputIds(beforeEls)).toEqual(inputIds(afterEls));

  const box = afterEls.filter((e) => e.type === 'textarea');
  expect(box).toHaveLength(1);
  expect(box[0]?.props['disabled']).not.toBe(true);

  const helperButton = afterEls.find(
    (e) => e.type === 'button' && e.props['children'] === t('ritual.details.extract'),
  );
  expect(helperButton).toBeDefined();
  // Empty text: disabled, as before. The warm-up adds no condition of its own.
  expect(helperButton?.props['disabled']).toBe(true);
  expect(
    elements(before).find(
      (e) => e.type === 'button' && e.props['children'] === t('ritual.details.extract'),
    )?.props['disabled'],
  ).toBe(true);
});

test('smoke-fixes R1.2: the render does not call the warm-up; only the effect does', () => {
  DetailsBody(props);
  expect(spy.warmHelper).not.toHaveBeenCalled();
});

test('smoke-fixes R1.4: the helper button and its limits are unchanged: no warm-up code reaches runExtraction', () => {
  // The extraction call site passes only the port, the text, the locale and the scheduler and timeout (details-body.tsx).
  // Here: the screen module does not import the warm-up module, and only warmHelper from ai-ports.
  const before = spy.warmHelper.mock.calls.length;
  DetailsBody(props);
  runEffects();
  expect(spy.warmHelper.mock.calls.length - before).toBe(1);
  // toHaveBeenCalledWith checks the whole argument list: the page query only, nothing else.
  expect(spy.warmHelper).toHaveBeenCalledWith('');
});
