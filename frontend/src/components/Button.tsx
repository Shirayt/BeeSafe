import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';

export type ButtonVariant = 'primary' | 'secondary' | 'dark';

/* The teacher size. Its own classes and not .btn, which each page's sheet styles its own way */
const BASE =
  'tw:inline-flex tw:min-h-12 tw:items-center tw:justify-center tw:gap-2 tw:rounded-[14px] tw:px-6 tw:font-body tw:text-base tw:font-semibold tw:no-underline tw:shadow-[0_3px_0_var(--pop)] tw:transition-transform tw:hover:-translate-y-px tw:disabled:pointer-events-none tw:disabled:opacity-40';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'tw:border-0 tw:bg-pink-strong tw:text-white',
  secondary: 'tw:border-[1.5px] tw:border-line tw:bg-card tw:text-ink',
  dark: 'tw:border-0 tw:bg-deep tw:text-white',
};

interface Common {
  /** One primary button in an area */
  variant?: ButtonVariant;
  children: ReactNode;
}

export type ButtonProps = Common &
  (
    | { to: string; type?: never; disabled?: never; onClick?: never }
    | ({ to?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
  );

/** A button, or with `to` a link to a page that looks like one */
export function Button({ variant = 'primary', children, ...props }: ButtonProps) {
  const className = `${BASE} ${VARIANTS[variant]}`;
  if (props.to !== undefined)
    return (
      <Link className={className} to={props.to}>
        {children}
      </Link>
    );
  const { to: _to, type = 'button', ...button } = props;
  return (
    <button {...button} type={type === 'submit' ? 'submit' : 'button'} className={className}>
      {children}
    </button>
  );
}
