// inclusive-ui R1.3, R1.4, R7.3 (task 2.2): the preferences hook sets `data-text-size` on `html` in the first render
// and survives a storage that throws. This project has no DOM library, so the test uses two stand-ins:
//  - `window` and `document` are small plain objects (vi.stubGlobal). The hook must reach `localStorage` through
//    `window.localStorage` and write the attribute with `document.documentElement.setAttribute` (requirement 7.3).
//  - the effect hooks of React run at once inside renderToStaticMarkup (the server renderer skips effects). Only the
//    effect hooks are replaced; useState and the hook under test run for real.
// Assumption, reported to the owner: `usePreferences()` takes no argument and returns
// { locale, textSize, setLocale, setTextSize }.
import fc from 'fast-check';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { fcConfig } from '../../../../test/fc';
import { parsePreferences } from './preferences';
import { usePreferences } from './use-preferences';

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useLayoutEffect: (effect: () => void): void => {
      effect();
    },
    useEffect: (effect: () => void): void => {
      effect();
    },
  };
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function raise(value: unknown): never {
  throw value as Error;
}

interface Stage {
  readonly attributes: [string, string][];
  readonly writes: string[];
}

function stage(read: () => string | null): Stage {
  const attributes: [string, string][] = [];
  const writes: string[] = [];
  vi.stubGlobal('document', {
    documentElement: {
      setAttribute: (name: string, value: string) => {
        attributes.push([name, value]);
      },
    },
  });
  vi.stubGlobal('window', {
    localStorage: {
      getItem: () => read(),
      setItem: (_key: string, value: string) => {
        writes.push(value);
      },
      removeItem: () => undefined,
    },
  });
  return { attributes, writes };
}

function Probe() {
  const p = usePreferences();
  return createElement('i', null, `${p.locale}/${p.textSize}`);
}

function textSizes(s: Stage): string[] {
  return s.attributes.filter(([name]) => name === 'data-text-size').map(([, value]) => value);
}

test('inclusive-ui R1.4: a saved text size is on html in the first render', () => {
  const s = stage(() => '{"locale":"te","textSize":"largest"}');
  const markup = renderToStaticMarkup(createElement(Probe));
  expect(markup).toContain('te/largest');
  expect(textSizes(s)).toContain('largest');
  expect(textSizes(s).at(-1)).toBe('largest');
});

test('inclusive-ui R1.4: with nothing saved the attribute is normal and the language is English', () => {
  const s = stage(() => null);
  const markup = renderToStaticMarkup(createElement(Probe));
  expect(markup).toContain('en/normal');
  expect(textSizes(s).at(-1)).toBe('normal');
});

test('inclusive-ui R1.3: a storage that throws on read gives the defaults and no error', () => {
  const s = stage(() => raise(new Error('blocked')));
  let markup = '';
  expect(() => {
    markup = renderToStaticMarkup(createElement(Probe));
  }).not.toThrow();
  expect(markup).toContain('en/normal');
  expect(textSizes(s).at(-1)).toBe('normal');
});

test('inclusive-ui R1.3: reading window.localStorage itself may throw and is still safe', () => {
  const attributes: [string, string][] = [];
  vi.stubGlobal('document', {
    documentElement: {
      setAttribute: (name: string, value: string) => {
        attributes.push([name, value]);
      },
    },
  });
  vi.stubGlobal('window', {
    get localStorage(): never {
      return raise(new Error('SecurityError'));
    },
  });
  let markup = '';
  expect(() => {
    markup = renderToStaticMarkup(createElement(Probe));
  }).not.toThrow();
  expect(markup).toContain('en/normal');
  expect(attributes.at(-1)).toEqual(['data-text-size', 'normal']);
});

test('inclusive-ui R1.3: a storage that throws makes the hook log nothing', () => {
  const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
  stage(() => raise(new Error('blocked')));
  renderToStaticMarkup(createElement(Probe));
  expect(spy).not.toHaveBeenCalled();
  expect(warn).not.toHaveBeenCalled();
  expect(log).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

const EDGE: readonly string[] = [
  '',
  '{}',
  'null',
  '[]',
  '{"__proto__":{"textSize":"largest"}}',
  '{"textSize":"large"}',
  '{"textSize":"huge"}',
  '\u{1F680}',
  'x'.repeat(100_000),
];

test('inclusive-ui R1.4: for any saved text the attribute is one of the three sizes and matches the parse', () => {
  const saved = fc.oneof(
    fc.constantFrom(...EDGE),
    fc.string({ unit: 'binary', maxLength: 60 }),
    fc.json(),
    fc
      .record({
        locale: fc.constantFrom('en', 'te', 'fr', ''),
        textSize: fc.constantFrom('normal', 'large', 'largest', 'huge', ''),
      })
      .map((o) => JSON.stringify(o)),
  );
  fc.assert(
    fc.property(saved, (raw) => {
      const s = stage(() => raw);
      renderToStaticMarkup(createElement(Probe));
      const last = textSizes(s).at(-1);
      expect(['normal', 'large', 'largest']).toContain(last);
      expect(last).toBe(parsePreferences(raw).textSize);
      vi.unstubAllGlobals();
    }),
    fcConfig(),
  );
}, 60_000);
