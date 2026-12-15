import { useCallback } from 'react';
import { useToast } from '../../../components/toast-context.ts';

/* A titled message stays longer, as Utils.showTitledToast */
const TITLED_DURATION_MS = 3800;

/** A message with a bold title and a line under it (a clue found: its name, and why it is one) */
export function useTitledToast() {
  const toast = useToast();
  return useCallback(
    (title: string, body: string, good = false) => {
      toast.show(
        <>
          <b>{title}</b>
          {body}
        </>,
        { good, duration: TITLED_DURATION_MS },
      );
    },
    [toast],
  );
}
