// ui-calm-polish R4.1 (task 3.4): writes the measured helpline bar height to `--helpline-height` on `html`,
// so the page keeps room under the fixed bar. Set on mount. On unmount it is removed only when no other bar is
// left; otherwise the other bar is measured, so many bars over time are safe.
import { useLayoutEffect } from 'react';
import { barHeightValue } from './bar-height';

const PROPERTY = '--helpline-height';
const INPUT_FOCUS_ATTRIBUTE = 'data-input-focus';

/** The first `.helpline` in the page that is not `self`, or null (also null when there is no DOM query API). */
function otherBar(self: unknown): { readonly offsetHeight: number } | null {
  if (typeof document.getElementsByClassName !== 'function') return null;
  const bars = Array.from(document.getElementsByClassName('helpline')) as HTMLElement[];
  return bars.find((el) => el !== self) ?? null;
}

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
    // The CSS changes the bar's height when `data-input-focus` flips on html. ResizeObserver reports that one
    // frame later; a MutationObserver callback runs as a microtask, before the next frame, so the padding
    // never lags the bar. offsetHeight forces the layout, so the value read is the new one.
    let mutations: MutationObserver | null = null;
    if (typeof MutationObserver === 'function') {
      mutations = new MutationObserver(apply);
      mutations.observe(document.documentElement, {
        attributes: true,
        attributeFilter: [INPUT_FOCUS_ATTRIBUTE],
      });
    }
    return () => {
      mutations?.disconnect();
      observer?.disconnect();
      // A bar that unmounts must never drop the padding to the CSS fallback while another bar is on the page:
      // measure that bar instead. Only when no other bar is left is the property removed.
      const other = otherBar(element);
      const value = other === null ? null : barHeightValue(other.offsetHeight);
      if (value === null) style.removeProperty(PROPERTY);
      else style.setProperty(PROPERTY, value);
    };
  }, [ref]);
}
