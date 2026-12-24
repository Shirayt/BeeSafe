import { STAGES } from '@beesafe/shared';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../../components/Card.tsx';
import { SectionTitle } from '../../../components/Heading.tsx';
import { useContent } from '../../../content/content.ts';
import type { ClassSummary } from './class-summary.ts';

/** How many students finished each game, as a bar per game, and how many got the certificate */
export function GameCompletion({ summary }: { summary: ClassSummary }) {
  const { t } = useTranslation();
  const headingId = useId();
  const { data: stages } = useContent('stages');
  return (
    <Card as="section" aria-labelledby={headingId}>
      <SectionTitle id={headingId} className="tw:mb-[18px]">
        {t('teacherHome.games.title')}
      </SectionTitle>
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
                className="tw:mt-2 tw:h-4 tw:overflow-hidden tw:rounded-full tw:border-[1.5px] tw:border-honey-line tw:bg-comb"
              >
                <div
                  className="tw:h-full tw:rounded-full tw:bg-honey-rich"
                  style={{ inlineSize: `${String((done / summary.total) * 100)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <p className="tw:m-0 tw:mt-[18px] tw:rounded-[14px] tw:bg-sky-soft tw:px-[18px] tw:py-[14px]">
        {t('teacherHome.games.finishedNote', { n: summary.finished })}
      </p>
    </Card>
  );
}
