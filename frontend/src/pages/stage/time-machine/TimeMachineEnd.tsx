import type { StageNumber } from '@beesafe/shared';
import { STAGE_COUNT } from '@beesafe/shared';
import { Trans, useTranslation } from 'react-i18next';
import type { LangAttributes } from '../../../i18n/lang-attributes.ts';
import { MapLink, NextStageLink } from '../kit/EndLinks.tsx';
import { QueenBEnding } from '../kit/QueenBLines.tsx';
import type { DaySummary, TimeMachineResult } from './time-machine.ts';

export interface TimeMachineEndProps {
  unitId: string;
  stage: StageNumber;
  result: TimeMachineResult;
  /** For each screen of the week, how many signs were caught */
  days: readonly DaySummary[];
  /** The sentence the game ends with */
  lesson: string;
  xp: number;
  /** lang and dir of what comes from the content */
  contentLang: LangAttributes;
  dayName: (day: number) => string;
  formatList: (items: readonly string[]) => string;
  onPlayAgain: () => void;
}

const STARS = [1, 2, 3] as const;

/** The end of the time machine: the stars, what was caught on each screen, and the sentence to remember */
export function TimeMachineEnd({
  unitId,
  stage,
  result,
  days,
  lesson,
  xp,
  contentLang,
  dayName,
  formatList,
  onPlayAgain,
}: TimeMachineEndProps) {
  const { t } = useTranslation();
  const { stars, wrongStops } = result;
  return (
    <section className="end box" id="end">
      <QueenBEnding stars={stars} />
      <span className="demo">{t('stage.completed', { n: stage, total: STAGE_COUNT })}</span>
      <h2 id="endTitle">{t(`timeMachine.end.title${String(stars) as '1' | '2' | '3'}`)}</h2>
      <p className="stars" role="img" aria-label={t('stage.stars', { count: stars, total: STARS.length })}>
        {STARS.map((star) => (
          <span key={star} className={star <= stars ? 'on' : ''} aria-hidden="true">
            ★
          </span>
        ))}
      </p>
      <ul className="days" id="days" {...contentLang}>
        {days.map(({ level, caught, total, labels }) => (
          <li key={level.day} className={caught === total ? 'ok' : ''}>
            <Trans
              i18nKey="timeMachine.end.dayHtml"
              values={{ day: dayName(level.day), caught, total, signs: formatList(labels) }}
              components={{ b: <b /> }}
            />
          </li>
        ))}
        {wrongStops > 0 && <li>{t('timeMachine.end.wrongStops', { count: wrongStops })}</li>}
      </ul>
      <p className="key" {...contentLang}>
        {lesson}
      </p>
      <div className="end-links">
        <span className="xp" id="xpEnd" dir="ltr">
          {t('common.xp', { xp })}
        </span>
        <button type="button" className="btn ghost" id="again" onClick={onPlayAgain}>
          {t('stage.playAgain')}
        </button>
        <NextStageLink unitId={unitId} stage={stage} />
        <MapLink />
      </div>
    </section>
  );
}
