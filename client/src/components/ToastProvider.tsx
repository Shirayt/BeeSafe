import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ToastContext, type ToastOptions, type ToastValue } from './toast-context.ts';

export const TOAST_DURATION_MS = 2600;

interface Shown {
  content: ReactNode;
  good: boolean;
  /* Changes with every message, so the same text twice is shown twice */
  id: number;
}

/**
 * The message at the bottom of the page (the old site's #toast and Utils.showToast). The element is always
 * there, so screen readers announce each message (role="status"); each page's CSS styles .toast, as before
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timerRef.current);
    },
    [],
  );

  const show = useCallback(
    (content: ReactNode, { good = false, duration = TOAST_DURATION_MS }: ToastOptions = {}) => {
      setShown((before) => ({ content, good, id: (before?.id ?? 0) + 1 }));
      setVisible(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setVisible(false);
      }, duration);
    },
    [],
  );
  const value = useMemo<ToastValue>(() => ({ show }), [show]);

  const className = ['toast', visible && 'on', shown?.good && 'good'].filter(Boolean).join(' ');
  return (
    <ToastContext value={value}>
      {children}
      <div className={className} id="toast" role="status" aria-live="polite">
        {shown && <span key={shown.id}>{shown.content}</span>}
      </div>
    </ToastContext>
  );
}
