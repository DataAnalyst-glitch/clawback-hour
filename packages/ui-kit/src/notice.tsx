// hero-path R6.4, R6.6 (task 4.1): a short status message box.
import type { ReactNode } from 'react';

export function Notice({ children }: { readonly children?: ReactNode }) {
  return (
    <div className="notice-box" role="status">
      {children}
    </div>
  );
}
