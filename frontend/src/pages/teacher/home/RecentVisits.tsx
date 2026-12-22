import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../../components/Card.tsx';
import { SectionTitle } from '../../../components/Heading.tsx';
import type { ClassSummary } from './class-summary.ts';

/** Who came in today, in the last week, and who has not come in a week or at all. Numbers only, no names */
export function RecentVisits({ summary }: { summary: ClassSummary }) {
  const { t } = useTranslation();
  const headingId = useId();
  const rows = [
    { key: 'today', count: summary.visits.today },
    { key: 'week', count: summary.visits.lastWeek },
    { key: 'away', count: summary.visits.awayOrNever },
  ] as const;
  return (
    <Card as="section" tint="honey" aria-labelledby={headingId}>
      <SectionTitle id={headingId} className="tw:mb-[18px]">
        {t('teacherHome.visits.title')}
      </SectionTitle>
      <ul className="tw:m-0 tw:flex tw:list-none tw:flex-col tw:p-0">
        {rows.map(({ key, count }) => (
          <li
            key={key}
            className="tw:border-0 tw:border-b tw:border-honey-line tw:py-[14px] tw:first:pt-0 tw:last:border-b-0 tw:last:pb-0"
          >
            <div className="tw:flex tw:flex-wrap tw:items-baseline tw:gap-x-3">
              <span className="tw:font-heading tw:text-[36px] tw:leading-[1.1] tw:font-semibold">
                {count}
              </span>
              <span className="tw:text-base tw:text-soft">
                {t('teacherHome.visits.outOf', { total: summary.total })}
              </span>
            </div>
            <div className="tw:text-base">{t(`teacherHome.visits.${key}`)}</div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
