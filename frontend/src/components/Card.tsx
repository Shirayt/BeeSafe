import type { HTMLAttributes, ReactNode } from 'react';

export type CardTint = 'honey' | 'mint' | 'lavender';

const TINTS: Record<CardTint, string> = {
  honey: 'tw:bg-yel-light',
  mint: 'tw:bg-mint-light',
  lavender: 'tw:bg-pink-light',
};

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'className'> {
  as?: 'div' | 'section' | 'li';
  tint?: CardTint;
  /** The padding classes, 24px when not given */
  padding?: string;
  /** Layout of what is inside; colors, borders and padding come from the card */
  className?: string;
  children: ReactNode;
}

export function Card({
  as: Element = 'div',
  tint,
  padding = 'tw:p-6',
  className,
  children,
  ...rest
}: CardProps) {
  const classes = [
    'tw:rounded-[16px] tw:border-[1.5px] tw:border-line tw:shadow-[0_3px_0_var(--pop)]',
    tint ? TINTS[tint] : 'tw:bg-card',
    padding,
    className,
  ];
  return (
    <Element {...rest} className={classes.filter(Boolean).join(' ')}>
      {children}
    </Element>
  );
}
