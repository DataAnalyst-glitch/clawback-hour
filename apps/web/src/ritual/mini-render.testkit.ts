// Test support for ui-calm-polish task 1.3 (not a test itself, not shipped). No DOM library exists in this project
// (adding one needs the owner's yes), so this is a tiny stand-in renderer, in the same spirit as the hook stand-ins
// in a11y/use-screen-focus.test.tsx and ritual/details-body.consent.test.tsx, but shared and able to walk a whole tree.
// It renders the REAL components: function and class components are called, hooks keep their state per tree position,
// effects run after a render when their dependencies changed, and a state change re-renders at once. Host elements are
// returned as plain nodes so a test can find a button by its text and call its onClick. A `ref` on a host element is
// given a fake element that counts focus() calls. Context providers are honoured.
// Use it from a test file with:
//   vi.mock('react', async (importOriginal) => {
//     const kit = await import('./mini-render.testkit');
//     return kit.withMiniHooks(await importOriginal<typeof import('react')>());
//   });
import type { EffectCallback } from 'react';

export interface FakeElement {
  readonly tag: string;
  focusCalls: number;
  focus(): void;
  readonly textContent: string;
}

export interface HostNode {
  readonly kind: 'host';
  readonly tag: string;
  readonly props: Readonly<Record<string, unknown>>;
  readonly children: readonly Out[];
  readonly path: string;
}
export type Out = HostNode | string;

interface Fiber {
  readonly name: string;
  readonly hooks: unknown[];
}
interface EffectSlot {
  deps: readonly unknown[] | undefined;
  cleanup: (() => void) | undefined;
  ran: boolean;
}
interface ElementLike {
  readonly $$typeof: symbol;
  readonly type: unknown;
  readonly key: string | null;
  readonly props: Record<string, unknown>;
  readonly ref?: unknown;
}
interface ContextLike {
  readonly $$typeof: symbol;
  _currentValue?: unknown;
  _context?: ContextLike;
}

interface Active {
  readonly root: MiniRoot;
  readonly fiber: Fiber;
  index: number;
}

let active: Active | null = null;
const contextStack = new Map<unknown, unknown[]>();

function need(): Active {
  if (active === null) throw new Error('A hook was called outside a mini render');
  return active;
}

function sameDeps(a: readonly unknown[] | undefined, b: readonly unknown[] | undefined): boolean {
  if (a === undefined || b === undefined) return false;
  if (a.length !== b.length) return false;
  return a.every((v, i) => Object.is(v, b[i]));
}

function useState(initial: unknown): readonly [unknown, (next: unknown) => void] {
  const a = need();
  const at = a.index;
  a.index += 1;
  if (!(at in a.fiber.hooks)) {
    a.fiber.hooks[at] = typeof initial === 'function' ? (initial as () => unknown)() : initial;
  }
  const fiber = a.fiber;
  const root = a.root;
  const set = (next: unknown): void => {
    const old = fiber.hooks[at];
    const value = typeof next === 'function' ? (next as (o: unknown) => unknown)(old) : next;
    if (Object.is(value, old)) return;
    fiber.hooks[at] = value;
    root.invalidate();
  };
  return [fiber.hooks[at], set] as const;
}

function useRef(initial: unknown): { current: unknown } {
  const a = need();
  const at = a.index;
  a.index += 1;
  if (!(at in a.fiber.hooks)) a.fiber.hooks[at] = { current: initial };
  return a.fiber.hooks[at] as { current: unknown };
}

function useMemo<T>(make: () => T, deps?: readonly unknown[]): T {
  const a = need();
  const at = a.index;
  a.index += 1;
  const known = a.fiber.hooks[at] as { deps: readonly unknown[] | undefined; value: T } | undefined;
  if (known !== undefined && sameDeps(known.deps, deps)) return known.value;
  const made = { deps, value: make() };
  a.fiber.hooks[at] = made;
  return made.value;
}

