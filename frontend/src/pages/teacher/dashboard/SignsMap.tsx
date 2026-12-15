import { useTranslation } from 'react-i18next';
import type { DashboardSign } from '../../../content/types.ts';
import { useFormat } from '../../../i18n/format.ts';
import { hiddenSigns, levelOf, MIN_STUDENTS, shownSigns } from './demo-class.ts';
import { ShieldIcon } from './icons.tsx';
import { useDrawn } from './use-drawn.ts';

/** The bar's colour by how well the sign is understood */
const BAR_COLOR = { low: 'var(--pink)', mid: 'var(--yel)', ok: 'var(--mint)' } as const;
/** A lesson is offered for the signs under this share */
const LESSON_BELOW = 75;

export interface SignsMapProps {
  signs: readonly DashboardSign[];
  onLesson: (names: string[]) => void;
}

/**
 * What the class can recognise: for each warning sign, the share of right decisions, a message the class fell for
 * and what they did. A sign that fewer than five students met has no numbers, so no one can be told apart
 */
export function SignsMap({ signs, onLesson }: SignsMapProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const drawn = useDrawn();
  const percent = (value: number) => format.number(value / 100, { style: 'percent' });
  return (
    <section className="card umap" id="umap" aria-labelledby="umapT">
      <div className="uh">
        <div>
          <h2 id="umapT">{t('dashboard.signs.title')}</h2>
          <p>{t('dashboard.signs.text')}</p>
        </div>
        <span className="lock">
          <ShieldIcon />
          <span>{t('dashboard.signs.privacy', { count: MIN_STUDENTS })}</span>
        </span>
      </div>
      <div id="signs" className="signs">
        {shownSigns(signs).map((sign) => {
          const value = sign.correctPercent ?? 0;
          const level = levelOf(value);
          return (
            <div className={`sg ${level}`} key={sign.name}>
              <span>
                <b>{sign.name}</b>
                <small>{t('dashboard.signs.met', { count: sign.students })}</small>
              </span>
              <div
                className="bar"
                role="img"
                aria-label={t('dashboard.signs.correct', { percent: percent(value) })}
              >
                <i
                  style={{ background: BAR_COLOR[level], width: drawn ? `${String(value)}%` : 0 }}
                  data-w={value}
                />
              </div>
              <span className="pc" dir="ltr">
                {percent(value)}
              </span>
              <span className="q">
                <em>&quot;{sign.example}&quot;</em>
                <br />
                {percent(100 - value)} {sign.mistake}
              </span>
              {value < LESSON_BELOW ? (
                <button
                  type="button"
                  className="mini"
                  onClick={() => {
                    onLesson([sign.name]);
                  }}
                >
                  {t('dashboard.signs.lesson')}
                </button>
              ) : (
                <span />
              )}
            </div>
          );
        })}
        {hiddenSigns(signs).map((sign) => (
          <div className="sg na" key={sign.name}>
            <span>
              <b>{sign.name}</b>
              <small>{t('dashboard.signs.met', { count: sign.students })}</small>
            </span>
            <div className="bar" />
            <span className="pc">–</span>
            <span className="q">{t('dashboard.signs.tooFew')}</span>
            <span />
          </div>
        ))}
      </div>
    </section>
  );
}
