import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';

const FIRST_FIELD = 'select, input, textarea, button.btn:not(.alt)';
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea';

export interface ModalProps {
  id: string;
  /** The ID of the heading that names the dialog */
  titleId: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A dialog over the page (the old page's .modal). It moves the focus into the dialog, keeps Tab inside it, closes
 * on Escape or a click on the dark backdrop, and gives the focus back to what opened it
 */
export function Modal({ id, titleId, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.querySelector<HTMLElement>(FIRST_FIELD)?.focus();
    return () => {
      opener?.focus();
    };
  }, []);

  const keepFocusInside = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    // The backdrop only closes on a click; the keyboard closes the dialog with Escape
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
    <div
      ref={ref}
      className="modal on"
      id={id}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={keepFocusInside}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}
