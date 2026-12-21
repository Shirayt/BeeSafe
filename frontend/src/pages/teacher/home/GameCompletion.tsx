import { STAGES } from '@beesafe/shared';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { useContent } from '../../../content/content.ts';
import type { ClassSummary } from './class-summary.ts';

/** How many students finished each game, as a bar per game, and how many got the certificate */
export function GameCompletion({ summary }: { summary: ClassSummary }) {
  const { t } = useTranslation();
  const headingId = useId();
  const { data: stages } = useContent('stages');
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="tw:m-0 tw:mb-[18px] tw:font-heading tw:text-[28px] tw:font-semibold">
        {t('teacherHome.games.title')}
      </h2>
      <ol className="tw:m-0 tw:flex tw:list-none tw:flex-col tw:gap-[18px] tw:p-0">
        {STAGES.map(({ n }) => {
          const done = summary.perGame[n];
          return (
            <li key={n}>
              <div className="tw:flex tw:flex-wrap tw:items-baseline tw:justify-between tw:gap-x-4">
                <span className="tw:font-medium">
                  {n}. <bdi>{stages[n - 1]?.name}</bdi>
                </span>
                <span className="tw:text-soft">
                  {t('teacherHome.games.of', { done, total: summary.total })}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="tw:mt-2 tw:h-[18px] tw:overflow-hidden tw:rounded-[9px] tw:border-[1.5px] tw:border-line tw:bg-card"
              >
                <div
                  className={`tw:h-full tw:bg-yel ${done > 0 ? 'tw:border-e-[1.5px] tw:border-ink' : ''}`}
                  style={{ inlineSize: `${String((done / summary.total) * 100)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <p className="tw:m-0 tw:mt-[18px] tw:rounded-[14px] tw:bg-mint-light tw:px-[18px] tw:py-[14px]">
        {t('teacherHome.games.finishedNote', { n: summary.finished })}
      </p>
    </section>
  );
}
