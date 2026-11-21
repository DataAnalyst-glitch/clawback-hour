// ui-calm-polish R4.1 (task 3.4): writes the measured helpline bar height to `--helpline-height` on `html`,
// so the page keeps room under the fixed bar. Set on mount, removed on unmount, so many bars over time are safe.
import { useLayoutEffect } from 'react';
import { barHeightValue } from './bar-height';

const PROPERTY = '--helpline-height';

export function useBarHeight(ref: {
  readonly current: { readonly offsetHeight: number } | null;
}): void {
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return undefined;
    const style = document.documentElement.style;
    const apply = (): void => {
      const value = barHeightValue(element.offsetHeight);
      if (value === null) style.removeProperty(PROPERTY);
      else style.setProperty(PROPERTY, value);
    };
    apply();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(apply);
      observer.observe(element as unknown as Element);
    }
    return () => {
      observer?.disconnect();
      style.removeProperty(PROPERTY);
    };
  }, [ref]);
}
