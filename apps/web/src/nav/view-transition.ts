// ui-final-polish R8.1, R8.2 (design C8): a short cross-fade between screens, only when the browser supports it
// and the person has not asked for reduced motion. `update` always runs exactly once.

interface TransitionLike {
  readonly finished?: PromiseLike<unknown>;
  readonly ready?: PromiseLike<unknown>;
}

interface TransitionDocument {
  readonly startViewTransition?: (update: () => void) => TransitionLike | undefined;
}

interface MediaLike {
  readonly matches: boolean;
}

type MatchMedia = (query: string) => MediaLike;

export function shouldAnimate(input: {
  readonly supported: boolean;
  readonly reducedMotion: boolean;
}): boolean {
  return input.supported && !input.reducedMotion;
}

function findMatchMedia(): MatchMedia | null {
  const fromGlobal = (globalThis as { matchMedia?: unknown }).matchMedia;
  if (typeof fromGlobal === 'function') return fromGlobal as MatchMedia;
  const win = (globalThis as { window?: { matchMedia?: unknown } | undefined }).window;
  const fromWindow = win?.matchMedia;
  return typeof fromWindow === 'function' ? (fromWindow as MatchMedia) : null;
}

/** Drops a promise outcome. A rejected finished or ready promise must never surface. */
function drop(promise: PromiseLike<unknown> | undefined): void {
  if (promise === undefined || typeof promise.then !== 'function') return;
  promise.then(
    () => undefined,
    () => undefined,
  );
}

export function go(update: () => void): void {
  const doc = (globalThis as { document?: TransitionDocument | undefined }).document;
  const media = findMatchMedia();
  if (doc === undefined || media === null) {
    update();
    return;
  }
  const start = doc.startViewTransition;
  const reducedMotion = media('(prefers-reduced-motion: reduce)').matches;
  if (typeof start !== 'function' || !shouldAnimate({ supported: true, reducedMotion })) {
    update();
    return;
  }
  const transition = start.call(doc, update);
  drop(transition?.finished);
  drop(transition?.ready);
}
