import type { StageNumber, StoredUnit } from '@beesafe/shared';
import { m } from 'motion/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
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
          style={{ fill: color }}
        />
      ))}
      <rect x="6" y="37" width="18" height="5" rx="2.5" className="brief-phone-dock" />
    </svg>
  );
}

export interface BriefProps {
  unit: StoredUnit;
  stage: StageNumber;
  /** The case's label, in the language of `tagLang` */
  tag: string;
  tagLang: string;
  /** The case's title and the message that opens it, in the language of `storyLang` */
  title: string;
  messageFrom?: string | undefined;
  message: readonly string[];
  storyLang: string;
  /** The mission: what it asks for (a line, or more), and the honeycomb: how many of all the cells it needs */
  goal: ReactNode;
  needed: number;
  total: number;
  /** Its steps, in the language of `stepsLang` */
  steps: readonly string[];
  stepsLang: string;
  /** What comes before the button, such as the levels to choose from */
  children?: ReactNode;
  start: { label: string; id: string };
  onStart: () => void;
}

/**
 * The opening screen of stage 1: the case's label and title, the message that opens it, and the mission, with a
 * honeycomb of what solves it (how many, of all of them), its steps, and the button that opens the phone
 */
export function Brief({
  unit,
  stage,
  tag,
  tagLang,
  title,
  messageFrom,
  message,
  storyLang,
  goal,
  needed,
  total,
  steps,
  stepsLang,
  children,
  start,
  onStart,
}: BriefProps) {
  const { t } = useTranslation();
  const tagAttributes = useLangAttributes(tagLang);
  const lang = useLangAttributes(storyLang);
  const stepsAttributes = useLangAttributes(stepsLang);
  return (
    <m.section className="brief box" id="brief" {...APPEAR}>
      <QueenBOpening unit={unit} stage={stage} />
      <span className="tag" {...tagAttributes}>
        {tag}
      </span>
      <h2 className="brief-title" {...lang}>
        <PhoneIcon />
        <span>{title}</span>
      </h2>
      <div className="opening-message" {...lang}>
        {messageFrom && <strong>{messageFrom}</strong>}
        {message.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <section className="mission" aria-labelledby="missionTitle">
        <h3 id="missionTitle">{t('phoneInvestigation.brief.mission')}</h3>
        <MissionComb needed={Math.min(needed, total)} total={total} />
        <p className="mission-goal">{goal}</p>
        <ol className="mission-steps" {...stepsAttributes}>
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
      {children}
      <button type="button" className="btn start-btn" id={start.id} onClick={onStart}>
        {start.label}
      </button>
    </m.section>
  );
}
