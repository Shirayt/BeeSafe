import { STAGE_COUNT, type StageNumber } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import type { SquadAction } from '../../../content/types.ts';
import type { LangAttributes } from '../../../i18n/lang-attributes.ts';
import { MapLink, NextStageLink } from '../kit/EndLinks.tsx';
import { QueenBEnding } from '../kit/QueenBLines.tsx';
import { EndScene } from './EndScene.tsx';
import type { SpriteFrames } from './swarm-draw.ts';
import type { SwarmResult } from './swarm-game.ts';

const JARS = 3;

function Jar({ full, place }: { full: boolean; place: number }) {
  return (
    <span
      className={full ? 'on' : ''}
      style={{ animationDelay: `${String(place * 0.2)}s` }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 72">
        <rect
          x="12"
          y="19"
          width="40"
          height="41"
          rx="9"
          fill="var(--jar-fill)"
          stroke="currentColor"
          strokeWidth="3"
        />
        <path
          className="honey"
          d="M14 37 Q20 32 26 37 T38 37 T50 37 V50 Q50 58 42 58 H22 Q14 58 14 50Z"
          fill="#FBC63F"
        />
        <rect x="9" y="10" width="46" height="11" rx="4" fill="currentColor" />
        <path d="M18 15h28" stroke="var(--jar-fill)" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function Actions({ actions, lang }: { actions: readonly SquadAction[]; lang: LangAttributes }) {
  return actions.map(({ text, why }) => (
    <li key={text} {...lang}>
      <q>{text}</q>
      <span>{why}</span>
    </li>
  ));
}

export interface SwarmEndProps {
  unitId: string;
  stage: StageNumber;
  friend: string;
  /** Every helpful action of the game, for "more ways to help" */
  helpful: readonly SquadAction[];
  lesson: string;
  result: SwarmResult;
  xp: number;
  happyFriend: SpriteFrames;
  /** lang and dir of the actions, and of the lesson */
  actionsLang: LangAttributes;
  lessonLang: LangAttributes;
  onPlayAgain: () => void;
}

/** The end of stage 4: the friend and her bees, the jars, the numbers, what helped and what to avoid */
export function SwarmEnd({
  unitId,
  stage,
  friend,
  helpful,
  lesson,
  result,
  xp,
  happyFriend,
  actionsLang,
  lessonLang,
  onPlayAgain,
}: SwarmEndProps) {
  const { t } = useTranslation();
  const { bees, maxSwarm, got, avoid, jars } = result;
  const more = helpful.filter((action) => !got.some((collected) => collected.text === action.text));
  return (
    <section className="end box on" id="end">
      <QueenBEnding stars={jars} />
      <span className="demo">{t('stage.completed', { n: stage, total: STAGE_COUNT })}</span>
      <figure className="end-scene">
        <EndScene
          bees={bees}
          happyFriend={happyFriend}
          label={t('stage4.end.sceneLabel', { name: friend })}
        />
        <figcaption>{t('stage4.end.caption')}</figcaption>
      </figure>
      <h2 id="endTitle">
        {jars === JARS ? t('stage4.end.fullSwarm') : t('stage4.end.notAlone', { name: friend })}
      </h2>
      <div
        className="jars"
        id="stars"
        role="img"
        aria-label={t('stage4.end.rating', { count: jars, total: JARS })}
      >
        {Array.from({ length: JARS }, (_, place) => (
          <Jar key={place} full={place < jars} place={place} />
        ))}
      </div>
      <div className="stats" id="stats">
        <div className="stat">
          <b dir="ltr">{bees}</b>
          {t('stage4.end.bees', { max: maxSwarm })}
        </div>
        <div className="stat">
          <b dir="ltr">{`${String(got.length)}/${String(helpful.length)}`}</b>
          {t('stage4.end.collected')}
        </div>
        <div className="stat">
          <b dir="ltr">{avoid.length}</b>
          {t('stage4.end.avoided')}
        </div>
      </div>
      <div className="learn" id="lGood">
        <h3>{t('stage4.end.helped')}</h3>
        <ul>
          {got.length ? (
            <Actions actions={got} lang={actionsLang} />
          ) : (
            <li className="none">{t('stage4.end.noneCollected')}</li>
          )}
        </ul>
      </div>
      <div className="learn more" id="lMore" hidden={!more.length}>
        <h3>{t('stage4.end.moreWays')}</h3>
        <ul>
          <Actions actions={more} lang={actionsLang} />
        </ul>
      </div>
      <div className="learn avoid" id="lAvoid" hidden={!avoid.length}>
        <h3>{t('stage4.end.avoidTitle')}</h3>
        <ul>
          <Actions actions={avoid} lang={actionsLang} />
        </ul>
      </div>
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
