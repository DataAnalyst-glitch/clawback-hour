// ui-calm-polish R4.3, R4.4, R4.5 (task 1.4): useInputFocusFlag sets `data-input-focus` on `html` while a text input or
// textarea has focus. The web project runs in node (no DOM library), so this test follows use-preferences.test.tsx:
// `document` is a small stand-in made with vi.stubGlobal, and the effect hooks of React run at once inside
// renderToStaticMarkup. Only the effect hooks are replaced; the hook under test runs for real.
// Assumptions, reported to the owner: ./use-input-focus exports useInputFocusFlag(): void; it registers
// `focusin` and `focusout` with document.addEventListener, and writes with document.documentElement.setAttribute and
// removeAttribute. Event targets are tested through `tagName`, `type` and `matches(selector)`.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useInputFocusFlag } from './use-input-focus';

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

const FLAG = 'data-input-focus';

interface FakeElement {
  readonly tagName: string;
  readonly type: string;
  matches(selector: string): boolean;
}

// Evaluates only the selector shape the design uses: `tag:not([type=x])..., tag`.
function matcher(tagName: string, type: string): (selector: string) => boolean {
  return (selector) =>
    selector.split(',').some((part) => {
      const tag = /^\s*([a-z]+)/.exec(part)?.[1];
      if (tag !== tagName.toLowerCase()) return false;
      const excluded = [...part.matchAll(/:not\(\[type=["']?([a-z]+)["']?\]\)/g)].map((m) => m[1]);
      return !excluded.includes(type);
    });
}

function element(tagName: string, type = ''): FakeElement {
  return { tagName: tagName.toUpperCase(), type, matches: matcher(tagName, type) };
}

type Listener = (event: { target: unknown; relatedTarget: unknown }) => void;

interface Stage {
  readonly flag: () => string | undefined;
  readonly focusIn: (target: unknown) => void;
  readonly focusOut: (target: unknown, next: unknown) => void;
}

function stage(): Stage {
  const listeners = new Map<string, Listener[]>();
  const attributes = new Map<string, string>();
  vi.stubGlobal('document', {
    addEventListener: (name: string, listener: Listener) => {
      listeners.set(name, [...(listeners.get(name) ?? []), listener]);
    },
    removeEventListener: () => undefined,
    documentElement: {
      setAttribute: (name: string, value: string) => {
        attributes.set(name, value);
      },
      removeAttribute: (name: string) => {
        attributes.delete(name);
      },
      hasAttribute: (name: string) => attributes.has(name),
      getAttribute: (name: string) => attributes.get(name) ?? null,
    },
  });
  function Probe() {
    useInputFocusFlag();
    return createElement('i');
  }
  renderToStaticMarkup(createElement(Probe));
  const fire = (name: string, target: unknown, relatedTarget: unknown): void => {
    for (const listener of listeners.get(name) ?? []) listener({ target, relatedTarget });
  };
  return {
    flag: () => attributes.get(FLAG),
    focusIn: (target) => {
      fire('focusin', target, null);
    },
    focusOut: (target, next) => {
      fire('focusout', target, next);
    },
  };
}

beforeEach(() => {
  vi.unstubAllGlobals();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

test('ui-calm-polish R4.3: the hook listens to focusin and focusout and starts with no flag', () => {
  const s = stage();
  expect(s.flag()).toBeUndefined();
});

test.each(['text', 'tel', 'email', 'search', 'number', 'url', ''])(
  'ui-calm-polish R4.3: focus on an input of type "%s" sets the flag and blur removes it',
  (type) => {
    const s = stage();
    const field = element('input', type);
    s.focusIn(field);
    expect(s.flag()).toBeDefined();
    s.focusOut(field, null);
    expect(s.flag()).toBeUndefined();
  },
);

test('ui-calm-polish R4.3: focus on a textarea sets the flag and blur removes it', () => {
  const s = stage();
  const area = element('textarea');
  s.focusIn(area);
  expect(s.flag()).toBeDefined();
  s.focusOut(area, null);
  expect(s.flag()).toBeUndefined();
});

test('ui-calm-polish R4.4: moving between two inputs keeps the flag with no gap', () => {
  const s = stage();
  const first = element('input', 'text');
  const second = element('textarea');
  s.focusIn(first);
  s.focusOut(first, second);
  expect(s.flag()).toBeDefined();
  s.focusIn(second);
  expect(s.flag()).toBeDefined();
  s.focusOut(second, null);
  expect(s.flag()).toBeUndefined();
});

test('ui-calm-polish R4.4: moving from an input to a button removes the flag', () => {
  const s = stage();
  const field = element('input', 'text');
  s.focusIn(field);
  s.focusOut(field, element('button'));
  expect(s.flag()).toBeUndefined();
});

test.each(['checkbox', 'radio', 'button'])(
  'ui-calm-polish R4.3: focus on an input of type %s does not set the flag',
  (type) => {
    const s = stage();
    s.focusIn(element('input', type));
    expect(s.flag()).toBeUndefined();
  },
);

test('ui-calm-polish R4.3: focus on a button element does not set the flag', () => {
  const s = stage();
  s.focusIn(element('button'));
  expect(s.flag()).toBeUndefined();
});

test('ui-calm-polish R4.3: a focus event with no usable target is ignored, not thrown', () => {
  const s = stage();
  expect(() => {
    s.focusIn(null);
  }).not.toThrow();
  expect(() => {
    s.focusIn({});
  }).not.toThrow();
  expect(s.flag()).toBeUndefined();
});

test('ui-calm-polish R4.5: blur of a checkbox does not remove a flag that an input still holds', () => {
  const s = stage();
  const field = element('input', 'text');
  const box = element('input', 'checkbox');
  s.focusIn(field);
  s.focusOut(box, null);
  // The checkbox never held the flag, so its blur must not clear the input's flag.
  expect(s.flag()).toBeDefined();
});
