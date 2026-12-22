import type { StageNumber } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import type { LangAttributes } from '../../../i18n/lang-attributes.ts';
import { LevelButtons, type Level } from '../kit/LevelButtons.tsx';
import { QueenBOpening } from '../kit/QueenBLines.tsx';
import { AnswerIsland } from './AnswerIsland.tsx';
import { LEVEL_RULES } from './worlds.ts';

export interface KingdomBriefProps {
  stage: StageNumber;
  text: { tag: string; title: string; text: string };
  /** lang and dir of the content */
  lang: LangAttributes;
  level: Level;
  onLevel: (level: Level) => void;
  onStart: () => void;
}

/** The brief of stage 2: what landing on a creature and touching it mean, the keys, the level */
export function KingdomBrief({ stage, text, lang, level, onLevel, onStart }: KingdomBriefProps) {
  const { t } = useTranslation();
  return (
    <section className="brief" id="brief">
      <QueenBOpening stage={stage} />
      <span className="tag" {...lang}>
        {text.tag}
      </span>
      <h2 {...lang}>{text.title}</h2>
      <p {...lang}>{text.text}</p>
      <div className="acts">
        <div className="act act-land">
          <AnswerIsland answer="land" />
          <b>{t('beeKingdom.brief.landTitle')}</b>
          <span>{t('beeKingdom.brief.landText')}</span>
        </div>
        <div className="act act-touch">
          <AnswerIsland answer="touch" />
          <b>{t('beeKingdom.brief.touchTitle')}</b>
          <span>{t('beeKingdom.brief.touchText')}</span>
        </div>
      </div>
      <LevelButtons
        level={level}
        onChange={onLevel}
        hints={{
          easy: t('beeKingdom.brief.easy', { count: LEVEL_RULES.easy.hearts }),
          hard: t('beeKingdom.brief.hard', { count: LEVEL_RULES.hard.hearts }),
        }}
      />
      <button type="button" className="btn" id="go" onClick={onStart}>
        {t('beeKingdom.brief.start')}
      </button>
      {/* A phone says where its buttons are instead of the keys (bee-kingdom.css) */}
      <ul className="keys">
        <li>
          <kbd>{t('beeKingdom.brief.moveKeys')}</kbd> {t('beeKingdom.brief.move')}
        </li>
        <li>
          <kbd>{t('beeKingdom.brief.jumpKeys')}</kbd> {t('beeKingdom.brief.jump')}
        </li>
        <li>
          <kbd>{t('beeKingdom.brief.glideKeys')}</kbd> {t('beeKingdom.brief.glide')}
        </li>
        <li className="touch">{t('beeKingdom.brief.touch')}</li>
      </ul>
    </section>
  );
}
