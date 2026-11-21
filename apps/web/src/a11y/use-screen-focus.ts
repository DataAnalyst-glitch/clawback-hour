// inclusive-ui R3.3 (task 6.1): when the screen changes, keyboard focus moves to the new screen heading and the live
// region says "Now showing: <title>". The first render never moves focus, so the page load keeps its own start.
import { useEffect, useRef, type RefObject } from 'react';
import type { Translate } from '../i18n/translate';
import { useAnnounce } from './announcer';

/** Returns the ref for the screen's `h2` (with `tabIndex={-1}`). Pass `t` to also announce the new screen. */
export function useScreenFocus(
  screenId: string,
  t?: Translate,
): RefObject<HTMLHeadingElement | null> {
  const heading = useRef<HTMLHeadingElement>(null);
  const previous = useRef(screenId);
  const latest = useRef(t);
  const announce = useAnnounce();
  latest.current = t;

  useEffect(() => {
    if (previous.current === screenId) return;
    previous.current = screenId;
    const element = heading.current;
    if (element === null) return;
    element.focus();
    // ui-calm-polish R9.7: after focus, show the top of the new screen (instant; skipped where there is no window).
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
    const translate = latest.current;
    if (translate !== undefined) {
      announce(translate('a11y.screenChanged', { title: element.textContent }));
    }
  }, [screenId]);

  return heading;
}
