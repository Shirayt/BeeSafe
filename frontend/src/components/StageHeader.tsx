import { STAGE_COUNT, type StageNumber, type StoredUnit } from '@beesafe/shared';
import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useContent } from '../content/content.ts';
import { useLangAttributes } from '../i18n/lang-attributes.ts';
import { useSound } from '../sound/sound-context.ts';
import { MapIcon, SoundIcon } from './icons.tsx';
import { ProgressDots } from './ProgressDots.tsx';

/* Stands for the unit's title in the translated heading, so the title can keep its own language */
const TITLE_MARK = '\u0000';

/* How long the XP stays bigger after it changes (.xp.bump in stage-header.css) */
const BUMP_MS = 220;

/** The XP badge grows for a moment when the XP changes, as Utils.showXp did; not when the page opens */
function useBump(xp: number) {
  const badgeRef = useRef<HTMLDivElement>(null);
  const shownRef = useRef(xp);
  useEffect(() => {
    const badge = badgeRef.current;
    if (shownRef.current === xp || !badge) return;
    shownRef.current = xp;
    badge.classList.add('bump');
    const timer = setTimeout(() => {
      badge.classList.remove('bump');
    }, BUMP_MS);
    return () => {
      clearTimeout(timer);
      badge.classList.remove('bump');
    };
  }, [xp]);
  return badgeRef;
}

export interface StageHeaderProps {
  unit: StoredUnit;
  stage: StageNumber;
  xp: number;
  /** This stage is finished: its dot shows it (stage 5, when the certificate appears) */
  done?: boolean;
  /** Also a line with the stage's name, above the unit's (stage 4) */
  withStageName?: boolean;
  /** The page's own buttons, before the mute button (stage 4: its theme button) */
  children?: ReactNode;
}

/**
 * The bar at the top of a stage: a link to the map, the unit, "stage N of 5" and its goal, the progress dots, the
 * XP and the mute button. The same markup as the old <stage-header>, so styles/stage-header.css and each stage's
 * CSS style it unchanged
 */
export function StageHeader({
  unit,
  stage,
  xp,
  done = false,
  withStageName = false,
  children,
}: StageHeaderProps) {
  const { t } = useTranslation();
  const { muted, toggleMuted } = useSound();
  const stages = useContent('stages');
  const stageText = stages.data[stage - 1];
  const stageLang = useLangAttributes(stages.lang);
  const unitLang = useLangAttributes(unit.lang);
  const badgeRef = useBump(xp);
  /* "Unit: …", around the title in the unit's language */
  const [beforeTitle, afterTitle = ''] = t('units.heading', { title: TITLE_MARK }).split(TITLE_MARK);
  return (
    <header className="top">
      <Link
        className="icon-btn back-link"
        to="/"
        aria-label={t('common.backToMap')}
        title={t('common.backToMap')}
      >
        <MapIcon />
      </Link>
      <div>
        {withStageName && (
          <span className="brand">
            <span {...stageLang}>{stageText?.name}</span> ✿
          </span>
        )}
        <h1>
          {beforeTitle}
          <span {...unitLang}>{unit.title}</span>
          {afterTitle}
        </h1>
        <div className="sub">
          <span>{t('stage.of', { n: stage, total: STAGE_COUNT })}</span> ·{' '}
          <span {...stageLang}>{stageText?.goal}</span> <span className="demo">{t('stage.demoContent')}</span>
        </div>
      </div>
      {/* Where QueenB's bee sits on a phone, in stages 2 to 4 (queenb/buddy). Empty it takes no room */}
      <div className="bd-slot" />
      <ProgressDots stage={stage} done={done} />
      <div className="xp" id="xp" dir="ltr" data-xp={xp} ref={badgeRef}>
        {t('common.xp', { xp })}
      </div>
      {children}
      <button
        type="button"
        className="icon-btn"
        id="snd"
        aria-label={t('stage.mute')}
        aria-pressed={muted}
        onClick={toggleMuted}
      >
        <SoundIcon />
      </button>
    </header>
  );
}
