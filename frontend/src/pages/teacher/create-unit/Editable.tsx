import { useLayoutEffect, useRef } from 'react';
import { useReview } from './review-context.ts';

export interface EditableProps {
  /** Where the text is in the unit, for example `s2.messages.3.text` */
  path: string;
  /** What the unit says now */
  value: string;
  tag?: 'span' | 'b' | 'p' | 'h1';
  /** Shown, faint, while the field is empty */
  label?: string;
  className?: string;
}

/**
 * A text the teacher can edit in place: she clicks it and types. The browser owns the text while she types, so the
 * text is put in only when it differs from what the unit says (an edit never moves the cursor). Plain text only,
 * so pasting does not bring a style or a tag into a text students will read
 */
export function Editable({ path, value, tag = 'span', label = '', className }: EditableProps) {
  const review = useReview();
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element && element.textContent.trim() !== value) element.textContent = value;
  }, [value]);
  const problem = review.problems.get(path);
  const Tag = tag as 'span';
  /* A heading or a paragraph stays one for a screen reader; an inline text is announced as the text field it is */
  const isInline = tag === 'span' || tag === 'b';
  return (
    <Tag
      ref={ref}
      className={className ? `ed ${className}` : 'ed'}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role={isInline ? 'textbox' : undefined}
      aria-label={isInline && label ? label : undefined}
      aria-invalid={problem === undefined ? undefined : true}
      title={problem}
      data-p={path}
      data-ph={label}
      onInput={(event) => {
        review.edit(path, event.currentTarget.textContent.trim());
      }}
    />
  );
}
