// inclusive-ui R3.1, R3.3 (task 6.1): the heading of a victim screen. It is an h2 that can take programmatic focus.
// The ref comes from the one useScreenFocus call in HeroApp, so only one screen heading holds it at a time.
import { createContext, useContext, type ReactNode, type RefObject } from 'react';

const HeadingRefContext = createContext<RefObject<HTMLHeadingElement | null> | null>(null);

export const HeadingRefProvider = HeadingRefContext.Provider;

export function ScreenHeading({
  id,
  children,
}: {
  readonly id?: string;
  readonly children?: ReactNode;
}) {
  const ref = useContext(HeadingRefContext);
  return (
    <h2 id={id} ref={ref} tabIndex={-1}>
      {children}
    </h2>
  );
}
