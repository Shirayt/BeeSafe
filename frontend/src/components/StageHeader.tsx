import { STAGE_COUNT, type StageNumber, type UnitV5 } from '@beesafe/shared';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useContent } from '../content/content.ts';
import { useLangAttributes } from '../i18n/lang-attributes.ts';
import { useSound } from '../sound/sound-context.ts';
import { HeaderTools, MapTool } from './HeaderTools.tsx';
import { HowToPlayDialog } from './HowToPlayDialog.tsx';
import { HelpIcon, SoundIcon } from './icons.tsx';
import { ProgressDots } from './ProgressDots.tsx';

/* Stands for the unit's title in the translated heading, so the title can keep its own language */
const TITLE_MARK = '\u0000';

/* How long the XP stays bigger after it changes (.xp.bump in stage-header.css) */
const BUMP_MS = 220;

/** The XP badge grows for a moment when the XP changes, not when the page opens */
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
  unit: Pick<UnitV5, 'title' | 'lang'>;
  stage: StageNumber;
  xp: number;
  /** This stage is finished: its dot shows it before the stage has ended (the time machine) */
  done?: boolean;
  /** Also a line with the stage's name, above the unit's (stage 4) */
  withStageName?: boolean;
  /** "How to play" opened or closed: the page stops its game meanwhile */
  onHelp?: (open: boolean) => void;
  /** The page's own buttons, after the XP and before the shared tools */
  children?: ReactNode;
}

/**
 * The bar at the top of a stage, laid out as the other student pages' (StudentHeader, theme.css .site-header): the way
 * back to the map first, the unit, "stage N of 4" and its goal, the progress dots, the XP, and at the end the tools
 * of every student page (the closet, the language, the look) with "how to play" and the mute button last.
 * styles/stage-header.css gives it the stages' colours
 */
export function StageHeader({
  unit,
  stage,
  xp,
  done = false,
  withStageName = false,
  onHelp,
  children,
}: StageHeaderProps) {
  const { t } = useTranslation();
  const { muted, toggleMuted } = useSound();
  const stages = useContent('stages');
  const stageText = stages.data[stage - 1];
  const stageLang = useLangAttributes(stages.lang);
  const unitLang = useLangAttributes(unit.lang);
  const badgeRef = useBump(xp);
  const [help, setHelp] = useState(false);
  const showHelp = (open: boolean) => {
    setHelp(open);
    onHelp?.(open);
  };
  /* "Unit: …", around the title in the unit's language */
  const [beforeTitle, afterTitle = ''] = t('units.heading', { title: TITLE_MARK }).split(TITLE_MARK);
  return (
    <header className="top site-header stage-top">
      <MapTool />
      <div className="stage-title">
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
          <span {...stageLang}>{stageText?.goal}</span>
        </div>
      </div>
      {/* Where QueenB's bee sits on a phone, in stages 2 to 4 (queenb/buddy). Empty it takes no room */}
      <div className="bd-slot" />
      <ProgressDots stage={stage} done={done} />
      <div className="xp" id="xp" dir="ltr" data-xp={xp} ref={badgeRef}>
        {t('common.xp', { xp })}
      </div>
      {children}
      <HeaderTools
        last={
          <>
            <button
              type="button"
              className="header-tool header-help"
              id="help"
              aria-label={t('stage.help.title')}
              title={t('stage.help.title')}
              onClick={() => {
                showHelp(true);
              }}
            >
              <HelpIcon />
            </button>
            <button
              type="button"
              className="header-tool header-sound"
              id="snd"
              aria-label={t('stage.mute')}
              title={t('stage.mute')}
              aria-pressed={muted}
              onClick={toggleMuted}
            >
              <SoundIcon />
            </button>
          </>
        }
      />
      {help && (
        <HowToPlayDialog
          stage={stage}
          onClose={() => {
            showHelp(false);
          }}
        />
      )}
    </header>
  );
}
