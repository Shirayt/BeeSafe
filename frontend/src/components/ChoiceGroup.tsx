import { useId, type ReactNode } from 'react';

const OPTION =
  'tw:inline-flex tw:min-h-11 tw:cursor-pointer tw:items-center tw:justify-center tw:rounded-[12px] tw:border-[1.5px] tw:px-4 tw:font-body tw:text-base tw:font-semibold tw:has-[:focus-visible]:outline-3 tw:has-[:focus-visible]:outline-offset-3 tw:has-[:focus-visible]:outline-sky-strong tw:has-[:disabled]:cursor-default tw:has-[:disabled]:opacity-60';
const SELECTED = 'tw:border-honey-deep tw:bg-honey tw:text-deep tw:shadow-[0_3px_0_var(--honey-deep)]';
const OTHER = 'tw:border-line tw:bg-card tw:text-ink tw:shadow-[0_3px_0_var(--pop)]';

export interface ChoiceGroupProps<T extends string | number> {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode }[];
  disabled?: boolean;
  onChange: (value: T) => void;
}

/** One choice of a few, with native radio buttons under the look of the teacher pages' toggles */
export function ChoiceGroup<T extends string | number>({
  label,
  value,
  options,
  disabled = false,
  onChange,
}: ChoiceGroupProps<T>) {
  const id = useId();
  const labelId = `${id}-label`;
  return (
    <div role="radiogroup" aria-labelledby={labelId}>
      <div id={labelId} className="tw:mb-2 tw:font-medium">
        {label}
      </div>
      <div className="tw:flex tw:flex-wrap tw:gap-2">
        {options.map((option) => (
          <label key={option.value} className={`${OPTION} ${value === option.value ? SELECTED : OTHER}`}>
            <input
              type="radio"
              className="tw:sr-only"
              name={id}
              value={option.value}
              checked={value === option.value}
              disabled={disabled}
              onChange={() => {
                onChange(option.value);
              }}
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}
