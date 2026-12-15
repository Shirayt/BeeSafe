import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { QueenB } from '../../queenb/QueenB.tsx';
import { closetProgress } from '../../queenb/unlock.ts';
import type { Bee } from '../../queenb/use-bee.ts';

/** The way to the closet: how many special items are open, which comes next, and "new!" when more opened since the last look */
export function ClosetCard({ bee }: { bee: Bee }) {
  const { t } = useTranslation();
  const { open, total, next } = closetProgress(bee.stats, bee.allOpen);
  return (
    <Link className="box closetc" to="/closet" id="closetc">
      <span className="cb">
        <QueenB look={bee.look} expression="wink" decorative />
      </span>
      <span>
        <b>
          {t('common.closet')}
          {open > bee.player.closetSeen && <span className="newb">{t('map.closet.new')}</span>}
        </b>
        <small>
          {next
            ? t('map.closet.openedNext', { open, total, xp: next.xp })
            : t('map.closet.opened', { open, total })}
        </small>
      </span>
      <span className="go2">{t('map.closet.dress')}</span>
    </Link>
  );
}
