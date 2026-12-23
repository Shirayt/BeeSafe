import type { HTMLAttributes } from 'react';

type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4';

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  /** The heading's level, when it is not the usual one (h1 for a page's title, h2 for a section's) */
  as?: HeadingLevel;
}

const PAGE_TITLE = 'tw:m-0 tw:font-heading tw:text-[40px] tw:font-semibold tw:leading-[1.1] tw:text-ink';
const SECTION_TITLE = 'tw:m-0 tw:font-heading tw:text-[24px] tw:font-semibold tw:leading-[1.2] tw:text-ink';

const join = (...classes: (string | undefined)[]) => classes.filter(Boolean).join(' ');

/** The title of a teacher page. `className` adds layout (margins, wrapping) */
export function PageTitle({ as: Element = 'h1', className, ...rest }: HeadingProps) {
  return <Element {...rest} className={join(PAGE_TITLE, className)} />;
}

/** The title of a section of a teacher page. `className` adds layout (margins, wrapping) */
export function SectionTitle({ as: Element = 'h2', className, ...rest }: HeadingProps) {
  return <Element {...rest} className={join(SECTION_TITLE, className)} />;
}
