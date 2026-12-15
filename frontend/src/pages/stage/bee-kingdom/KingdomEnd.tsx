import type { StageNumber } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import type { LangAttributes } from '../../../i18n/lang-attributes.ts';
import { MapLink, NextStageLink } from '../kit/EndLinks.tsx';
import { QueenBEnding } from '../kit/QueenBLines.tsx';
import type { Mistake } from './kingdom-game.ts';

/** The numbers of the whole stage */
export interface KingdomResult {
  nectar: number;
  blocked: number;
  accepted: number;
  mistakes: readonly Mistake[];
}

export interface KingdomEndProps {
  unitId: string;
  stage: StageNumber;
  result: KingdomResult;
  lesson: string;
  xp: number;
  /** lang and dir of the messages, and of the lesson */
  messagesLang: LangAttributes;
  lessonLang: LangAttributes;
  onPlayAgain: () => void;
}

/** The end of stage 2, as finish() in stage-2.js filled it: the numbers, the mistakes and why, the lesson */
export function KingdomEnd({
  unitId,
  stage,
  result,
  lesson,
  xp,
  messagesLang,
  lessonLang,
  onPlayAgain,
}: KingdomEndProps) {
  const { t } = useTranslation();
  const { mistakes } = result;
  const stats = [
    [result.nectar, t('beeKingdom.end.nectar')],
    [result.blocked, t('beeKingdom.end.blocked')],
    [result.accepted, t('beeKingdom.end.safe')],
    [mistakes.length, t('beeKingdom.end.mistakes')],
  ] as const;
  return (
    <section className="end box on" id="end">
      <QueenBEnding />
      <h2 id="endT">{mistakes.length ? t('beeKingdom.end.done') : t('beeKingdom.end.perfect')}</h2>
      <div className="stats" id="stats">
        {stats.map(([count, label]) => (
          <div key={label} className="stat">
            <b dir="ltr">{count}</b>
            {label}
          </div>
        ))}
      </div>
      <h3 id="missT" hidden={!mistakes.length}>
        {t('beeKingdom.end.remember')}
      </h3>
      <ul className="miss" id="miss">
        {mistakes.map(({ id, message, decision }) => (
          <li key={id}>
            <q {...messagesLang}>{message.text}</q>
            <span>
              {t(`beeKingdom.mistake.${decision}`)} · <span {...messagesLang}>{message.why}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="key" {...lessonLang}>
        {lesson}
      </div>
      <div className="done">
        <span className="xp" id="xpEnd" dir="ltr">
          {t('common.xp', { xp })}
        </span>
        <button type="button" className="btn alt" id="again" onClick={onPlayAgain}>
          {t('stage.playAgain')}
        </button>
        <NextStageLink unitId={unitId} stage={stage} />
        <span className="saved-note">{t('stage.saved')}</span>
        <MapLink />
      </div>
    </section>
  );
}
