import type { ClassAssignmentView } from '@beesafe/shared';
import { useTranslation } from 'react-i18next';
import { FIELD } from '../../../components/field.ts';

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
        className={`${FIELD} tw:max-w-full`}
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
