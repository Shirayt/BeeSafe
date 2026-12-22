import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';

export type ButtonVariant = 'primary' | 'secondary';

/* The honey buttons of styles/honey-button.css, which every teacher page loads (TEACHER_PAGE) */
const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'btn',
  secondary: 'btn alt',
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
  const className = VARIANTS[variant];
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
