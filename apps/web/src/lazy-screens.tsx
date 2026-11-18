// tech.md mobile budgets, judge-board R1.1 pattern (F-046): loads the screens after the Pause Gate
// (after-gate-screens.tsx) as a separate chunk. This file is small and stays in the entry chunk.
// Why a loader hook and not React.lazy: React.lazy suspends on the first render of every lazy screen, even when
// the chunk is already loaded, so the heading is not there when the screen changes and focus would not move to it
// (inclusive-ui R3.3). Here the chunk starts loading when the Gate mounts and each screen renders directly once it
// is ready.
// reliability steering: at most 2 retries with exponential backoff and jitter, then the calm generic error with
// the 1930 call link and "Continue safely" (which tries again). While loading, the 1930 call link is shown
// (golden-hour-ritual R1.3: the helpline is always reachable). No new text: existing catalog keys only.
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import type * as AfterGateModule from './after-gate-screens';
import type { Translate } from './i18n/translate';
import { FALLBACK_HELPLINE } from './ritual/ritual-context';

export type AfterGateScreens = typeof AfterGateModule;

export type AfterGateState =
  | { readonly status: 'loading' }
  | { readonly status: 'failed' }
  | { readonly status: 'ready'; readonly screens: AfterGateScreens };

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** Runs `load`; on failure waits 250 ms, then 500 ms (plus up to 100 ms of jitter) and tries again. */
export async function importWithRetry<T>(
  load: () => Promise<T>,
  wait: (ms: number) => Promise<void> = sleep,
  random: () => number = Math.random,
  retries = 2,
): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await load();
    } catch (error: unknown) {
      if (attempt >= retries) throw error;
      await wait(250 * 2 ** attempt + Math.floor(random() * 100));
    }
  }
}

let cached: Promise<AfterGateScreens> | null = null;

/** One shared load of the after-gate chunk. A failed load is forgotten, so the next call tries again. */
export function loadAfterGate(): Promise<AfterGateScreens> {
  cached ??= importWithRetry(() => import('./after-gate-screens')).catch((error: unknown) => {
    cached = null;
    throw error;
  });
  return cached;
}

/** Starts the load when the component mounts. `retry` starts a new load after a failure. */
export function useAfterGate(load: () => Promise<AfterGateScreens> = loadAfterGate): {
  readonly state: AfterGateState;
  readonly retry: () => void;
} {
  const [state, setState] = useState<AfterGateState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    load().then(
      (screens) => {
        if (live) setState({ status: 'ready', screens });
      },
      () => {
        if (live) setState({ status: 'failed' });
      },
    );
    return () => {
      live = false;
    };
  }, [load, attempt]);
  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  return { state, retry };
}

function CallLink({ t }: { readonly t: Translate }) {
  return (
    <p>
      <a className="button button-primary" href={`tel:${FALLBACK_HELPLINE}`}>
        {t('ritual.helpline.call', { number: FALLBACK_HELPLINE })}
      </a>
    </p>
  );
}

/** Shown while the screen loads: the 1930 call action, nothing else. */
export function ScreenLoading({ t }: { readonly t: Translate }) {
  return (
    <div role="status" data-testid="screen-loading">
      <CallLink t={t} />
    </div>
  );
}

/** Shown when the screen could not load: the generic calm message, the 1930 call action and one way to retry. */
export function ScreenLoadError({
  t,
  onRetry,
}: {
  readonly t: Translate;
  readonly onRetry: () => void;
}) {
  return (
    <div className="notice-box" role="status" data-testid="screen-load-error">
      <p>{t('ritual.error.generic')}</p>
      <CallLink t={t} />
      <button type="button" className="button button-secondary" onClick={onRetry}>
        {t('ritual.error.continue')}
      </button>
    </div>
  );
}

/** What to draw in place of an after-gate screen that is not ready yet. */
export function notReady(state: AfterGateState, t: Translate, onRetry: () => void): ReactElement {
  return state.status === 'failed' ? (
    <ScreenLoadError t={t} onRetry={onRetry} />
  ) : (
    <ScreenLoading t={t} />
  );
}
