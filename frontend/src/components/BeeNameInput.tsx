import { BEE_NAME_MAX } from '@beesafe/shared';
import { DEFAULT_BEE_NAME } from '../queenb/bee-name.ts';

/**
 * The field for the bee's name, in the welcome and in the settings (entry.css .bee-name). Empty, it shows QueenB, the
 * name she has when none is given. The name is written in its own direction, whatever the page's
 */
export function BeeNameInput({
  id,
  value,
  describedBy,
  labelledBy,
  disabled = false,
  onChange,
  onDone,
}: {
  id: string;
  value: string;
  describedBy?: string;
  /** The label's id, when it is not a <label> of the field */
  labelledBy?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  /** Leaving the field, or Enter in it */
  onDone?: () => void;
}) {
  return (
    <input
      id={id}
      className="bee-name"
      type="text"
      dir="auto"
      autoComplete="off"
      spellCheck={false}
      maxLength={BEE_NAME_MAX}
      placeholder={DEFAULT_BEE_NAME}
      value={value}
      disabled={disabled}
      aria-describedby={describedBy}
      aria-labelledby={labelledBy}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      onBlur={onDone}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onDone?.();
      }}
    />
  );
}
