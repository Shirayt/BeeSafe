import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

export function HeaderAccountLink() {
  const { t } = useTranslation();
  const label = t('login.account');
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
