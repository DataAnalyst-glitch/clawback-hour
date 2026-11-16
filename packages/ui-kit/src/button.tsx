// hero-path R6.4, R6.6 (task 4.1): the button. Same class names the app already uses.
// inclusive-ui R2.8 (task 4.2): an optional icon sits before the label; the label always stays.
import type { ReactNode } from 'react';

export function Button({
  variant,
  pressed,
  disabled,
  onClick,
  icon,
  children,
}: {
  readonly variant: 'primary' | 'secondary';
  readonly pressed?: boolean;
  readonly disabled?: boolean;
  readonly onClick?: () => void;
  readonly icon?: ReactNode;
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
      {icon}
      {children}
    </button>
  );
}
