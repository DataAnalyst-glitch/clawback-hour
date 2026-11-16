// inclusive-ui R2.8 (task 4.1): the shared svg frame of the ten icons. Decorative: hidden from screen readers, no
// title, colour from the text colour. The visible text label always stays beside an icon.
import type { ReactNode } from 'react';

export interface IconProps {
  readonly size?: number;
}

export function IconBase({
  size = 24,
  children,
}: {
  readonly size?: number;
  readonly children?: ReactNode;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}
