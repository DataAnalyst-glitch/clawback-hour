// hero-path R6.4, R6.6 (task 4.1): a titled block. `labelledBy` is the id of the heading inside it.
import type { ReactNode } from 'react';

export function Card({
  labelledBy,
  children,
}: {
  readonly labelledBy?: string;
  readonly children?: ReactNode;
}) {
  return (
    <section className="card" aria-labelledby={labelledBy}>
      {children}
    </section>
  );
}
