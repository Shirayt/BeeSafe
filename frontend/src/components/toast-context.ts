import { createContext, use, type ReactNode } from 'react';

export interface ToastOptions {
  /** Shown as good news (the page's CSS colours .toast.good) */
  good?: boolean;
  /** How long it stays, in milliseconds */
  duration?: number;
}

export interface ToastValue {
  /** Shows a short message at the bottom of the page; a new one replaces the one shown */
  show: (content: ReactNode, options?: ToastOptions) => void;
}

export const ToastContext = createContext<ToastValue | null>(null);

/** Inside <ToastProvider> */
export function useToast(): ToastValue {
  const value = use(ToastContext);
  if (!value) throw new Error('useToast() must be used inside <ToastProvider>');
  return value;
}
