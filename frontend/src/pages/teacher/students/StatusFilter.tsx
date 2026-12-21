import { useTranslation } from 'react-i18next';
import type { StatusChoice, StatusCounts } from './students-table.ts';

const CHOICES = ['all', 'finished', 'inProgress', 'notStarted'] as const satisfies readonly StatusChoice[];

const TOGGLE =
  'tw:inline-flex tw:min-h-11 tw:items-center tw:justify-center tw:rounded-[12px] tw:px-4 tw:font-body tw:text-base tw:font-semibold tw:shadow-[0_3px_0_var(--pop)]';
const SELECTED = 'tw:border-0 tw:bg-deep tw:text-white';
const OTHER = 'tw:border-[1.5px] tw:border-line tw:bg-card tw:text-ink';

export interface StatusFilterProps {
  value: StatusChoice;
  counts: StatusCounts;
  onChange: (status: StatusChoice) => void;
}

/** Four toggles, one pressed: everyone, or one status. Each says how many students it shows */
export function StatusFilter({ value, counts, onChange }: StatusFilterProps) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t('teacherStudents.filter.label')}
      className="tw:flex tw:flex-wrap tw:gap-2"
    >
      {CHOICES.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-pressed={value === choice}
          className={`${TOGGLE} ${value === choice ? SELECTED : OTHER}`}
          onClick={() => {
            onChange(choice);
          }}
        >
          {t(`teacherStudents.filter.${choice}`, { n: counts[choice] })}
        </button>
      ))}
    </div>
  );
}
