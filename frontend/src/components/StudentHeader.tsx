import { useTranslation } from 'react-i18next';
import { useFormat } from '../i18n/format.ts';
import { closetProgress } from '../queenb/unlock.ts';
import { useBee } from '../queenb/use-bee.ts';
import { BeeSafeLogo } from './BeeSafeLogo.tsx';
import { HeaderAccountLink } from './HeaderAccountLink.tsx';
import { HeaderTools, MapTool } from './HeaderTools.tsx';

/** The top bar of the map, the closet and the certificate, laid out as a stage's (StageHeader): the way back to the
    map first, then the logo, the streak, the XP and the certificates, and at the end the tools every student page has
    (the closet, with a dot when items opened since it was last seen, the language, the look) and the account's
    settings. The layout is in theme.css (.site-header); each page gives it its colours */
export function StudentHeader() {
  const { t } = useTranslation();
  const format = useFormat();
  const { player, stats, allOpen } = useBee();
  const closetFresh = closetProgress(stats, allOpen).open > player.closetSeen;
  return (
    <header className="top student-header site-header">
      <MapTool />
      <div className="logo">
        <BeeSafeLogo />
        BeeSafe
      </div>
      {/* Where QueenB's chat bee sits on a phone, on the map (queenb/buddy). Empty it takes no room */}
      <div className="bd-slot" />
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
      <HeaderTools closetFresh={closetFresh} last={<HeaderAccountLink tool />} />
    </header>
  );
}
