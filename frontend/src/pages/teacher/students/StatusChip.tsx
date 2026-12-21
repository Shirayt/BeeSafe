import { useTranslation } from 'react-i18next';
import type { Status } from './students-table.ts';

const LOOK: Record<Status, string> = {
  finished: 'tw:border-blue-strong tw:bg-blue-strong tw:text-white',
  inProgress: 'tw:border-pink-strong tw:bg-pink-light tw:text-ink',
  notStarted: 'tw:border-line tw:bg-card tw:text-ink',
};

/** A student's status as a small label. The word is always there, so the colour never says it alone */
export function StatusChip({ status }: { status: Status }) {
  const { t } = useTranslation();
  return (
    <span
      className={`tw:inline-block tw:rounded-[8px] tw:border-[1.5px] tw:px-3 tw:py-[3px] tw:text-[15px] tw:font-medium ${LOOK[status]}`}
    >
      {t(`teacherStudents.status.${status}`)}
    </span>
  );
}
