import { LESSON_REQUEST_MAX } from '@beesafe/shared';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { FIELD } from '../../../components/field.ts';

/** What the teacher asks the AI for, with how much of it she used and what must not be in it */
export function RequestField({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="tw:mb-2 tw:block tw:font-medium">
        {t('classLessons.request.label')}
      </label>
      <textarea
        id={id}
        rows={3}
        maxLength={LESSON_REQUEST_MAX}
        value={value}
        disabled={disabled}
        placeholder={t('classLessons.request.placeholder')}
        aria-describedby={`${id}-privacy ${id}-count`}
        className={`${FIELD} tw:box-border tw:w-full tw:py-3`}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      <div className="tw:flex tw:flex-wrap tw:justify-between tw:gap-x-4 tw:text-[15px] tw:text-soft">
        <span id={`${id}-privacy`}>{t('classLessons.request.privacy')}</span>
        <bdi id={`${id}-count`} dir="ltr" className="tw:ms-auto">
          {value.length}/{LESSON_REQUEST_MAX}
        </bdi>
      </div>
    </div>
  );
}
