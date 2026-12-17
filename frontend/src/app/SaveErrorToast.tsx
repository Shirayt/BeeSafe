import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '../components/toast-context.ts';

/**
 * Says so when a change could not be saved: any mutation that fails, in one place. The change itself is undone
 * where it was made (an optimistic update puts the old data back)
 */
export function SaveErrorToast() {
  const { t } = useTranslation();
  const toast = useToast();
  const queryClient = useQueryClient();
  useEffect(
    () =>
      queryClient.getMutationCache().subscribe((event) => {
        if (
          event.type === 'updated' &&
          event.action.type === 'error' &&
          event.mutation.meta?.inlineError !== true
        )
          toast.show(t('app.saveFailed'));
      }),
    [queryClient, toast, t],
  );
  return null;
}
