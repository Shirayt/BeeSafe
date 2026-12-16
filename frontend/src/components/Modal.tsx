import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { keepTabInside } from './focus-trap.ts';

const FIRST_FIELD = 'select, input, textarea, button.btn:not(.alt)';

export interface ModalProps {
  id: string;
  /** The ID of the heading that names the dialog */
  titleId: string;
  onClose: () => void;
  /** More classes for the dialog, after `modal on` */
  className?: string;
  /** The selector of what takes the focus when the dialog opens; the first field or main button when not given */
  focus?: string;
  children: ReactNode;
}

/**
 * A dialog over the page, styled by each page's .modal. It moves the focus into the dialog, keeps Tab inside it, closes
 * on Escape or a click on the dark backdrop, and gives the focus back to what opened it
 */
export function Modal({ id, titleId, onClose, className, focus = FIRST_FIELD, children }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);
  /* Only where the focus goes when the dialog opens: a changed selector later does not take it again */
  const focusRef = useRef(focus);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.querySelector<HTMLElement>(focusRef.current)?.focus();
    return () => {
      opener?.focus();
    };
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      /* Only the dialog the focus is in closes, not the ones under it */
      event.stopPropagation();
      onClose();
      return;
    }
    keepTabInside(event);
  };

  return (
    // The backdrop only closes on a click; the keyboard closes the dialog with Escape
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
    <div
      ref={ref}
      className={['modal on', className].filter(Boolean).join(' ')}
      id={id}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={onKeyDown}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}
