import { STAGE_COUNT } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { ProgressHexagon } from '../../../components/ProgressHexagon.tsx';
import { HoneyDrip } from '../../../components/SkyDecor.tsx';
import { useFormat } from '../../../i18n/format.ts';
import type { ClassSummary } from './class-summary.ts';

export interface SummaryPanelProps {
  className: string;
  unitTitle: string;
  /** ISO 8601 */
  assignedAt: string;
  /** ISO 8601, or null when there is no due date */
  dueAt: string | null;
  /** The numbers; null when the class has no students, so the panel says so and shows none */
  summary: ClassSummary | null;
}

const NUMBER = 'tw:font-heading tw:font-semibold';
const HEXAGON_ITEM =
  'tw:flex tw:max-w-[130px] tw:flex-[1_1_88px] tw:flex-col tw:items-center tw:gap-2 tw:text-center';
const HEXAGON = 'tw:block tw:h-auto tw:w-full';
const HEXAGON_TEXT = 'tw:absolute tw:inset-0 tw:flex tw:flex-col tw:items-center tw:justify-center';
/* The words over a hexagon: dark on its honey once the honey is behind them (3 games and more), else the page's text */
const onHoney = (done: number) => (done >= 3 ? 'tw:text-deep' : 'tw:text-ink');

/** The words for 0, 1, 2, 3 and 4 games done, in that order */
const GAMES = [
  'teacherHome.summary.n0',
  'teacherHome.summary.n1',
  'teacherHome.summary.n2',
  'teacherHome.summary.n3',
  'teacherHome.summary.n4',
] as const;

const DAY = { timeZone: 'Asia/Jerusalem', day: 'numeric', month: 'numeric', year: 'numeric' } as const;
/* The map's unit card (pages/map/map.css, .unit): the sky, with honey running down its corner (styles/sky.css). Its
   top padding keeps the content under the honey */
const PANEL =
  'honey-panel tw:relative tw:overflow-hidden tw:flex tw:flex-wrap tw:items-center tw:gap-x-14 tw:gap-y-8 tw:rounded-[22px] tw:border tw:border-line tw:bg-[linear-gradient(170deg,var(--sky-fill),var(--sky-fill-soft))] tw:p-[clamp(20px,3vw,40px)] tw:pt-10 tw:text-ink tw:shadow-lift';
const CLASS_NAME = `${NUMBER} tw:m-0 tw:text-[40px] tw:leading-[1.1] tw:text-ink tw:[overflow-wrap:anywhere]`;
const TILE: Record<'finished' | 'inProgress' | 'notStarted', string> = {
  finished: 'tw:border-honey-deep tw:bg-honey tw:text-deep',
  inProgress: 'tw:border-honey-line tw:bg-warm tw:text-ink',
  notStarted: 'tw:border-line tw:bg-card tw:text-ink',
};

/** The sky panel at the top of the class page: the class, the unit, the average and the students by games done */
export function SummaryPanel({ className, unitTitle, assignedAt, dueAt, summary }: SummaryPanelProps) {
  const { t } = useTranslation();
  const format = useFormat();
  const day = (iso: string) => format.date(new Date(iso), DAY);
  const tiles =
    summary &&
    ([
      { key: 'finished', value: summary.finished },
      { key: 'inProgress', value: summary.inProgress },
      { key: 'notStarted', value: summary.notStarted },
    ] as const);

  return (
    <section className={PANEL}>
      <HoneyDrip />
      <div className="tw:flex tw:flex-[1_1_300px] tw:flex-col tw:gap-6">
        <div>
          <h1 className={CLASS_NAME}>
            <bdi>{className}</bdi>
          </h1>
          <p className={`${NUMBER} tw:m-0 tw:mt-[10px] tw:text-[24px] tw:leading-tight`}>
            <bdi>{unitTitle}</bdi>
          </p>
          <p className="tw:m-0 tw:mt-[6px] tw:text-base tw:text-ink">
            {dueAt
              ? t('teacherHome.summary.assignedDue', { date: day(assignedAt), due: day(dueAt) })
              : t('teacherHome.summary.assigned', { date: day(assignedAt) })}
          </p>
        </div>
        {summary === null || tiles === null ? (
          <p className="tw:m-0 tw:text-[18px]">{t('classProgress.noStudents')}</p>
        ) : (
          <>
            <div className="tw:flex tw:flex-wrap tw:items-baseline tw:gap-x-[14px]">
              <span className={`${NUMBER} tw:text-[52px] tw:leading-none`}>{summary.average}%</span>
              <span className="tw:text-[18px] tw:text-ink">{t('teacherHome.summary.average')}</span>
            </div>
            <ul className="tw:m-0 tw:grid tw:list-none tw:grid-cols-3 tw:gap-[10px] tw:p-0">
              {tiles.map(({ key, value }) => (
                <li
                  key={key}
                  className={`tw:min-w-0 tw:rounded-[16px] tw:border-[1.5px] tw:px-[14px] tw:py-3 ${TILE[key]}`}
                >
                  <div className={`${NUMBER} tw:text-[34px] tw:leading-[1.1]`}>{value}</div>
                  <div className="tw:text-[15px]">{t(`teacherHome.summary.${key}`)}</div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {summary && (
        <div className="tw:flex tw:flex-[999_1_520px] tw:flex-col tw:gap-[18px]">
          <h2 className={`${NUMBER} tw:m-0 tw:text-[22px]`}>{t('teacherHome.summary.distributionTitle')}</h2>
          {/* The same five counts are in the list below, for a screen reader */}
          <ul aria-hidden="true" className="tw:m-0 tw:flex tw:list-none tw:flex-wrap tw:gap-3 tw:p-0">
            {GAMES.map((label, done) => (
              <li key={label} className={HEXAGON_ITEM}>
                <div className="tw:relative tw:w-full">
                  <ProgressHexagon value={done} total={STAGE_COUNT} className={HEXAGON} />
                  <div className={`${HEXAGON_TEXT} ${onHoney(done)}`}>
                    <span className={`${NUMBER} tw:text-[40px] tw:leading-none`}>
                      {summary.distribution[done]}
                    </span>
                    <span className="tw:text-[14px]">{t('teacherHome.summary.students')}</span>
                  </div>
                </div>
                <span className="tw:text-base tw:font-medium">{t(label)}</span>
              </li>
            ))}
          </ul>
          <ul className="tw:sr-only">
            {GAMES.map((label, done) => (
              <li key={label}>
                {t('teacherHome.summary.distributionItem', {
                  label: t(label),
                  n: summary.distribution[done],
                })}
              </li>
            ))}
          </ul>
          <p className="tw:m-0 tw:text-[15px] tw:text-ink">{t('teacherHome.summary.distributionCaption')}</p>
        </div>
      )}
    </section>
  );
}
