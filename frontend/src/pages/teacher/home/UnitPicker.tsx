import type { ClassAssignmentView } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';

export interface UnitPickerProps {
  assignments: ClassAssignmentView[];
  /** The ID of the chosen unit */
  value: string;
  onChange: (unitId: string) => void;
}

/** Which of the class's assigned units the numbers are about. Shown only when the class has more than one */
export function UnitPicker({ assignments, value, onChange }: UnitPickerProps) {
  const { t } = useTranslation();
  return (
    <label className="tw:mb-4 tw:flex tw:flex-wrap tw:items-center tw:gap-3 tw:font-medium">
      {t('teacherHome.unitPicker')}
      <select
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="tw:min-h-12 tw:max-w-full tw:rounded-[14px] tw:border-[1.5px] tw:border-line tw:bg-card tw:px-4 tw:text-ink"
      >
        {assignments.map(({ id, unit }) => (
          <option key={id} value={unit.id}>
            {unit.title}
          </option>
        ))}
      </select>
    </label>
  );
}
