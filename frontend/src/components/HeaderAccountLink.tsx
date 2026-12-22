import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router';
import { PersonIcon } from './icons.tsx';

/**
 * The way to the account's settings. In the teachers' header with its name; in a student page's header as one of its
 * tools (`tool`), of the same size as the others, its name in its label and tooltip
 */
export function HeaderAccountLink({ tool = false }: { tool?: boolean }) {
  const { t } = useTranslation();
  const label = t('login.account');
  if (tool)
    return (
      <NavLink className="header-tool header-account-tool" to="/account" aria-label={label} title={label}>
        <PersonIcon />
      </NavLink>
    );
  return (
    <Link className="header-account" to="/account" aria-label={label} title={label}>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        <circle cx="12" cy="8" r="3.25" />
        <path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
      </svg>
      <span>{label}</span>
    </Link>
  );
}
