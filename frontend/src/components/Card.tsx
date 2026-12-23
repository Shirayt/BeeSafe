import type { HTMLAttributes, ReactNode } from 'react';

export type CardTint = 'honey';

const TINTS: Record<CardTint, string> = {
  honey: 'tw:border-honey-line tw:bg-warm',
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
    'tw:rounded-[18px] tw:border-[1.5px] tw:shadow-lift',
    tint ? TINTS[tint] : 'tw:border-line tw:bg-card',
    padding,
    className,
  ];
  return (
    <Element {...rest} className={classes.filter(Boolean).join(' ')}>
      {children}
    </Element>
  );
}