function useCallback<T>(fn: T, deps?: readonly unknown[]): T {
  return useMemo(() => fn, deps);
}

function useContext(context: ContextLike): unknown {
  const stack = contextStack.get(context);
  if (stack !== undefined && stack.length > 0) return stack[stack.length - 1];
  return context._currentValue;
}

function useEffect(effect: EffectCallback, deps?: readonly unknown[]): void {
  const a = need();
  const at = a.index;
  a.index += 1;
  const slot = (a.fiber.hooks[at] ?? {
    deps: undefined,
    cleanup: undefined,
    ran: false,
  }) as EffectSlot;
  a.fiber.hooks[at] = slot;
  if (slot.ran && sameDeps(slot.deps, deps)) return;
  a.root.schedule(a.fiber.name, () => {
    slot.cleanup?.();
    slot.ran = true;
    slot.deps = deps;
    const cleanup = effect();
    slot.cleanup = typeof cleanup === 'function' ? cleanup : undefined;
  });
}

/** Returns a copy of the real react module whose hooks are the stand-ins above. */
export function withMiniHooks<T extends object>(actual: T): T {
  const hooks = {
    useState,
    useRef,
    useMemo,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect: useEffect,
  };
  const defaultExport = (actual as { default?: object }).default;
  return {
    ...actual,
    ...hooks,
    ...(defaultExport === undefined ? {} : { default: { ...defaultExport, ...hooks } }),
  };
}

export interface MiniRootOptions {
  /** Which components may run effects. Default: all. Others render but their effects are skipped. */
  readonly effectsFor?: (componentName: string) => boolean;
}

export class MiniRoot {
  private readonly fibers = new Map<string, Fiber>();
  private readonly fakes = new Map<string, FakeElement>();
  private queue: { readonly name: string; readonly run: () => void }[] = [];
  private depth = 0;
  private dirty = false;
  private rendering = false;
  tree: readonly Out[] = [];

  constructor(
    private readonly make: () => unknown,
    private readonly options: MiniRootOptions = {},
  ) {}

  mount(): void {
    this.dirty = true;
    this.flush();
  }

  invalidate(): void {
    this.dirty = true;
    if (this.depth === 0 && !this.rendering) this.flush();
  }

  schedule(name: string, run: () => void): void {
    const allowed = this.options.effectsFor;
    if (allowed !== undefined && !allowed(name)) return;
    this.queue.push({ name, run });
  }

  /** Runs `fn` (for example a click handler) and renders once afterwards, like a batched update. */
  act(fn: () => void): void {
    this.depth += 1;
    try {
      fn();
    } finally {
      this.depth -= 1;
    }
    if (this.depth === 0 && this.dirty) this.flush();
  }

  fake(path: string): FakeElement | undefined {
    return this.fakes.get(path);
  }

  private flush(): void {
    for (let guard = 0; guard < 25 && this.dirty; guard += 1) {
      this.dirty = false;
      this.rendering = true;
      this.queue = [];
      try {
        this.tree = this.expand(this.make(), 'root');
      } finally {
        this.rendering = false;
      }
      const effects = this.queue;
      this.queue = [];
      this.depth += 1;
      try {
        for (const e of effects) e.run();
      } finally {
        this.depth -= 1;
      }
    }
  }

