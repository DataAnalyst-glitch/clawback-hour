// hero-path R6.4, R6.6 (task 4.1): the button. Same class names the app already uses.
import type { ReactNode } from 'react';

export function Button({
  variant,
  pressed,
  disabled,
  onClick,
  children,
}: {
  readonly variant: 'primary' | 'secondary';
  readonly pressed?: boolean;
  readonly disabled?: boolean;
  readonly onClick?: () => void;
  readonly children?: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`button button-${variant}`}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
