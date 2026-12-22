import type { ReactNode } from 'react';

/** An icon drawn in lines of the text's colour, as the headers' and the entry pages' are. Decorative */
export const line = (children: ReactNode, className?: string) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);