  private expand(node: unknown, path: string): readonly Out[] {
    if (node === null || node === undefined || typeof node === 'boolean') return [];
    if (typeof node === 'string' || typeof node === 'number') return [String(node)];
    if (Array.isArray(node)) {
      return node.flatMap((child: unknown, i) => {
        const key = (child as ElementLike | null)?.key;
        return this.expand(child, `${path}/${key ?? String(i)}`);
      });
    }
    const el = node as ElementLike;
    const type = el.type;
    const here = `${path}/${typeof type === 'string' ? type : this.nameOf(type)}`;
    if (typeof type === 'string') {
      const props = el.props;
      const children = this.expand(props['children'], here);
      const ref = (props['ref'] ?? el.ref) as { current: unknown } | null | undefined;
      if (ref !== null && typeof ref === 'object' && 'current' in ref) {
        let fake = this.fakes.get(here);
        if (fake === undefined) {
          const made: FakeElement = {
            tag: type,
            focusCalls: 0,
            focus: () => {
              made.focusCalls += 1;
            },
            get textContent() {
              return children.map(textOf).join('');
            },
          };
          fake = made;
          this.fakes.set(here, fake);
        }
        ref.current = fake;
      }
      return [{ kind: 'host', tag: type, props, children, path: here }];
    }
    if (typeof type === 'symbol') return this.expand(el.props['children'], here);
    if (typeof type === 'function') {
      const proto = (type as { prototype?: { isReactComponent?: unknown } }).prototype;
      if (proto?.isReactComponent !== undefined) {
        const Cls = type as new (props: unknown) => { props: unknown; render: () => unknown };
        const instance = new Cls(el.props);
        instance.props = el.props;
        return this.expand(instance.render(), here);
      }
      return this.callFunction(type as (props: unknown) => unknown, el.props, here);
    }
    if (type !== null && typeof type === 'object') {
      const t = type as ContextLike & {
        render?: (props: unknown, ref: unknown) => unknown;
        type?: unknown;
      };
      if (typeof t.render === 'function') {
        const render = t.render;
        return this.callFunction((p) => render(p, null), el.props, here);
      }
      if (t.type !== undefined) return this.expand({ ...el, type: t.type }, path);
      const context = t._context ?? t;
      const stack = contextStack.get(context) ?? [];
      contextStack.set(context, stack);
      stack.push(el.props['value']);
      try {
        return this.expand(el.props['children'], here);
      } finally {
        stack.pop();
      }
    }
    return [];
  }

  private nameOf(type: unknown): string {
    if (typeof type === 'function') return (type as { name: string }).name || 'anonymous';
    return 'object';
  }

  private callFunction(
    fn: (props: unknown) => unknown,
    props: unknown,
    path: string,
  ): readonly Out[] {
    let fiber = this.fibers.get(path);
    if (fiber === undefined) {
      fiber = { name: fn.name || 'anonymous', hooks: [] };
      this.fibers.set(path, fiber);
    }
    const previous = active;
    active = { root: this, fiber, index: 0 };
    let output: unknown;
    try {
      output = fn(props);
    } finally {
      active = previous;
    }
    return this.expand(output, path);
  }
}

export function textOf(out: Out): string {
  return typeof out === 'string' ? out : out.children.map(textOf).join('');
}

export function findAll(nodes: readonly Out[], test: (node: HostNode) => boolean): HostNode[] {
  const found: HostNode[] = [];
  const walk = (list: readonly Out[]): void => {
    for (const item of list) {
      if (typeof item === 'string') continue;
      if (test(item)) found.push(item);
      walk(item.children);
    }
  };
  walk(nodes);
  return found;
}

/** Host `button` nodes whose visible text equals `label` (icons add no text). */
export function buttonsLabelled(root: MiniRoot, label: string): HostNode[] {
  return findAll(root.tree, (n) => n.tag === 'button' && textOf(n).trim() === label);
}

export function allText(root: MiniRoot): string {
  return root.tree.map(textOf).join(' ');
}

/** Calls the onClick of the one button with this label. Throws when it is missing or not unique. */
export function click(root: MiniRoot, label: string): void {
  const found = buttonsLabelled(root, label);
  if (found.length !== 1) {
    throw new Error(`expected one button "${label}", found ${String(found.length)}`);
  }
  const handler = found[0]?.props['onClick'];
  if (typeof handler !== 'function') throw new Error(`button "${label}" has no onClick`);
  root.act(() => {
    (handler as () => void)();
  });
}
