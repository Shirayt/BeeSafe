import type { StageNumber, StoredUnit } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import type { LangAttributes } from '../../../i18n/lang-attributes.ts';
import { LevelButtons, type Level } from '../kit/LevelButtons.tsx';
import { QueenBOpening } from '../kit/QueenBLines.tsx';
import { LEVEL_RULES } from './worlds.ts';

export interface KingdomBriefProps {
  unit: StoredUnit;
  stage: StageNumber;
  text: { tag: string; title: string; text: string };
  /** lang and dir of the content */
  lang: LangAttributes;
  level: Level;
  onLevel: (level: Level) => void;
  onStart: () => void;
}

/** The brief of stage 2: what landing on a creature and touching it mean, the keys, the level */
export function KingdomBrief({ unit, stage, text, lang, level, onLevel, onStart }: KingdomBriefProps) {
  const { t } = useTranslation();
  return (
    <section className="brief box" id="brief">
      <QueenBOpening unit={unit} stage={stage} />
      <span className="tag" {...lang}>
        {text.tag}
      </span>
      <h2 {...lang}>{text.title}</h2>
      <p {...lang}>{text.text}</p>
      <div className="acts">
        <div className="act">
          <svg viewBox="0 0 96 72" aria-hidden="true">
            <rect width="96" height="72" rx="12" fill="#CFE7FF" />
            <rect y="56" width="96" height="16" fill="#3FC0B2" />
            <ellipse cx="62" cy="52" rx="15" ry="10" fill="#E0413C" stroke="#2D2545" strokeWidth="3" />
            <circle cx="56" cy="50" r="3" fill="#2D2545" />
            <circle cx="67" cy="54" r="3" fill="#2D2545" />
            <path
              d="M48 30v10M44 36l4 5 4-5"
              stroke="#2D2545"
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
            />
            <ellipse cx="48" cy="18" rx="12" ry="10" fill="#FFD95A" stroke="#2D2545" strokeWidth="3" />
            <path d="M44 9v18M52 9v18" stroke="#2D2545" strokeWidth="3" />
          </svg>
          <span>
            <b>{t('beeKingdom.brief.landTitle')}</b>
            <span>{t('beeKingdom.brief.landText')}</span>
          </span>
        </div>
        <div className="act">
          <svg viewBox="0 0 96 72" aria-hidden="true">
            <rect width="96" height="72" rx="12" fill="#CFE7FF" />
            <rect y="56" width="96" height="16" fill="#3FC0B2" />
            <ellipse cx="66" cy="48" rx="15" ry="10" fill="#E0413C" stroke="#2D2545" strokeWidth="3" />
            <circle cx="60" cy="46" r="3" fill="#2D2545" />
            <circle cx="71" cy="50" r="3" fill="#2D2545" />
            <ellipse cx="32" cy="44" rx="12" ry="10" fill="#FFD95A" stroke="#2D2545" strokeWidth="3" />
            <path d="M28 35v18M36 35v18" stroke="#2D2545" strokeWidth="3" />
            <path d="M46 44h4M48 42v4" stroke="#8A6EE8" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <span>
            <b>{t('beeKingdom.brief.touchTitle')}</b>
            <span>{t('beeKingdom.brief.touchText')}</span>
          </span>
        </div>
      </div>
      <p className="keys">{t('beeKingdom.brief.keys')}</p>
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
    </section>
  );
}
