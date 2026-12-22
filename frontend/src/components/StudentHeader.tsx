import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useFormat } from '../i18n/format.ts';
import { QueenB } from '../queenb/QueenB.tsx';
import { useBee } from '../queenb/use-bee.ts';
import { BeeSafeLogo } from './BeeSafeLogo.tsx';
import { HeaderAccountLink } from './HeaderAccountLink.tsx';

/** The top bar of the map and the closet: the logo, the streak, the XP, the certificates, and QueenB, who opens the closet */
export function StudentHeader({ inert = false }: { inert?: boolean }) {
  const { t } = useTranslation();
  const format = useFormat();
  const { look, stats } = useBee();
  return (
    <header className="top student-header" inert={inert}>
      <div className="logo">
        <BeeSafeLogo />
        BeeSafe
      </div>
      <span className="stat fire" title={t('common.stats.streakTitle')}>
        <svg viewBox="0 0 24 24" fill="#8A6EE8" stroke="#2D2545" strokeWidth="1.8">
          <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" />
        </svg>
        <span id="streak" dir="ltr">
          {stats.streak}
        </span>{' '}
        <span id="streakDays">{t('common.stats.days', { count: stats.streak })}</span>
      </span>
      <span className="stat xp" title={t('common.stats.xpTitle')}>
        <svg viewBox="0 0 24 24" fill="#FFD95A" stroke="#2D2545" strokeWidth="1.8">
          <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
        </svg>
        <span id="total" dir="ltr">
          {format.number(stats.xp)}
        </span>{' '}
        XP
      </span>
      <span className="stat cup" title={t('common.stats.certificatesTitle')}>
        <svg viewBox="0 0 24 24" fill="#FFD95A" stroke="#2D2545" strokeWidth="1.8">
          <path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4M17 5h4v2a4 4 0 0 1-4 4M12 13v4M8 21h8l-1-4H9z" />
        </svg>
        <span id="certs">{stats.certificates}</span>
      </span>
      <Link className="stat bee" to="/closet" title={t('common.closet')} aria-label={t('common.closet')}>
        <span id="hbee">
          <QueenB look={look} still decorative />
        </span>
      </Link>
      <HeaderAccountLink />
      {/* Where QueenB's chat bee sits on a phone, on the map (queenb/buddy). Empty it takes no room */}
      <div className="bd-slot" />
    </header>
  );
}
