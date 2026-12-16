import { useTranslation } from 'react-i18next';
import { useFrameStore, type FrameStore } from './frame-store.ts';

/** What the HUD shows in a world; null on the map */
export interface HudView {
  hearts: number;
  /** Hearts drawn: the level's, or more after a jar of honey */
  slots: number;
  nectar: number;
  /** The messages decided, and the world's creatures (not with the boss) */
  decided: number;
  creatures: number;
  /** How far QueenB is to the hive, 0–100 */
  progress: number;
  boss: { hits: number; total: number; left: number } | null;
}

/** The pills at the top of the world, and with the boss its bar at the bottom, as hud() and bossHud() drew them */
export function KingdomHud({ store }: { store: FrameStore<HudView | null> }) {
  const { t } = useTranslation();
  const hud = useFrameStore(store);
  return (
    <>
      <div className="hud" id="hud">
        {hud && (
          <>
            <span className="pill">
              <span className="hearts">
                {Array.from({ length: hud.slots }, (_, i) => (
                  <i key={i} className={i < hud.hearts ? '' : 'lost'} />
                ))}
              </span>
            </span>
            <span className="pill">{t('beeKingdom.hud.nectar', { count: hud.nectar })}</span>
            {hud.boss ? (
              <span className="pill">
                {t('beeKingdom.hud.cloudHits', { hits: hud.boss.hits, total: hud.boss.total })}
              </span>
            ) : (
              <>
                <span className="pill">
                  {t('beeKingdom.hud.messages', { done: hud.decided, total: hud.creatures })}
                </span>
                <span className="prog">
                  <b style={{ width: `${String(hud.progress)}%` }} />
                </span>
              </>
            )}
          </>
        )}
      </div>
      {hud?.boss && (
        <div id="bossbar" className="bossbar">
          <b>{t('beeKingdom.boss.name')}</b>
          <span>
            <i style={{ width: `${String(hud.boss.left)}%` }} />
          </span>
        </div>
      )}
    </>
  );
}
