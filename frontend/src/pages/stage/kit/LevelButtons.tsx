import { useTranslation } from 'react-i18next';

export type Level = 'easy' | 'hard';

export interface LevelButtonsProps {
  level: Level;
  onChange: (level: Level) => void;
  /** What each level means in this stage */
  hints: Record<Level, string>;
}

const LEVELS = ['easy', 'hard'] as const;

/** The choice of level in a stage's brief: one button pressed at a time (Utils.setUpModeButtons) */
export function LevelButtons({ level, onChange, hints }: LevelButtonsProps) {
  const { t } = useTranslation();
  return (
    <div className="diff" role="group" aria-label={t('stage.level.label')}>
      {LEVELS.map((each) => (
        <button
          key={each}
          type="button"
          data-mode={each}
          aria-pressed={level === each}
          onClick={() => {
            onChange(each);
          }}
        >
          <span>{t(`stage.level.${each}`)}</span>
          <small>{hints[each]}</small>
        </button>
      ))}
    </div>
  );
}
