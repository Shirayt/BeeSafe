import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../../components/Card.tsx';
import type { ClassSummary } from './class-summary.ts';

/** Who came in today, in the last week, and who has not come in a week or at all. Numbers only, no names */
export function RecentVisits({ summary }: { summary: ClassSummary }) {
  const { t } = useTranslation();
  const headingId = useId();
  const cards = [
    { key: 'today', count: summary.visits.today, tint: undefined },
    { key: 'week', count: summary.visits.lastWeek, tint: undefined },
    { key: 'away', count: summary.visits.awayOrNever, tint: 'honey' },
  ] as const;
  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="tw:m-0 tw:mb-[18px] tw:font-heading tw:text-[28px] tw:font-semibold">
        {t('teacherHome.visits.title')}
      </h2>
      <ul className="tw:m-0 tw:flex tw:list-none tw:flex-col tw:gap-3 tw:p-0">
        {cards.map(({ key, count, tint }) => (
          <Card key={key} as="li" {...(tint && { tint })} padding="tw:px-[22px] tw:py-[14px]">
            <div className="tw:flex tw:flex-wrap tw:items-baseline tw:gap-x-3">
              <span className="tw:font-heading tw:text-[36px] tw:leading-[1.1] tw:font-semibold">
                {count}
              </span>
              <span className="tw:text-base tw:text-soft">
                {t('teacherHome.visits.outOf', { total: summary.total })}
              </span>
            </div>
            <div className="tw:text-base">{t(`teacherHome.visits.${key}`)}</div>
          </Card>
        ))}
      </ul>
    </section>
  );
}
