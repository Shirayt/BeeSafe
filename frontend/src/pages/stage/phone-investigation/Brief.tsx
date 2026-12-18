import type { StageNumber, StoredUnit } from '@beesafe/shared';
import { m } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { PhoneInvestigationText } from '../../../content/types.ts';
import { useLangAttributes } from '../../../i18n/lang-attributes.ts';
import { QueenBOpening } from '../kit/QueenBLines.tsx';
import { APP_COLORS } from './app-icons.tsx';
import { MissionComb } from './Honeycomb.tsx';
import { APPEAR } from './motion.ts';

/* The colours of the small phone's apps, as on the phone in the game */
const MINI_APPS = [
  APP_COLORS.msgs,
  APP_COLORS.pixo,
  APP_COLORS.instagram,
  APP_COLORS.search,
  APP_COLORS.settings,
  APP_COLORS.mail,
];

/** A small drawing of the phone of the game, by the title: honey wallpaper and its colourful apps */
function PhoneIcon() {
  return (
    <svg className="brief-phone" viewBox="0 0 30 50" aria-hidden="true">
      <rect x="1" y="1" width="28" height="48" rx="6" className="brief-phone-frame" />
      <rect x="3.5" y="4" width="23" height="42" rx="4" className="brief-phone-screen" />
      {MINI_APPS.map((color, i) => (
        <rect
          key={color}
          x={6 + (i % 3) * 6.5}
          y={10 + Math.floor(i / 3) * 7}
          width="5"
          height="5"
          rx="1.5"
          fill={color}
        />
      ))}
      <rect x="6" y="37" width="18" height="5" rx="2.5" className="brief-phone-dock" />
    </svg>
  );
}

export interface BriefProps {
  unit: StoredUnit;
  stage: StageNumber;
  story: PhoneInvestigationText;
  storyLang: string;
  /** The links that solve the case */
  needed: number;
  onStart: () => void;
}

/**
 * The opening screen: the case's label and title, Talia's message, and the mission, with a honeycomb of the case's
 * links (how many solve it, of all of them), its steps, and the button that opens the phone
 */
export function Brief({ unit, stage, story, storyLang, needed, onStart }: BriefProps) {
  const { t } = useTranslation();
  const lang = useLangAttributes(storyLang);
  const { tag, title, messageFrom, message, steps } = story.brief;
  const total = story.pairs.length;
  return (
    <m.section className="brief box" id="brief" {...APPEAR}>
      <QueenBOpening unit={unit} stage={stage} />
      <span className="tag" {...lang}>
        {tag}
      </span>
      <h2 className="brief-title" {...lang}>
        <PhoneIcon />
        <span>{title}</span>
      </h2>
      <div className="opening-message" {...lang}>
        <strong>{messageFrom}</strong>
        {message.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <section className="mission" aria-labelledby="missionTitle">
        <h3 id="missionTitle">{t('phoneInvestigation.brief.mission')}</h3>
        <MissionComb needed={Math.min(needed, total)} total={total} />
        <p className="mission-goal">{t('phoneInvestigation.brief.goal', { needed, total })}</p>
        <ol className="mission-steps" {...lang}>
          {steps.map((step, index) => (
            <li key={step}>
              <span className="step-num" aria-hidden="true">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>
      <button type="button" className="btn start-btn" id="startBtn" onClick={onStart}>
        {t('phoneInvestigation.brief.start')}
      </button>
    </m.section>
  );
}
